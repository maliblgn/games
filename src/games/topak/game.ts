import Matter from 'matter-js'
import type { Engine, Host } from '../../shared/Solo'
import { sound, vibrate } from '../../shared/feedback'
import { createLoop } from '../../shared/loop'
import { getSettings } from '../../shared/settings'
import { circle, drawScraps, moveScraps, paper, slab, tear, type Scrap } from '../../stage/paper'
import { face } from '../../shared/canvas'
import { catalog } from '../catalog'
import { actFor, biggest, clampDrop, draw, jar, leaving, radii, worth } from './rules'

const { main, counter, on } = catalog.topak
const coats = ['#f59bb0', '#3a78c9', counter, main, '#7a4fa0', '#2f8f5b', '#f08a24', '#c2417c', '#1c647e', '#15191e']
type Ball = { body: Matter.Body, size: number, born: number, gone?: boolean, seen: number }
const step = 1000 / 60

export function play(canvas: HTMLCanvasElement, host: Host): Engine {
  const engine = Matter.Engine.create({ gravity: { x: 0, y: 1.15 } })
  const wall = (x: number, y: number, w: number, h: number) => Matter.Bodies.rectangle(x, y, w, h, { isStatic: true, friction: .3 })
  Matter.Composite.add(engine.world, [
    wall(-30, 200, 60, 1400), wall(jar.width + 30, 200, 60, 1400), wall(jar.width / 2, jar.height + 30, jar.width + 120, 60),
  ])
  const balls = new Map<number, Ball>()
  const shapes = radii.map(circle), glassBack = slab(jar.width + 26, jar.height + 26, 40)
  let current = draw(host.random, 0), next = draw(host.random, 0)
  let x = jar.width / 2, ready = 0, score = 0, reached = 0, merges = 0, act = 1, over = 0, chain = 0, since = 9, bank = 0, clock = 0
  let scraps: Scrap[] = []
  let view = 1, left = 0, top = 0, key = 0, ended = false
  const pairs: [number, number][] = []

  function add(size: number, at: number, y: number, vy = 0) {
    const body = Matter.Bodies.circle(at, y, radii[size], { restitution: .12, friction: .25, density: .001 })
    Matter.Body.setVelocity(body, { x: 0, y: vy })
    Matter.Composite.add(engine.world, body)
    balls.set(body.id, { body, size, born: clock, seen: 0 })
  }
  const touch = (event: Matter.IEventCollision<Matter.Engine>) => {
    for (const { bodyA, bodyB } of event.pairs) {
      const a = balls.get(bodyA.id), b = balls.get(bodyB.id)
      if (a && b && a.size === b.size) pairs.push([bodyA.id, bodyB.id])
    }
  }
  Matter.Events.on(engine, 'collisionStart', touch)
  Matter.Events.on(engine, 'collisionActive', touch)

  function remove(ball: Ball) {
    ball.gone = true
    balls.delete(ball.body.id)
    Matter.Composite.remove(engine.world, ball.body)
  }
  function merge() {
    for (const [i, j] of pairs.splice(0)) {
      const a = balls.get(i), b = balls.get(j)
      if (!a || !b) continue
      const mx = (a.body.position.x + b.body.position.x) / 2, my = (a.body.position.y + b.body.position.y) / 2
      remove(a)
      remove(b)
      merges++
      chain = since < 1 ? chain + 1 : 1
      since = 0
      if (!getSettings().reducedMotion) scraps.push(...tear(mx, my, coats[a.size], 7 + a.size, 160 + a.size * 22))
      if (a.size === biggest) score += leaving
      else {
        add(a.size + 1, Math.max(radii[a.size + 1], Math.min(jar.width - radii[a.size + 1], mx)), my, -1)
        score += worth(a.size + 1) * Math.min(chain, 5)
        reached = Math.max(reached, a.size + 1)
      }
      sound(a.size > 3 ? 'score' : 'hit')
      vibrate('hit')
    }
    if (actFor(reached) > act) host.act(act = actFor(reached), 'Yeni boy: ' + (reached + 1) + '. topak')
  }

  function release() {
    if (loop.paused || ready > 0 || ended) return
    add(current, clampDrop(x, current), radii[current] - 26, 2)
    current = next
    next = draw(host.random, reached)
    ready = .45
  }

  function frame(c: CanvasRenderingContext2D, dt: number, now: number) {
    clock += dt
    since += dt
    ready -= dt
    if (key) x = clampDrop(x + key * dt * 330, current)
    bank = Math.min(bank + dt * 1000, step * 4)
    while (bank >= step) {
      Matter.Engine.update(engine, step)
      merge()
      bank -= step
    }
    scraps = moveScraps(scraps, dt)
    let high = false
    for (const ball of balls.values())
      if (clock - ball.born > 1 && ball.body.position.y - radii[ball.size] < jar.line - 26 && ball.body.speed < 1.2) high = true
    over = high ? over + dt : Math.max(0, over - dt * 2)

    c.translate(left, top)
    c.scale(view, view)
    paper(c, glassBack, jar.width / 2, jar.height / 2, { fill: '#f3f7ef', depth: 3 })
    c.strokeStyle = over ? main : '#9fb8ae'
    c.lineWidth = over ? 5 : 3
    c.setLineDash([14, 12])
    c.beginPath()
    c.moveTo(0, jar.line - 26)
    c.lineTo(jar.width, jar.line - 26)
    c.stroke()
    c.setLineDash([])
    for (const ball of balls.values()) {
      const age = Math.min(1, (clock - ball.born) * 5), pop = ball.size ? 1 + Math.sin(age * Math.PI) * .13 : 1
      figure(c, ball.body.position.x, ball.body.position.y, ball.size, ball.body.angle, pop, over > .4)
    }
    if (!ended) {
      const at = clampDrop(x, current)
      c.fillStyle = '#15191e'
      c.globalAlpha = .1
      c.fillRect(at - 1.5, -10, 3, jar.height)
      c.globalAlpha = 1
      if (ready < .25) figure(c, at, -34 + Math.sin(now * 3) * 3, current, 0, Math.min(1, 1 - ready * 4), false)
    }
    c.fillStyle = on
    // On a phone held sideways the jar is small, so the next ball waits beside it.
    const beside = left > 110
    c.font = face(beside ? Math.max(16, 15 / view) : 16, 750)
    c.textAlign = beside ? 'left' : 'right'
    c.fillText('Sıradaki', beside ? jar.width + 34 : jar.width - 34, beside ? 20 : -40)
    figure(c, beside ? jar.width + 70 : jar.width - 8, beside ? 78 : -46, next, 0, beside ? 1 : .7 - next * .06, false)
    drawScraps(c, scraps)
    host.hud({ score, note: chain > 1 && since < 1 ? 'Zincir ×' + Math.min(chain, 5) : '' })
    if (over > 2 && !ended) {
      ended = true
      host.over({ 'En büyük topak': reached + 1 + '. boy', 'Birleşme': merges })
    }
  }

  function figure(c: CanvasRenderingContext2D, x: number, y: number, size: number, turn: number, scale: number, scared: boolean) {
    const r = radii[size], ink = [0, 2, 6].includes(size) ? '#15191e' : '#fffdf6'
    paper(c, shapes[size], x, y, { fill: coats[size], sx: scale, depth: .9 })
    c.save()
    c.translate(x, y)
    // Faces roll with the ball but never end upside down for long: half the turn is enough to read as rolling.
    c.rotate(Math.sin(turn) * .7)
    c.scale(scale, scale)
    c.fillStyle = c.strokeStyle = ink
    const e = r * (scared ? .15 : .11)
    c.beginPath()
    c.arc(-r * .3, -r * .08, e, 0, 7)
    c.arc(r * .3, -r * .08, e, 0, 7)
    c.fill()
    c.lineWidth = Math.max(2, r * .08)
    c.lineCap = 'round'
    c.beginPath()
    if (scared) c.arc(0, r * .34, r * .11, 0, 7)
    else c.arc(0, r * .1, r * (.18 + size % 3 * .05), .35, Math.PI - .35)
    c.stroke()
    c.restore()
  }

  const loop = createLoop(canvas, {
    resize(w, h) {
      view = Math.min(w / (jar.width + 50), h / (jar.height + 112))
      left = (w - jar.width * view) / 2
      top = (h - (jar.height + 112) * view) / 2 + 92 * view
    },
    frame,
  })
  const aim = (e: PointerEvent) => { if (e.isPrimary) x = (e.clientX - canvas.getBoundingClientRect().left - left) / view }
  loop.on(canvas, 'pointermove', aim)
  loop.on(canvas, 'pointerdown', e => { canvas.setPointerCapture(e.pointerId); aim(e) })
  loop.on(canvas, 'pointerup', e => { aim(e); if (e.isPrimary) release() })
  loop.on(window, 'keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); key = e.key === 'ArrowLeft' ? -1 : 1 }
    if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); if (!e.repeat) release() }
  })
  loop.on(window, 'keyup', e => { if (e.key.startsWith('Arrow')) key = 0 })
  loop.setPaused(false)
  return {
    setPaused: loop.setPaused,
    stop() { loop.stop(); Matter.Events.off(engine, 'collisionStart', touch); Matter.Engine.clear(engine) },
    // The upper part of the pile is lifted out of the jar.
    revive() {
      ended = false
      over = 0
      for (const ball of [...balls.values()]) if (ball.body.position.y < jar.height * .55 || ball.size < 2) {
        scraps.push(...tear(ball.body.position.x, ball.body.position.y, coats[ball.size], 5))
        remove(ball)
      }
    },
  }
}
