import { catalog } from '../catalog'
import { face } from '../../shared/canvas'
import { coreRadius, goal, hz, radius, type Field, type Point, type Round } from './rules'

export type Spark = Point & { dx: number, dy: number, life: number, color: string }

const { main, counter, field: ground } = catalog.yanki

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
    ctx.fillStyle = main
    ctx.font = face(12)
    ctx.fillText(label, x, 17)
    ctx.font = face(22, 850)
    ctx.fillStyle = color
    ctx.fillText(String(value), x, 40)
  }
  stat('TUR', state.round, -1, main)
  stat('PUAN', state.score, 0, main)
  stat('HAYALET', state.ghosts.length, 1, counter)
  for (let i = 0; i < goal; i++) {
    ctx.fillStyle = i < state.collected ? '#ffffff' : main + '40'
    ctx.fillRect(center + (i - 2) * 17 - 7, 53, 14, 5)
  }

  ctx.translate(0, 60)
  ctx.scale(scale, scale)
  ctx.translate(24, 24)
  ctx.strokeStyle = main + '66'
  ctx.strokeRect(-17, -17, width + 34, height + 34)
  if (ticks < hz * 5) {
    ctx.font = face(16)
    ctx.fillStyle = main
    ctx.fillText('5 çekirdek topla. Sonraki turda izinden kaç!', width / 2, 26, width)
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
  // A white diamond with a dark edge cannot be taken for the round player.
  ctx.rotate(Math.PI / 4)
  const side = coreRadius * Math.SQRT2 * (reducedMotion ? 1.15 : 1.15 + Math.sin(ticks / 10) * 0.12)
  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = main
  ctx.lineWidth = 2.5
  ctx.fillRect(-side / 2, -side / 2, side, side)
  ctx.strokeRect(-side / 2, -side / 2, side, side)
  ctx.restore()

  function orb(points: readonly Point[], index: number, enemy: boolean, safe: boolean) {
    const color = enemy ? counter : main
    ctx.save()
    ctx.fillStyle = ctx.strokeStyle = color
    for (let i = reducedMotion || safe ? 0 : Math.min(index, 18); i > 0; i--) {
      const p = points[index - i]
      ctx.globalAlpha = (19 - i) / 65
      ctx.beginPath()
      ctx.arc(p.x * width, p.y * height, radius * (19 - i) / 21, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    ctx.translate(points[index].x * width, points[index].y * height)
    ctx.lineWidth = 2
    if (safe) {
      circle(radius, false)
    } else if (enemy) {
      circle(radius, true)
      ctx.strokeStyle = ground
      ctx.beginPath()
      ctx.moveTo(-3, -3)
      ctx.lineTo(3, 3)
      ctx.moveTo(3, -3)
      ctx.lineTo(-3, 3)
      ctx.stroke()
    } else {
      circle(radius, true)
      ctx.fillStyle = '#ffffff'
      circle(4.5, true)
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
