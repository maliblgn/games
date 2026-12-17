import type { Spark } from './game'
import {
  type arena, heavyThreshold, radius, speed, threshold, type Ball, type Enemy, type Point, type Stats,
} from './rules'

const cyan = '#51ffea'
const gold = '#ffbf47'
const red = '#ff547e'
const dark = '#0c1024'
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
    ctx.font = 'bold ' + size + 'px monospace'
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
    const color = e.heavy ? gold : red
    const r = radius(e)
    if (e.warning > 0) {
      circle(e, 18, dark, color + '55')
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
      circle({ x: 0, y: 0 }, 12, dark, '#fff0bd')
    } else {
      ctx.beginPath()
      ctx.moveTo(r, 0)
      ctx.lineTo(-r, -r)
      ctx.lineTo(-8, 0)
      ctx.lineTo(-r, r)
      ctx.closePath()
      ctx.fill()
    }
    ctx.fillStyle = e.heavy ? color : dark
    ctx.fillRect(-2, -5, 5, 10)
    ctx.restore()
  }

  const velocity = speed(ball)
  const active = velocity > threshold
  const tint = velocity > heavyThreshold ? gold : active ? cyan : '#8895bc'
  trail.forEach((p, i) => {
    ctx.globalAlpha = i / 40
    circle(p, 2 + i * 0.77, tint, tint)
  })
  ctx.globalAlpha = 1
  const dx = ball.x - player.x
  const dy = ball.y - player.y
  ctx.save()
  ctx.translate(player.x, player.y)
  ctx.rotate(Math.atan2(dy, dx))
  ctx.lineWidth = 2
  ctx.strokeStyle = tint
  for (let i = 12; i < Math.hypot(dx, dy); i += 10) {
    ctx.beginPath()
    ctx.ellipse(i, 0, 6, i % 20 === 12 ? 4 : 2, 0, 0, tau)
    ctx.stroke()
  }
  ctx.restore()

  if (stats.shield) circle(player, 23, '#52ffed22', cyan)
  circle(ball, 19, dark, tint)
  ctx.shadowColor = tint
  ctx.shadowBlur = active ? 24 : 0
  circle(ball, 15, active ? tint : '#424d74', tint)
  circle(ball, 7, active ? 'white' : dark, tint)
  ctx.shadowBlur = 0
  circle(player, 12, dark, cyan)
  circle(player, 6, 'white', cyan)
  for (const s of sparks) {
    ctx.globalAlpha = s.life / 0.3
    ctx.fillStyle = s.color
    ctx.fillRect(s.x, s.y, 4, 4)
  }
  ctx.restore()

  ctx.save()
  const center = width / 2 + (top || width < 352 ? 26 : 0)
  ctx.fillStyle = '#070b1dcc'
  ctx.fillRect(center - 124, 9, 248, 37)
  for (let i = 0; i < 3; i++) {
    circle({ x: center - 105 + 16 * i, y: 27 }, 5, i < stats.lives ? red : dark, red)
  }
  label(String(stats.score), center, 28, 22, 'white')
  label('×' + Math.max(1, stats.chain), center + 88, 28, 20, cyan)
  ctx.fillStyle = '#394366'
  ctx.fillRect(center - 120, 46, 240, 4)
  ctx.fillStyle = tint
  ctx.fillRect(center - 120, 46, Math.min(240, velocity * 0.3), 4)
  for (const [limit, color] of [[threshold, cyan], [heavyThreshold, gold]] as const) {
    ctx.fillStyle = color
    ctx.fillRect(center - 120 + limit * 0.3, 43, 3, 10)
  }
  if (elapsed < 5 || enemies.some(e => e.heavy && e.warning > 0)) {
    const heavy = elapsed >= 5
    ctx.fillStyle = '#070b1deb'
    const hintY = height - (top ? 18 : 49)
    ctx.fillRect(width / 2 - 190, hintY - 18, 380, 36)
    label(heavy ? 'Ağır düşman için topu altın renge ulaştır' : 'Daire çiz • Top parlayınca vur', width / 2, hintY, 15, heavy ? gold : cyan)
  }
  ctx.restore()
}
