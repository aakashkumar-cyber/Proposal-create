import { useEffect, useState } from 'react'
import { Page, useToast } from '../components/ui'
import { useAuth } from '../lib/auth'
import { addInvite, listInvites, removeInvite } from '../lib/db'
import { masters } from '../lib/firebase'
import team from '../data/team.json'

const siteLink = () => location.origin + location.pathname

// Sales people invite System Integrators here. An invited SI can sign in and create BOMs, quotations and proposals.
export default function Team() {
  const { user } = useAuth()
  const [toast, node] = useToast()
  const [list, setList] = useState(null)
  const [f, setF] = useState({ name: '', email: '', org: 'si' })
  const load = () => listInvites(user).then(setList)
  useEffect(() => { load() }, [])  // eslint-disable-line

  async function invite(e) {
    e.preventDefault()
    const email = f.email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(email)) return toast('Enter a valid email address')
    if (team.some(t => t.email === email) || masters.idcube.includes(email)) return toast('That person is already on the IDCUBE team')
    await addInvite({ email, name: f.name.trim(), org: f.org, salesEmail: user.email, invitedBy: user.email, invitedByName: user.name })
    setF({ name: '', email: '', org: 'si' }); load(); toast('Access granted to ' + email)
    const who = f.name.trim() || 'there'
    location.href = `mailto:${email}?subject=${encodeURIComponent('Access to the IDCUBE Proposal Builder')}&body=${encodeURIComponent(`Hi ${who},\n\nI have given you access to the IDCUBE Cloud Access Control Proposal Builder. Open ${siteLink()} and sign in with this email (${email}) to create your own BOM, Quotation and Proposal.\n\nRegards,\n${user.name}`)}`
  }
  const mailAgain = i => { location.href = `mailto:${i.email}?subject=${encodeURIComponent('Access to the IDCUBE Proposal Builder')}&body=${encodeURIComponent(`Hi ${i.name || 'there'},\n\nOpen ${siteLink()} and sign in with ${i.email} to create your BOM, Quotation and Proposal.\n\nRegards,\n${user.name}`)}` }

  return (
    <Page>
      <h1 style={{ marginBottom: 6 }}>{user.isMaster ? 'Team & SI access' : 'My System Integrators'}</h1>
      <p className="muted" style={{ marginTop: 0 }}>Give a System Integrator access to this app. They sign in with the email you enter, can create their own BOM, Quotation and Proposal, and every proposal they create is also visible to you.</p>

      <form className="card" onSubmit={invite} style={{ marginBottom: 24 }}>
        <h3>Grant access</h3>
        <div className="grid2" style={{ marginTop: 10 }}>
          <label className="field"><span>Name / company</span><input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="e.g. Acme Security Solutions" /></label>
          <label className="field"><span>Email *</span><input type="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} placeholder="name@company.com" /></label>
        </div>
        {user.isMaster && (
          <label className="field"><span>Access type</span>
            <select value={f.org} onChange={e => setF({ ...f, org: e.target.value })}>
              <option value="si">System Integrator (proposals visible to me)</option>
              <option value="idcube">IDCUBE team member (not on the list)</option>
            </select>
          </label>
        )}
        <button className="btn go" disabled={!f.email.includes('@')}>Grant access &amp; send email {'→'}</button>
      </form>

      <div className="card" style={{ marginBottom: 24 }}>
        <h3>{user.isMaster ? 'Invited people' : 'Your System Integrators'}</h3>
        <div style={{ overflowX: 'auto' }}><table className="tbl">
          <thead><tr><th>Name</th><th>Email</th><th>Type</th>{user.isMaster && <th>Invited by</th>}<th /></tr></thead>
          <tbody>
            {(list || []).map(i => (
              <tr key={i.email}>
                <td>{i.name || '-'}</td><td>{i.email}</td><td>{i.org === 'idcube' ? 'IDCUBE' : 'SI'}</td>{user.isMaster && <td>{i.invitedBy}</td>}
                <td className="r"><button className="btn ghost sm" onClick={() => mailAgain(i)}>Email link</button>{' '}<button className="btn danger sm" onClick={async () => { if (confirm('Remove access for ' + i.email + '?')) { await removeInvite(i.email); load() } }}>Remove</button></td>
              </tr>
            ))}
            {list && !list.length && <tr><td className="muted" colSpan={5}>No one invited yet.</td></tr>}
            {!list && <tr><td className="muted" colSpan={5}>Loading...</td></tr>}
          </tbody>
        </table></div>
      </div>

      {user.isMaster && (
        <div className="card">
          <h3>IDCUBE team ({team.length})</h3>
          <p className="muted" style={{ marginTop: 4 }}>These people can sign in with their IDCUBE email. Each sees only their own proposals, and the proposals of SIs they invite.</p>
          <div style={{ overflowX: 'auto' }}><table className="tbl">
            <thead><tr><th>Name</th><th>Email</th><th>Job title</th><th>Department</th></tr></thead>
            <tbody>{team.map(t => <tr key={t.email}><td>{t.name}</td><td>{t.email}</td><td>{t.title}</td><td>{t.dept}</td></tr>)}</tbody>
          </table></div>
        </div>
      )}
      {node}
    </Page>
  )
}
