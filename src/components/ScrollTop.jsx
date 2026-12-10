import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

// Floating jump buttons: up when you have scrolled down, down when there is more below
export default function ScrollTop() {
  const [up, setUp] = useState(false)
  const [down, setDown] = useState(false)
  useEffect(() => {
    const f = () => {
      const y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight
      setUp(y > 300); setDown(max > 500 && y < max - 300)
    }
    f(); window.addEventListener('scroll', f, { passive: true }); window.addEventListener('resize', f)
    const t = setInterval(f, 800) // page height changes as items are added
    return () => { window.removeEventListener('scroll', f); window.removeEventListener('resize', f); clearInterval(t) }
  }, [])
  const go = top => window.scrollTo({ top: top ? 0 : document.documentElement.scrollHeight, behavior: 'smooth' })
  const btn = (show, top) => show && (
    <motion.button key={top ? 'u' : 'd'} className="totop" aria-label={top ? 'Scroll to top' : 'Scroll to bottom'} title={top ? 'Go to top' : 'Go to bottom'}
      initial={{ opacity: 0, scale: .6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .6 }} whileTap={{ scale: .9 }} onClick={() => go(top)}>{top ? '↑' : '↓'}</motion.button>
  )
  return <div className="totopwrap noprint"><AnimatePresence>{btn(up, true)}{btn(down, false)}</AnimatePresence></div>
}
