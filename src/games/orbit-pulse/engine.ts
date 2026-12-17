import { sound, vibrate } from '../../shared/feedback'
import { getSettings } from '../../shared/settings'
import { painter } from './draw'
import { award, collides, difficulty, frameAxis, initial, offset, radius, shoot, spikeAngle, target, TAU, type Point } from './rules'

export type Screen = 'intro' | 'playing' | 'over'

export function run(canvas: HTMLCanvasElement,
  update: (screen: Screen, stats: typeof initial) => void) {
  const c = canvas.getContext('2d')!
  const draw = painter(c)
  let paused = false, clock = 0
  const touch = matchMedia('(pointer: coarse)')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const origin = { x: 0, y: 0 }
  let screen: Screen = 'intro'
  let stats = initial
  let center = origin
  let camera = origin
  let velocity = origin
  let goal = target(center, 0, 0)
  let start = 0, travel = 0, direction = 1
  let distance = radius
  let flight: ReturnType<typeof shoot> | undefined
  let effect: { point: Point, time: number, success: boolean } | undefined
  const trail: Point[] = []
  let last = performance.now()
  let frame = 0

  function setPaused(value: boolean) {
    if (paused === value) return
    paused = value
    cancelAnimationFrame(frame)
    if (!paused) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }

  function restart() {
    sound('start')
    setPaused(false)
    flight = undefined
    screen = 'playing'
    stats = initial
    camera = center = velocity = origin
    goal = target(center, Math.random() * TAU, 0)
    start = goal.facing - Math.PI - 1.85
    direction = 1
    travel = trail.length = 0
    distance = radius
    effect = undefined
    last = performance.now()
    update(screen, stats)
  }

  function act() {
    if (paused || document.hidden || flight || screen !== 'playing') return
    flight = shoot(center, start + direction * travel, goal)
  }

  function fail(point: Point, time: number) {
    screen = 'over'
    flight = undefined
    effect = { point, time, success: false }
    vibrate('error')
    sound('error')
    update(screen, stats)
  }

  function step(dt: number, time: number) {
    const level = difficulty(stats.score)
    if (!flight) travel += level.speed * dt
    const angle = start + direction * travel
    if (flight) distance = Math.min(flight.distance, distance + dt * 510)
    const point = offset(center, angle, distance)
    if (!reduced()) trail.push(point)
    if (trail.length > 24) trail.shift()
    if (!flight && level.spikes && collides(travel)) return fail(point, time)
    if (!flight || distance < flight.distance) return
    if (flight.hit === 'miss') return fail(point, time)
    if (flight.hit === 'perfect') {
      effect = { point, time, success: true }
    }
    sound(flight.hit === 'perfect' ? 'score' : 'hit')
    vibrate('hit')
    stats = award(stats, flight.hit)
    center = { x: goal.x, y: goal.y }
    goal = target(center, Math.random() * TAU, stats.score)
    start = flight.angle
    direction = Math.random() < 0.5 ? 1 : -1
    travel = 0
    distance = radius
    flight = undefined
    update(screen, stats)
  }

  function reduced() {
    return reduce.matches || getSettings().reducedMotion
  }

  function world(dt: number, now: number, w: number, h: number) {
    for (const axis of ['x', 'y'] as const) {
      const speed = velocity[axis] + (center[axis] - camera[axis]) * 215 * dt
      velocity = { ...velocity, [axis]: speed / (1 + 22 * dt) }
      camera = { ...camera, [axis]: camera[axis] + velocity[axis] * dt }
    }
    const scale = Math.min(w, h) / 610
    if (touch.matches && scale > 0) {
      camera = {
        x: frameAxis(camera.x, center.x, goal.x, w / scale),
        y: frameAxis(camera.y, center.y, goal.y, h / scale),
      }
    }
    c.scale(scale, scale)
    c.translate(-camera.x, -camera.y)
    const age = effect ? (now - effect.time) / 1000 : Infinity
    if (effect?.success && age < 0.16 && !reduced()) {
      c.translate(3 * Math.sin(age*160), 3 * Math.cos(age*140))
    }
    draw.ring(center, reduced() ? 0 : now / 1000)
    draw.goal(goal)
    if (difficulty(stats.score).spikes) draw.spike(center, spikeAngle(start, travel, direction))
    if (screen === 'playing') {
      c.textAlign = 'center'
      c.fillStyle = '#dbf5ff88'
      c.font = 'bold 52px Arial'
      c.fillText(String(stats.score), center.x, center.y + 10)
      c.font = 'bold 12px Arial'
      c.fillStyle = '#b0def7'
      c.fillText(stats.combo + ' KOMBO', center.x, center.y + 32)
      trail.forEach((point, i) => {
        const strength = (i+1)/trail.length
        c.globalAlpha = strength ** 2 * 0.7
        draw.dot(point, strength * 5, '#38bdf8')
      })
      c.globalAlpha = 1
      draw.orb(offset(center, start + direction * travel, distance))
    }
    if (effect && !reduced()) draw.burst(effect.point, age, effect.success)
  }

  function tick(now: number) {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
    last = now
    clock += dt * 1000
    const ambient = reduced() ? 0 : clock / 1000
    const w = canvas.clientWidth, h = canvas.clientHeight
    const ratio = Math.min(2, devicePixelRatio)
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
    }
    c.setTransform(ratio, 0, 0, ratio, 0, 0)
    draw.sky(w, h, ambient)
    if (screen === 'intro') draw.menu(ambient, Math.min(w * 0.93, h * 0.76, 620))
    else {
      if (screen === 'playing') step(dt, clock)
      world(dt, clock, w, h)
    }
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
  return {
    act,
    restart,
    setPaused,
    stop() {
      cancelAnimationFrame(frame)
    },
  }
}
