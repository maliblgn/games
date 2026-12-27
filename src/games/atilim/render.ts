import { catalog } from '../catalog'
import { face } from '../../shared/canvas'
import { circle, drawScraps, paper, type Scrap } from '../../stage/paper'
import { powers, recharge, type Point, type Stats } from './rules'
import type { Enemy, Gem } from './game'

const { main: ink, counter: red } = catalog.atilim
export const colors = { drone: red, runner: '#2438a8', armoured: '#8a1f6b', splitter: '#b3480c', gem: '#fffdf6' }
const quiet = '#4d5a10'
const ship = new Path2D('M21 0L-14 13L-7 0L-14 -13Z')
const fold = new Path2D('M21 0L-14 13L-7 0Z')
const drone = new Path2D('M0-18L18 0L0 18L-18 0ZM0-6L-6 0L0 6L6 0Z')
const runner = new Path2D('M19 0L3 15L-6 15L8 0L-6-15L3-15ZM3 0L-11 14L-19 14L-6 0L-19-14L-11-14Z')
const splitter = new Path2D('M-3-22V22L-22 8V-10ZM3-22L22-10V8L3 22Z')
const shell = new Path2D('M-22-14L0-27L22-14V14L0 27L-22 14ZM-15-10V10L0 19L15 10V-10L0-19Z')
const gem = circle(24)
const icons = {
  range: new Path2D('M-13-3H3V-10L14 0L3 10V3H-13Z'), wing: new Path2D('M0-11L14 9L0 3L-14 9Z'),
  blast: new Path2D('M0-14L4-4L14 0L4 4L0 14L-4 4L-14 0L-4-4Z'), calm: new Path2D('M-9-12H9L2 0L9 12H-9L-2 0Z'),
  life: new Path2D('M0 12L-11 1A6 6 0 0 1 0-7A6 6 0 0 1 11 1Z'),
}

type Scene = {
  width: number, height: number, scale: number, player: Point, end: Point, trail?: Point, wing: number,
  stats: Stats, time: number, enemies: Enemy[], gems: Gem[], scraps: Scrap[], shield: number, shake: number, aiming: boolean,
}

export function draw(c: CanvasRenderingContext2D, scene: Scene) {
  const { width, height, player, end, trail, stats, time, shield, shake, scale } = scene
  const intensity = Math.min(1, stats.chain / 12)
  const w = width * scale
  c.clearRect(0, 0, w, height * scale)
  // A long chain warms the ground.
  c.fillStyle = `rgba(255, 196, 0, ${0.4 * intensity})`
  c.fillRect(0, 0, w, height * scale)
  c.save()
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
    c.save()
    c.translate(player.x, player.y)
    c.rotate(heading)
    c.fillStyle = ink
    c.globalAlpha = 0.3
    c.beginPath()
    c.moveTo(-Math.hypot(player.x - trail.x, player.y - trail.y), 0)
    c.lineTo(0, 13 * scene.wing)
    c.lineTo(0, -13 * scene.wing)
    c.fill()
    c.restore()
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

  scene.gems.forEach((g, i) => {
    const y = g.y + Math.sin(time * 3 + i * 2) * 5
    paper(c, gem, g.x, y, { fill: colors.gem, depth: 2 })
    c.save()
    c.translate(g.x, y)
    c.fillStyle = red
    c.fill(icons[g.power])
    c.fillStyle = ink
    c.textAlign = 'center'
    c.font = face(18, 750)
    c.fillText(powers[g.power], 0, 52)
    c.restore()
  })

  for (const e of scene.enemies) {
    const color = colors[e.kind]
    const target = e.warning > 0 ? player : e.target ?? player
    const turn = e.kind === 'runner' ? Math.atan2(target.y - e.y, target.x - e.x) : e.kind === 'drone' ? Math.sin(time * 4 + e.x) * 0.25 : 0
    const shape = e.kind === 'runner' ? runner : e.kind === 'splitter' ? splitter : drone
    if (e.warning > 0) {
      // Still being cut out: an outline on the ground, not a piece yet.
      ring(e, 20 + 20 * e.warning, color, 3, Math.min(1, e.warning / 0.65))
      c.save()
      c.translate(e.x, e.y)
      c.rotate(turn)
      c.strokeStyle = color
      c.lineWidth = 2.5
      c.stroke(shape)
      c.restore()
    } else {
      paper(c, shape, e.x, e.y, { fill: color, turn, sx: e.small ? 0.62 : 1, depth: 1.3 })
      if (e.shell) paper(c, shell, e.x, e.y, { fill: '#fffdf6', depth: 1.8 })
    }
  }
  drawScraps(c, scene.scraps)

  if (shield) ring(player, 25, ink, 3, shield / 2.2)
  if (stats.cooldown) ring(player, 25, ink, 4, 1 - stats.cooldown / recharge)
  const look = { turn: heading, sx: trail ? 1.35 : 1, sy: (trail ? 0.8 : 1) * scene.wing, alpha: stats.cooldown ? 0.6 : 1 }
  paper(c, ship, player.x, player.y, { ...look, fill: ink, depth: trail ? 2.4 : 1.5 })
  c.save()
  c.translate(player.x, player.y)
  c.rotate(heading)
  c.scale(look.sx, look.sy)
  c.globalAlpha = look.alpha
  c.fillStyle = '#454c55'
  c.fill(fold)
  c.restore()

  if (time < 3.5 && !stats.score) {
    c.textAlign = 'center'
    c.fillStyle = ink
    c.font = face(24, 750)
    c.fillText(matchMedia('(pointer: coarse)').matches ? 'Basılı tut, sürükle, bırak' : 'Tıkla, içinden geç', width / 2, height / 2 - 60)
  }
  c.restore()
  c.restore()
}
