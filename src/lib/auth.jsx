import { createContext, useContext, useEffect, useState } from 'react'
import { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth'
import { auth, google, live, masters } from './firebase'
import { getAccess } from './db'
import { ls } from './core'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

async function resolve(fu) {
  const email = (fu.email || '').toLowerCase()
  let org = masters.idcube.includes(email) ? 'idcube' : masters.si.includes(email) ? 'si' : null
  const isMaster = !!org
  if (!org) { const a = await getAccess(email); org = a?.org || null }
  if (!org) return { denied: email }
  return { uid: fu.uid, email, name: fu.displayName || email.split('@')[0], org, isMaster }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!live) { setUser(ls.get('demoUser', null)); return }
    return onAuthStateChanged(auth, async fu => {
      if (!fu) return setUser(null)
      const r = await resolve(fu)
      if (r.denied) {
        setError(`${r.denied} has not been given access yet. Please ask your master user to add you.`)
        await signOut(auth)
        return setUser(null)
      }
      setError('')
      setUser(r)
    })
  }, [])

  const api = {
    user, error, live,
    demo(org, isMaster) {
      const label = org === 'idcube' ? 'IDCUBE' : 'SI'
      const u = {
        uid: `demo-${org}${isMaster ? '-m' : ''}`,
        email: `${org}${isMaster ? '.master' : '.user'}@demo.local`,
        name: `${label} ${isMaster ? 'Master' : 'User'}`, org, isMaster,
      }
      ls.set('demoUser', u)
      setUser(u)
    },
    google: () => signInWithPopup(auth, google).catch(e => setError(e.message)),
    email: (email, pw, create) =>
      (create ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(auth, email, pw)
        .catch(e => setError(e.message.replace('Firebase: ', ''))),
    logout() { if (live) signOut(auth); else { ls.del('demoUser'); setUser(null) } },
  }
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}
