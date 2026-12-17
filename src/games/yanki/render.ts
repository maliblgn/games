import { coreRadius, goal, hz, radius, type Field, type Point, type Round } from './rules'

export type Spark = Point & { dx: number, dy: number, life: number, color: string }

const aqua = '#55ffec'
const rose = '#ff507b'
const gold = '#ffe471'

export function draw(ctx: CanvasRenderingContext2D, field: Field, scale: number,
  state: Round, path: Point[], core: Point, ticks: number, sparks: Spark[], shake: number, dead: boolean, mobile: boolean, reducedMotion: boolean) {
  const { width, height } = field
  const w = (width + 48) * scale
  ctx.clearRect(0, 0, w, (height + 48) * scale + 60)
  ctx.save()
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  const inset = mobile || w < 584 ? 52 : 0
  const center = (w + inset) / 2
  const gap = Math.min(160, (w - inset) / 3)
  function stat(label: string, value: number, offset: number, color: string) {
    const x = center + offset * gap
    ctx.fillStyle = '#bdc3db'
    ctx.font = 'bold 11px monospace'
    ctx.fillText(label, x, 17)
    ctx.font = 'bold 22px monospace'
    ctx.fillStyle = color
    ctx.fillText(String(value), x, 40)
  }
  stat('TUR', state.round, -1, aqua)
  stat('PUAN', state.score, 0, 'white')
  stat('HAYALET', state.ghosts.length, 1, rose)
  for (let i = 0; i < goal; i++) {
    ctx.fillStyle = i < state.collected ? gold : '#484965'
    ctx.fillRect(center + (i - 2) * 15 - 5, 55, 10, 3)
  }

  ctx.translate(0, 60)
  ctx.scale(scale, scale)
  ctx.translate(24, 24)
  ctx.strokeStyle = '#63e5ff33'
  ctx.strokeRect(-17, -17, width + 34, height + 34)
  if (ticks < hz * 5) {
    ctx.font = 'bold 15px Arial'
    ctx.fillStyle = '#dbdef9'
    ctx.fillText('5 çekirdek topla. Sonraki turda izinden kaç!', width / 2, 26)
  }
  if (!reducedMotion && shake) ctx.translate((Math.random() * 2 - 1) * shake, (Math.random() * 2 - 1) * shake)

  function circle(r: number, fill: boolean) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    if (fill) ctx.fill()
    else ctx.stroke()
  }

  ctx.save()
  ctx.translate(core.x * width, core.y * height)
  ctx.strokeStyle = ctx.shadowColor = gold
  ctx.shadowBlur = 15
  ctx.lineWidth = 1.5
  circle(reducedMotion ? 16 : 16 + Math.sin(ticks / 10) * 2, false)
  ctx.rotate(Math.PI / 4)
  ctx.fillStyle = gold
  const side = coreRadius * Math.SQRT2
  ctx.fillRect(-side / 2, -side / 2, side, side)
  ctx.fillStyle = 'white'
  ctx.fillRect(-3, -3, 6, 6)
  ctx.restore()

  function orb(points: readonly Point[], index: number, enemy: boolean, safe: boolean) {
    const color = enemy ? rose : aqua
    ctx.save()
    ctx.fillStyle = ctx.strokeStyle = color
    const opacity = safe ? 0.34 : 1
    for (let i = reducedMotion ? 0 : Math.min(index, 18); i > 0; i--) {
      const p = points[index - i]
      ctx.globalAlpha = opacity * (19 - i) / 65
      ctx.beginPath()
      ctx.arc(p.x * width, p.y * height, radius * (19 - i) / 21, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = opacity
    ctx.translate(points[index].x * width, points[index].y * height)
    ctx.shadowColor = color
    ctx.shadowBlur = 15
    ctx.lineWidth = 2
    circle(radius, true)
    ctx.shadowBlur = 0
    if (enemy) {
      ctx.fillStyle = '#370e34'
      circle(radius - 3, true)
      ctx.beginPath()
      ctx.moveTo(-3, -3)
      ctx.lineTo(3, 3)
      ctx.moveTo(3, -3)
      ctx.lineTo(-3, 3)
      ctx.stroke()
    } else {
      ctx.fillStyle = 'white'
      circle(6, true)
    }
    ctx.restore()
  }
  for (const g of state.ghosts) orb(g.path, g.index, true, g.safe)
  if (!dead) orb(path, path.length - 1, false, false)
  for (const s of sparks) {
    ctx.globalAlpha = s.life / 18
    ctx.fillStyle = s.color
    ctx.fillRect(s.x * width - 2, s.y * height - 2, 4, 4)
  }
  ctx.restore()
}
