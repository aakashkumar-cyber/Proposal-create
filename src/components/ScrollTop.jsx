import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

// Floating "back to top" button, shown once the page has been scrolled down
export default function ScrollTop() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const f = () => setShow(window.scrollY > 500)
    f(); window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])
  return (
    <AnimatePresence>
      {show && (
        <motion.button className="totop noprint" aria-label="Scroll to top" title="Back to top" initial={{ opacity: 0, scale: .6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .6 }} whileTap={{ scale: .9 }}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>{'↑'}</motion.button>
      )}
    </AnimatePresence>
  )
}
