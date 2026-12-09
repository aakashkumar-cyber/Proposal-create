import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Page, AnimatedNumber, Paper } from '../components/ui'
import { useAuth } from '../lib/auth'
import { getCatalogue, getQuote, saveQuote } from '../lib/db'
import { CORE_GROUPS, CRED_GROUP, SUB_GROUP, inr, lineFromItem, newFacility, totals, uid } from '../lib/core'
import { docModel } from '../lib/docs'
import { track } from '../lib/track'
import Ring from '../components/Ring'
import Revenue from '../components/Revenue'
import { fireConfetti } from '../components/fx'

const STEPS = ['Details', 'Build solution', 'Review & save']

export default function Builder() {
  const { id } = useParams()
  const { state } = useLocation()
  const { user } = useAuth()
  const nav = useNavigate()
  const [cat, setCat] = useState(null)
  const [q, setQ] = useState(null)
  const [step, setStep] = useState(0)
  const [fi, setFi] = useState(0)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    (async () => {
      const c = await getCatalogue()
      setCat(c)
      if (id) { const ex = await getQuote(id); setQ(ex); setStep(1) }
      else {
        const mode = state?.mode || 'single'
        const d = new Date()
        setQ({
          id: uid(), ref: `IDC-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${Math.floor(Math.random() * 9000 + 1000)}`,
          mode, org: user.org, ownerUid: user.uid, ownerEmail: user.email, salesEmail: user.salesEmail || user.email, ownerName: user.name, party: '', project: '', contactEmail: '', contactPhone: '',
          facilities: [newFacility(mode === 'single' ? 'Main premises' : 'Facility 1')],
          discount: 0, gst: c.gst ?? 18, terms: [...c.terms], createdAt: Date.now(), updatedAt: Date.now(),
        })
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  if (!q || !cat) return <Page><p className="muted">Loading...</p></Page>
  const set = patch => setQ(p => ({ ...p, ...patch }))
  const fac = q.facilities[Math.min(fi, q.facilities.length - 1)]
  const setFac = patch => set({ facilities: q.facilities.map(f => (f.id === fac.id ? { ...f, ...patch } : f)) })
  const partyLabel = user.org === 'idcube' ? 'System Integrator (SI) name' : 'Customer name'
  const T = totals(q)
  const canNext = step === 0 ? q.party.trim() && q.facilities.every(f => f.name.trim()) : true

  async function save() {
    setSaving(true)
    const clean = { ...q, updatedAt: Date.now(), facilities: q.facilities.map(f => ({ ...f, lines: f.lines.filter(l => l.qty > 0) })) }
    await saveQuote(clean)
    if (!id) track('created', user, { ref: clean.ref, party: clean.party, detail: clean.mode === 'multi' ? 'Multi-facility' : 'Single facility' })
    nav('/quote/' + clean.id, { state: { fresh: true } })
  }

  return (
    <Page>
      <div className="stepper">
        {STEPS.map((s, i) => (
          <div key={s} className={'step ' + (i === step ? 'on' : i < step ? 'done' : '')}><b>{i < step ? '✓' : i + 1}</b>{s}</div>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.25 }}>
          {step === 0 && (
            <div className="card" style={{ maxWidth: 680, margin: '0 auto' }}>
              <h2 style={{ marginBottom: 4 }}>{q.mode === 'single' ? 'Single facility' : 'Multi-facility'} solution</h2>
              <p className="muted" style={{ marginTop: 0 }}>Tell us who this proposal is for.</p>
              <label className="field"><span>{partyLabel} *</span><input autoFocus value={q.party} onChange={e => set({ party: e.target.value })} /></label>
              <label className="field"><span>Project name</span><input value={q.project} onChange={e => set({ project: e.target.value })} placeholder="e.g. Head office access control" /></label>
              {q.mode === 'single' && <label className="field"><span>Premises name *</span><input value={q.facilities[0].name} onChange={e => setQ(p => ({ ...p, facilities: [{ ...p.facilities[0], name: e.target.value }] }))} /></label>}
            </div>
          )}

          {step === 1 && (
            <div className="build">
              <div>
                {q.mode === 'multi' && (
                  <div className="tabs">
                    {q.facilities.map((f, i) => <button key={f.id} className={'tab ' + (i === fi ? 'on' : '')} onClick={() => setFi(i)}>{f.name || 'Facility ' + (i + 1)}</button>)}
                    <button className="btn sm go" onClick={() => { set({ facilities: [...q.facilities, newFacility('Facility ' + (q.facilities.length + 1))] }); setFi(q.facilities.length) }}>+ Add facility</button>
                  </div>
                )}
                {q.mode === 'multi' && (
                  <div className="row" style={{ marginBottom: 6 }}>
                    <label className="field" style={{ margin: 0, flex: 1 }}><span>Facility name</span><input value={fac.name} onChange={e => setFac({ name: e.target.value })} /></label>
                    {q.facilities.length > 1 && <button className="btn danger sm" style={{ alignSelf: 'flex-end' }} onClick={() => { set({ facilities: q.facilities.filter(f => f.id !== fac.id) }); setFi(0) }}>Remove</button>}
                  </div>
                )}
                <Catalogue items={cat.items.filter(i => !i.hidden || fac.lines.some(l => l.id === i.id))} fac={fac} setFac={setFac} />
                <Subscription creds={cat.credentials} items={cat.subscriptions} fac={fac} setFac={setFac} />
              </div>
              <Side fac={fac} q={q} T={T} />
            </div>
          )}

          {step === 2 && (
            <div>
              <div className="build">
                <div><Paper m={docModel(q, 'proposal')} /></div>
                <div className="side">
                  <div className="card">
                    <h3>Pricing</h3>
                    <div className="grid2" style={{ marginTop: 12 }}>
                      <label className="field"><span>Discount %</span><input type="number" min="0" max="100" value={q.discount} onChange={e => set({ discount: Math.min(100, Math.max(0, +e.target.value)) })} /></label>
                      <label className="field"><span>GST %</span><input type="number" min="0" max="100" value={q.gst} onChange={e => set({ gst: Math.max(0, +e.target.value) })} /></label>
                    </div>
                    <div className="sidetot"><AnimatedNumber value={T.total} /></div>
                    <div className="muted" style={{ fontSize: 13 }}>incl. GST</div>
                  </div>
                  <div className="card" style={{ marginTop: 16 }}>
                    <h3 style={{ marginBottom: 10 }}>Terms &amp; conditions</h3>
                    {q.terms.map((t, i) => (
                      <div className="termrow" key={i}>
                        <textarea value={t} onChange={e => set({ terms: q.terms.map((x, j) => (j === i ? e.target.value : x)) })} />
                        <button className="btn danger sm" onClick={() => set({ terms: q.terms.filter((_, j) => j !== i) })}>{'✕'}</button>
                      </div>
                    ))}
                    <button className="btn ghost sm" onClick={() => set({ terms: [...q.terms, ''] })}>+ Add term</button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="foot">
        <button className="btn ghost" onClick={() => (step === 0 ? nav('/') : setStep(step - 1))}>{'←'} Back</button>
        <div className="muted" style={{ fontWeight: 700 }}>Total <span style={{ color: 'var(--navy)', fontSize: 20 }}><AnimatedNumber value={T.total} /></span></div>
        {step < 2
          ? <button className="btn go" disabled={!canNext} onClick={() => setStep(step + 1)}>Continue {'→'}</button>
          : <button className="btn go" disabled={saving || T.subtotal === 0} onClick={save}>{saving ? 'Saving...' : 'Generate documents →'}</button>}
      </div>
    </Page>
  )
}

function Side({ fac, q, T }) {
  const has = g => fac.lines.some(l => l.group === g && l.qty > 0)
  const rows = [...CORE_GROUPS, 'Software']
  const done = rows.filter(has).length
  const f = T.facs.find(x => x.id === fac.id)
  const celebrated = useRef({})
  useEffect(() => {
    if (done === rows.length && !celebrated.current[fac.id]) { celebrated.current[fac.id] = true; fireConfetti(innerWidth * 0.75, innerHeight * 0.35) }
  }, [done, rows.length, fac.id])
  return (
    <div className="side card">
      <h3>Your solution</h3>
      <p className="muted" style={{ margin: '2px 0 12px', fontSize: 13 }}>A complete setup needs a controller, reader, enclosure and software.</p>
      <div className="ringwrap"><Ring value={done} total={rows.length} /><div className="muted" style={{ fontSize: 13 }}>{done === rows.length ? 'Complete solution!' : rows.length - done + ' more to go'}</div></div>
      <div className="checks">
        {rows.map(g => (
          <div key={g} className={'check ' + (has(g) ? 'ok' : '')}>
            <motion.i animate={{ scale: has(g) ? [1, 1.35, 1] : 1 }}>{has(g) ? '✓' : ''}</motion.i>{g}
          </div>
        ))}
      </div>
      <div className="muted" style={{ fontSize: 13 }}>{q.mode === 'multi' ? fac.name + ' sub-total' : 'Sub-total'}</div>
      <div className="sidetot"><AnimatedNumber value={f?.subtotal || 0} /></div>
      {q.mode === 'multi' && <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>All facilities: <b>{inr(T.subtotal)}</b></div>}
      <Revenue q={q} />
    </div>
  )
}

// Dynamic QR & BLE credential subscription: one model per facility
function Subscription({ creds, items, fac, setFac }) {
  const cur = fac.lines.find(l => l.group === SUB_GROUP)
  const hasCred = fac.lines.some(l => l.group === CRED_GROUP)
  const toggleCred = it => {
    const on = fac.lines.some(l => l.id === it.id)
    let lines = on ? fac.lines.filter(l => l.id !== it.id) : [...fac.lines, lineFromItem(it, 1)]
    if (!lines.some(l => l.group === CRED_GROUP)) lines = lines.filter(l => l.group !== SUB_GROUP)
    setFac({ lines })
  }
  const pick = it => setFac({ lines: [...fac.lines.filter(l => l.group !== SUB_GROUP), { ...lineFromItem(it, cur?.qty || 1), discount: it.discount || 0 }] })
  const patch = p => setFac({ lines: fac.lines.map(l => (l.group === SUB_GROUP ? { ...l, ...p } : l)) })
  const sel = items.find(i => i.id === cur?.id)
  return (
    <div>
      <div className="sec-h"><h3>Dynamic QR &amp; BLE subscription</h3><span className="tag">Software</span><span className="muted" style={{ fontSize: 13 }}>optional - choose the credential(s), then a billing model</span></div>
      <div className="family">
        <div className="sub-h"><span>Credential</span><em>choose any</em></div>
        <div className="items">
          {creds.map(it => {
            const on = fac.lines.some(l => l.id === it.id)
            return (
              <motion.div layout key={it.id} className={'item ' + (on ? 'sel' : '')} whileTap={{ scale: 0.98 }} onClick={() => toggleCred(it)}>
                <div className="nm"><span>{it.name}</span>{on && <motion.span className="tick" initial={{ scale: 0 }} animate={{ scale: 1 }}>{'✓'}</motion.span>}</div>
                {on && it.description && <div className="desc" style={{ marginTop: 6 }}>{it.description}</div>}
              </motion.div>
            )
          })}
        </div>
      </div>
      {hasCred && <div className="family">
        <div className="sub-h"><span>Billing model</span><em>choose 1 of {items.length}</em></div>
        <div className="items">
          {items.map(it => {
            const on = cur?.id === it.id
            return (
              <motion.div layout key={it.id} className={'item ' + (on ? 'sel' : '')} whileTap={{ scale: 0.98 }} onClick={() => !on && pick(it)}>
                <div className="nm"><span>{it.short}</span>{on && <motion.span className="tick" initial={{ scale: 0 }} animate={{ scale: 1 }}>{'✓'}</motion.span>}</div>
                <div className="pr">{inr(it.price)}<span className="uom"> / {it.uom}</span></div>
                <AnimatePresence>
                  {on && sel && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }} className="xp">
                      <div className="desc">{it.description}</div>
                      <div className="row" style={{ justifyContent: 'space-between' }}>
                        <label className="disc" onClick={e => e.stopPropagation()}>Discount %
                          <input type="number" min="0" max="100" step="0.5" value={cur.discount || 0} onChange={e => patch({ discount: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} />
                        </label>
                      </div>
                      <div className="row" style={{ justifyContent: 'space-between' }}>
                        <div className="qty" onClick={e => e.stopPropagation()}>
                          <span className="muted" style={{ fontSize: 13, marginRight: 8 }}>No. of {it.unit}s</span>
                          <button onClick={() => patch({ qty: Math.max(1, cur.qty - 1) })}>{'−'}</button><QtyInput value={cur.qty} onCommit={v => patch({ qty: v })} /><button onClick={() => patch({ qty: cur.qty + 1 })}>+</button>
                        </div>
                        <button className="btn danger sm" style={{ marginTop: 10 }} onClick={e => { e.stopPropagation(); setFac({ lines: fac.lines.filter(l => l.group !== SUB_GROUP) }) }}>Remove</button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })}
        </div>
      </div>}
    </div>
  )
}

function Catalogue({ items, fac, setFac }) {
  const qty = id => fac.lines.find(l => l.id === id)?.qty || 0
  const setQty = (it, n) => {
    const rest = fac.lines.filter(l => l.id !== it.id)
    const old = fac.lines.find(l => l.id === it.id)
    setFac({ lines: n > 0 ? [...rest, { ...lineFromItem(it, n), discount: old ? old.discount : it.discount || 0 }] : rest })
  }
  const discOf = it => fac.lines.find(l => l.id === it.id)?.discount ?? it.discount ?? 0
  const setDisc = (it, d) => setFac({ lines: fac.lines.map(l => (l.id === it.id ? { ...l, discount: Math.min(100, Math.max(0, Number(d) || 0)) } : l)) })
  // select / clear a whole list of items at once (keeps quantities already chosen)
  const setMany = (list, on) => {
    const ids = new Set(list.map(i => i.id))
    setFac({ lines: on ? [...fac.lines, ...list.filter(i => !qty(i.id)).map(i => lineFromItem(i, 1))] : fac.lines.filter(l => !ids.has(l.id)) })
  }
  const groups = useMemo(() => {
    const order = [...CORE_GROUPS]
    const map = {}
    items.forEach(i => { (map[i.type + '|' + i.group] ||= { type: i.type, group: i.group, subs: {} }).subs[i.sub] ||= []; map[i.type + '|' + i.group].subs[i.sub].push(i) })
    const arr = Object.values(map)
    const rank = g => (g.type === 'Software' ? 99 : order.includes(g.group) ? order.indexOf(g.group) : 50)
    return arr.sort((a, b) => rank(a) - rank(b))
  }, [items])

  return groups.map(g => (
    <motion.div key={g.type + g.group} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: .45 }}>
      <div className="sec-h">
        <h3>{g.type === 'Software' ? 'Software' : g.group}</h3>
        <span className="tag">{g.type}</span>
        {CORE_GROUPS.includes(g.group) && <span className="muted" style={{ fontSize: 13 }}>needed for every solution</span>}
        {g.type === 'Software' && <SelectAll list={Object.values(g.subs).flat()} qty={qty} setMany={setMany} />}
      </div>
      {Object.entries(g.subs).map(([sub, list]) => (
        <div key={sub} className={sub !== g.group && sub ? 'family' : ''}>
          {sub !== g.group && sub && <div className="sub-h"><span>{sub}</span><em>{list.length} {list.length === 1 ? 'option' : 'options'}</em></div>}
          <div className="items">
            {list.map(it => {
              const n = qty(it.id)
              return (
                <motion.div layout key={it.id} className={'item ' + (n ? 'sel' : '')} whileTap={{ scale: 0.98 }} onClick={() => !n && setQty(it, 1)}>
                  <div className="nm"><span>{it.name}</span>{n > 0 && <motion.span className="tick" initial={{ scale: 0 }} animate={{ scale: 1 }}>{'✓'}</motion.span>}</div>
                  <div className="pr">
                    {discOf(it) > 0 ? <><s className="was">{inr(it.price)}</s> {inr(it.price * (1 - discOf(it) / 100))} <span className="off">{discOf(it)}% off</span></> : inr(it.price)}{it.uom && <span className="uom"> / {it.uom}</span>}
                  </div>
                  <AnimatePresence>
                    {n > 0 && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }} className="xp">
                        {it.description && <div className="desc">{it.description}</div>}
                        <div className="row" style={{ justifyContent: 'space-between' }}>
                          <label className="disc" onClick={e => e.stopPropagation()}>Discount %
                            <input type="number" min="0" max="100" step="0.5" value={discOf(it)} onChange={e => setDisc(it, e.target.value)} />
                          </label>
                        </div>
                        <div className="row" style={{ justifyContent: 'space-between' }}>
                          <div className="qty" onClick={e => e.stopPropagation()}>
                            <button onClick={() => setQty(it, n - 1)}>{'−'}</button><QtyInput value={n} onCommit={v => setQty(it, v)} /><button onClick={() => setQty(it, n + 1)}>+</button>
                          </div>
                          <button className="btn danger sm" style={{ marginTop: 10 }} onClick={e => { e.stopPropagation(); setQty(it, 0) }}>Remove</button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )
            })}
          </div>
        </div>
      ))}
    </motion.div>
  ))
}

function SelectAll({ list, qty, setMany }) {
  const n = list.filter(i => qty(i.id) > 0).length
  const all = n === list.length
  return (
    <div className="selall">
      <span className="muted">{n} of {list.length} selected</span>
      <motion.button className={'btn sm ' + (all ? 'ghost' : 'go')} whileTap={{ scale: .94 }} onClick={() => setMany(list, !all)}>
        {all ? '✕ Clear all' : '✓ Select all software'}
      </motion.button>
    </div>
  )
}

// Quantity you can type into (1 to 9999). While typing, any digits are allowed; on leaving the field an invalid value snaps back.
function QtyInput({ value, onCommit }) {
  const [text, setText] = useState(String(value))
  useEffect(() => { setText(String(value)) }, [value]) // follow the + / - buttons
  const change = e => {
    const t = e.target.value.replace(/\D/g, '').slice(0, 4)
    setText(t)
    const v = parseInt(t, 10)
    if (v >= 1) onCommit(v)
  }
  return (
    <input className="qin" inputMode="numeric" aria-label="Quantity" value={text} onChange={change}
      onFocus={e => e.target.select()} onBlur={() => setText(String(value))}
      onKeyDown={e => e.key === 'Enter' && e.target.blur()} />
  )
}
