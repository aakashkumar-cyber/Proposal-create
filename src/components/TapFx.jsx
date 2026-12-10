import { useEffect } from 'react'

// Tap / click anywhere: a ring ripples out from the finger (works on phones, where there is no hover)
export default function TapFx() {
  useEffect(() => {
    const down = e => {
      const r = document.createElement('span')
      r.className = 'tapfx'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'
      document.body.appendChild(r); setTimeout(() => r.remove(), 750)
    }
    document.addEventListener('pointerdown', down, { passive: true })
    return () => document.removeEventListener('pointerdown', down)
  }, [])
  return null
}
