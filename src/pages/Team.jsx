import { useEffect, useState } from 'react'
import { Page, useToast } from '../components/ui'
import { useAuth } from '../lib/auth'
import { addInvite, listInvites, removeInvite, setInviteStatus } from '../lib/db'
import { masters } from '../lib/firebase'
import bundled from '../data/team.json'

const siteLink = () => location.origin + location.pathname
const mail = (to, name, from, extra = '') => {
  location.href = `mailto:${to}?subject=${encodeURIComponent('Access to the IDCUBE Proposal Builder')}&body=${encodeURIComponent(`Hi ${name || 'there'},\n\nI have given you access to the IDCUBE Cloud Access Control Proposal Builder. Open ${siteLink()} and sign in with this email (${to}) to create your BOM, Quotation and Proposal.${extra}\n\nRegards,\n${from}`)}`
}
const valid = e => /^\S+@\S+\.\S+$/.test(e)

export default function Team() {
  const { user } = useAuth()
  const [toast, node] = useToast()
  const [list, setList] = useState(null)
  const [m, setM] = useState({ name: '', email: '', title: '', dept: 'Sales' })      // IDCUBE team member (master only)
  const [s, setS] = useState({ name: '', email: '', sales: user.email })              // System Integrator
  const load = () => listInvites(user).then(setList)

  useEffect(() => {
    (async () => {
      // master: sync the original team list into the database once, so each person can be granted / revoked
      if (user.isMaster) {
        const have = new Set((await listInvites(user)).map(i => i.email))
        const missing = bundled.filter(t => !have.has(t.email))
        for (const t of missing) await addInvite({ ...t, org: 'idcube', status: 'active', salesEmail: t.email, invitedBy: user.email })
      }
      load()
    })()
  }, [])  // eslint-disable-line

  const team = (list || []).filter(i => i.org === 'idcube')
  const sis = (list || []).filter(i => i.org === 'si')
  const salesChoices = [...new Map([user.email, ...bundled.map(t => t.email), ...team.map(t => t.email)].map(e => [e, e])).keys()]
  const nameOf = e => bundled.find(t => t.email === e)?.name || team.find(t => t.email === e)?.name || ''

  async function addMember(e) {
    e.preventDefault()
    const email = m.email.trim().toLowerCase()
    if (!valid(email)) return toast('Enter a valid email address')
    if (!m.name.trim()) return toast('Enter the name')
    await addInvite({ email, name: m.name.trim(), title: m.title.trim(), dept: m.dept.trim(), org: 'idcube', status: 'active', salesEmail: email, invitedBy: user.email })
    setM({ name: '', email: '', title: '', dept: 'Sales' }); load(); toast('Access granted to ' + email)
    mail(email, m.name.trim(), user.name)
  }
  async function addSi(e) {
    e.preventDefault()
    const email = s.email.trim().toLowerCase()
    if (!valid(email)) return toast('Enter a valid email address')
    if (bundled.some(t => t.email === email) || masters.idcube.includes(email) || team.some(t => t.email === email)) return toast('That person is already on the IDCUBE team')
    await addInvite({ email, name: s.name.trim(), org: 'si', status: 'active', salesEmail: s.sales, invitedBy: user.email, invitedByName: user.name })
    setS({ name: '', email: '', sales: user.email }); load(); toast('Access granted to ' + email)
    mail(email, s.name.trim(), user.name)
  }
  const flip = async i => { await setInviteStatus(i.email, i.status === 'revoked' ? 'active' : 'revoked'); load(); toast(i.status === 'revoked' ? 'Access granted' : 'Access revoked') }
  const canEdit = i => user.isMaster || i.invitedBy === user.email
  const Status = ({ i }) => <span className="chip" style={i.status === 'revoked' ? { background: '#fde8e8', color: '#b3261e' } : { background: '#e3f6ec', color: '#12703f' }}>{i.status === 'revoked' ? 'Revoked' : 'Active'}</span>
  const Actions = ({ i }) => canEdit(i) ? (
    <td className="r" style={{ whiteSpace: 'nowrap' }}>
      {i.status !== 'revoked' && <button className="btn ghost sm" onClick={() => mail(i.email, i.name, user.name)}>Email link</button>}{' '}
      <button className={'btn sm ' + (i.status === 'revoked' ? 'go' : 'danger')} onClick={() => flip(i)}>{i.status === 'revoked' ? 'Grant' : 'Revoke'}</button>{' '}
      {user.isMaster && <button className="btn ghost sm" title="Delete the record" onClick={async () => { if (confirm('Delete ' + i.email + ' completely?')) { await removeInvite(i.email); load() } }}>{'✕'}</button>}
    </td>
  ) : <td />

  return (
    <Page>
      <h1 style={{ marginBottom: 6 }}>{user.isMaster ? 'Team & access' : 'My System Integrators'}</h1>
      <p className="muted" style={{ marginTop: 0 }}>Grant or revoke access to this app. A revoked person is signed out the next time they open it.</p>

      {user.isMaster && (
        <form className="card" onSubmit={addMember} style={{ marginBottom: 24 }}>
          <h3>Add an IDCUBE team member</h3>
          <div className="grid2" style={{ marginTop: 10 }}>
            <label className="field"><span>Full name *</span><input value={m.name} onChange={e => setM({ ...m, name: e.target.value })} /></label>
            <label className="field"><span>Email *</span><input type="email" value={m.email} onChange={e => setM({ ...m, email: e.target.value })} placeholder="name@idcubesystems.com" /></label>
            <label className="field"><span>Job title</span><input value={m.title} onChange={e => setM({ ...m, title: e.target.value })} /></label>
            <label className="field"><span>Department</span><input list="depts" value={m.dept} onChange={e => setM({ ...m, dept: e.target.value })} /></label>
          </div>
          <datalist id="depts"><option>Sales</option><option>Accounts</option><option>Management</option></datalist>
          <button className="btn go" disabled={!m.email.includes('@') || !m.name.trim()}>Grant access {'→'}</button>
        </form>
      )}

      <form className="card" onSubmit={addSi} style={{ marginBottom: 24 }}>
        <h3>Grant access to a System Integrator</h3>
        <p className="muted" style={{ margin: '2px 0 0', fontSize: 13 }}>They sign in with this email and create their own BOM, Quotation and Proposal.</p>
        <div className="grid2" style={{ marginTop: 10 }}>
          <label className="field"><span>Name / company</span><input value={s.name} onChange={e => setS({ ...s, name: e.target.value })} placeholder="e.g. Acme Security Solutions" /></label>
          <label className="field"><span>Email *</span><input type="email" value={s.email} onChange={e => setS({ ...s, email: e.target.value })} placeholder="name@company.com" /></label>
        </div>
        <label className="field"><span>IDCUBE sales person who receives their proposals</span>
          <select value={s.sales} onChange={e => setS({ ...s, sales: e.target.value })}>
            {salesChoices.map(e => <option key={e} value={e}>{nameOf(e) ? nameOf(e) + ' - ' + e : e}{e === user.email ? ' (me)' : ''}</option>)}
          </select>
        </label>
        <button className="btn go" disabled={!s.email.includes('@')}>Grant access &amp; send email {'→'}</button>
      </form>

      <div className="card" style={{ marginBottom: 24 }}>
        <h3>{user.isMaster ? 'System Integrators' : 'Your System Integrators'}</h3>
        <div style={{ overflowX: 'auto' }}><table className="tbl">
          <thead><tr><th>Name</th><th>Email</th><th>Sales person</th>{user.isMaster && <th>Invited by</th>}<th>Status</th><th /></tr></thead>
          <tbody>
            {sis.map(i => <tr key={i.email}><td>{i.name || '-'}</td><td>{i.email}</td><td>{nameOf(i.salesEmail) || i.salesEmail}</td>{user.isMaster && <td>{i.invitedBy}</td>}<td><Status i={i} /></td><Actions i={i} /></tr>)}
            {list && !sis.length && <tr><td className="muted" colSpan={6}>No System Integrators yet.</td></tr>}
            {!list && <tr><td className="muted" colSpan={6}>Loading...</td></tr>}
          </tbody>
        </table></div>
      </div>

      {user.isMaster && (
        <div className="card">
          <h3>IDCUBE team ({team.length})</h3>
          <p className="muted" style={{ marginTop: 4 }}>Each person sees only their own proposals and those of the SIs they are assigned. You see everything.</p>
          <div style={{ overflowX: 'auto' }}><table className="tbl">
            <thead><tr><th>Name</th><th>Email</th><th>Job title</th><th>Department</th><th>Status</th><th /></tr></thead>
            <tbody>{team.map(t => <tr key={t.email}><td>{t.name}</td><td>{t.email}</td><td>{t.title}</td><td>{t.dept}</td><td><Status i={t} /></td><Actions i={t} /></tr>)}
              {!list && <tr><td className="muted" colSpan={6}>Loading...</td></tr>}</tbody>
          </table></div>
        </div>
      )}
      {node}
    </Page>
  )
}
