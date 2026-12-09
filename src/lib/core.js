import defaultItems from '../data/catalogue.json'

export const TERMS_VERSION = 2
export const DEFAULT_TERMS = [
  "PRICES AND TAXES: All prices are in Indian Rupees (INR) and exclusive of GST, which is charged at the rate applicable on the invoice date.",
  "This proposal is valid for 30 days from the date of issue. Prices cover only the items and quantities listed; any change in scope, quantity or specification may change the price.",
  "Freight, insurance and any local levies are extra unless stated otherwise.",
  "PAYMENT: Payment terms are as stated in the purchase order or agreed in writing. Unless otherwise agreed, hardware is payable in advance and software subscriptions are invoiced annually in advance.",
  "Overdue amounts attract interest at 18% per annum from the due date until payment. IDCUBE may withhold dispatch, service or access until dues are cleared. Payment may not be withheld or set off against any other claim.",
  "ORDER AND DELIVERY OF GOODS: An order is confirmed only on receipt of a written purchase order and the agreed payment. Delivery timelines are confirmed at order confirmation and are estimates, not guarantees.",
  "Goods are delivered to the address in the purchase order. Risk passes to the buyer on handover to the carrier; title passes only on full payment. The buyer must inspect goods on receipt and report shortage or transit damage within 3 working days.",
  "Partial deliveries are permitted and may be invoiced separately. Delivered goods are not returnable except for a manufacturing defect.",
  "SERVICES: Installation, cabling, civil work, power and internet connectivity are not included unless listed in this proposal. The buyer must provide site access, stable power and a working internet connection before installation.",
  "Delays or repeat visits caused by an unready site are chargeable. Commissioning is complete when the system works as described in this proposal and the buyer signs the handover note, or on deemed acceptance 7 days after commissioning.",
  "WARRANTY AND AFTER-DELIVERY SUPPORT: Hardware carries IDCUBE's standard warranty against manufacturing defects, as communicated at order confirmation. Misuse, physical damage, water, fire, lightning, power surges, tampering and repair by unauthorised persons are excluded.",
  "Support for software and cloud services is provided during the paid subscription period. Support hours and response times will be communicated at onboarding. After warranty or subscription ends, support and spares are chargeable under an annual maintenance contract on request.",
  "CLOUD SOFTWARE: Software is licensed on a subscription basis for the users, devices and sites listed, and is non-transferable. Subscription fees paid are non-refundable.",
  "Subscriptions renew at the then-current price unless either party gives 30 days' written notice before the renewal date. IDCUBE may suspend access if the subscription lapses. Scheduled maintenance and third-party internet or network failures are excluded from service availability.",
  "DATA AND PRIVACY: The buyer owns the data it stores in the system and is responsible for lawful use, including obtaining consent from persons whose personal or biometric data is collected. IDCUBE processes personal data only to deliver the service, applies reasonable security measures, and complies with applicable Indian law including the Digital Personal Data Protection Act, 2023.",
  "On termination, data is available for export for 30 days and is then deleted unless the law requires otherwise.",
  "LIABILITY: IDCUBE's total liability under any order is limited to the amount paid for the item giving rise to the claim. IDCUBE is not liable for indirect or consequential loss, including loss of profit, data or business. Access control is a security aid and IDCUBE does not guarantee prevention of theft, intrusion or loss.",
  "CANCELLATION: Confirmed orders cannot be cancelled except with 30 days' written notice and IDCUBE's written consent, and customised items cannot be cancelled or returned.",
  "FORCE MAJEURE: IDCUBE is not liable for delay or failure caused by events beyond its reasonable control, including natural disasters, fire, pandemic, war, strikes, government action, power or network failure and supply shortages.",
  "CONFIDENTIALITY AND IP: Each party shall keep the other's pricing, technical and business information confidential. All software, designs, trademarks and documents remain the property of IDCUBE.",
  "GOVERNING LAW: These terms are governed by Indian law. Disputes shall first be resolved by discussion, failing which they are subject to the exclusive jurisdiction of the courts in Uttar Pradesh.",
  "GENERAL: This proposal and the accepted purchase order form the entire agreement. Changes must be in writing and agreed by both parties. Placing a purchase order means the buyer accepts these terms; conflicting terms in the buyer's order bind IDCUBE only if accepted in writing.",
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
export const CATALOGUE_VERSION = 3
// Dynamic QR & BLE credential subscription: the sales person picks ONE of these per facility
export const SUB_GROUP = 'Subscription'
export const defaultSubscriptions = () => [
  { id: 'sub-user', type: 'Software', group: SUB_GROUP, sub: SUB_GROUP, name: 'Dynamic QR & BLE credential - subscription per user (per year)', short: 'Per user', uom: 'Per user per annum', unit: 'user', period: 'per year', price: 100, discount: 0, description: 'Billed on the number of users enrolled for Dynamic QR / BLE credentials. Renews yearly.' },
  { id: 'sub-credential', type: 'Software', group: SUB_GROUP, sub: SUB_GROUP, name: 'Dynamic QR & BLE credential - per mobile credential (lifetime, one time)', short: 'Per mobile credential', uom: 'Per credential (lifetime)', unit: 'mobile credential', period: 'lifetime, one time', price: 150, discount: 0, description: 'One-time charge for each mobile credential issued. Valid for the lifetime of the credential.' },
  { id: 'sub-reader', type: 'Software', group: SUB_GROUP, sub: SUB_GROUP, name: 'Dynamic QR & BLE credential - reader based (per reader, per year)', short: 'Per reader', uom: 'Per reader per annum', unit: 'reader', period: 'per year', price: 1000, discount: 0, description: 'Billed per reader, regardless of the number of users. Renews yearly.' },
]
// The credentials themselves; the billing model above is offered only once one of them is selected
export const CRED_GROUP = 'Credential'
export const defaultCredentials = () => [
  { id: 'cred-qr', type: 'Software', group: CRED_GROUP, sub: CRED_GROUP, name: 'Dynamic QR credential', uom: 'Per user', price: 0, discount: 0, description: 'Time-based dynamic QR code on the user phone, read at the reader.' },
  { id: 'cred-ble', type: 'Software', group: CRED_GROUP, sub: CRED_GROUP, name: 'Bluetooth (BLE) credential', uom: 'Per user', price: 0, discount: 0, description: 'Mobile credential that opens doors over Bluetooth Low Energy.' },
]
export const defaultCatalogue = () => ({ version: CATALOGUE_VERSION, termsVersion: TERMS_VERSION, items: defaultItems, credentials: defaultCredentials(), subscriptions: defaultSubscriptions(), terms: DEFAULT_TERMS, gst: 18 })

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export const inr = (n, pdf = false) =>
  (pdf ? 'Rs. ' : '₹') + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 0 })

export const newFacility = (name = '') => ({ id: uid(), name, lines: [] })

export const lineFromItem = (it, qty = 1) => ({
  id: it.id, name: it.name, type: it.type, group: it.group, sub: it.sub, uom: it.uom || '', price: it.price, discount: it.discount || 0, qty,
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
  proposal: { label: 'Proposal', prices: true, terms: true },
}

export const SITE_URL = 'https://www.idcubesystems.com/in/en/'
