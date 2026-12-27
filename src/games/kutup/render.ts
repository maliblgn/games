import { catalog } from '../catalog'
import { face } from '../../shared/canvas'
import { depth, halfHeight, orbRadius, radius, score, width, type Obstacle, type Orb, type Run } from './rules'
import type { Particle } from './game'

const { field, main, counter, on } = catalog.kutup

export function draw(ctx: CanvasRenderingContext2D, unit: number, run: Run, obstacles: Obstacle[],
  orbs: Orb[], particles: Particle[], trail: number[], time: number, shake: number, touch: boolean) {
  const w = ctx.canvas.clientWidth
  const h = ctx.canvas.clientHeight
  const top = h * 0.74 / unit
  const bottom = h / unit - top
  const color = run.pole < 0 ? main : counter
  ctx.clearRect(0, 0, w, h)
  ctx.save()
  ctx.translate((w - width * unit) / 2, h * 0.74)
  ctx.scale(unit, unit)
  ctx.translate(shake * 24 * Math.sin(time * 160), shake * 18 * Math.cos(time * 127))

  function circle(x: number, y: number, r: number, fill: string) {
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  function sign(x: number, y: number, plus: boolean, fill: string) {
    ctx.fillStyle = fill
    ctx.fillRect(x - 5, y - 1, 10, 2)
    if (plus) ctx.fillRect(x - 1, y - 5, 2, 10)
  }

  for (const left of [true, false]) {
    ctx.save()
    if (!left) {
      ctx.translate(width, 0)
      ctx.scale(-1, 1)
    }
    const tint = left ? main : counter
    ctx.fillStyle = tint
    ctx.fillRect(-4, -top, 4, top + bottom)
    for (let y = run.distance % 96 - Math.ceil(top / 96) * 96; y < bottom; y += 96) {
      sign(-17, y, left, tint)
      ctx.fillRect(-10, y + 42, 5, 12)
    }
    ctx.restore()
  }

  for (const o of obstacles) {
    ctx.save()
    ctx.translate(o.side === 0 ? width / 2 : o.side < 0 ? 0 : width, run.distance - o.at)
    ctx.lineWidth = 2
    ctx.strokeStyle = on
    if (o.side) {
      ctx.scale(-o.side, 1)
      ctx.beginPath()
      ctx.moveTo(0, -halfHeight)
      ctx.lineTo(depth, 0)
      ctx.lineTo(0, halfHeight)
      ctx.closePath()
      ctx.fillStyle = on
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = field
      ctx.beginPath()
      ctx.moveTo(0, -22)
      ctx.lineTo(depth - 32, 0)
      ctx.lineTo(0, -9)
      ctx.fill()
    } else {
      circle(0, 0, halfHeight, on)
      ctx.stroke()
      ctx.rotate(time * 2)
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4)
        ctx.fillStyle = on
        ctx.fillRect(18, -3, 13, 6)
      }
      circle(0, 0, 10, field)
    }
    ctx.restore()
  }

  for (const o of orbs) {
    const y = run.distance - o.at
    circle(o.x, y, orbRadius, on)
    circle(o.x, y, 4, field)
  }
  for (let i = trail.length - 1; i >= 0; i--) {
    ctx.globalAlpha = (1 - i / trail.length) * 0.36
    circle(trail[i], i * 2.6, radius * (1 - i / trail.length), color)
  }
  ctx.globalAlpha = 1
  if (!run.dead) {
    circle(run.x, 0, radius, color)
    sign(run.x, 0, run.pole < 0, field)
  }
  for (const p of particles) {
    ctx.globalAlpha = p.life / 0.28
    circle(p.x, p.y, 2, p.color)
  }
  ctx.restore()

  ctx.save()
  const size = touch ? Math.min(18, (w - 56) / 20) : Math.min(18, w / 21, h / 18)
  ctx.font = face(size)
  ctx.textAlign = 'center'
  ctx.fillStyle = field
  ctx.fillRect(0, 0, w, touch ? 52 : size * 3)
  const center = w < 500 ? (w + 60) / 2 : w / 2
  const y = touch ? 32 : size * 1.85
  ctx.fillStyle = on
  ctx.fillText('Puan ' + score(run), center - size * 3, y, size * 10)
  circle(center + size * 3, y - size * .35, size * .46, on)
  circle(center + size * 3, y - size * .35, size * .2, field)
  ctx.fillStyle = on
  ctx.fillText(String(run.orbs), center + size * 5, y, size * 2.5)
  if (time < 4) {
    ctx.globalAlpha = Math.min(1, 4 - time)
    ctx.fillStyle = field
    ctx.fillRect(0, h * 0.84, w, size * 3)
    ctx.fillStyle = color
    ctx.font = face(size * 0.88)
    ctx.fillText(touch ? 'Kutbunu değiştirmek için dokun' : 'Boşluk veya dokunuşla kutbunu değiştir', w / 2, h * 0.84 + size * 1.8, w * 0.94)
  }
  ctx.restore()
}
