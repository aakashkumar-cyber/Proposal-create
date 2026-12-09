import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { inr, lineNet } from '../lib/core'
import { useAuth } from '../lib/auth'

const merge = lines => Object.values(lines.reduce((m, l) => { (m[l.id] ||= { ...l, qty: 0, amt: 0 }); m[l.id].qty += l.qty; m[l.id].amt += lineNet(l); return m }, {}))
const sum = a => a.reduce((s, l) => s + l.amt, 0)
const Line = ({ l }) => <div className="revline"><span>{l.name} <em>x {l.qty}</em></span><b>{inr(l.amt)}</b></div>

function Row({ open, setOpen, k, label, total, children }) {
  return (
    <div className="revrow">
      <button className={'revhead ' + (open === k ? 'on' : '')} onClick={() => setOpen(open === k ? '' : k)} aria-expanded={open === k}>
        <span>{label}</span><b>{inr(total)}</b><i>{open === k ? '▴' : '▾'}</i>
      </button>
      <AnimatePresence>{open === k && <motion.div className="revbody" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }}>{children}</motion.div>}</AnimatePresence>
    </div>
  )
}

// IDCUBE-only split of a proposal into one-time Hardware and Recurring (software / subscription) amounts, before GST.
export default function Revenue({ q }) {
  const { user } = useAuth()
  const [open, setOpen] = useState('')
  if (user.org !== 'idcube') return null
  const all = q.facilities.flatMap(f => f.lines.filter(l => l.qty > 0))
  const hw = merge(all.filter(l => l.type === 'Hardware'))
  const rec = merge(all.filter(l => l.type !== 'Hardware'))
  const groups = [...new Set(hw.map(l => l.group))]
  return (
    <div className="revwrap noprint">
      <div className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: .4, textTransform: 'uppercase', margin: '14px 0 6px' }}>IDCUBE view · before GST</div>
      <Row open={open} setOpen={setOpen} k="hw" label="Hardware" total={sum(hw)}>
        {groups.map(g => (
          <div key={g}>
            <div className="revgroup"><span>{g}</span><b>{inr(sum(hw.filter(l => l.group === g)))}</b></div>
            {hw.filter(l => l.group === g).map(l => <Line key={l.id} l={l} />)}
          </div>
        ))}
        {!hw.length && <div className="muted" style={{ fontSize: 13 }}>No hardware selected.</div>}
      </Row>
      <Row open={open} setOpen={setOpen} k="rec" label="Recurring" total={sum(rec)}>
        {rec.map(l => <Line key={l.id} l={l} />)}
        {!rec.length && <div className="muted" style={{ fontSize: 13 }}>No software or subscription selected.</div>}
      </Row>
    </div>
  )
}
