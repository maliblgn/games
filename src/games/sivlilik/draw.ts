import { GROUND, HOMES, LAUNCH_Y, type Point, type Side } from './rules'
import { type Ctx, glint, path, unit } from './art/paint'
export { lantern } from './art/paint'
export { sky, skyline } from './art/night'
export { arch, ground } from './art/portal'
export { character, type Pose, type Action } from './art/figure'

export function gauge(ctx: Ctx, side: Side, power: number) {
  ctx.save()
  const x = HOMES[side],
    facing = side ? -1 : 1
  const from = side ? 0 : Math.PI
  const sweep = Math.PI * (side ? -1 : 1)
  ctx.lineCap = 'round'
  ctx.lineWidth = 10
  ctx.strokeStyle = '#ffffff30'
  ctx.beginPath()
  ctx.arc(x, GROUND - 96, 96, from, from + sweep, !!side)
  ctx.stroke()
  ctx.strokeStyle = power > 0.8 ? '#fb7185' : power > 0.5 ? '#f59e0b' : '#34d399'
  ctx.beginPath()
  ctx.arc(x, GROUND - 96, 96, from, from + sweep * Math.max(0.02, power), !!side)
  ctx.stroke()
  // Short hint of the fixed throwing angle.
  ctx.setLineDash([2, 12])
  ctx.lineWidth = 5
  ctx.strokeStyle = '#fef3c7'
  ctx.beginPath()
  ctx.moveTo(x + facing * 72, LAUNCH_Y - 48)
  ctx.lineTo(x + facing * 96, LAUNCH_Y - 78)
  ctx.stroke()
  ctx.restore()
}

export { treat } from './art/treat'
export function trail(c: Ctx, side: Side, points: Point[]) {
  c.save()
  c.lineCap = 'round'
  const color = side ? '#ffc13c' : '#ff77a2'
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i],
      t = i / points.length
    c.beginPath()
    c.moveTo(a.x, a.y)
    c.lineTo(b.x, b.y)
    c.strokeStyle = color
    c.globalAlpha = t * 0.44
    c.lineWidth = t * 14
    c.stroke()
    c.strokeStyle = '#fff6bb'
    c.globalAlpha = t
    c.lineWidth = 3 * t
    c.stroke()
    if (i % 3 === 0) glint(c, b.x, b.y + 14 * Math.sin(i), 5 * t, '#fffadb')
  }
  c.restore()
}

export function petals(c: Ctx, time: number, wind: number) {
  for (let i = 0; i < 17; i++) {
    const x = unit(i, 8) * 1000 + Math.sin(time * 1.6 + i) * 18 + wind * 65 * Math.sin(time * 0.6 + i)
    const y = ((unit(i, 9) * 600 + time * 28) % 600) - 20
    c.save()
    c.translate(x, y)
    c.rotate(time * 2 + i)
    c.scale(1, 0.65 + 0.35 * Math.sin(time * 3 + i))
    path(c, 'M-6 0 Q-3 -6 6 -1 Q3 5 -6 0', '#ff91b6ca')
    c.restore()
  }
}

export type Spark = Point & {
  vx: number
  vy: number
  life: number
  color: string
  age?: number
  ray?: boolean
}

export function burst(sparks: Spark[], at: Point, amount: number) {
  const colors = ['#fff195', '#ff9b41', '#ff789d', '#fffbe0', '#52ffce']
  for (let i = 0; i < amount; i++) {
    const angle = i * 2.4,
      speed = 55 + Math.random() * 215
    sparks.push({
      ...at,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 80,
      life: 0.5 + Math.random() * 0.8,
      age: 0,
      ray: i % 3 === 0,
      color: colors[i % colors.length],
    })
  }
}

export function sparkle(c: Ctx, sparks: Spark[], dt: number) {
  c.save()
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i]
    s.life -= dt
    if (s.life <= 0) {
      sparks.splice(i, 1)
      continue
    }
    s.age = (s.age ?? 0) + dt
    s.vy += 260 * dt
    s.x += s.vx * dt
    s.y += s.vy * dt
    c.globalAlpha = Math.min(1, s.life * 2)
    if (s.ray && s.age < 0.32) {
      c.strokeStyle = s.color
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(s.x, s.y)
      c.lineTo(s.x - s.vx * 0.06, s.y - s.vy * 0.06)
      c.stroke()
    }
    glint(c, s.x, s.y, 4 + 3 * Math.sin(i + s.age * 12), s.color)
  }
  c.restore()
}
