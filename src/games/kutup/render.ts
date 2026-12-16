import { depth, halfHeight, orbRadius, radius, score, width, type Obstacle, type Orb, type Run } from './rules'
import type { Particle } from './game'

const cyan = '#47f3ff'
const pink = '#ff67cf'
const gold = '#ffe576'

export function draw(ctx: CanvasRenderingContext2D, unit: number, run: Run, obstacles: Obstacle[],
  orbs: Orb[], particles: Particle[], trail: number[], time: number, shake: number, touch: boolean) {
  const w = ctx.canvas.clientWidth
  const h = ctx.canvas.clientHeight
  const top = h * 0.74 / unit
  const bottom = h / unit - top
  const color = run.pole < 0 ? cyan : pink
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

  ctx.fillStyle = '#080e21'
  ctx.fillRect(0, -top, width, top + bottom)
  ctx.fillStyle = '#19203a'
  for (let y = run.distance % 40 - Math.ceil(top / 40) * 40; y < bottom; y += 40) {
    for (let x = 40; x < width; x += 40) ctx.fillRect(x - 1, y, 2, 2)
  }
  for (const left of [true, false]) {
    ctx.save()
    if (!left) {
      ctx.translate(width, 0)
      ctx.scale(-1, 1)
    }
    const tint = left ? cyan : pink
    const glow = ctx.createLinearGradient(0, 0, 90, 0)
    glow.addColorStop(0, tint + (tint === color ? '32' : '18'))
    glow.addColorStop(1, tint + '00')
    ctx.fillStyle = glow
    ctx.fillRect(0, -top, 90, top + bottom)
    ctx.fillStyle = tint
    ctx.shadowColor = tint
    ctx.shadowBlur = 12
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
    ctx.strokeStyle = '#ff6876'
    ctx.shadowColor = '#ff304d'
    ctx.shadowBlur = 12
    if (o.side) {
      ctx.scale(-o.side, 1)
      ctx.beginPath()
      ctx.moveTo(0, -halfHeight)
      ctx.lineTo(depth, 0)
      ctx.lineTo(0, halfHeight)
      ctx.closePath()
      ctx.fillStyle = '#671635'
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#ff8790'
      ctx.beginPath()
      ctx.moveTo(0, -22)
      ctx.lineTo(depth - 32, 0)
      ctx.lineTo(0, -9)
      ctx.fill()
    } else {
      circle(0, 0, halfHeight, '#44122e')
      ctx.stroke()
      ctx.rotate(time * 2)
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4)
        ctx.fillStyle = '#ff6476'
        ctx.fillRect(18, -3, 13, 6)
      }
      circle(0, 0, 10, '#ff8590')
    }
    ctx.restore()
  }

  ctx.shadowColor = gold
  ctx.shadowBlur = 14
  for (const o of orbs) {
    const y = run.distance - o.at
    circle(o.x, y, orbRadius, gold)
    circle(o.x, y, 4, '#fffce0')
  }
  ctx.shadowBlur = 0
  for (let i = trail.length - 1; i >= 0; i--) {
    ctx.globalAlpha = (1 - i / trail.length) * 0.36
    circle(trail[i], i * 2.6, radius * (1 - i / trail.length), color)
  }
  ctx.globalAlpha = 1
  if (!run.dead) {
    ctx.shadowColor = color
    ctx.shadowBlur = 18
    circle(run.x, 0, radius, color)
    sign(run.x, 0, run.pole < 0, '#080e21')
    ctx.shadowBlur = 0
  }
  for (const p of particles) {
    ctx.globalAlpha = p.life / 0.28
    circle(p.x, p.y, 2, p.color)
  }
  ctx.restore()

  ctx.save()
  const size = touch ? Math.min(18, (w - 56) / 20) : Math.min(18, w / 21, h / 18)
  ctx.font = 'bold ' + size + 'px monospace'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#070c1eed'
  ctx.fillRect(0, 0, w, touch ? 52 : size * 3)
  ctx.fillStyle = '#fff'
  ctx.fillText('PUAN ' + score(run), touch ? w * 0.45 : w / 2 - size * 3.5, touch ? 32 : size * 1.85, touch ? w * 0.5 : w)
  ctx.fillStyle = gold
  ctx.fillText('● ' + run.orbs, touch ? w * 0.83 : w / 2 + size * 5, touch ? 32 : size * 1.85, touch ? w * 0.25 : w)
  if (time < 4) {
    ctx.globalAlpha = Math.min(1, 4 - time)
    ctx.fillStyle = '#080e21ef'
    ctx.fillRect(0, h * 0.84, w, size * 3)
    ctx.fillStyle = color
    ctx.font = 'bold ' + size * 0.88 + 'px Arial'
    ctx.fillText(touch ? 'Kutbunu değiştirmek için dokun' : 'Boşluk veya dokunuşla kutbunu değiştir', w / 2, h * 0.84 + size * 1.8, w * 0.94)
  }
  ctx.restore()
}
