import { catalog } from '../catalog'
import type { SumoState } from './snapshot'
import Matter from 'matter-js'
import { sound, vibrate } from '../../shared/feedback'
import { getSettings } from '../../shared/settings'
import { cooldown, dash, disc, pilot, radius, result, rotate } from './rules'

const { Engine, Composite, Body, Bodies, Events } = Matter
const { main, counter, on } = catalog['neon-sumo']
// The shared canvas module creates a Path2D at import time, including in headless arena tests.
const font = (size: number, weight = 700) => `${weight} ${size}px Archivo, system-ui, sans-serif`
const colors = [main, counter]
const step = 1 / 120
type Spark = { x: number, y: number, vx: number, vy: number, life: number, color: string }
export type Score = { points: number[], hits: number }

export function play(canvas: HTMLCanvasElement, goal: number, update: (s: Score) => void, finish: (s: Score) => void, manual = false) {
  const draw = renderer(canvas)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const engine = Engine.create()
  engine.gravity.y = 0
  const bodies = [-78, 78].map(x => Bodies.circle(x, 0, disc, {
    friction: 0, frictionAir: .08, restitution: 1, inertia: Infinity,
  }))
  Composite.add(engine.world, bodies)
  const points = [0, 0]
  let hits = 0
  let pilots = [pilot(0), pilot(1)]
  let time = -3
  let freeze = 0
  let shake = 0
  let end: ReturnType<typeof result> = null
  let intermission = 0
  let sparks: Spark[] = []
  let paused = false
  let last = 0
  let frame = 0
  let bank = 0
  let reduced = false
  let impact = false

  function burst(x: number, y: number, color: string, count: number) {
    if (reduced) return
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = count === 1 ? 0 : 100 + Math.random() * 300
      sparks.push({ x, y, color, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: count === 1 ? .19 : .45 })
    }
  }

  function collision() {
    hits++
    sound('hit')
    vibrate('hit')
    const [a, b] = bodies
    if (Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y) < 5) return
    impact = true
    freeze = .05
    shake = .14
    burst((a.position.x + b.position.x) / 2, (a.position.y + b.position.y) / 2, on, 32)
  }
  Events.on(engine, 'collisionStart', collision)

  function launch(i: number) {
    if (paused || time < 0 || end !== null || freeze > 0) return
    const next = dash(pilots[i])
    if (!next) return
    pilots[i] = next.pilot
    Body.setVelocity(bodies[i], next.velocity)
    sound('hit')
  }
  function key(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key.toLowerCase() !== 'w' && e.key !== 'ArrowUp') return
    e.preventDefault()
    if (!e.repeat) launch(e.key === 'ArrowUp' ? 1 : 0)
  }
  function pointer(e: PointerEvent) {
    if (e.button !== 0) return
    const r = canvas.getBoundingClientRect()
    const first = r.height > r.width ? e.clientY - r.top >= r.height / 2 : e.clientX - r.left < r.width / 2
    launch(first ? 0 : 1)
  }

  function tick() {
    if (freeze > 0) {
      freeze = Math.max(0, freeze - step)
      return
    }
    shake -= step
    for (const s of sparks) {
      s.life -= step
      s.x += s.vx * step
      s.y += s.vy * step
    }
    sparks = sparks.filter(s => s.life > 0)
    if (end !== null) {
      intermission -= step
      if (intermission > 0) return
      if (points.includes(goal)) return true
      end = null
      time = -3
      pilots = [pilot(0), pilot(1)]
      bodies.forEach((b, i) => {
        Body.setPosition(b, { x: i ? 78 : -78, y: 0 })
        Body.setVelocity(b, { x: 0, y: 0 })
      })
      return
    }
    time += step
    if (time < 0) return
    pilots = pilots.map(p => rotate(p, step))
    Engine.update(engine, step * 1000)
    for (const b of bodies) {
      // Amplify the transferred momentum so a direct hit can clear the rim.
      if (impact) Body.setVelocity(b, Matter.Vector.mult(b.velocity, 1.45))
      if (b.speed > 4) burst(b.position.x, b.position.y, colors[bodies.indexOf(b)], 1)
    }
    impact = false
    end = result(bodies.map(b => Math.hypot(b.position.x, b.position.y)), radius(time))
    if (end !== null) {
      intermission = 1.3
      if (end !== 'tie') points[end]++
      bodies.forEach(({ position: p }, i) => {
        if (end !== i) burst(p.x, p.y, colors[i], 65)
      })
      sound('error')
      vibrate('error')
      update({ points: [...points], hits })
    }
  }

  function loop(now: number) {
    const dt = last ? Math.min(.1, (now - last) / 1000) : 0
    last = now
    if (advance(dt)) {
      sound('end')
      finish({ points, hits })
      return
    }
    paint()
    frame = requestAnimationFrame(loop)
  }

  function advance(dt: number) {
    reduced = getSettings().reducedMotion || motion.matches
    bank += dt
    while (bank >= step) {
      bank -= step
      if (tick()) return true
    }
  }

  function paint() {
    draw({ bodies, pilots, time, end, shake, sparks, reduced })
  }

  if (!manual) {
    frame = requestAnimationFrame(loop)
    window.addEventListener('keydown', key)
    canvas.addEventListener('pointerdown', pointer)
  }
  return {
    paint, launch, advance,
    snapshot(): SumoState {
      return { points, hits, time, freeze, shake, end, intermission, pilots,
        bodies: bodies.map(b => ({ position: b.position, velocity: Body.getVelocity(b) })) }
    },
    restore(s: SumoState) {
      points[0] = s.points[0]
      points[1] = s.points[1]
      ;({ hits, time, freeze, shake, end, intermission, pilots } = s)
      bodies.forEach((b, i) => {
        Body.setPosition(b, s.bodies[i].position)
        Body.setVelocity(b, s.bodies[i].velocity)
      })
    },
    setPaused(value: boolean) {
      if (paused === value) return
      paused = value
      last = 0
      if (paused) cancelAnimationFrame(frame)
      else frame = requestAnimationFrame(loop)
    },
    stop() {
      if (!manual) {
        cancelAnimationFrame(frame)
        window.removeEventListener('keydown', key)
        canvas.removeEventListener('pointerdown', pointer)
      }
      Events.off(engine, 'collisionStart', collision)
      Engine.clear(engine)
    },
  }
}

export function renderer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  function ring(r: number, color: string, width: number, arc = Math.PI * 2) {
    ctx.beginPath()
    ctx.arc(0, 0, r, -Math.PI / 2, arc - Math.PI / 2)
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
  }

  return function draw({ bodies, pilots, time, end, shake, sparks, reduced }:
    Pick<SumoState, 'pilots' | 'time' | 'end' | 'shake'> & {
      bodies: { position: Matter.Vector }[], sparks: Spark[], reduced: boolean
    }) {
    const w = canvas.clientWidth, h = canvas.clientHeight
    const ratio = Math.min(devicePixelRatio, 2)
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
    }
    const scale = Math.max(.01, Math.min(w, h - 92) / 610) * ratio
    ctx.resetTransform()
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.translate(canvas.width / 2, canvas.height / 2 + 12 * ratio)
    ctx.scale(scale, scale)
    if (shake > 0 && !reduced) ctx.translate(Math.sin(time * 160) * 6, Math.cos(time * 190) * 5)
    if (h > w) ctx.rotate(-Math.PI / 2)
    const limit = radius(time)
    ring(limit, on, 6)
    ctx.fillStyle = '#fff'
    ctx.fill()
    if (time >= 10) {
      ctx.setLineDash([10, 12])
      ring(limit + 10, on, 5)
      ctx.setLineDash([])
    }
    if (!reduced) for (const s of sparks) {
      ctx.globalAlpha = Math.min(1, s.life * 4)
      ctx.fillStyle = s.color
      const size = s.vx === 0 ? s.life * 150 : 5
      ctx.fillRect(s.x - size / 2, s.y - size / 2, size, size)
    }
    ctx.globalAlpha = 1
    bodies.forEach(({ position: { x, y } }, i) => {
      if (end !== null && end !== i) return
      const p = pilots[i]
      ctx.save()
      ctx.translate(x, y)
      if (limit - Math.hypot(x, y) < 48) {
        ctx.setLineDash([10, 6])
        ring(43, on, 6)
        ctx.setLineDash([])
      }
      ring(disc, colors[i], 2)
      ctx.fillStyle = colors[i]
      ctx.fill()
      if (p.wait > 0) ring(25, '#fff', 5, Math.PI * 2 * (1 - p.wait / cooldown))
      ctx.save()
      ctx.rotate(p.angle)
      ctx.fillStyle = on
      ctx.fill(new Path2D('M 60 0 L 31 -14 L 36 0 L 31 14 Z'))
      ctx.restore()
      if (h > w) ctx.rotate(Math.PI / 2)
      ctx.font = font(29, 850)
      ctx.textAlign = 'center'
      ctx.fillStyle = '#fff'
      ctx.fillText(String(i + 1), 0, 10)
      ctx.restore()
    })
    if (h > w) ctx.rotate(Math.PI / 2)
    const message = end === 'tie' ? 'Berabere' : end !== null ? (end + 1) + '. oyuncu +1' :
      time < 0 ? String(Math.ceil(-time)) : time < .55 ? 'Başla!' : ''
    ctx.textAlign = 'center'
    ctx.font = font(54, 850)
    ctx.fillStyle = on
    ctx.fillText(message, 0, -115)
    ctx.font = font(23)
    ctx.fillText(time >= 10 ? 'Çember daralıyor' : 'Daralmaya ' + Math.ceil(10 - Math.max(time, 0)) + ' sn', 0, 305)
  }
}
