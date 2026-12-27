import type { Engine, Host } from '../../shared/Solo'
import { sound, vibrate } from '../../shared/feedback'
import { createLoop } from '../../shared/loop'
import { getSettings } from '../../shared/settings'
import { lamp } from '../../stage/lamp'
import { circle, drawScraps, moveScraps, paper, tear, type Scrap } from '../../stage/paper'
import { star } from '../../stage/cut'
import { catalog } from '../catalog'
import { createWorld, girth } from './world'

const { main, counter } = catalog.kivrim
const apple = new Path2D('M0-13C10-22 22-12 19 3S6 21 0 17S-16 18-19 3S-10-22 0-13Z')
const leaf = new Path2D('M1-14Q4-27 17-26Q14-13 1-14Z')
const skull = new Path2D('M-14-15Q8-21 22-8T22 8T-14 15Q-20 0-14-15Z')
const spike = new Path2D('M' + star(0, 0, 1.35, .8, 9) + 'Z'), core = circle(.62)
const news = ['', 'Altın meyve kuyruğu kısaltır', 'Dikenler beliriyor', 'Daha hızlı', 'Dikenler çoğalıyor']

export function play(canvas: HTMLCanvasElement, host: Host): Engine {
  let view = 1
  const size = () => {
    view = Math.max(.72, Math.min(1.5, Math.min(canvas.clientWidth, canvas.clientHeight) / 520))
    return [canvas.clientWidth / view, canvas.clientHeight / view] as const
  }
  const world = createWorld(host.random, ...size())
  let scraps: Scrap[] = [], heading: number | null = null, ended = false, chomp = 0
  const keys = new Set<string>()
  let press: { id: number, x: number, y: number } | null = null

  function frame(c: CanvasRenderingContext2D, dt: number, now: number) {
    const turn = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0)
    if (!world.dead) world.step(dt, turn, heading)
    chomp = Math.max(0, chomp - dt * 5)
    scraps = moveScraps(scraps, dt, 120)
    const calm = getSettings().reducedMotion
    for (const e of world.events.splice(0)) {
      if (e.type === 'act') { host.act(world.acts.act, news[world.acts.act - 1] ?? 'Daha hızlı'); continue }
      if (e.type === 'hurt') { sound('error'); vibrate('error') }
      else { sound(e.type === 'gold' ? 'score' : 'hit'); vibrate('hit'); chomp = 1 }
      if (!calm) scraps.push(...tear(e.x, e.y, e.type === 'hurt' ? main : e.type === 'gold' ? '#ffc21a' : counter, e.type === 'hurt' ? 14 : 8, 200))
    }
    c.scale(view, view)
    for (const t of world.thorns) {
      const grow = 1 - t.warn / 2.5
      if (t.warn) {
        c.strokeStyle = '#fffdf6'
        c.lineWidth = 3
        c.setLineDash([7, 7])
        c.beginPath()
        c.arc(t.x, t.y, t.r * 1.4, 0, 7)
        c.stroke()
        c.setLineDash([])
      }
      paper(c, spike, t.x, t.y, { fill: '#15191e', sx: t.r * Math.max(.05, grow), turn: now * .2, depth: 1.4 })
      paper(c, core, t.x, t.y, { fill: '#7a2238', sx: t.r * Math.max(.05, grow), depth: .5 })
    }
    for (const f of world.fruits) {
      const pulse = 1 + Math.sin(now * 5) * .06, fade = f.left < 2 ? .5 + .5 * Math.sin(now * 16) : 1
      paper(c, apple, f.x, f.y, { fill: f.gold ? '#ffc21a' : counter, sx: pulse, depth: 1.6, alpha: fade })
      paper(c, leaf, f.x, f.y, { fill: '#0f4a24', sx: pulse, depth: .6, alpha: fade })
    }
    snake(c, now)
    drawScraps(c, scraps)
    host.hud({ score: world.score, lives: world.lives, note: world.combo > 1 && world.since < 4.5 ? 'Seri ×' + world.combo : '' })
    if (world.dead && !ended) {
      ended = true
      host.over({ 'Yenen meyve': world.eaten, 'En uzun boy': Math.round(world.longest / 20) + ' boğum' })
    }
  }

  // The body is one long strip: broken wherever it leaves one edge and enters the other.
  function snake(c: CanvasRenderingContext2D, now: number) {
    const { trail, head, width, height } = world
    const strip = new Path2D()
    let last = head
    strip.moveTo(head.x, head.y)
    for (const p of trail) {
      if (Math.abs(p.x - last.x) > width / 2 || Math.abs(p.y - last.y) > height / 2) strip.moveTo(p.x, p.y)
      else strip.lineTo(p.x, p.y)
      last = p
    }
    c.save()
    c.lineCap = c.lineJoin = 'round'
    if (world.shield && Math.floor(now * 9) % 2) c.globalAlpha = .55
    const line = (dx: number, dy: number, color: string, wide: number) => {
      c.save()
      c.translate(dx, dy)
      c.strokeStyle = color
      c.lineWidth = wide
      c.stroke(strip)
      c.restore()
    }
    line(-lamp.x * 9, 7 - lamp.y * 5, '#0003', girth * 2)
    line(0, -1.4, '#fffbd0', girth * 2)
    line(0, 0, main, girth * 2)
    c.setLineDash([9, 15])
    c.lineCap = 'butt'
    line(0, 0, '#c9a917', girth * 1.1)
    c.setLineDash([])
    paper(c, skull, head.x, head.y, { fill: main, turn: world.angle, sx: 1 + chomp * .18, depth: 1.3 })
    c.translate(head.x, head.y)
    c.rotate(world.angle)
    c.fillStyle = '#15191e'
    c.beginPath()
    c.arc(9, -8, 3.6, 0, 7)
    c.arc(9, 8, 3.6, 0, 7)
    c.fill()
    if (Math.sin(now * 3) > .5) {
      c.strokeStyle = counter
      c.lineWidth = 3
      c.beginPath()
      c.moveTo(24, 0)
      c.lineTo(34, 0)
      c.lineTo(40, -5)
      c.moveTo(34, 0)
      c.lineTo(40, 5)
      c.stroke()
    }
    c.restore()
  }

  const loop = createLoop(canvas, {
    resize() {
      const [w, h] = size()
      world.width = w
      world.height = h
      const inside = (p: { x: number, y: number }) => { p.x = Math.min(p.x, w - 1); p.y = Math.min(p.y, h - 1) }
      ;[world.head, ...world.trail, ...world.fruits, ...world.thorns].forEach(inside)
    },
    frame,
  })
  const toward = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect()
    if (e.pointerType === 'mouse') {
      const x = (e.clientX - box.left) / view - world.head.x, y = (e.clientY - box.top) / view - world.head.y
      if (Math.hypot(x, y) > 26) heading = Math.atan2(y, x)
    } else if (press?.id === e.pointerId) {
      // A drag anywhere works as a stick, so the finger never covers the snake.
      const x = e.clientX - press.x, y = e.clientY - press.y, far = Math.hypot(x, y)
      if (far < 14) return
      heading = Math.atan2(y, x)
      if (far > 60) { press.x = e.clientX - x / far * 60; press.y = e.clientY - y / far * 60 }
    }
  }
  loop.on(canvas, 'pointerdown', e => { press = { id: e.pointerId, x: e.clientX, y: e.clientY }; toward(e) })
  loop.on(window, 'pointermove', toward)
  const name = (key: string) => ({ ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' })[key.length === 1 ? key.toLowerCase() : key]
  loop.on(window, 'keydown', e => {
    const k = name(e.key)
    if (!k || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    heading = null
    keys.add(k)
  })
  loop.on(window, 'keyup', e => { const k = name(e.key); if (k) keys.delete(k) })
  loop.on(window, 'blur', () => keys.clear())
  loop.setPaused(false)
  return { setPaused: loop.setPaused, stop: loop.stop, revive() { ended = false; world.revive() } }
}
