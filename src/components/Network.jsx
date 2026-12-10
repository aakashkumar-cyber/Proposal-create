import { useEffect, useRef } from 'react'

// Living background: drifting nodes joined by lines, cursor-reactive, with "access granted" pulse rings.
export default function Network({ dark = false, absolute = false, density = 0.00009 }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current
    const ctx = c.getContext('2d')
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w = 0, h = 0, raf = 0, nodes = [], pulses = [], last = 0
    const mouse = { x: -999, y: -999 }
    const col = dark
      ? { line: '94,234,212', dot: '255,255,255', hot: '247,153,42' }
      : { line: '11,27,58', dot: '247,153,42', hot: '0,168,150' }

    const size = () => {
      const r = c.parentElement.getBoundingClientRect()
      w = absolute ? r.width : window.innerWidth
      h = absolute ? r.height : window.innerHeight
      c.width = w * dpr; c.height = h * dpr; c.style.width = w + 'px'; c.style.height = h + 'px'
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = Math.min(90, Math.max(18, Math.floor(w * h * density)))
      nodes = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35, r: 1.4 + Math.random() * 2 }))
    }
    const move = e => { const r = c.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top }
    const leave = () => { mouse.x = mouse.y = -999 }
    let clearT = 0
    // a tap/click scatters the nodes and sends pulse rings from that point (the touch equivalent of the cursor effect)
    const tap = e => {
      const r = c.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top
      for (let i = 0; i < 3; i++) pulses.push({ x: mouse.x, y: mouse.y, r: 4 + i * 10, a: .8 - i * .15 })
      clearTimeout(clearT); if (e.pointerType !== 'mouse') clearT = setTimeout(leave, 900)
    }

    const frame = t => {
      raf = requestAnimationFrame(frame)
      if (document.hidden || t - last < 30) return
      last = t
      ctx.clearRect(0, 0, w, h)
      for (const n of nodes) {
        n.x += n.vx; n.y += n.vy
        if (n.x < 0 || n.x > w) n.vx *= -1
        if (n.y < 0 || n.y > h) n.vy *= -1
        const dx = n.x - mouse.x, dy = n.y - mouse.y, d = Math.hypot(dx, dy)
        if (d < 120 && d > 0) { n.x += (dx / d) * 1.2; n.y += (dy / d) * 1.2 }
      }
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y)
          if (d < 150) {
            ctx.strokeStyle = `rgba(${col.line},${(1 - d / 150) * (dark ? .35 : .13)})`
            ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke()
          }
        }
        const md = Math.hypot(a.x - mouse.x, a.y - mouse.y)
        if (md < 170) {
          ctx.strokeStyle = `rgba(${col.hot},${(1 - md / 170) * .55})`
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke()
        }
        ctx.fillStyle = `rgba(${md < 120 ? col.hot : col.dot},${dark ? .85 : .55})`
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 6.283); ctx.fill()
      }
      if (Math.random() < .015 && pulses.length < 12) {
        const n = nodes[(Math.random() * nodes.length) | 0]
        pulses.push({ x: n.x, y: n.y, r: 4, a: .7 })
      }
      pulses = pulses.filter(p => p.a > .02)
      for (const p of pulses) {
        p.r += 1.6; p.a *= .965
        ctx.strokeStyle = `rgba(${col.hot},${p.a})`; ctx.lineWidth = 2
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.stroke()
      }
    }
    size()
    if (reduce) { frame(100); cancelAnimationFrame(raf) } else raf = requestAnimationFrame(frame)
    window.addEventListener('resize', size)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerdown', tap)
    document.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', size)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', tap); clearTimeout(clearT)
      document.removeEventListener('pointerleave', leave)
    }
  }, [dark, absolute, density])
  return <canvas ref={ref} className={'network' + (absolute ? ' abs' : '')} aria-hidden="true" />
}
