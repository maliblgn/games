import { difficulty, recharge, type Point, type Stats } from './rules'
import type { Enemy, Spark } from './game'

const lime = '#c0ff49'
const coral = '#ff526d'
const ship = new Path2D('M19 0 L-13 12 L-6 0 L-13 -12 Z')
const drone = new Path2D('M0 -17 L17 0 L0 17 L-17 0 Z M0 -8 L-8 0 L0 8 L8 0 Z')
const runner = new Path2D('M18 0 L3 14 L-5 14 L9 0 L-5 -14 L3 -14 Z M3 0 L-10 13 L-17 13 L-5 0 L-17 -13 L-10 -13 Z')

type Scene = {
  width: number, height: number, scale: number, hud: number, player: Point, end: Point, trail?: Point,
  stats: Stats, time: number, enemies: Enemy[], sparks: Spark[], shield: number, shake: number, aiming: boolean,
}

export function draw(c: CanvasRenderingContext2D, scene: Scene) {
  const { width, height, player, end, trail, stats, time, shield, shake } = scene
  const { intensity } = difficulty(stats.score, stats.chain)
  const { scale, hud } = scene
  const w = width * scale
  c.clearRect(0, 0, w, height * scale + hud)
  c.save()
  c.translate(0, hud)
  c.scale(scale, scale)
  c.fillStyle = `rgba(77, 27, 153, ${0.42 * intensity})`
  c.fillRect(0, 0, width, height)
  c.save()
  if (shake) c.translate((Math.random() - 0.5) * shake * 60, (Math.random() - 0.5) * shake * 60)

  function ring(p: Point, r: number, color: string, progress = 1) {
    c.beginPath()
    c.arc(p.x, p.y, r, -Math.PI / 2, Math.PI * (2 * progress - 0.5))
    c.strokeStyle = color
    c.lineWidth = 2
    c.stroke()
  }

  c.beginPath()
  c.moveTo(player.x, player.y)
  c.lineTo((trail ?? end).x, (trail ?? end).y)
  c.strokeStyle = trail ? lime : stats.cooldown ? '#ffffff44' : '#c0ff49aa'
  c.lineWidth = trail ? 9 : scene.aiming ? 4 : 1.5
  c.stroke()
  if (!trail) ring(end, scene.aiming ? 11 : 4, stats.cooldown ? '#ffffff55' : lime)
  for (const e of scene.enemies) {
    c.save()
    const color = e.runner ? '#ffb34a' : coral
    if (e.warning > 0) {
      ring(e, 18 + 20 * e.warning, color, Math.min(1, e.warning / 0.65))
      c.globalAlpha = 0.5 + Math.sin(time * 26) * 0.3
    }
    c.translate(e.x, e.y)
    const target = e.warning > 0 ? player : e.target ?? player
    if (e.runner) c.rotate(Math.atan2(target.y - e.y, target.x - e.x))
    c.shadowBlur = 15
    c.shadowColor = c.fillStyle = color
    c.fill(e.runner ? runner : drone)
    if (!e.runner) {
      c.fillStyle = '#fff'
      c.fillRect(-2, -2, 4, 4)
    }
    c.restore()
  }
  for (const s of scene.sparks) {
    c.globalAlpha = s.life / 0.3
    c.fillStyle = s.vx > 0 ? lime : coral
    c.fillRect(s.x, s.y, 4, 4)
  }
  c.globalAlpha = 1
  if (shield) ring(player, 22, '#ffffffaa', shield / 1.2)
  if (stats.cooldown) {
    const y = player.y < 34 ? player.y + 26 : player.y - 28
    c.fillStyle = '#55566e'
    c.fillRect(player.x - 18, y, 36, 4)
    c.fillStyle = lime
    c.fillRect(player.x - 18, y, 36 * (1 - stats.cooldown / recharge), 4)
  }
  c.translate(player.x, player.y)
  c.rotate(trail ? Math.atan2(player.y - trail.y, player.x - trail.x)
    : Math.atan2(end.y - player.y, end.x - player.x))
  c.shadowBlur = 20
  c.shadowColor = c.fillStyle = stats.cooldown ? '#b3b6ca' : lime
  c.fill(ship)
  c.restore()

  c.textAlign = 'center'
  c.font = hud ? 'bold 22px Arial' : 'bold 15px Arial'
  if (time < 3.5 && !stats.score && stats.lives === 3) {
    c.fillStyle = 'white'
    c.fillText(hud ? 'Basılı tut, sürükle, bırak' : 'Tıkla: içinden geç', width / 2, height / 2 - 55)
  }
  c.restore()
  c.textAlign = 'center'
  if (hud) {
    const column = (w - 56) / 4
    c.font = 'bold 18px Arial'
    c.fillStyle = coral
    c.fillText('♥'.repeat(stats.lives) + '♡'.repeat(3 - stats.lives), 56 + column * 0.5, 33, column - 4)
    c.fillStyle = 'white'
    c.font = 'bold 14px Arial'
    c.fillText(Math.floor(time) + ' sn', w - column / 2, 32, column - 4)
    c.font = 'bold 11px Arial'
    c.fillText('PUAN', 56 + column * 1.5, 18)
    c.fillText('ZİNCİR', 56 + column * 2.5, 18)
    c.font = 'bold 21px Arial'
    c.fillText(String(stats.score), 56 + column * 1.5, 41, column - 4)
    c.fillStyle = lime
    c.fillText('×' + stats.chain, 56 + column * 2.5, 41, column - 4)
    return
  }
  c.font = 'bold 15px Arial'
  c.fillStyle = '#adb4cd'
  c.fillText('PUAN', width / 2 - 65, 32)
  c.fillText('ZİNCİR', width / 2 + 65, 32)
  c.font = '900 italic 30px Arial'
  c.fillStyle = 'white'
  c.fillText(String(stats.score), width / 2 - 65, 65)
  c.fillStyle = lime
  c.fillText('×' + stats.chain, width / 2 + 65, 65)
  c.textAlign = 'left'
  c.font = 'bold 26px Arial'
  c.fillStyle = coral
  c.fillText('♥'.repeat(stats.lives) + '♡'.repeat(3 - stats.lives), 28, 51)
  c.textAlign = 'right'
  c.font = 'bold 16px monospace'
  c.fillStyle = '#ccd3e7'
  c.fillText(Math.floor(time) + ' sn', width - 28, 48)
}
