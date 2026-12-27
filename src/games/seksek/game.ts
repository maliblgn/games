import type { Engine, Host } from '../../shared/Solo'
import { sound, vibrate } from '../../shared/feedback'
import { createLoop, heldSides } from '../../shared/loop'
import { getSettings } from '../../shared/settings'
import { drawScraps, moveScraps, paper, slab, tear, type Scrap } from '../../stage/paper'
import { face } from '../../shared/canvas'
import { catalog } from '../catalog'
import { createWorld, width, type StepKind } from './world'

const { counter } = catalog.seksek
const body = new Path2D('M-22 0Q-27-46 0-48T22 0Q18 6 0 6T-22 0Z')
const legs = new Path2D('M-14 2H-5V12H-16ZM5 2H14L16 12H5Z')
const bird = new Path2D('M-22 0Q-6-20 14-6L26-2L14 6Q-4 14-22 0ZM-8-6L-20-24L8-9Z')
const rocket = new Path2D('M0-24Q14-8 11 14H-11Q-14-8 0-24ZM-11 2L-20 18H-11ZM11 2L20 18H11Z')
const coil = new Path2D('M-13 0L-13-5L13-9V-13L-13-9L13-17V-21L-13-13V-17')
const tones: Record<StepKind, [string, string]> = {
  solid: ['#5fae57', '#8a5a3c'], slide: ['#fffdf6', '#5b7fb0'], crumble: ['#e8c48a', '#b98a55'], spring: ['#5fae57', '#8a5a3c'],
}
const news = ['', 'Kayan basamaklar ve roketler', 'Rüzgâr esiyor', 'Kuşların üstüne bas', 'Fırtına']

export function play(canvas: HTMLCanvasElement, host: Host): Engine {
  const world = createWorld(host.random, 700)
  let view = 1, left = 0, scraps: Scrap[] = [], look = 0, squash = 0, jumps = 0, ended = false
  const bases = new Map<number, Path2D>(), turfs = new Map<number, Path2D>()
  const plank = (cache: Map<number, Path2D>, w: number, make: (w: number) => Path2D) => {
    const k = Math.round(w)
    let p = cache.get(k)
    if (!p) cache.set(k, p = make(k))
    return p
  }

  function frame(c: CanvasRenderingContext2D, dt: number, now: number) {
    const side = held()
    // Two half steps keep fast falls from passing through thin platforms on slow screens.
    for (let i = 0; i < 2 && !world.dead; i++) world.step(dt / 2, side)
    look += (side - look) * Math.min(1, dt * 12)
    squash = Math.max(0, squash - dt * 4)
    scraps = moveScraps(scraps, dt)
    const calm = getSettings().reducedMotion
    for (const e of world.events.splice(0)) {
      if (e.type === 'act') host.act(world.acts.act, news[world.acts.act - 1] ?? 'Daha yukarı')
      else if (e.type === 'hurt') { sound('error'); vibrate('error') }
      else {
        jumps++
        squash = 1
        if (e.type === 'jump' || e.type === 'crack') sound('hit')
        else { sound('score'); vibrate('hit') }
        if (!calm && e.type !== 'jump') scraps.push(...tear(e.x, e.y, e.type === 'crack' ? '#e8c48a' : e.type === 'bird' ? '#15191e' : '#fffdf6', 7, 170))
      }
    }

    c.beginPath()
    c.rect(left - 26 * view, 0, (width + 52) * view, canvas.clientHeight)
    c.clip()
    c.translate(left, 0)
    c.scale(view, view)
    c.translate(0, -world.camera)
    for (const s of world.steps) {
      const [top, base] = tones[s.kind], drop = s.broken ? s.broken * s.broken * 500 : 0, turn = s.broken ? s.broken * .7 : 0
      const w = Math.min(s.w, width)
      paper(c, plank(bases, w, k => new Path2D(`M${-k / 2 + 5} 4H${k / 2 - 5}L${k / 2 - 18} 22Q0 36 ${-k / 2 + 18} 22Z`)), s.x, s.y + drop, { fill: base, turn, depth: 1.3 })
      paper(c, plank(turfs, w, k => slab(k, 14, 7)), s.x, s.y + 5 + drop, { fill: top, turn, depth: .5 })
      if (s.kind === 'spring') {
        c.save()
        c.translate(s.x, s.y)
        c.strokeStyle = '#15191e'
        c.lineWidth = 4
        c.stroke(coil)
        c.restore()
      }
      if (s.kind === 'crumble' && !s.broken) {
        c.strokeStyle = '#8a5a3c'
        c.lineWidth = 2
        c.beginPath()
        c.moveTo(s.x - 10, s.y)
        c.lineTo(s.x - 2, s.y + 7)
        c.lineTo(s.x + 6, s.y + 3)
        c.lineTo(s.x + 12, s.y + 11)
        c.stroke()
      }
    }
    for (const b of world.birds) paper(c, bird, b.x, b.y, { fill: '#15191e', sx: b.dir, sy: .8 + Math.sin(now * 13 + b.x) * .35, depth: 1.5 })
    for (const r of world.rockets) paper(c, rocket, r.x, r.y + Math.sin(now * 4) * 3, { fill: '#c0304a', depth: 1.4 })
    if (!ended) for (const shift of [-width, 0, width]) if (Math.abs(world.x + shift - width / 2) < width / 2 + 30) hero(c, world.x + shift, world.y, now)
    drawScraps(c, scraps)
    c.restore()
    c.save()
    if (Math.abs(world.wind) > 12) {
      c.fillStyle = '#10264a'
      c.font = face(16, 750)
      c.textAlign = 'center'
      c.fillText(world.wind > 0 ? 'Rüzgâr →' : '← Rüzgâr', canvas.clientWidth / 2, 24)
    }
    host.hud({ score: world.score, lives: world.lives })
    if (world.dead && !ended) {
      ended = true
      host.over({ 'Yükseklik': Math.floor(world.best / 10) + ' m', 'Zıplama': jumps })
    }
  }

  function hero(c: CanvasRenderingContext2D, x: number, y: number, now: number) {
    if (world.shield && !world.fly && Math.floor(now * 9) % 2) c.globalAlpha = .55
    const stretch = Math.max(-.12, Math.min(.18, -world.vy / 5200)) - squash * .14
    paper(c, legs, x, y - 10, { fill: '#15191e', sy: world.vy < 0 ? 1.2 : .7 })
    paper(c, body, x, y - 12, { fill: counter, turn: look * .16, sx: 1 - stretch, sy: 1 + stretch, depth: 1.8 })
    if (world.fly) paper(c, rocket, x - look * 6, y + 8, { fill: '#c0304a', depth: 1 })
    c.fillStyle = '#15191e'
    c.beginPath()
    c.arc(x - 8 + look * 8, y - 40, 3.6, 0, 7)
    c.arc(x + 8 + look * 8, y - 40, 3.6, 0, 7)
    c.fill()
    c.strokeStyle = '#15191e'
    c.lineWidth = 2.6
    c.lineCap = 'round'
    c.beginPath()
    c.arc(x + look * 8, y - 33, 5, .3, Math.PI - .3)
    c.stroke()
    c.globalAlpha = 1
  }

  const loop = createLoop(canvas, {
    resize(w, h) {
      view = Math.min(w / width, h / 520, 1.6)
      left = (w - width * view) / 2
      const tall = h / view
      world.camera += world.tall - tall
      world.tall = tall
    },
    frame,
  })
  const held = heldSides(loop, canvas)
  loop.setPaused(false)
  return { setPaused: loop.setPaused, stop: loop.stop, revive() { ended = false; world.revive() } }
}
