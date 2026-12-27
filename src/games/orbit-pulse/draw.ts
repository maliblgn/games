import { catalog } from '../catalog'
import { face } from '../../shared/canvas'
import { offset, perfectFraction, radius, TAU, type Point, type target } from './rules'

const { field, main, counter } = catalog['orbit-pulse']

export function painter(c: CanvasRenderingContext2D) {
  function arc(p: Point, r: number, color: string, width: number, start = 0, end = TAU) {
    c.beginPath()
    c.arc(p.x, p.y, r, start, end)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }

  function dot(p: Point, size: number, color: string) {
    c.beginPath()
    c.arc(p.x, p.y, size, 0, TAU)
    c.fillStyle = color
    c.fill()
  }

  function sky(w: number, h: number) {
    c.clearRect(0, 0, w, h)
    c.translate(w / 2, h / 2)
    c.lineCap = 'round'
  }

  function ring(p: Point, stats?: { score: number, combo: number }) {
    arc(p, radius, main, 3)
    if (!stats) return
    c.textAlign = 'center'
    c.fillStyle = main
    c.font = face(52, 850)
    c.fillText(String(stats.score), p.x, p.y + 10, radius * 1.7)
    c.font = face(16)
    c.fillText(stats.combo + ' KOMBO', p.x, p.y + 34)
  }

  function goal(p: ReturnType<typeof target>) {
    arc(p, radius, main + '99', 3)
    arc(p, radius, counter, 10, p.facing - p.halfArc, p.facing + p.halfArc)
    const perfect = p.halfArc * perfectFraction
    arc(p, radius, main, 16, p.facing - perfect, p.facing + perfect)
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
      c.fillStyle = main
      c.fill()
      c.restore()
    }
    c.restore()
  }

  function orb(p: Point) {
    dot(p, 10, field)
    dot(p, 8, counter)
  }

  function burst(p: Point, age: number, success: boolean) {
    if (age > 0.65) return
    c.globalAlpha = 1 - age / 0.65
    if (success) arc(p, 6 + age * 130, counter, 2)
    for (let i = 0; i < 30; i++) {
      const pos = offset(p, i * 2.4, age * (54 + (i * 43 % 110)))
      dot(pos, 1 + i % 3, success ? counter : main)
    }
    c.globalAlpha = 1
  }

  return { sky, ring, goal, spike, burst, orb, dot }
}
