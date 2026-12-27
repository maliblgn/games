import { catalog } from '../catalog'
import { face, hearts } from '../../shared/canvas'
import type { Spark } from './game'
import {
  type arena, heavyThreshold, radius, speed, threshold, type Ball, type Enemy, type Point, type Stats,
} from './rules'

const { main, counter, field } = catalog.balyoz
const tau = 2 * Math.PI

export function draw(
  ctx: CanvasRenderingContext2D, { width, height, top, scale }: ReturnType<typeof arena>, player: Point, ball: Ball,
  enemies: Enemy[], sparks: Spark[], trail: Point[], stats: Stats, elapsed: number, shake: number,
) {
  function circle(p: Point, r: number, fill: string, stroke: string) {
    ctx.beginPath()
    ctx.arc(p.x, p.y, r, 0, tau)
    ctx.fillStyle = fill
    ctx.fill()
    ctx.strokeStyle = stroke
    ctx.lineWidth = 2
    ctx.stroke()
  }

  function label(text: string, x: number, y: number, size: number, color: string) {
    ctx.fillStyle = color
    ctx.font = face(size)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, x, y, width - 16)
  }

  ctx.clearRect(0, 0, width, height)
  ctx.save()
  ctx.translate(0, top)
  ctx.scale(scale, scale)
  if (shake) ctx.translate((Math.random() - 0.5) * shake * 80, (Math.random() - 0.5) * shake * 80)
  for (const e of enemies) {
    const color = counter
    const r = radius(e)
    if (e.warning > 0) {
      if (e.heavy) circle(e, 23, field, color)
      circle(e, 18, field, color + '55')
      ctx.beginPath()
      ctx.arc(e.x, e.y, 18, -tau / 4, tau * (0.75 - e.warning / 0.85))
      ctx.strokeStyle = color
      ctx.stroke()
      label('!', e.x, e.y, 20, color)
      continue
    }
    ctx.save()
    ctx.translate(e.x, e.y)
    ctx.rotate(Math.atan2(player.y - e.y, player.x - e.x))
    ctx.fillStyle = color
    if (e.heavy) {
      ctx.beginPath()
      for (let i = 0; i < 6; i++) ctx.lineTo(r * Math.cos(tau * i / 6), r * Math.sin(tau * i / 6))
      ctx.closePath()
      ctx.fill()
      circle({ x: 0, y: 0 }, 12, field, counter)
    } else {
      ctx.beginPath()
      ctx.moveTo(r, 0)
      ctx.lineTo(-r, -r)
      ctx.lineTo(-8, 0)
      ctx.lineTo(-r, r)
      ctx.closePath()
      ctx.fill()
    }
    ctx.fillStyle = e.heavy ? color : field
    ctx.fillRect(-2, -5, 5, 10)
    ctx.restore()
  }

  const velocity = speed(ball)
  const active = velocity > threshold
  trail.forEach((p, i) => {
    ctx.globalAlpha = i / 40
    circle(p, 2 + i * 0.77, main, main)
  })
  ctx.globalAlpha = 1
  const dx = ball.x - player.x
  const dy = ball.y - player.y
  ctx.save()
  ctx.translate(player.x, player.y)
  ctx.rotate(Math.atan2(dy, dx))
  ctx.lineWidth = 2
  ctx.strokeStyle = main
  for (let i = 12; i < Math.hypot(dx, dy); i += 10) {
    ctx.beginPath()
    ctx.ellipse(i, 0, 6, i % 20 === 12 ? 4 : 2, 0, 0, tau)
    ctx.stroke()
  }
  ctx.restore()

  if (stats.shield) circle(player, 23, main + '22', main)
  if (velocity > heavyThreshold) circle(ball, 24, field, main)
  circle(ball, 19, active ? main : field, main)
  circle(player, 12, main, main)
  circle(player, 6, field, main)
  for (const s of sparks) {
    ctx.globalAlpha = s.life / 0.3
    ctx.fillStyle = s.color
    ctx.fillRect(s.x, s.y, 4, 4)
  }
  ctx.restore()

  ctx.save()
  const center = (width + (top || width < 370 ? 60 : 0)) / 2
  ctx.fillStyle = field
  ctx.globalAlpha = top ? 1 : .85
  ctx.fillRect(center - 124, 9, 248, 44)
  ctx.globalAlpha = 1
  hearts(ctx, center - 116, 20, stats.lives, main, 1)
  label(String(stats.score), center, 28, 22, main)
  label('×' + Math.max(1, stats.chain), center + 88, 28, 20, main)
  ctx.fillStyle = main + '40'
  ctx.fillRect(center - 120, 46, 240, 4)
  ctx.fillStyle = main
  ctx.fillRect(center - 120, 46, Math.min(240, velocity * 0.3), 4)
  for (const [limit, color] of [[threshold, main], [heavyThreshold, counter]] as const) {
    ctx.fillStyle = color
    ctx.fillRect(center - 120 + limit * 0.3, 43, 3, 10)
  }
  if (elapsed < 5 || enemies.some(e => e.heavy && e.warning > 0)) {
    const heavy = elapsed >= 5
    ctx.fillStyle = field + 'e6'
    const hintY = height - (top ? 18 : 49)
    ctx.fillRect(width / 2 - 190, hintY - 18, 380, 36)
    label(heavy ? 'Ağır düşman için topun halkasını bekle' : 'Daire çiz, top dolunca vur', width / 2, hintY, 15, main)
  }
  ctx.restore()
}
