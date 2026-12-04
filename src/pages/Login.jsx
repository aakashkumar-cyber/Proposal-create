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
  const [pw, setPw] = useState('')
  const [create, setCreate] = useState(false)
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
          <h2 style={{ marginBottom: 4 }}>Welcome</h2>
          <p className="muted" style={{ marginTop: 0 }}>Sign in to continue</p>
          {a.error && <div className="err">{a.error}</div>}
          {a.live ? (
            <>
              <button className="btn gbtn" onClick={a.google}>
                <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.7 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6C12.3 13.5 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.2 5.5-4.7 7.2l7.5 5.8c4.4-4.1 7-10.1 7-17.5z" /><path fill="#FBBC05" d="M10.4 28.8a14.5 14.5 0 0 1 0-9.6l-7.8-6a24 24 0 0 0 0 21.6l7.8-6z" /><path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.5l-7.5-5.8c-2.1 1.4-4.7 2.3-7.7 2.3-6.3 0-11.7-4-13.6-9.8l-7.8 6C6.500 42.600 14.600 48 24 48z" /></svg>
                Continue with Google
              </button>
              <div className="or">or use your email</div>
              <label className="field"><span>Email</span><input value={email} onChange={e => setEmail(e.target.value)} type="email" /></label>
              <label className="field"><span>Password</span><input value={pw} onChange={e => setPw(e.target.value)} type="password" /></label>
              <button className="btn go" style={{ width: '100%', justifyContent: 'center' }} onClick={() => a.email(email, pw, create)}>{create ? 'Create account' : 'Sign in'}</button>
              <p className="muted" style={{ textAlign: 'center', fontSize: 14 }}>
                {create ? 'Have an account?' : 'New here?'}{' '}
                <a href="#" onClick={e => { e.preventDefault(); setCreate(!create) }}>{create ? 'Sign in' : 'Create account'}</a>
              </p>
            </>
          ) : (
            <>
              <div className="err" style={{ background: '#fff7e0', color: '#7a5200' }}>
                <b>Demo mode</b> - Firebase isn't configured yet, so data stays in this browser. Pick a role to try the app.
              </div>
              <div className="demo">
                <button className="btn" onClick={() => a.demo('idcube', false)}>IDCUBE Sales</button>
                <button className="btn" onClick={() => a.demo('idcube', true)}>IDCUBE Master</button>
                <button className="btn ghost" onClick={() => a.demo('si', false)}>SI User</button>
                <button className="btn ghost" onClick={() => a.demo('si', true)}>SI Master</button>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </div>
  )
}
