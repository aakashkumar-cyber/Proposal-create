import { useState } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../lib/auth'

function Network() {
  const nodes = [[60, 300], [180, 190], [300, 260], [250, 90], [390, 150], [400, 330], [120, 60]]
  return (
    <svg className="net" viewBox="0 0 460 400" fill="none">
      {[[0, 1], [1, 2], [1, 3], [3, 4], [2, 4], [2, 5], [4, 5], [1, 6], [3, 6]].map(([a, b], i) => (
        <line key={i} className="dash" x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} stroke="#5eead4" strokeWidth="2" />
      ))}
      {nodes.map(([x, y], i) => (
        <g key={i}>
          <circle className="pulse" style={{ animationDelay: i * 0.3 + 's' }} cx={x} cy={y} r="14" fill="#5eead4" opacity=".4" />
          <circle cx={x} cy={y} r="8" fill="#fff" />
        </g>
      ))}
      <path d="M190 40a30 30 0 0 1 58 0 22 22 0 0 1 4 44h-70a22 22 0 0 1 8-44z" fill="#fff" opacity=".9" transform="translate(120 -20)" />
    </svg>
  )
}

export default function Login() {
  const a = useAuth()
  const [email, setEmail] = useState('')
  const [sales, setSales] = useState('')
  return (
    <div className="login">
      <div className="hero">
        <Network />
        <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
          <div className="brand" style={{ color: '#fff' }}><div className="logo">{'⚡'}</div><div>IDCUBE<small>CLOUD ACCESS CONTROL</small></div></div>
          <h1>Build a cloud access control <b>proposal</b> in minutes.</h1>
          <p>Pick your premises, choose the controller, readers, enclosure and software, then send a Quotation, BOM and Final Proposal in one click.</p>
        </motion.div>
      </div>
      <div className="loginform">
        <motion.div className="card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          {a.pending ? (
            <form onSubmit={e => { e.preventDefault(); a.setSalesContact(sales) }}>
              <h2 style={{ marginBottom: 4 }}>One more step</h2>
              <p className="muted" style={{ marginTop: 0 }}>Hi {a.pending.name}, you are signing in with a non-IDCUBE email. Enter the email of your IDCUBE sales contact. Your proposals will be available to that person.</p>
              {a.error && <div className="err">{a.error}</div>}
              <label className="field"><span>IDCUBE sales person's email</span><input autoFocus type="email" value={sales} onChange={e => setSales(e.target.value)} placeholder="name@idcubesystems.com" /></label>
              <button className="btn go" style={{ width: '100%', justifyContent: 'center' }}>Continue {'→'}</button>
              <p className="muted" style={{ textAlign: 'center', fontSize: 14 }}><a href="#" onClick={e => { e.preventDefault(); a.logout() }}>Use a different email</a></p>
            </form>
          ) : (
            <form onSubmit={e => { e.preventDefault(); a.signIn(email) }}>
              <h2 style={{ marginBottom: 4 }}>Welcome</h2>
              <p className="muted" style={{ marginTop: 0 }}>Enter your email. We'll verify it with your Google account.</p>
              {a.error && <div className="err">{a.error}</div>}
              {!a.live && <div className="err" style={{ background: '#fff7e0', color: '#7a5200' }}><b>Demo mode</b> - Google sign-in is not connected yet, so the email is accepted without verification and data stays in this browser.</div>}
              <label className="field"><span>Email</span><input autoFocus type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" /></label>
              <button className="btn go" style={{ width: '100%', justifyContent: 'center' }} disabled={!email.includes('@')}>Continue {'→'}</button>
            </form>
          )}
        </motion.div>
      </div>
    </div>
  )
}
