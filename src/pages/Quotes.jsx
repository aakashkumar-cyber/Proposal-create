import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { fireConfetti } from '../components/fx'
import { motion } from 'framer-motion'
import Revenue from '../components/Revenue'
import { DocActions, DocTabs, Page, useToast } from '../components/ui'
import { useAuth } from '../lib/auth'
import { deleteQuote, getQuote, listQuotes } from '../lib/db'
import { inr, shareUrl, totals } from '../lib/core'
import { live } from '../lib/firebase'
import { track } from '../lib/track'

export function QuoteList() {
  const { user } = useAuth()
  const [list, setList] = useState(null)
  useEffect(() => { listQuotes(user).then(setList) }, [user])
  return (
    <Page>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 20 }}>
        <h1>{user.isMaster ? `All ${user.org === 'idcube' ? 'IDCUBE' : 'SI'} proposals` : 'My proposals'}</h1>
        <Link className="btn go" to="/">+ New proposal</Link>
      </div>
      {list === null && <p className="muted">Loading...</p>}
      {list?.length === 0 && <div className="card empty"><div style={{ fontSize: 48 }}>{'📄'}</div>{user.org === 'si' && !user.isMaster ? 'No proposals yet. Proposals you create are also visible to your IDCUBE sales contact (' + user.salesEmail + ').' : 'No proposals yet. Create your first one!'}</div>}
      {list?.map((q, i) => (
        <motion.div key={q.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
          <Link className="qcard" to={'/quote/' + q.id}>
            <div style={{ fontSize: 28 }}>{q.mode === 'multi' ? '🏢' : '🏠'}</div>
            <div>
              <b>{q.party}</b> <span className="chip">{q.mode === 'multi' ? 'Multi-facility' : 'Single'}</span>
              <div className="muted" style={{ fontSize: 13 }}>{q.ref} {'·'} {q.project || 'No project name'} {'·'} {new Date(q.updatedAt).toLocaleDateString('en-IN')} {user.isMaster && '· ' + q.ownerName}</div>
            </div>
            <div className="tot">{inr(totals(q).total)}</div>
          </Link>
        </motion.div>
      ))}
    </Page>
  )
}

export function QuoteView() {
  const { id } = useParams()
  const { user } = useAuth()
  const nav = useNavigate()
  const [q, setQ] = useState(undefined)
  const [toast, node] = useToast()
  const [type, setType] = useState('proposal')
  const { state } = useLocation()
  useEffect(() => { getQuote(id).then(setQ) }, [id])
  useEffect(() => { if (state?.fresh) { setTimeout(() => fireConfetti(), 350); toast('Your documents are ready 🎉') } }, [])  // eslint-disable-line
  if (q === undefined) return <Page><p className="muted">Loading...</p></Page>
  if (!q) return <Page><div className="card empty">Proposal not found.</div></Page>
  const link = shareUrl(q, live)
  return (
    <Page>
      <div className="row noprint" style={{ justifyContent: 'space-between', marginBottom: 18 }}>
        <div><h1>{q.party}</h1><div className="muted">{q.ref} {'·'} {q.project}</div></div>
        <div className="row topactions">
          <DocActions q={q} type={type} link={link} toast={toast} />
          <Link className="btn ghost sm" to={'/build/' + q.id}>{'✎'} Edit items</Link>
          <button className="btn danger sm" onClick={async () => { if (confirm('Delete this proposal?')) { await deleteQuote(q.id); track('deleted', user, { ref: q.ref, party: q.party }); nav('/quotes') } }}>Delete</button>
        </div>
      </div>
      <Revenue q={q} />
      <DocTabs q={q} type={type} setType={setType} link={link} toast={toast} />
      {node}
    </Page>
  )
}
