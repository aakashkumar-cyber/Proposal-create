import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { Page } from '../components/ui'
import Tilt from '../components/Tilt'
import { useAuth } from '../lib/auth'
import { ls } from '../lib/core'

const Building = () => (
  <svg className="ico" viewBox="0 0 90 90" fill="none">
    <motion.rect x="22" y="22" width="46" height="58" rx="6" fill="#0b1b3a" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} style={{ originY: 1 }} transition={{ duration: .7 }} />
    {[0, 1, 2].map(r => [0, 1].map(c => <motion.rect key={r + '' + c} x={31 + c * 18} y={30 + r * 14} width="9" height="8" rx="2" fill="#5eead4" animate={{ opacity: [.3, 1, .3] }} transition={{ repeat: Infinity, duration: 2.4, delay: (r * 2 + c) * .3 }} />))}
    <rect x="38" y="66" width="14" height="14" rx="3" fill="#00a896" />
    <motion.circle cx="45" cy="10" r="5" fill="#ffb703" animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 2 }} />
  </svg>
)
const Campus = () => (
  <svg className="ico" viewBox="0 0 90 90" fill="none">
    {[[14, 48, 22, 32], [34, 30, 24, 50], [58, 42, 20, 38]].map(([x, y, w, h], i) => (
      <motion.rect key={i} x={x} y={y} width={w} height={h} rx="5" fill={i === 1 ? '#00a896' : '#0b1b3a'} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} style={{ originY: 1 }} transition={{ duration: .6, delay: i * .15 }} />
    ))}
    <motion.path d="M20 40 L45 14 L70 34" stroke="#ffb703" strokeWidth="3" strokeDasharray="5 6" strokeLinecap="round" animate={{ strokeDashoffset: [0, -22] }} transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }} />
    {[[20, 40], [45, 14], [70, 34]].map(([x, y], i) => <motion.circle key={i} cx={x} cy={y} r="5" fill="#ffb703" animate={{ scale: [1, 1.4, 1] }} transition={{ repeat: Infinity, duration: 1.8, delay: i * .3 }} />)}
  </svg>
)

export default function Start() {
  const nav = useNavigate()
  const { user } = useAuth()
  const dk = 'draft:' + user.email + ':new'
  const draft = ls.get(dk, null)
  const go = mode => { ls.del(dk); nav('/build', { state: { mode } }) }
  return (
    <Page>
      <div className="start">
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>Hi {user.name.split(' ')[0]}, where will the solution be installed?</motion.h1>
        <p className="muted">Choose the location type to start building a cloud access control solution.</p>
        {draft?.q && (
          <div className="resumed">
            <span>{'↺'} You have an unsaved proposal{draft.q.party ? ' for ' + draft.q.party : ''}.</span>
            <button className="btn go sm" onClick={() => nav('/build')}>Resume</button>
            <button className="btn danger sm" onClick={() => { ls.del(dk); nav('/', { replace: true }); location.reload() }}>Discard</button>
          </div>
        )}
        <div className="choices">
          <Tilt className="choice" onClick={() => go('single')} whileHover={{ scale: 1.03 }} whileTap={{ scale: .97 }} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .1 }}>
            <Building />
            <h2>Single Facility</h2>
            <div className="muted">One premises - one office, factory, school or site.</div>
            <div className="go">{'→'}</div>
          </Tilt>
          <Tilt className="choice" onClick={() => go('multi')} whileHover={{ scale: 1.03 }} whileTap={{ scale: .97 }} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .25 }}>
            <Campus />
            <h2>Multi-Facility</h2>
            <div className="muted">Several premises managed from one cloud account, each with its own setup.</div>
            <div className="go">{'→'}</div>
          </Tilt>
        </div>
      </div>
    </Page>
  )
}
