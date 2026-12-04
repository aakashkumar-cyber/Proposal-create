import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'

// Card that tilts toward the cursor in 3D and lights up under it.
export default function Tilt({ children, className, ...rest }) {
  const x = useMotionValue(0), y = useMotionValue(0)
  const spring = { stiffness: 220, damping: 18 }
  const rx = useSpring(useTransform(y, [-.5, .5], [9, -9]), spring)
  const ry = useSpring(useTransform(x, [-.5, .5], [-11, 11]), spring)
  const move = e => {
    const r = e.currentTarget.getBoundingClientRect()
    x.set((e.clientX - r.left) / r.width - .5)
    y.set((e.clientY - r.top) / r.height - .5)
    e.currentTarget.style.setProperty('--mx', e.clientX - r.left + 'px')
    e.currentTarget.style.setProperty('--my', e.clientY - r.top + 'px')
  }
  return (
    <motion.button className={className} style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      onMouseMove={move} onMouseLeave={() => { x.set(0); y.set(0) }} {...rest}>
      {children}
    </motion.button>
  )
}
