import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Network from '../components/Network'
import HeroScene from '../components/HeroScene'
import Logo from '../components/Logo'
import { useAuth } from '../lib/auth'

const WORDS = ['Quotation', 'BOM', 'Final Proposal']
function Rotator() {
  const [i, setI] = useState(0)
  useEffect(() => { const t = setInterval(() => setI(v => (v + 1) % WORDS.length), 2200); return () => clearInterval(t) }, [])
  return (
    <span className="rot">
      <AnimatePresence mode="wait">
        <motion.b key={i} initial={{ y: 28, opacity: 0, rotateX: -70 }} animate={{ y: 0, opacity: 1, rotateX: 0 }} exit={{ y: -28, opacity: 0, rotateX: 70 }} transition={{ duration: .35 }}>{WORDS[i]}</motion.b>
      </AnimatePresence>
    </span>
  )
}

export default function Login() {
  const a = useAuth()
  const [email, setEmail] = useState('')
  const [sales, setSales] = useState('')
  return (
    <div className="login">
      <div className="hero">
        <Network dark absolute />
        <HeroScene />
        <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
          <Logo height={52} chip />
          <h1>Build a cloud access control <Rotator /> in minutes.</h1>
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
