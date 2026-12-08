import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore'
import { fs, live } from './firebase'
import { CATALOGUE_VERSION, TERMS_VERSION, defaultCatalogue, ls } from './core'

// A stored catalogue from an older structure is replaced by the built-in list (terms/GST are kept).
const current = c => {
  if (c && c.version === CATALOGUE_VERSION) return c.termsVersion === TERMS_VERSION ? c : { ...c, terms: defaultCatalogue().terms, termsVersion: TERMS_VERSION }
  const d = defaultCatalogue()
  return c ? { ...d, terms: d.terms, gst: c.gst ?? d.gst } : d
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
  if (u.org === 'si' && !u.isMaster) return []
  let r
  if (!live) {
    const match = u.org === 'idcube' ? (u.isMaster ? () => true : q => q.salesEmail === u.email) : q => q.org === 'si'
    r = Object.values(ls.get('quotes', {})).filter(match)
  } else {
    const col = collection(fs, 'quotes')
    const qy = u.org === 'idcube' ? (u.isMaster ? col : query(col, where('salesEmail', '==', u.email))) : query(col, where('org', '==', 'si'))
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
