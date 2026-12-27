export type Point = { x: number, y: number }
export const radius = 11
export const recharge = 0.6
// A hit pushes everything near off the stage: one mistake never becomes three.
export const shockwave = 190
export const initial = { score: 0, chain: 0, best: 0, lives: 3, cooldown: 0 }
export type Stats = typeof initial

export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max))
}

// Stop at the first wall, preserving the aim angle.
export function endpoint(from: Point, aim: Point, width: number, height: number, range = 280) {
  const dx = aim.x - from.x
  const dy = aim.y - from.y
  const scale = Math.min(
    range / (Math.hypot(dx, dy) || 1),
    dx ? ((dx > 0 ? width - radius : radius) - from.x) / dx : Infinity,
    dy ? ((dy > 0 ? height - radius : radius) - from.y) / dy : Infinity,
  )
  return { x: from.x + dx * scale, y: from.y + dy * scale }
}

export function hit(a: Point, b: Point, enemy: Point, size: number, reach = radius) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const projection = (enemy.x - a.x) * dx + (enemy.y - a.y) * dy
  const t = clamp(projection / (dx * dx + dy * dy || 1), 0, 1)
  return Math.hypot(enemy.x - a.x - dx * t, enemy.y - a.y - dy * t) <= reach + size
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

// Pressure comes from the act and the time in it. New kinds arrive one act at a time.
export function difficulty(level: number, act: number, chain: number) {
  return {
    interval: 2.6 - 1.4 * level,
    speed: 40 + 58 * level,
    crowd: Math.round(3 + 9 * level),
    runner: act < 2 ? 0 : 0.08 + 0.2 * level,
    armoured: act < 3 ? 0 : 0.14 + 0.1 * level,
    splitter: act < 4 ? 0 : 0.14 + 0.08 * level,
    intensity: Math.min(chain / 12, 1),
  }
}

export type Kind = 'drone' | 'runner' | 'armoured' | 'splitter'
export function pickKind(roll: number, odds: ReturnType<typeof difficulty>): Kind {
  if (roll < odds.runner) return 'runner'
  if (roll < odds.runner + odds.armoured) return 'armoured'
  if (roll < odds.runner + odds.armoured + odds.splitter) return 'splitter'
  return 'drone'
}

// Between acts two of these float in the arena; dashing through one takes it.
export const powers = {
  range: 'Uzun atılım', wing: 'Geniş kanat', blast: 'Kıvılcım', calm: 'Ağır hava', life: 'Bir can',
} as const
export type Power = keyof typeof powers
export function offer(random: () => number, taken: Record<Power, number>, lives: number): [Power, Power] {
  const open = (Object.keys(powers) as Power[]).filter(p => p === 'life' ? lives < 4 : taken[p] < 3)
  const first = open.splice(Math.floor(random() * open.length), 1)[0]
  return [first, open[Math.floor(random() * open.length)] ?? first]
}

export function arena(w: number, h: number, touch: boolean) {
  const scale = touch ? clamp(Math.min(w, h) / 540, 0.55, 1) : clamp(Math.min(w, h) / 620, 1, 1.7)
  return { width: w / scale, height: h / scale, scale }
}

export function aimPoint(x: number, y: number, view: ReturnType<typeof arena>) {
  return { x: x / view.scale, y: y / view.scale }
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

