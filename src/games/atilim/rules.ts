export type Point = { x: number, y: number }
export const radius = 11
export const recharge = 0.8
export const initial = { score: 0, chain: 0, best: 0, lives: 3, cooldown: 0 }
export type Stats = typeof initial

export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max))
}

// Stop at the first wall, preserving the aim angle.
export function endpoint(from: Point, aim: Point, width: number, height: number) {
  const dx = aim.x - from.x
  const dy = aim.y - from.y
  const scale = Math.min(
    280 / (Math.hypot(dx, dy) || 1),
    dx ? ((dx > 0 ? width - radius : radius) - from.x) / dx : Infinity,
    dy ? ((dy > 0 ? height - radius : radius) - from.y) / dy : Infinity,
  )
  return { x: from.x + dx * scale, y: from.y + dy * scale }
}

export function hit(a: Point, b: Point, enemy: Point, size: number) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const projection = (enemy.x - a.x) * dx + (enemy.y - a.y) * dy
  const t = clamp(projection / (dx * dx + dy * dy || 1), 0, 1)
  return Math.hypot(enemy.x - a.x - dx * t, enemy.y - a.y - dy * t) <= radius + size
}

export function resolveDash(stats: Stats, kills: number): Stats {
  if (!kills) return { ...stats, chain: 0, cooldown: recharge }
  const chain = stats.chain + 1
  return {
    ...stats, chain, best: Math.max(chain, stats.best), cooldown: 0,
    score: stats.score + 10 * kills * chain + 10 * (kills - 1),
  }
}

export function damage(stats: Stats) {
  return { ...stats, lives: Math.max(0, stats.lives - 1), chain: 0 }
}

export function tickCooldown(remaining: number, seconds: number) {
  return Math.max(0, remaining - seconds)
}

export function difficulty(score: number, chain: number) {
  const level = Math.min(1, score / 2000)
  return {
    interval: 1.45 - level,
    speed: 68 + 76 * level,
    runners: score >= 400,
    intensity: Math.min(chain / 12, 1),
  }
}

export function arena(w: number, h: number, touch: boolean) {
  const hud = touch ? 54 : 0
  const scale = touch ? clamp(Math.min(w, h - hud) / 540, 0.55, 1) : 1
  return { width: w / scale, height: (h - hud) / scale, scale, hud }
}

export function aimPoint(x: number, y: number, view: ReturnType<typeof arena>) {
  return { x: x / view.scale, y: (y - view.hud) / view.scale }
}

// Finger travel, in screen pixels, that turns a tap into aiming.
export const dragThreshold = 16
export const slowFactor = 0.35
export const slowLimit = 1.5
const holdDelay = 0.12

// Slow motion only helps a ready dash and runs out, so holding cannot stall the game.
export function timeScale(held: number, ready: boolean) {
  return ready && held > holdDelay && held <= holdDelay + slowLimit ? slowFactor : 1
}

export function release(dx: number, dy: number, aimed: boolean) {
  if (Math.hypot(dx, dy) >= dragThreshold) return 'aimed'
  return aimed ? 'cancel' : 'tap'
}

