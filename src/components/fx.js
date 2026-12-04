// Small confetti burst (no dependency). Brand colours; skipped when the user prefers reduced motion.
export function fireConfetti(x = innerWidth / 2, y = innerHeight / 3) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const c = document.createElement('canvas')
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:80'
  const dpr = Math.min(devicePixelRatio || 1, 2)
  c.width = innerWidth * dpr; c.height = innerHeight * dpr
  document.body.appendChild(c)
  const ctx = c.getContext('2d'); ctx.scale(dpr, dpr)
  const colors = ['#f7992a', '#ffb347', '#00a896', '#05d5bd', '#0b1b3a', '#ffffff', '#ff5d73']
  const ps = Array.from({ length: 110 }, () => {
    const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 9
    return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 5, w: 6 + Math.random() * 6, h: 4 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - .5) * .4, col: colors[(Math.random() * colors.length) | 0], life: 1 }
  })
  let raf
  const tick = () => {
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    let alive = 0
    for (const p of ps) {
      p.vy += .28; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life -= .006
      if (p.life <= 0 || p.y > innerHeight + 20) continue
      alive++
      ctx.save(); ctx.globalAlpha = Math.min(1, p.life * 1.6); ctx.translate(p.x, p.y); ctx.rotate(p.r)
      ctx.fillStyle = p.col; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore()
    }
    if (alive) raf = requestAnimationFrame(tick)
    else { cancelAnimationFrame(raf); c.remove() }
  }
  tick()
}
