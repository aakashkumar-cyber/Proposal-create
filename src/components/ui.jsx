import { useEffect, useState } from 'react'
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

export const Page = ({ children }) => (
  <motion.div className="page" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.35 }}>
    {children}
  </motion.div>
)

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
      <thead><tr>{h.map((x, i) => <th key={x} className={m.prices ? (i >= 5 ? 'r' : i === 4 ? 'c' : '') : i === 4 ? 'c' : ''}>{x}</th>)}</tr></thead>
      <tbody>
        {rowsOf(m, lines, false).map((r, ri) => (
          <motion.tr key={ri} initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + ri * 0.05, duration: .35 }}>{r.map((c, i) => <td key={i} className={m.prices ? (i >= 5 ? 'r' : i === 4 ? 'c' : '') : i === 4 ? 'c' : ''}>{c}</td>)}</motion.tr>
        ))}
        {!lines.length && <tr><td colSpan={h.length} className="muted c">No items selected</td></tr>}
      </tbody>
    </table>
  )
}

export function DocTabs({ q, link, toast, showShare = true }) {
  const { user } = useAuth()
  const [type, setType] = useState('proposal')
  const m = docModel(q, type)
  const [busy, setBusy] = useState('')
  const text = `${q.org === 'idcube' ? 'Dear ' + q.party : 'Dear ' + q.party}, please find the ${m.title} (${q.ref}) for ${q.project || 'your cloud access control project'}: ${link}`

  async function sharePdf() {
    const file = new File([pdfBlob(m)], fileName(m, 'pdf'), { type: 'application/pdf' })
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: m.title, text }); log('shared', 'Share sheet (PDF)') }
    else { downloadPdf(m); toast('PDF downloaded - attach it to your message') }
  }
  const log = (event, detail) => track(event, user, { ref: q.ref, party: q.party, detail: m.title + ' - ' + detail })
  const run = (k, fn) => async () => { setBusy(k); try { await fn() } finally { setBusy('') } }

  return (
    <>
      <div className="tabs noprint">
        {Object.entries(DOC_TYPES).map(([k, v]) => <button key={k} className={'tab ' + (type === k ? 'on' : '')} onClick={() => setType(k)}>{v.label}</button>)}
        <div className="shares" style={{ marginLeft: 'auto' }}>
          <button className="btn go sm" disabled={!!busy} onClick={run('pdf', () => { downloadPdf(m); log('downloaded', 'PDF') })}>{busy === 'pdf' ? '...' : '⬇ PDF'}</button>
          <button className="btn sm" disabled={!!busy} onClick={run('doc', async () => { await downloadDocx(m); log('downloaded', 'Word') })}>{busy === 'doc' ? '...' : '⬇ Word'}</button>
        </div>
      </div>
      <motion.div key={type} initial={{ opacity: 0, y: 40, rotateX: 6, scale: .97 }} animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 110, damping: 16 }} style={{ transformPerspective: 1200 }}><Paper m={m} /></motion.div>
      {showShare && (
        <div className="card noprint" style={{ marginTop: 20 }}>
          <h3 style={{ marginBottom: 4 }}>Send to {q.org === 'idcube' ? 'System Integrator' : 'customer'}</h3>
          <p className="muted" style={{ marginTop: 0 }}>Sharing the <b>{m.title}</b> shown above.</p>
          <div className="grid2" style={{ marginBottom: 12 }}>
            <label className="field" style={{ margin: 0 }}><span>Email</span><input id="to-email" defaultValue={q.contactEmail} placeholder="name@company.com" /></label>
            <label className="field" style={{ margin: 0 }}><span>WhatsApp number (with country code)</span><input id="to-wa" defaultValue={q.contactPhone} placeholder="919876543210" /></label>
          </div>
          <div className="shares">
            <button className="btn" onClick={() => {
              const to = document.getElementById('to-email').value
              log('shared', 'Email')
              location.href = `mailto:${to}?subject=${encodeURIComponent(m.title + ' ' + q.ref + ' - IDCUBE')}&body=${encodeURIComponent(text)}`
            }}>{'✉'} Email</button>
            <button className="btn" style={{ background: '#25d366' }} onClick={() => {
              const n = document.getElementById('to-wa').value.replace(/\D/g, '')
              log('shared', 'WhatsApp')
              window.open(`https://wa.me/${n}?text=${encodeURIComponent(text)}`, '_blank')
            }}>{'☎'} WhatsApp</button>
            <button className="btn ghost" onClick={() => { navigator.clipboard?.writeText(link); log('shared', 'Link copied'); toast('Link copied') }}>{'🔗'} Copy link</button>
            <button className="btn ghost" onClick={run('sh', sharePdf)}>{'📎'} Share PDF file</button>
          </div>
        </div>
      )}
    </>
  )
}
