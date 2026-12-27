import { catalog } from '../catalog'
import { face, hearts } from '../../shared/canvas'
import { difficulty, recharge, type Point, type Stats } from './rules'
import { shardLife, type Enemy, type Spark } from './game'

const { field, main: ink, counter: red } = catalog.atilim
const blue = '#2438a8'
const quiet = '#6f7d1c'
const ship = new Path2D('M21 0 L-14 13 L-7 0 L-14 -13 Z')
const drone = new Path2D('M0 -18 L18 0 L0 18 L-18 0 Z')
const runner = new Path2D('M19 0 L3 15 L-6 15 L8 0 L-6 -15 L3 -15 Z M3 0 L-11 14 L-19 14 L-6 0 L-19 -14 L-11 -14 Z')

type Scene = {
  width: number, height: number, scale: number, hud: number, player: Point, end: Point, trail?: Point,
  stats: Stats, time: number, enemies: Enemy[], sparks: Spark[], shield: number, shake: number, aiming: boolean,
}

export function draw(c: CanvasRenderingContext2D, scene: Scene) {
  const { width, height, player, end, trail, stats, time, shield, shake, scale, hud } = scene
  const { intensity } = difficulty(stats.score, stats.chain)
  const w = width * scale
  c.clearRect(0, 0, w, height * scale + hud)
  // A long chain warms the ground.
  c.fillStyle = `rgba(255, 196, 0, ${0.55 * intensity})`
  c.fillRect(0, 0, w, height * scale + hud)
  c.save()
  c.translate(0, hud)
  c.scale(scale, scale)
  c.save()
  if (shake) c.translate((Math.random() - 0.5) * shake * 60, (Math.random() - 0.5) * shake * 60)

  function ring(p: Point, r: number, color: string, line = 3, progress = 1) {
    c.beginPath()
    c.arc(p.x, p.y, r, -Math.PI / 2, Math.PI * (2 * progress - 0.5))
    c.strokeStyle = color
    c.lineWidth = line
    c.stroke()
  }

  const heading = trail ? Math.atan2(player.y - trail.y, player.x - trail.x)
    : Math.atan2(end.y - player.y, end.x - player.x)
  if (trail) {
    // The dash leaves a solid wedge, widest at the ship.
    const nx = Math.sin(heading) * 12, ny = -Math.cos(heading) * 12
    c.fillStyle = ink
    c.globalAlpha = 0.28
    c.beginPath()
    c.moveTo(trail.x, trail.y)
    c.lineTo(player.x + nx, player.y + ny)
    c.lineTo(player.x - nx, player.y - ny)
    c.fill()
    c.globalAlpha = 1
  } else {
    c.beginPath()
    c.moveTo(player.x, player.y)
    c.lineTo(end.x, end.y)
    c.strokeStyle = stats.cooldown ? quiet : ink
    c.lineWidth = scene.aiming ? 5 : 2
    c.setLineDash(stats.cooldown ? [3, 9] : [])
    c.stroke()
    c.setLineDash([])
    ring(end, scene.aiming ? 12 : 6, stats.cooldown ? quiet : ink)
  }

  for (const e of scene.enemies) {
    const color = e.runner ? blue : red
    if (e.warning > 0) ring(e, 20 + 20 * e.warning, color, 3, Math.min(1, e.warning / 0.65))
    c.save()
    c.translate(e.x, e.y)
    const target = e.warning > 0 ? player : e.target ?? player
    if (e.runner) c.rotate(Math.atan2(target.y - e.y, target.x - e.x))
    const shape = e.runner ? runner : drone
    if (e.warning > 0) {
      c.strokeStyle = color
      c.lineWidth = 2.5
      c.stroke(shape)
    } else {
      c.fillStyle = color
      c.fill(shape)
      if (!e.runner) {
        c.fillStyle = field
        c.beginPath()
        c.arc(0, 0, 5, 0, Math.PI * 2)
        c.fill()
      }
    }
    c.restore()
  }

  for (const s of scene.sparks) {
    const left = s.life / shardLife
    c.save()
    c.translate(s.x, s.y)
    c.rotate(Math.atan2(s.vy, s.vx) + left * 5)
    c.scale(left, left)
    c.fillStyle = s.runner ? blue : red
    c.beginPath()
    c.moveTo(s.size, 0)
    c.lineTo(-s.size, s.size * 0.7)
    c.lineTo(-s.size * 0.5, -s.size)
    c.fill()
    c.restore()
  }

  if (shield) ring(player, 25, ink, 3, shield / 1.2)
  if (stats.cooldown) ring(player, 25, ink, 4, 1 - stats.cooldown / recharge)
  c.save()
  c.translate(player.x, player.y)
  c.rotate(heading)
  if (trail) c.scale(1.35, 0.8)
  c.globalAlpha = stats.cooldown ? 0.6 : 1
  c.fillStyle = ink
  c.fill(ship)
  c.restore()

  c.textAlign = 'center'
  c.fillStyle = ink
  if (time < 3.5 && !stats.score && stats.lives === 3) {
    c.font = face(hud ? 26 : 20)
    c.fillText(hud ? 'Basılı tut, sürükle, bırak' : 'Tıkla, içinden geç', width / 2, height / 2 - 60)
  }
  c.restore()
  c.restore()

  c.textBaseline = 'middle'
  c.fillStyle = ink
  const seconds = Math.floor(time) + ' sn'
  if (hud) {
    hearts(c, 64, 20, stats.lives, ink, 1)
    c.textAlign = 'center'
    c.font = face(28, 850)
    c.fillText(String(stats.score), w * 0.53, 30, w * 0.22)
    c.font = face(20, 800)
    c.fillText('×' + stats.chain, w * 0.74, 30)
    c.textAlign = 'right'
    c.font = face(16)
    c.fillText(seconds, w - 14, 30)
  } else {
    hearts(c, 28, 28, stats.lives, ink)
    c.textAlign = 'center'
    c.font = face(56, 850)
    c.fillText(String(stats.score), w / 2, 46)
    c.font = face(22, 800)
    c.fillText('×' + stats.chain, w / 2, 86)
    c.textAlign = 'right'
    c.font = face(20)
    c.fillText(seconds, w - 28, 40)
  }
  c.textBaseline = 'alphabetic'
}
