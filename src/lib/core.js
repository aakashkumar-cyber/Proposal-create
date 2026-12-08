import defaultItems from '../data/catalogue.json'

export const DEFAULT_TERMS = [
  'Prices are in Indian Rupees (INR) and exclusive of GST unless stated otherwise.',
  'This quotation is valid for 30 days from the date of issue.',
  'Payment terms: 100% advance along with the purchase order, unless otherwise agreed in writing.',
  'Delivery: 2-4 weeks from receipt of a clear purchase order and payment.',
  'Cloud software subscriptions are billed as per the plan selected and renew annually.',
  'Hardware carries a 12-month warranty against manufacturing defects. Misuse and physical damage are excluded.',
  'Installation, cabling, locks and civil works are not included unless listed above.',
  'Any change in scope, quantity or specification may change the prices quoted.',
]

// Groups that make a complete cloud access-control solution
export const CORE_GROUPS = ['Controller', 'Reader', 'Enclosure']

const K = 'idc_'
export const ls = {
  get(k, d) { try { const v = localStorage.getItem(K + k); return v ? JSON.parse(v) : d } catch { return d } },
  set(k, v) { try { localStorage.setItem(K + k, JSON.stringify(v)) } catch { /* ignore */ } },
  del(k) { try { localStorage.removeItem(K + k) } catch { /* ignore */ } },
}

// bump when the item structure changes: older stored catalogues are then replaced by the built-in list
export const CATALOGUE_VERSION = 2
export const defaultCatalogue = () => ({ version: CATALOGUE_VERSION, items: defaultItems, terms: DEFAULT_TERMS, gst: 18 })

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export const inr = (n, pdf = false) =>
  (pdf ? 'Rs. ' : '₹') + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 0 })

export const newFacility = (name = '') => ({ id: uid(), name, lines: [] })

export const lineFromItem = (it, qty = 1) => ({
  id: it.id, name: it.name, type: it.type, group: it.group, sub: it.sub, price: it.price, discount: it.discount || 0, qty,
})

// money maths for one line: list amount, item discount, net amount
export const lineGross = l => l.price * l.qty
export const lineNet = l => l.price * l.qty * (1 - (l.discount || 0) / 100)


export function totals(q) {
  const facs = q.facilities.map(f => ({
    ...f,
    gross: f.lines.reduce((s, l) => s + lineGross(l), 0),
    subtotal: f.lines.reduce((s, l) => s + lineNet(l), 0), // after item discounts
  }))
  const gross = facs.reduce((s, f) => s + f.gross, 0)
  const subtotal = facs.reduce((s, f) => s + f.subtotal, 0)
  const itemDiscount = gross - subtotal
  const discount = subtotal * ((q.discount || 0) / 100) // additional overall discount
  const taxable = subtotal - discount
  const gst = taxable * ((q.gst ?? 18) / 100)
  return { facs, gross, itemDiscount, subtotal, discount, taxable, gst, total: taxable + gst }
}

export function consolidated(q) {
  const m = new Map()
  q.facilities.forEach(f => f.lines.forEach(l => {
    const e = m.get(l.id) || { ...l, qty: 0 }
    e.qty += l.qty
    m.set(l.id, e)
  }))
  return [...m.values()]
}

// ---- share links (no backend needed: quote is packed into the URL) ----
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))
export const packQuote = q => b64(JSON.stringify(q))
export const unpackQuote = s => { try { return JSON.parse(unb64(s)) } catch { return null } }
export const shareUrl = (q, remote) =>
  `${location.origin}${location.pathname}#/s/${remote ? q.id : 'd.' + packQuote(q)}`

export const DOC_TYPES = {
  quotation: { label: 'Quotation', prices: true, terms: false },
  bom: { label: 'BOM', prices: false, terms: false },
  proposal: { label: 'Final Proposal', prices: true, terms: true },
}

export const SITE_URL = 'https://www.idcubesystems.com/in/en/'
