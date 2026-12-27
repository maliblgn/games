import { sound, vibrate } from '../../shared/feedback'
import { getSettings } from '../../shared/settings'
import { aimPoint, arena, clamp, damage, difficulty, dragThreshold, endpoint, hit, initial, radius, release, resolveDash, tickCooldown, timeScale, type Point, type Stats } from './rules'
import { draw } from './render'

export type Result = Stats & { time: number }
export type Enemy = Point & {
  size: number, warning: number, runner: boolean, target: Point | null
}
export type Spark = Point & { vx: number, vy: number, life: number, size: number, runner: boolean }
type Dash = { from: Point, to: Point, elapsed: number, kills: number }
const duration = 0.085
export const shardLife = 0.42

export function play(canvas: HTMLCanvasElement, finish: (result: Result) => void) {
  const ctx = canvas.getContext('2d')!
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const touch = matchMedia('(pointer: coarse)')
  let view = arena(canvas.clientWidth, canvas.clientHeight, touch.matches)
  let { width, height } = view
  let player = { x: width / 2, y: height / 2 }
  let aim = { x: player.x + 1, y: player.y }
  let stats = initial
  let dash: Dash | null = null
  let enemies: Enemy[] = [{
    x: player.x + Math.min(185, width * 0.35), y: player.y,
    size: 15, warning: 0, runner: false, target: null,
  }]
  let sparks: Spark[] = []
  let time = 0
  let spawnIn = 3.5
  let shield = 0
  let freeze = 0
  let shake = 0
  let frame = 0
  let paused = true
  let last = 0
  // One finger at a time: hold, drag to aim, lift to dash.
  let press: { id: number, x: number, y: number, dx: number, dy: number, held: number, aimed: boolean } | null = null

  function resize() {
    view = arena(canvas.clientWidth, canvas.clientHeight, touch.matches)
    width = view.width
    height = view.height
    const ratio = Math.min(window.devicePixelRatio, 2)
    canvas.width = canvas.clientWidth * ratio
    canvas.height = canvas.clientHeight * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    function constrain(p: Point) {
      p.x = clamp(p.x, radius, width - radius)
      p.y = clamp(p.y, radius, height - radius)
    }
    constrain(player)
    for (const enemy of enemies) {
      constrain(enemy)
      if (enemy.target) constrain(enemy.target)
    }
    if (dash) {
      constrain(dash.from)
      constrain(dash.to)
    }
  }

  function pointAt(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    aim = aimPoint(event.clientX - rect.left, event.clientY - rect.top, view)
  }

  function move(event: PointerEvent) {
    if (paused) return
    if (press?.id === event.pointerId) {
      press.dx = event.clientX - press.x
      press.dy = event.clientY - press.y
      if (Math.hypot(press.dx, press.dy) >= dragThreshold) press.aimed = true
    } else if (event.isPrimary && event.pointerType === 'mouse') pointAt(event)
  }

  // The direction follows the drag, not the finger, so the thumb never hides the target.
  function follow() {
    if (press?.aimed && Math.hypot(press.dx, press.dy) >= dragThreshold)
      aim = { x: player.x + press.dx * 10, y: player.y + press.dy * 10 }
  }

  function lift(event: PointerEvent) {
    if (press?.id !== event.pointerId) return
    move(event)
    const action = release(press.dx, press.dy, press.aimed)
    if (action === 'tap') pointAt(event)
    else follow()
    press = null
    if (action !== 'cancel') launch()
  }

  function drop(event?: PointerEvent) {
    if (!event || press?.id === event.pointerId) press = null
  }

  function launch() {
    if (paused || document.hidden || dash || stats.cooldown || !stats.lives) return
    const to = endpoint(player, aim, width, height)
    if (Math.hypot(to.x - player.x, to.y - player.y) < 1) return
    dash = { from: player, to, elapsed: 0, kills: 0 }
  }

  function click(event: PointerEvent) {
    if (paused) return
    if (event.pointerType === 'mouse') {
      if (event.button !== 0) return
      pointAt(event)
      launch()
    } else if (!press && event.isPrimary) {
      canvas.setPointerCapture(event.pointerId)
      press = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0, held: 0, aimed: false }
    }
  }

  function key(event: KeyboardEvent) {
    if (!paused && !(event.target instanceof HTMLButtonElement) && event.code === 'Space') {
      event.preventDefault()
      if (!event.repeat) launch()
    }
  }

  function spawn(runners: boolean) {
    const side = Math.floor(Math.random() * 4)
    const x = side < 2 ? (side ? width - 20 : 20) : 20 + Math.random() * (width - 40)
    const y = side >= 2 ? (side === 2 ? height - 20 : 20) : 20 + Math.random() * (height - 40)
    enemies.push({ x, y, size: 15, warning: 0.75, runner: runners && Math.random() < 0.32, target: null })
  }

  function burst(p: Enemy) {
    if (motion.matches || getSettings().reducedMotion) return
    shake = 0.12
    for (let i = 0; i < 9; i++) {
      const angle = (i + Math.random()) * Math.PI * 2 / 9
      const speed = 90 + Math.random() * 230
      sparks.push({
        x: p.x, y: p.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: shardLife, size: 6 + Math.random() * 8, runner: p.runner,
      })
    }
  }

  function update(dt: number) {
    time += dt
    if (freeze > 0) {
      freeze -= dt
      return
    }
    shield = Math.max(0, shield - dt)
    shake = Math.max(0, shake - dt)
    stats = { ...stats, cooldown: tickCooldown(stats.cooldown, dt) }
    const level = difficulty(stats.score, stats.chain)
    const step = dt * (1 + level.intensity * 0.16)
    if (!enemies.length) spawnIn = Math.min(spawnIn, 0.45)
    spawnIn -= step
    if (spawnIn <= 0) {
      spawn(level.runners)
      spawnIn = level.interval
    }
    sparks = sparks.filter(s => {
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.life -= dt
      return s.life > 0
    })

    const previous = player
    if (dash) {
      dash.elapsed += step
      const t = Math.min(1, dash.elapsed / duration)
      player = {
        x: dash.from.x + (dash.to.x - dash.from.x) * t,
        y: dash.from.y + (dash.to.y - dash.from.y) * t,
      }
    }

    enemies = enemies.filter(enemy => {
      if (enemy.warning > 0) {
        enemy.warning -= step
        if (enemy.warning <= 0 && enemy.runner) enemy.target = { ...player }
        return true
      }
      const target = enemy.target ?? player
      const dx = target.x - enemy.x
      const dy = target.y - enemy.y
      const distance = Math.hypot(dx, dy)
      const travel = step * (enemy.runner ? 560 : level.speed)
      const fraction = Math.min(1, travel / (distance || 1))
      const before = { x: enemy.x, y: enemy.y }
      enemy.x += dx * fraction
      enemy.y += dy * fraction
      // Sweep in the enemy's frame so fast runners cannot cross between frames.
      const relativeEnd = { x: player.x - dx * fraction, y: player.y - dy * fraction }
      if (dash && hit(previous, relativeEnd, before, enemy.size)) {
        dash.kills++
        sound('hit')
        vibrate('hit')
        burst(enemy)
        freeze = 0.045
        return false
      }
      if (!dash && !shield && hit(before, enemy, player, enemy.size)) {
        stats = damage(stats)
        sound('error')
        vibrate('error')
        shield = 1.2
        burst(enemy)
        return false
      }
      if (enemy.runner && distance <= travel) enemy.warning = 0.65
      return true
    })
    if (dash && dash.elapsed >= duration) {
      if (dash.kills) sound('score')
      stats = resolveDash(stats, dash.kills)
      dash = null
    }
  }

  function loop(now: number) {
    if (paused || document.hidden) return
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0
    last = now
    if (press) press.held += dt
    update(dt * (press ? timeScale(press.held, !stats.cooldown && !dash) : 1))
    follow()
    draw(ctx, {
      ...view, player, end: endpoint(player, aim, width, height), trail: dash?.from,
      stats, time, enemies, sparks, shield, shake: motion.matches ? 0 : shake, aiming: !!press?.aimed,
    })
    if (!stats.lives) finish({ ...stats, time })
    else frame = requestAnimationFrame(loop)
  }

  function setPaused(value: boolean) {
    if (value === paused) return
    paused = value
    cancelAnimationFrame(frame)
    last = 0
    drop()
    if (!paused) frame = requestAnimationFrame(loop)
  }

  resize()
  setPaused(false)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerdown', click)
  canvas.addEventListener('pointerup', lift)
  canvas.addEventListener('pointercancel', drop)
  window.addEventListener('keydown', key)
  window.addEventListener('resize', resize)
  function stop() {
    cancelAnimationFrame(frame)
    canvas.removeEventListener('pointermove', move)
    canvas.removeEventListener('pointerdown', click)
    canvas.removeEventListener('pointerup', lift)
    canvas.removeEventListener('pointercancel', drop)
    window.removeEventListener('keydown', key)
    window.removeEventListener('resize', resize)
  }
  return { setPaused, stop }
}
