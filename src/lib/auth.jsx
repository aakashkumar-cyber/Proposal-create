import { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import { auth, google, live, masters } from './firebase'
import teamList from '../data/team.json'
import { track } from './track'
import { getInvite, getUser, saveUser } from './db'
import { ls } from './core'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

// Who may use the app: the masters, the listed IDCUBE team, and anyone a sales person (or the master) has invited.
const team = new Set(teamList.map(t => t.email.toLowerCase()))
async function accessOf(email) {
  if (masters.idcube.includes(email)) return { org: 'idcube', salesEmail: email }
  if (masters.si.includes(email)) return { org: 'si', salesEmail: '' }
  const inv = await getInvite(email)
  if (inv) {
    if (inv.status === 'revoked') return null
    return inv.org === 'idcube' ? { org: 'idcube', salesEmail: email } : { org: 'si', salesEmail: inv.salesEmail }
  }
  return team.has(email) ? { org: 'idcube', salesEmail: email } : null
}
const NO_ACCESS = email => email + ' does not have access to this app yet. Please ask your IDCUBE sales contact to invite you.'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined)
  const [error, setError] = useState('')

  const toUser = p => ({ uid: p.uid, email: p.email, name: p.name, org: p.org, salesEmail: p.salesEmail, isMaster: masters.idcube.includes(p.email) || masters.si.includes(p.email) })

  // identity = { uid, email, name } as proven by Google (or typed, in demo mode)
  async function finish(identity) {
    const email = identity.email.toLowerCase()
    const acc = await accessOf(email)
    if (!acc) { setError(NO_ACCESS(email)); if (live) signOut(auth); else ls.del('demoUser'); return setUser(null) }
    let p = await getUser(email)
    if (p) {
      p = { ...p, ...acc, name: identity.name || p.name, lastLogin: Date.now(), logins: (p.logins || 0) + 1 }
      await saveUser(p)
      return setUser(toUser({ ...p, uid: identity.uid }))
    }
    p = { uid: identity.uid, email, name: identity.name, ...acc, firstLogin: Date.now(), lastLogin: Date.now(), logins: 1 }
    await saveUser(p); track('newuser', p)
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
    user, error, live,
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
    logout() { setError(''); if (live) signOut(auth); else { ls.del('demoUser'); setUser(null) } },
  }
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}
