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
    const hi = rows.findIndex(r => r.map(c => String(c).toLowerCase()).includes('heading'))
    if (hi < 0) return toast('Could not find the header row (Sr No, Type, Heading, Sub-Heading, Name, Price, Description, Code)')
    const items = rows.slice(hi + 1).filter(r => r[4]).map((r, i) => ({
      id: 'i' + (i + 1), type: fix(r[1]), group: fix(r[2]), sub: fix(r[3]), name: fix(r[4]), price: Number(r[5]) || 0, description: na(r[6]), code: na(r[7]),
    }))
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
            <div><h3>Item catalogue &amp; prices</h3><p className="muted" style={{ margin: '4px 0 0' }}>{cat.items.length} items. Import your Excel/CSV or edit prices below.</p></div>
            <div className="row">
              <label className="btn ghost sm">Import Excel/CSV<input type="file" accept=".xlsx,.xls,.csv" hidden onChange={importFile} /></label>
              <button className="btn ghost sm" onClick={() => { if (confirm('Reset to the built-in list?')) { setCat(defaultCatalogue()); saveCatalogue(defaultCatalogue()) } }}>Reset</button>
              <button className="btn go sm" onClick={persist}>Save changes</button>
            </div>
          </div>
          <div style={{ overflowX: 'auto', marginTop: 16 }}>
            <table className="tbl">
              <thead><tr><th>Type</th><th>Heading</th><th>Name</th><th>Code</th><th>Description</th><th className="r">Price</th></tr></thead>
              <tbody>
                {cat.items.map(i => (
                  <tr key={i.id}>
                    <td>{i.type}</td><td>{i.group}{i.sub !== i.group ? ' / ' + i.sub : ''}</td><td>{i.name}</td><td>{i.code}</td>
                    <td><input style={{ width: 240, padding: 6, border: '1px solid var(--line)', borderRadius: 8 }} value={i.description} onChange={e => upd(i.id, { description: e.target.value })} /></td>
                    <td className="r"><input type="number" style={{ width: 100, padding: 6, border: '1px solid var(--line)', borderRadius: 8, textAlign: 'right' }} value={i.price} onChange={e => upd(i.id, { price: +e.target.value })} title={inr(i.price)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3 style={{ margin: '24px 0 8px' }}>Default terms &amp; conditions</h3>
          <textarea style={{ width: '100%', minHeight: 160, padding: 12, borderRadius: 10, border: '1.5px solid var(--line)' }} value={cat.terms.join('\n')} onChange={e => setCat({ ...cat, terms: e.target.value.split('\n').filter(Boolean) })} />
          <p className="muted" style={{ fontSize: 13 }}>One term per line. Applies to new proposals.</p>
        </div>
      )}
      {node}
    </Page>
  )
}
