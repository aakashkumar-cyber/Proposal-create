import { motion } from 'framer-motion'

// Circular progress with a number in the middle.
export default function Ring({ value, total, size = 92 }) {
  const r = size / 2 - 8
  const full = value === total
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e6ecf6" strokeWidth="8" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="8" strokeLinecap="round"
          stroke={full ? '#00a896' : '#f7992a'} transform={`rotate(-90 ${size / 2} ${size / 2})`}
          initial={{ pathLength: 0 }} animate={{ pathLength: value / total }}
          transition={{ type: 'spring', stiffness: 90, damping: 16 }} />
      </svg>
      <motion.b key={value} initial={{ scale: .6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 14 }}>
        {full ? '✓' : `${value}/${total}`}
      </motion.b>
    </div>
  )
}
