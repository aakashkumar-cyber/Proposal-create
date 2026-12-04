import { motion } from 'framer-motion'

const I = {
  lock: <><rect x="5" y="11" width="14" height="10" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  cloud: <path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9.5a4 4 0 0 1-.5 8.5z" />,
  card: <><rect x="3" y="6" width="18" height="12" rx="2.5" /><path d="M3 10.5h18M7 15h4" /></>,
  wifi: <><path d="M4 9.5a12 12 0 0 1 16 0M7 13a7.5 7.5 0 0 1 10 0" /><circle cx="12" cy="17" r="1.2" /></>,
  door: <><path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M4 21h16" /><circle cx="15" cy="12.5" r=".9" /></>,
  user: <><circle cx="12" cy="8" r="3.6" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
}
const Icon = ({ n }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{I[n]}</svg>
)

const rings = [
  { size: 220, dur: 22, items: ['lock', 'wifi', 'user'] },
  { size: 330, dur: 34, rev: true, items: ['cloud', 'card', 'door'] },
]

export default function HeroScene() {
  return (
    <div className="scene" aria-hidden="true">
      {[0, 1, 2].map(i => <span key={i} className="wave" style={{ animationDelay: i * 1.3 + 's' }} />)}
      {rings.map((r, ri) => (
        <div key={ri} className={'orbit' + (r.rev ? ' rev' : '')} style={{ width: r.size, height: r.size, animationDuration: r.dur + 's' }}>
          {r.items.map((n, i) => {
            const a = (360 / r.items.length) * i
            return (
              <div key={n} className="orbit-pos" style={{ transform: `rotate(${a}deg) translateX(${r.size / 2}px) rotate(${-a}deg)` }}>
                <div className="badge" style={{ animationDuration: r.dur + 's' }}><Icon n={n} /></div>
              </div>
            )
          })}
        </div>
      ))}
      <motion.div className="core" initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 12, delay: .3 }}>
        <img src="/favicon.png" alt="" />
      </motion.div>
    </div>
  )
}
