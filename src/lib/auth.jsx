import { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import { SHEET_URL, auth, google, isIdcubeEmail, live, masters } from './firebase'
import { getUser, saveUser } from './db'
import { ls } from './core'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

const orgOf = email => (masters.idcube.includes(email) ? 'idcube' : masters.si.includes(email) ? 'si' : isIdcubeEmail(email) ? 'idcube' : 'si')

// append one row to the Google Sheet (Apps Script web app). Fire-and-forget.
function logToSheet(u) {
  if (!SHEET_URL) return
  fetch(SHEET_URL, {
    method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ time: new Date().toISOString(), email: u.email, name: u.name, org: u.org === 'idcube' ? 'IDCUBE' : 'External / SI', salesEmail: u.salesEmail || '', provider: live ? 'google' : 'demo' }),
  }).catch(() => {})
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined)
  const [pending, setPending] = useState(null) // signed in, but an external user still has to name a sales contact
  const [error, setError] = useState('')

  const toUser = p => ({ uid: p.uid, email: p.email, name: p.name, org: p.org, salesEmail: p.salesEmail, isMaster: masters.idcube.includes(p.email) || masters.si.includes(p.email) })

  // identity = { uid, email, name } as proven by Google (or typed, in demo mode)
  async function finish(identity) {
    const email = identity.email.toLowerCase()
    let p = await getUser(email)
    if (p) {
      await saveUser({ ...p, name: identity.name || p.name, lastLogin: Date.now(), logins: (p.logins || 0) + 1 })
      return setUser(toUser({ ...p, uid: identity.uid }))
    }
    const org = orgOf(email)
    if (org === 'si' && !masters.si.includes(email)) { setPending({ ...identity, email }); return setUser(null) }
    p = { uid: identity.uid, email, name: identity.name, org, salesEmail: org === 'idcube' ? email : '', firstLogin: Date.now(), lastLogin: Date.now(), logins: 1 }
    await saveUser(p); logToSheet(p)
    setUser(toUser(p))
  }

  useEffect(() => {
    if (!live) { const d = ls.get('demoUser', null); if (d) finish(d).catch(() => { ls.del('demoUser'); setUser(null) }); else setUser(null); return }
    return onAuthStateChanged(auth, async fu => {
      if (!fu) return setUser(null)
      try { await finish({ uid: fu.uid, email: fu.email, name: fu.displayName || fu.email.split('@')[0] }) }
      catch (e) { setError(e.message); signOut(auth); setUser(null) }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const api = {
    user, pending, error, live,
    // One field: the work email. Google then authenticates it (account picker, saved password / passkey autofill).
    async signIn(email) {
      setError('')
      email = email.trim().toLowerCase()
      if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Please enter a valid email address.')
      if (!live) { const id = { uid: 'demo-' + email, email, name: email.split('@')[0] }; ls.set('demoUser', id); return finish(id) }
      google.setCustomParameters({ login_hint: email })
      try {
        const r = await signInWithPopup(auth, google)
        if (r.user.email.toLowerCase() !== email) setError(`Signed in as ${r.user.email} (different from the email you typed).`)
      } catch (e) { if (e.code !== 'auth/popup-closed-by-user') setError(e.message.replace('Firebase: ', '')) }
    },
    async setSalesContact(sales) {
      sales = sales.trim().toLowerCase()
      if (!isIdcubeEmail(sales)) return setError('Please enter the IDCUBE sales person’s email (it must end with the IDCUBE domain).')
      const p = { uid: pending.uid, email: pending.email, name: pending.name, org: 'si', salesEmail: sales, firstLogin: Date.now(), lastLogin: Date.now(), logins: 1 }
      setError('')
      await saveUser(p); logToSheet(p)
      setPending(null); setUser(toUser(p))
    },
    logout() { setPending(null); setError(''); if (live) signOut(auth); else { ls.del('demoUser'); setUser(null) } },
  }
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}
