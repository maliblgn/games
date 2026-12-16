export type Point = { x: number, y: number }
export type Bounds = { width: number, height: number }
export type Ball = Point & { vx: number, vy: number }
export type Enemy = Point & { heavy: boolean, warning: number }
export type Stats = { lives: number, shield: number, score: number, chain: number, best: number }

export const initial: Stats = { lives: 3, shield: 0, score: 0, chain: 0, best: 0 }
export const step = 1 / 120
export const reach = 112
export const playerRadius = 12
export const ballRadius = 19
export const playerSpeed = 340
export const threshold = 390
export const heavyThreshold = 610
export const speed = (b: Ball) => Math.hypot(b.vx, b.vy)
export const radius = (e: Enemy) => e.heavy ? 21 : 14

export function inside(p: Point, r: number, { width, height }: Bounds): Point {
  const limit = (v: number, size: number) => size < 2 * r ? size / 2 : Math.max(r, Math.min(size - r, v))
  return { x: limit(p.x, width), y: limit(p.y, height) }
}

export function follow(p: Point, target: Point, rate: number): Point {
  const dx = target.x - p.x
  const dy = target.y - p.y
  const fraction = Math.min(1, rate * step / (Math.hypot(dx, dy) || 1))
  return { x: p.x + dx * fraction, y: p.y + dy * fraction }
}

export function swing(ball: Ball, player: Point, bounds: Bounds): Ball {
  let vx = ball.vx * (1 - 0.85 * step)
  let vy = ball.vy * (1 - 0.85 * step)
  let x = ball.x + vx * step
  let y = ball.y + vy * step
  // A slack chain exerts no force. At full extension only correct radial motion.
  const distance = Math.hypot(x - player.x, y - player.y)
  if (distance > reach) {
    x = player.x + (x - player.x) * reach / distance
    y = player.y + (y - player.y) * reach / distance
    vx = (x - ball.x) / step
    vy = (y - ball.y) / step
  }
  const point = inside({ x, y }, ballRadius, bounds)
  if (point.x !== x) vx *= -0.55
  if (point.y !== y) vy *= -0.55
  return { ...point, vx, vy }
}

export function difficulty(score: number) {
  const level = Math.min(1, score / 5000)
  return { interval: 1.45 - level, pace: 65 + 95 * level, heavyChance: score >= 500 ? 0.25 : 0 }
}

export function resolve(stats: Stats, player: Point, ball: Ball, enemies: Enemy[]) {
  const velocity = speed(ball)
  const next = { ...stats, shield: Math.max(0, stats.shield - step) }
  if (velocity <= threshold) next.chain = 0
  const survivors: Enemy[] = []
  const killed: Enemy[] = []
  const touches = (p: Point, r: number, e: Enemy) => Math.hypot(p.x - e.x, p.y - e.y) <= r + radius(e)
  for (const enemy of enemies) {
    if (enemy.warning > 0) {
      survivors.push(enemy)
    } else if (velocity > (enemy.heavy ? heavyThreshold : threshold) && touches(ball, ballRadius, enemy)) {
      killed.push(enemy)
      next.chain++
      next.best = Math.max(next.best, next.chain)
      next.score += (enemy.heavy ? 200 : 100) * next.chain
    } else if (!next.shield && touches(player, playerRadius, enemy)) {
      next.lives--
      next.shield = 1.5
    } else {
      survivors.push(enemy)
    }
  }
  return { stats: next, survivors, killed }
}

export function arena(width: number, height: number, mobile: boolean) {
  const top = mobile ? 60 : 0
  const available = height - top - (mobile ? 36 : 0)
  const scale = mobile ? Math.max(.01, Math.min(1, width / 480, available / 400)) : 1
  return { width, height, top, scale, bounds: { width: width / scale, height: available / scale } }
}

export function drag(target: Point, delta: Point, bounds: Bounds, scale: number): Point {
  return inside({ x: target.x + delta.x / scale, y: target.y + delta.y / scale }, playerRadius, bounds)
}
