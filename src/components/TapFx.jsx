import { useEffect } from 'react'

const COLORS = ['#f7992a', '#ffb347', '#00a896', '#05d5bd', '#ff5d73']

// Tap / click anywhere: rings ripple out and sparks fly from the finger. Drawn above everything, so it shows on every screen.
export default function TapFx() {
  useEffect(() => {
    const down = e => {
      const x = e.clientX, y = e.clientY
      const box = document.createElement('div')
      box.className = 'tapbox'; box.style.left = x + 'px'; box.style.top = y + 'px'
      box.innerHTML = '<i class="ring"></i><i class="ring r2"></i>' + Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * 6.283 + Math.random() * .5, d = 34 + Math.random() * 40
        return `<b class="spark" style="--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;background:${COLORS[i % COLORS.length]}"></b>`
      }).join('')
      document.body.appendChild(box); setTimeout(() => box.remove(), 800)
    }
    document.addEventListener('pointerdown', down, { passive: true, capture: true })
    return () => document.removeEventListener('pointerdown', down, true)
  }, [])
  return null
}
