import { useEffect, useState } from 'react'
import { read, utils } from 'xlsx'
import { Page, useToast } from '../components/ui'
import { useAuth } from '../lib/auth'
import { getCatalogue, listUsers, removeUser, saveCatalogue } from '../lib/db'
import { defaultCatalogue, inr } from '../lib/core'

const fix = s => String(s ?? '').trim().replace(/Ensclosure/g, 'Enclosure').replace(/Enlosure/g, 'Enclosure')
const na = s => (String(s ?? '').trim().toUpperCase() === 'NA' ? '' : String(s ?? '').trim())

export default function Admin() {
  const { user } = useAuth()
  const [toast, node] = useToast()
  const [cat, setCat] = useState(null)
  const [people, setPeople] = useState([])
  const loadPeople = () => listUsers(user).then(setPeople)
  useEffect(() => { getCatalogue().then(setCat); loadPeople() }, [])  // eslint-disable-line
  const isIdc = user.org === 'idcube'

  async function importFile(e) {
    const f = e.target.files[0]
    if (!f) return
    const wb = read(await f.arrayBuffer())
    const rows = utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' })
    const norm = c => String(c).trim().toLowerCase()
    const hi = rows.findIndex(r => r.map(norm).includes('heading') && r.map(norm).some(c => c === 'item code' || c === 'name' || c === 'item name'))
    if (hi < 0) return toast('Could not find the header row (Sr No, Heading, Sub-Heading, Item Name, Item Code, Price, Description, Discount)')
    const H = rows[hi].map(norm)
    const c = (...names) => { for (const n of names) { const k = H.indexOf(n); if (k >= 0) return k } return -1 }
    // new layout: Heading = Hardware/Software, Sub-Heading = group, Item Name = family, Item Code = model.  Old layout has a Type column.
    const oldLayout = H.includes('type')
    const col = oldLayout
      ? { type: c('type'), group: c('heading'), sub: c('sub-heading'), name: c('name', 'item name') }
      : { type: c('heading'), group: c('sub-heading'), sub: c('item name'), name: c('item code') }
    const uo = c('uom', 'unit', 'unit of measure'), pr = c('price'), ds = c('description'), dc = c('discount', 'discount %', 'disc', 'disc %')
    const items = []
    const seen = {}
    rows.slice(hi + 1).filter(r => r[col.name]).forEach(r => {
      const name = fix(r[col.name])
      let id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item'
      seen[id] = (seen[id] || 0) + 1
      if (seen[id] > 1) id += '-' + seen[id]
      items.push({ id, type: fix(r[col.type]), group: fix(r[col.group]), sub: fix(r[col.sub]) || fix(r[col.group]), name, uom: uo >= 0 ? String(r[uo]).trim() : '', price: Number(r[pr]) || 0,
        discount: dc >= 0 ? Math.min(100, Math.max(0, Number(String(r[dc]).replace('%', '')) || 0)) : 0, description: ds >= 0 ? na(r[ds]) : '' })
    })
    const next = { ...cat, items }
    await saveCatalogue(next); setCat(next); toast(`Imported ${items.length} items`)
    e.target.value = ''
  }
  const upd = (id, patch) => setCat({ ...cat, items: cat.items.map(i => (i.id === id ? { ...i, ...patch } : i)) })
  const persist = async () => { await saveCatalogue(cat); toast('Catalogue saved') }

  return (
    <Page>
      <h1 style={{ marginBottom: 20 }}>Admin</h1>
      <div className="card" style={{ marginBottom: 24 }}>
        <h3>Registered users</h3>
        <p className="muted">Created automatically at first sign-in (also logged to your Google Sheet). External users are linked to the IDCUBE sales person they named.</p>
        <div style={{ overflowX: 'auto' }}><table className="tbl">
          <thead><tr><th>Email</th><th>Name</th><th>Type</th><th>Sales contact</th><th>First login</th><th /></tr></thead>
          <tbody>
            {people.map(p => <tr key={p.email}><td>{p.email}</td><td>{p.name}</td><td>{p.org === 'idcube' ? 'IDCUBE' : 'External'}</td><td>{p.org === 'si' ? p.salesEmail : '-'}</td><td>{new Date(p.firstLogin).toLocaleDateString('en-IN')}</td><td className="r"><button className="btn danger sm" onClick={async () => { await removeUser(p.email); loadPeople() }}>Remove</button></td></tr>)}
            {!people.length && <tr><td className="muted" colSpan={6}>No users have signed in yet.</td></tr>}
          </tbody>
        </table></div>
      </div>

      {isIdc && cat && (
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div><h3>Item catalogue &amp; prices</h3><p className="muted" style={{ margin: '4px 0 0' }}>{cat.items.length} items ({cat.items.filter(i => i.hidden).length} hidden). Import your Excel/CSV or edit below. Hidden items are not offered when building a proposal. Click Save changes to apply.</p></div>
            <div className="row">
              <label className="btn ghost sm">Import Excel/CSV<input type="file" accept=".xlsx,.xls,.csv" hidden onChange={importFile} /></label>
              <button className="btn ghost sm" onClick={() => { if (confirm('Reset to the built-in list?')) { setCat(defaultCatalogue()); saveCatalogue(defaultCatalogue()) } }}>Reset</button>
              <button className="btn go sm" onClick={persist}>Save changes</button>
            </div>
          </div>
          <div style={{ overflowX: 'auto', marginTop: 16 }}>
            <table className="tbl">
              <thead><tr><th>Type</th><th>Heading</th><th>Name</th><th>Description</th><th>UoM</th><th className="r">Price</th><th className="r">Discount %</th><th className="c">Visible</th></tr></thead>
              <tbody>
                {cat.items.map(i => (
                  <tr key={i.id} style={i.hidden ? { opacity: .5 } : undefined}>
                    <td>{i.type}</td><td>{i.group}{i.sub !== i.group ? ' / ' + i.sub : ''}</td><td>{i.name}</td>
                    <td><input style={{ width: 240, padding: 6, border: '1px solid var(--line)', borderRadius: 8 }} value={i.description} onChange={e => upd(i.id, { description: e.target.value })} /></td>
                    <td><input style={{ width: 150, padding: 6, border: '1px solid var(--line)', borderRadius: 8 }} value={i.uom || ''} onChange={e => upd(i.id, { uom: e.target.value })} /></td>
                    <td className="r"><input type="number" style={{ width: 100, padding: 6, border: '1px solid var(--line)', borderRadius: 8, textAlign: 'right' }} value={i.price} onChange={e => upd(i.id, { price: +e.target.value })} title={inr(i.price)} /></td>
                    <td className="r"><input type="number" min="0" max="100" step="0.5" style={{ width: 80, padding: 6, border: '1px solid var(--line)', borderRadius: 8, textAlign: 'right' }} value={i.discount || 0} onChange={e => upd(i.id, { discount: Math.min(100, Math.max(0, +e.target.value)) })} /></td>
                    <td className="c"><button className={'btn sm ' + (i.hidden ? 'ghost' : 'go')} style={{ minWidth: 84 }} onClick={() => upd(i.id, { hidden: !i.hidden })}>{i.hidden ? 'Hidden' : 'Visible'}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3 style={{ margin: '24px 0 4px' }}>Dynamic QR &amp; BLE credentials</h3>
          <p className="muted" style={{ margin: '0 0 10px', fontSize: 13 }}>Shown with the subscription. The billing models below are offered once a credential is selected.</p>
          <div style={{ overflowX: 'auto' }}><table className="tbl">
            <thead><tr><th>Credential</th><th className="r">Price</th></tr></thead>
            <tbody>{(cat.credentials || []).map(i => (
              <tr key={i.id}><td>{i.name}</td><td className="r"><input type="number" style={{ width: 100, padding: 6, border: '1px solid var(--line)', borderRadius: 8, textAlign: 'right' }} value={i.price} onChange={e => setCat({ ...cat, credentials: cat.credentials.map(x => (x.id === i.id ? { ...x, price: +e.target.value } : x)) })} /></td></tr>))}</tbody>
          </table></div>
          <h3 style={{ margin: '24px 0 4px' }}>Dynamic QR &amp; BLE subscription prices</h3>
          <p className="muted" style={{ margin: '0 0 10px', fontSize: 13 }}>Sales people choose one of these per facility. Click Save changes to apply.</p>
          <div style={{ overflowX: 'auto' }}><table className="tbl">
            <thead><tr><th>Model</th><th>Billed</th><th className="r">Price</th><th className="r">Discount %</th></tr></thead>
            <tbody>{(cat.subscriptions || []).map(i => (
              <tr key={i.id}><td>{i.short}</td><td>per {i.unit}, {i.period}</td>
                <td className="r"><input type="number" style={{ width: 100, padding: 6, border: '1px solid var(--line)', borderRadius: 8, textAlign: 'right' }} value={i.price} onChange={e => setCat({ ...cat, subscriptions: cat.subscriptions.map(x => (x.id === i.id ? { ...x, price: +e.target.value } : x)) })} /></td>
                <td className="r"><input type="number" min="0" max="100" style={{ width: 80, padding: 6, border: '1px solid var(--line)', borderRadius: 8, textAlign: 'right' }} value={i.discount || 0} onChange={e => setCat({ ...cat, subscriptions: cat.subscriptions.map(x => (x.id === i.id ? { ...x, discount: Math.min(100, Math.max(0, +e.target.value)) } : x)) })} /></td></tr>))}</tbody>
          </table></div>
          <h3 style={{ margin: '24px 0 8px' }}>Default terms &amp; conditions</h3>
          <textarea style={{ width: '100%', minHeight: 160, padding: 12, borderRadius: 10, border: '1.5px solid var(--line)' }} value={cat.terms.join('\n')} onChange={e => setCat({ ...cat, terms: e.target.value.split('\n').filter(Boolean) })} />
          <p className="muted" style={{ fontSize: 13 }}>One term per line. Applies to new proposals.</p>
        </div>
      )}
      {node}
    </Page>
  )
}
