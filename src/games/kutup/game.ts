import { catalog } from '../catalog'
import { sound, vibrate } from '../../shared/feedback'
import { getSettings } from '../../shared/settings'
import { advance, initial, nextObstacle, radius, step, width, type Obstacle, type Orb, type Run } from './rules'
import { draw } from './render'

export type Particle = { x: number, y: number, vx: number, vy: number, life: number, color: string }

export function play(canvas: HTMLCanvasElement, finish: (run: Run) => void) {
  const ctx = canvas.getContext('2d')!
  const touch = matchMedia('(pointer: coarse)')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let paused = false
  let run = initial
  let obstacles: Obstacle[] = [{ at: 700, side: -1 }]
  let orbs: Orb[] = [{ at: 320, x: radius + 4 }]
  let particles: Particle[] = []
  const trail: number[] = []
  let shake = 0
  let time = 0
  let frame = 0
  let last = 0
  let pending = 0

  function resize() {
    const ratio = Math.min(2, window.devicePixelRatio)
    canvas.width = canvas.clientWidth * ratio
    canvas.height = canvas.clientHeight * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  }

  function burst(color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2
      const speed = 50 + Math.random() * 185
      particles.push({ x: run.x, y: 0, vx: speed * Math.cos(a), vy: speed * Math.sin(a), life: 0.28, color })
    }
  }

  function flip() {
    if (paused || document.hidden || run.dead) return
    run = { ...run, pole: run.pole === 1 ? -1 : 1 }
    burst(catalog.kutup.main, 7)
  }

  function pointer(event: PointerEvent) {
    if (event.button === 0 && event.isPrimary) flip()
  }

  function key(event: KeyboardEvent) {
    if (paused || event.code !== 'Space') return
    event.preventDefault()
    if (!event.repeat) flip()
  }

  function tick() {
    time += step
    shake = Math.max(0, shake - step)
    particles = particles.filter(p => {
      p.x += p.vx * step
      p.y += (p.vy + 85) * step
      p.life -= step
      return p.life > 0
    })
    if (run.dead) return
    trail.unshift(run.x)
    if (trail.length > 28) trail.pop()
    const next = advance(run, obstacles, orbs)
    run = next.run
    if (next.picked) {
      sound('score')
      vibrate('hit')
      orbs = orbs.filter(o => o !== next.picked)
      burst(catalog.kutup.main, 16)
      shake = 0.06
    }
    if (run.dead) {
      sound('error')
      vibrate('error')
      burst(catalog.kutup.counter, 32)
      shake = 0.16
    }
    const behind = run.distance - canvas.clientHeight / scale()
    obstacles = obstacles.filter(o => o.at > behind)
    orbs = orbs.filter(o => o.at > behind)
  }

  function scale() {
    return Math.max(0.01, Math.min(canvas.clientWidth / 380, canvas.clientHeight / 620))
  }

  function loop(now: number) {
    if (paused || document.hidden) return
    pending += last ? Math.min((now - last) / 1000, 0.1) : 0
    last = now
    const unit = scale()
    let prev = obstacles[obstacles.length - 1]
    while (prev.at < run.distance + canvas.clientHeight / unit + 100) {
      const obstacle = nextObstacle(prev.at, Math.random())
      obstacles.push(obstacle)
      const x = Math.random() < 0.35 ? width / 2 : Math.random() < 0.5 ? radius + 4 : width - radius - 4
      orbs.push({ at: (prev.at + obstacle.at) / 2, x })
      prev = obstacle
    }
    while (pending >= step) {
      tick()
      pending -= step
    }
    const reduce = reduced.matches || getSettings().reducedMotion
    draw(ctx, unit, run, obstacles, orbs, reduce ? [] : particles, reduce ? [] : trail, time, reduce ? 0 : shake, touch.matches)
    if (run.dead && !shake) finish(run)
    else frame = requestAnimationFrame(loop)
  }

  function setPaused(value: boolean) {
    if (paused === value) return
    paused = value
    cancelAnimationFrame(frame)
    last = 0
    if (!paused) frame = requestAnimationFrame(loop)
  }

  resize()
  frame = requestAnimationFrame(loop)
  canvas.addEventListener('pointerdown', pointer)
  window.addEventListener('keydown', key)
  window.addEventListener('resize', resize)
  function stop() {
    cancelAnimationFrame(frame)
    canvas.removeEventListener('pointerdown', pointer)
    window.removeEventListener('keydown', key)
    window.removeEventListener('resize', resize)
  }
  return { setPaused, stop }
}
