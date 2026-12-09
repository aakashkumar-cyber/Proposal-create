import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore'
import { fs, live } from './firebase'
import { CATALOGUE_VERSION, TERMS_VERSION, defaultCatalogue, ls } from './core'

// A stored catalogue from an older structure is replaced by the built-in list (terms/GST are kept).
const current = c => {
  const d = defaultCatalogue()
  if (c && c.version === CATALOGUE_VERSION) return { ...c, subscriptions: c.subscriptions?.length ? c.subscriptions : d.subscriptions, credentials: c.credentials?.length ? c.credentials : d.credentials, ...(c.termsVersion === TERMS_VERSION ? {} : { terms: d.terms, termsVersion: TERMS_VERSION }) }
  return c ? { ...d, terms: d.terms, gst: c.gst ?? d.gst, subscriptions: c.subscriptions?.length ? c.subscriptions : d.subscriptions, credentials: c.credentials?.length ? c.credentials : d.credentials } : d
}
export async function getCatalogue() {
  if (!live) return current(ls.get('catalogue', null))
  const s = await getDoc(doc(fs, 'config', 'catalogue'))
  return current(s.exists() ? s.data() : null)
}
export async function saveCatalogue(c) {
  if (!live) return ls.set('catalogue', c)
  await setDoc(doc(fs, 'config', 'catalogue'), JSON.parse(JSON.stringify(c)))
}

export async function saveQuote(q) {
  if (!live) { const all = ls.get('quotes', {}); all[q.id] = q; ls.set('quotes', all); return }
  await setDoc(doc(fs, 'quotes', q.id), JSON.parse(JSON.stringify(q)))
}
export async function getQuote(id) {
  if (!live) return ls.get('quotes', {})[id] || null
  const s = await getDoc(doc(fs, 'quotes', id))
  return s.exists() ? s.data() : null
}

// Visibility rules:
//  - IDCUBE sales user : only proposals assigned to them (salesEmail = their email)
//  - IDCUBE master     : every proposal
//  - SI / external user: none listed (their proposals belong to the sales person they named)
//  - SI master         : proposals created by SI users
export async function listQuotes(u) {
  let r
  const siOnly = u.org === 'si' && !u.isMaster
  if (!live) {
    const match = u.org === 'idcube' ? (u.isMaster ? () => true : q => q.salesEmail === u.email) : siOnly ? q => q.ownerEmail === u.email : q => q.org === 'si'
    r = Object.values(ls.get('quotes', {})).filter(match)
  } else {
    const col = collection(fs, 'quotes')
    const qy = u.org === 'idcube' ? (u.isMaster ? col : query(col, where('salesEmail', '==', u.email))) : siOnly ? query(col, where('ownerEmail', '==', u.email)) : query(col, where('org', '==', 'si'))
    r = (await getDocs(qy)).docs.map(d => d.data())
  }
  return r.sort((a, b) => b.updatedAt - a.updatedAt)
}
export async function deleteQuote(id) {
  if (!live) { const all = ls.get('quotes', {}); delete all[id]; return ls.set('quotes', all) }
  await deleteDoc(doc(fs, 'quotes', id))
}

// registered users (created on first sign-in)
export async function getUser(email) {
  email = email.toLowerCase()
  if (!live) return ls.get('users', {})[email] || null
  const s = await getDoc(doc(fs, 'users', email))
  return s.exists() ? s.data() : null
}
export async function saveUser(u) {
  if (!live) { const all = ls.get('users', {}); all[u.email] = u; return ls.set('users', all) }
  await setDoc(doc(fs, 'users', u.email), u)
}
export async function listUsers(viewer) {
  let r
  if (!live) r = Object.values(ls.get('users', {})).filter(u => viewer.org === 'idcube' || u.org === 'si')
  else {
    const col = collection(fs, 'users')
    r = (await getDocs(viewer.org === 'idcube' ? col : query(col, where('org', '==', 'si')))).docs.map(d => d.data())
  }
  return r.sort((a, b) => b.firstLogin - a.firstLogin)
}
export async function removeUser(email) {
  if (!live) { const all = ls.get('users', {}); delete all[email]; return ls.set('users', all) }
  await deleteDoc(doc(fs, 'users', email))
}

// invitations: a sales person grants an SI access (org 'si'); the master can also add extra IDCUBE users (org 'idcube')
export async function getInvite(email) {
  email = email.toLowerCase()
  if (!live) return ls.get('invites', {})[email] || null
  const s = await getDoc(doc(fs, 'invites', email))
  return s.exists() ? s.data() : null
}
export async function addInvite(inv) {
  const v = { status: 'active', ...inv, email: inv.email.toLowerCase(), createdAt: inv.createdAt || Date.now() }
  if (!live) { const all = ls.get('invites', {}); all[v.email] = v; ls.set('invites', all); return v }
  await setDoc(doc(fs, 'invites', v.email), JSON.parse(JSON.stringify(v)))
  return v
}
// Grant / revoke keeps the record (status 'active' | 'revoked') so a revoked person stays revoked.
export const setInviteStatus = async (email, status) => addInvite({ ...(await getInvite(email)), status, statusAt: Date.now() })
export async function listInvites(u) {
  let r
  if (!live) r = Object.values(ls.get('invites', {})).filter(i => u.isMaster || i.salesEmail === u.email || i.invitedBy === u.email)
  else {
    const col = collection(fs, 'invites')
    if (u.isMaster) r = (await getDocs(col)).docs.map(d => d.data())
    else {
      const [a, b] = await Promise.all([getDocs(query(col, where('salesEmail', '==', u.email))), getDocs(query(col, where('invitedBy', '==', u.email)))])
      const m = {}; [...a.docs, ...b.docs].forEach(d => { m[d.id] = d.data() }); r = Object.values(m)
    }
  }
  return r.sort((a, b) => b.createdAt - a.createdAt)
}
export async function removeInvite(email) {
  email = email.toLowerCase()
  if (!live) { const all = ls.get('invites', {}); delete all[email]; return ls.set('invites', all) }
  await deleteDoc(doc(fs, 'invites', email))
}
