import { offset, perfectFraction, radius, TAU, type Point, type target } from './rules'

const blue = '#38bdf8'
const green = '#10b981'
const gold = '#facc15'
const red = '#f43f5e'
const zero = { x: 0, y: 0 }

export function painter(c: CanvasRenderingContext2D) {
  function arc(p: Point, r: number, color: string, width: number, start = 0, end = TAU, glow = 0) {
    c.beginPath()
    c.arc(p.x, p.y, r, start, end)
    c.strokeStyle = c.shadowColor = color
    c.shadowBlur = glow
    c.lineWidth = width
    c.stroke()
    c.shadowBlur = 0
  }

  function dot(p: Point, size: number, color: string, glow = 0) {
    c.beginPath()
    c.arc(p.x, p.y, size, 0, TAU)
    c.fillStyle = c.shadowColor = color
    c.shadowBlur = glow
    c.fill()
    c.shadowBlur = 0
  }

  const stars = Array.from({ length: 310 }, () => ({
    x: Math.random(), y: Math.random(), size: Math.random() ** 3 * 1.45 + 0.3,
  }))

  function sky(w: number, h: number, time: number) {
    c.fillStyle = '#050508'
    c.fillRect(0, 0, w, h)
    const light = c.createRadialGradient(w/2, h/2, 0, w/2, h/2, Math.max(w,h)*0.56)
    light.addColorStop(0, '#0b2844')
    light.addColorStop(0.56, '#07101e')
    light.addColorStop(1, '#05050800')
    c.fillStyle = light
    c.fillRect(0, 0, w, h)
    stars.forEach(({ x, y, size }, i) => {
      c.globalAlpha = 0.45 + 0.26 * Math.sin(time + i)
      dot({ x: x*w, y: y*h }, size, i % 4 ? '#abe0ff' : '#ffffff')
    })
    c.globalAlpha = 1
    c.translate(w/2, h/2)
    c.lineCap = 'round'
  }

  function ring(p: Point, t: number) {
    const phase = t * 0.46 % 1
    c.globalAlpha = (1 - phase) * 0.23
    arc(p, radius + phase * 26, blue, 0.6)
    c.globalAlpha = 1
    arc(p, radius, '#589ccc', 1.25)
    arc(p, radius - 3, '#38bdf830', 0.6)
    c.setLineDash([0.4, 4])
    arc(p, radius + 5, '#80ccff70', 0.65)
    c.setLineDash([])
  }

  function goal(p: ReturnType<typeof target>) {
    arc(p, radius, '#47647d', 1.3)
    dot(p, 2, '#7395ab')
    for (const fraction of [1, perfectFraction]) {
      const color = fraction === 1 ? green : gold
      const a = p.halfArc * fraction
      arc(p, radius, color, 7, p.facing - a, p.facing + a, 16)
      arc(p, radius, '#ffffff77', 1.4, p.facing - a, p.facing + a)
    }
  }

  function spike(p: Point, a: number) {
    c.save()
    c.translate(p.x, p.y)
    c.rotate(a)
    for (const step of [-0.12, 0, 0.12]) {
      c.save()
      c.rotate(step)
      c.beginPath()
      c.moveTo(radius - 6, -5)
      c.lineTo(radius + 11, 0)
      c.lineTo(radius - 6, 5)
      c.closePath()
      c.fillStyle = c.shadowColor = red
      c.shadowBlur = 12
      c.fill()
      c.restore()
    }
    c.restore()
  }

  function orb(p: Point) {
    dot(p, 7, blue, 22)
    dot(p, 5, '#acf3ff', 10)
    dot({ x: p.x - 1, y: p.y - 1 }, 3.5, '#fff')
  }

  function menu(t: number, size: number) {
    c.scale(size / 160, size / 160)
    ring(zero, t)
    for (let i = 1; i <= 4; i++) {
      arc(zero, radius + i * 16, '#5ba3ce29', 0.32)
    }
    const a = t * 0.42 - 0.72
    for (let i = 0; i < 60; i++) {
      c.globalAlpha = (1 - i / 60) ** 2
      arc(zero, radius, blue, 3 - i * 0.045, a - (i + 1)*0.024, a - i*0.024)
    }
    c.globalAlpha = 1
    orb(offset(zero, a, radius))
    arc(zero, radius, green, 2.6, a+2.74, a+3.54, 18)
    arc(zero, radius, gold, 2.6, a+3.03, a+3.25, 12)
  }

  function burst(p: Point, age: number, success: boolean) {
    if (age > 0.65) return
    c.globalAlpha = 1 - age / 0.65
    if (success) arc(p, 6 + age * 130, gold, 2)
    for (let i = 0; i < 30; i++) {
      const pos = offset(p, i * 2.4, age * (54 + (i * 43 % 110)))
      dot(pos, 1 + i % 3, i % 4 ? success ? gold : blue : 'white')
    }
    c.globalAlpha = 1
  }

  return { sky, menu, ring, goal, spike, burst, orb, dot }
}
