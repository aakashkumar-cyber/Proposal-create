import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore'
import { fs, live } from './firebase'
import { defaultCatalogue, ls } from './core'

export async function getCatalogue() {
  if (!live) return ls.get('catalogue', null) || defaultCatalogue()
  const s = await getDoc(doc(fs, 'config', 'catalogue'))
  return s.exists() ? s.data() : defaultCatalogue()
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
export async function listQuotes(user) {
  let r
  if (!live) r = Object.values(ls.get('quotes', {})).filter(q => (user.isMaster ? q.org === user.org : q.ownerUid === user.uid))
  else {
    const col = collection(fs, 'quotes')
    const snap = await getDocs(user.isMaster ? query(col, where('org', '==', user.org)) : query(col, where('ownerUid', '==', user.uid)))
    r = snap.docs.map(d => d.data())
  }
  return r.sort((a, b) => b.updatedAt - a.updatedAt)
}
export async function deleteQuote(id) {
  if (!live) { const all = ls.get('quotes', {}); delete all[id]; return ls.set('quotes', all) }
  await deleteDoc(doc(fs, 'quotes', id))
}

// access list: which emails may use the app, and for which organisation
export async function getAccess(email) {
  email = email.toLowerCase()
  if (!live) return ls.get('access', {})[email] || null
  const s = await getDoc(doc(fs, 'access', email))
  return s.exists() ? s.data() : null
}
export async function listAccess(org) {
  if (!live) return Object.entries(ls.get('access', {})).map(([email, v]) => ({ email, ...v })).filter(a => a.org === org)
  const s = await getDocs(query(collection(fs, 'access'), where('org', '==', org)))
  return s.docs.map(d => ({ email: d.id, ...d.data() }))
}
export async function addAccess(email, data) {
  email = email.toLowerCase().trim()
  if (!live) { const a = ls.get('access', {}); a[email] = data; return ls.set('access', a) }
  await setDoc(doc(fs, 'access', email), data)
}
export async function removeAccess(email) {
  if (!live) { const a = ls.get('access', {}); delete a[email]; return ls.set('access', a) }
  await deleteDoc(doc(fs, 'access', email))
}
