import { useEffect, useRef, useState } from 'react'
import { animate, motion } from 'framer-motion'
import { docModel, downloadDocx, downloadPdf, fileName, pdfBlob, rowsOf, tableHeads, totalsRows } from '../lib/docs'
import Logo from './Logo'
import { useAuth } from '../lib/auth'
import { track } from '../lib/track'
import { DOC_TYPES, inr } from '../lib/core'

export function AnimatedNumber({ value }) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const c = animate(v, value, { duration: 0.6, ease: 'easeOut', onUpdate: setV })
    return () => c.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  return <>{inr(Math.round(v))}</>
}

export const Page = ({ children }) => {
  useEffect(() => { window.scrollTo(0, 0) }, []) // every new window starts at the very top
  return (
  <motion.div className="page" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.35 }}>
    {children}
  </motion.div>
  )
}

export function useToast() {
  const [t, setT] = useState('')
  useEffect(() => { if (t) { const id = setTimeout(() => setT(''), 2200); return () => clearTimeout(id) } }, [t])
  const node = t ? <motion.div className="toast" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>{t}</motion.div> : null
  return [setT, node]
}

// Document preview (descriptions are intentionally never shown here)
export function Paper({ m }) {
  return (
    <div className="paper">
      <div className="ph">
        <div className="row" style={{ gap: 14 }}><Logo height={46} dark /><span style={{ fontSize: 12, opacity: .85 }}>Cloud Based Access Control</span></div>
        <h2>{m.title.toUpperCase()}</h2>
      </div>
      <div className="pb">
        <div className="meta">{m.meta.map(([k, v]) => <div key={k}><span>{k}</span>{v}</div>)}</div>
        {m.sections.map((s, i) => <Section key={i} m={m} s={s} />)}
        {!m.prices && m.sections.length > 1 && (
          <><h3 style={{ margin: '10px 0' }}>Consolidated quantities (all facilities)</h3>
            <Tbl m={m} lines={m.summary} /></>
        )}
        {m.prices && (
          <div className="totbox">
            {totalsRows(m, false).map(([k, v], i, a) => <div key={k} className={i === a.length - 1 ? 'gt' : ''}><span>{k}</span><b>{v}</b></div>)}
          </div>
        )}
        {m.terms && (
          <><h3 style={{ margin: '28px 0 10px' }}>Terms &amp; Conditions</h3>
            <ol className="terms">{m.q.terms.map((t, i) => <li key={i}>{t}</li>)}</ol></>
        )}
      </div>
    </div>
  )
}
function Section({ m, s }) {
  return (
    <div style={{ marginBottom: 22 }}>
      {s.name && <h3 style={{ margin: '6px 0 10px', color: 'var(--navy)' }}>{s.name}</h3>}
      <Tbl m={m} lines={s.lines} />
      {m.prices && m.sections.length > 1 && <div className="r" style={{ marginTop: 8, fontWeight: 800 }}>Facility sub-total: {inr(s.subtotal)}</div>}
    </div>
  )
}
function Tbl({ m, lines }) {
  const h = tableHeads(m)
  return (
    <table className="tbl">
      <thead><tr>{h.map((x, i) => <th key={x} className={m.prices ? (i >= 5 ? 'r' : i === 3 ? 'c' : '') : i === 3 ? 'c' : ''}>{x}</th>)}</tr></thead>
      <tbody>
        {rowsOf(m, lines, false).map((r, ri) => (
          <motion.tr key={ri} initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + ri * 0.05, duration: .35 }}>{r.map((c, i) => <td key={i} className={m.prices ? (i >= 5 ? 'r' : i === 3 ? 'c' : '') : i === 3 ? 'c' : ''}>{c}</td>)}</motion.tr>
        ))}
        {!lines.length && <tr><td colSpan={h.length} className="muted c">No items selected</td></tr>}
      </tbody>
    </table>
  )
}

// Download + Share buttons (top right). Share opens a small menu: copy link, or send by email.
export function DocActions({ q, type, link, toast, share = true }) {
  const { user } = useAuth()
  const m = docModel(q, type)
  const [busy, setBusy] = useState('')
  const [open, setOpen] = useState(false)
  const [to, setTo] = useState(q.contactEmail || '')
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const away = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', away); document.addEventListener('touchstart', away)
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('touchstart', away) }
  }, [open])
  const text = `Dear ${q.party}, please find the ${m.title} (${q.ref}) for ${q.project || 'your cloud access control project'}: ${link}`
  const log = (event, detail) => track(event, user, { ref: q.ref, party: q.party, detail: m.title + ' - ' + detail })
  const run = (k, fn) => async () => { setBusy(k); try { await fn() } finally { setBusy('') } }
  return (
    <div className="shares docactions" ref={ref}>
      <button className="btn go sm" disabled={!!busy} onClick={run('pdf', () => { downloadPdf(m); log('downloaded', 'PDF') })}>{busy === 'pdf' ? '...' : '⬇ PDF'}</button>
      <button className="btn sm" disabled={!!busy} onClick={run('doc', async () => { await downloadDocx(m); log('downloaded', 'Word') })}>{busy === 'doc' ? '...' : '⬇ Word'}</button>
      {share && (
        <div className="sharewrap">
          <button className="btn ghost sm" onClick={() => setOpen(o => !o)} aria-expanded={open}>{'↗'} Share</button>
          {open && (
            <motion.div className="sharemenu" initial={{ opacity: 0, y: -8, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: .18 }}>
              <div className="muted" style={{ fontSize: 13, marginBottom: 8 }}>Sharing the <b>{m.title}</b></div>
              <button className="btn ghost sm" style={{ width: '100%' }} onClick={() => { navigator.clipboard?.writeText(link); log('shared', 'Link copied'); toast('Link copied'); setOpen(false) }}>{'🔗'} Copy share link</button>
              <div className="sharesep">or send via email</div>
              <input type="email" placeholder="name@company.com" value={to} onChange={e => setTo(e.target.value)} />
              <button className="btn sm" style={{ width: '100%', marginTop: 8 }} onClick={() => {
                log('shared', 'Email'); setOpen(false)
                location.href = `mailto:${to}?subject=${encodeURIComponent(m.title + ' ' + q.ref + ' - IDCUBE')}&body=${encodeURIComponent(text)}`
              }}>{'✉'} Send email</button>
            </motion.div>
          )}
        </div>
      )}
    </div>
  )
}

export function DocTabs({ q, type, setType, link, toast, showActions = false }) {
  const m = docModel(q, type)
  return (
    <>
      <div className="tabs noprint">
        {Object.entries(DOC_TYPES).map(([k, v]) => <button key={k} className={'tab ' + (type === k ? 'on' : '')} onClick={() => setType(k)}>{v.label}</button>)}
        {showActions && <div style={{ marginLeft: 'auto' }}><DocActions q={q} type={type} link={link} toast={toast} share={false} /></div>}
      </div>
      <motion.div key={type} initial={{ opacity: 0, y: 40, rotateX: 6, scale: .97 }} animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 110, damping: 16 }} style={{ transformPerspective: 1200 }}><Paper m={m} /></motion.div>
    </>
  )
}
