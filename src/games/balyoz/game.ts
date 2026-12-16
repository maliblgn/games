import {
  ballRadius, difficulty, follow, initial, inside, playerRadius, playerSpeed, radius,
  reach, resolve, speed, step, swing, threshold, type Ball, type Enemy, type Point, type Stats,
} from './rules'
import { draw } from './render'

export type Spark = Point & { vx: number, vy: number, life: number, color: string }
const directions: Record<string, number[]> = {
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
}

export function play(canvas: HTMLCanvasElement, finish: (stats: Stats) => void) {
  const ctx = canvas.getContext('2d')!
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const bounds = { width: canvas.clientWidth, height: canvas.clientHeight }
  const keys = new Set<string>()
  let aim: Point | null = null
  let player = { x: bounds.width / 2, y: bounds.height / 2 }
  let ball: Ball = { x: player.x + reach, y: player.y, vx: 0, vy: 0 }
  let stats = initial
  let enemies: Enemy[] = []
  let sparks: Spark[] = []
  const trail: Point[] = []
  let elapsed = 0
  let spawnIn = 1
  let shake = 0
  let frame = 0
  let last = 0
  let accumulator = 0

  function resize() {
    bounds.width = canvas.clientWidth
    bounds.height = canvas.clientHeight
    const ratio = Math.min(window.devicePixelRatio, 2)
    canvas.width = bounds.width * ratio
    canvas.height = bounds.height * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    player = inside(player, playerRadius, bounds)
    Object.assign(ball, inside(ball, ballRadius, bounds))
    enemies.forEach(e => Object.assign(e, inside(e, radius(e), bounds)))
    trail.length = 0
    aim = null
  }

  function pointer(event: PointerEvent) {
    if (!event.isPrimary || document.hidden) return
    aim = { x: event.clientX, y: event.clientY }
  }

  function key(event: KeyboardEvent) {
    if (!directions[event.code] || event.ctrlKey || event.metaKey || event.altKey) return
    event.preventDefault()
    if (event.type === 'keydown') {
      keys.add(event.code)
      aim = null
    } else keys.delete(event.code)
  }

  function spawn(chance: number) {
    const side = Math.floor(Math.random() * 4)
    const x = side < 2 ? side : Math.random()
    const y = side >= 2 ? side - 2 : Math.random()
    enemies.push({
      ...inside({ x: x * bounds.width, y: y * bounds.height }, 22, bounds),
      heavy: Math.random() < chance, warning: 0.85,
    })
  }

  function burst(p: Point, color: string) {
    shake = 0.12
    for (let i = 0; i < 16; i++) {
      const angle = Math.random() * 2 * Math.PI
      const rate = 60 + Math.random() * 230
      sparks.push({ ...p, vx: Math.cos(angle) * rate, vy: Math.sin(angle) * rate, life: 0.3, color })
    }
  }

  function update() {
    elapsed += step
    const target = { ...player }
    for (const code of keys) {
      const [x, y] = directions[code]
      target.x += x * playerSpeed
      target.y += y * playerSpeed
    }
    player = inside(follow(player, keys.size ? target : aim ?? player, playerSpeed), playerRadius, bounds)
    ball = swing(ball, player, bounds)
    if (speed(ball) > threshold) {
      trail.push(ball)
      if (trail.length > 20) trail.shift()
    } else trail.length = 0

    const { interval, pace, heavyChance } = difficulty(stats.score)
    spawnIn -= step
    if (spawnIn <= 0) {
      spawn(heavyChance)
      spawnIn += interval
    }
    for (const e of enemies) {
      if (e.warning > 0) e.warning -= step
      else Object.assign(e, follow(e, player, e.heavy ? pace * 0.72 : pace))
    }
    const result = resolve(stats, player, ball, enemies)
    if (stats.lives !== result.stats.lives) burst(player, '#ff547e')
    for (const e of result.killed) burst(e, e.heavy ? '#ffbf47' : '#49ffed')
    stats = result.stats
    enemies = result.survivors
    shake = Math.max(0, shake - step)
    sparks = sparks.filter(s => {
      s.x += s.vx * step
      s.y += s.vy * step
      s.life -= step
      return s.life > 0
    })
  }

  function loop(now: number) {
    if (document.hidden) return
    if (last) accumulator += Math.min(0.1, (now - last) / 1000)
    last = now
    while (accumulator >= step) {
      update()
      accumulator -= step
      if (!stats.lives) return finish(stats)
    }
    draw(ctx, bounds, player, ball, enemies, sparks, trail, stats, elapsed, motion.matches ? 0 : shake)
    frame = requestAnimationFrame(loop)
  }

  function resetInput() {
    keys.clear()
    aim = null
  }

  function visibility() {
    resetInput()
    cancelAnimationFrame(frame)
    last = 0
    if (!document.hidden) frame = requestAnimationFrame(loop)
  }

  resize()
  visibility()
  window.addEventListener('resize', resize)
  window.addEventListener('blur', resetInput)
  window.addEventListener('keydown', key)
  window.addEventListener('keyup', key)
  canvas.addEventListener('pointerdown', pointer)
  canvas.addEventListener('pointermove', pointer)
  document.addEventListener('visibilitychange', visibility)
  return () => {
    cancelAnimationFrame(frame)
    window.removeEventListener('resize', resize)
    window.removeEventListener('blur', resetInput)
    window.removeEventListener('keydown', key)
    window.removeEventListener('keyup', key)
    canvas.removeEventListener('pointerdown', pointer)
    canvas.removeEventListener('pointermove', pointer)
    document.removeEventListener('visibilitychange', visibility)
  }
}
