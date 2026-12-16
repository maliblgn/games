export const step = 1 / 120
export const width = 320
export const radius = 11
export const depth = 148
export const halfHeight = 36
export const orbRadius = 9
export const bonus = 25
const acceleration = 3600
const maxSpeed = 360
const clearance = halfHeight + radius
// From rest, semi-implicit Euler reaches the opposite wall within this time.
const crossing = Math.sqrt(2 * (width - 2 * radius) / acceleration)
const minGap = Math.ceil(2 * clearance + maxSpeed * (crossing + 2 * step + 0.3))

export type Pole = -1 | 1
export type Obstacle = { at: number, side: Pole | 0 }
export type Orb = { at: number, x: number }
export type Player = { x: number, vx: number, pole: Pole }
export type Run = Player & { distance: number, orbs: number, dead: boolean }
export const initial: Run = { x: width / 2, vx: 0, pole: -1, distance: 0, orbs: 0, dead: false }

export function difficulty(distance: number) {
  const level = Math.min(distance / 15000, 1)
  return { speed: 185 + (maxSpeed - 185) * level, gap: 500 - (500 - minGap) * level }
}

export function nextObstacle(at: number, roll: number): Obstacle {
  return { at: at + difficulty(at).gap, side: roll < 0.4 ? -1 : roll < 0.8 ? 1 : 0 }
}

export function move({ x, vx, pole }: Player): Player {
  vx += pole * acceleration * step
  x += vx * step
  if (x <= radius || x >= width - radius) {
    x = Math.max(radius, Math.min(width - radius, x))
    vx = 0
  }
  return { x, vx, pole }
}

export function hits(x: number, distance: number, obstacle: Obstacle) {
  const y = Math.abs(obstacle.at - distance)
  if (y > clearance) return false
  if (!obstacle.side) return Math.hypot(x - width / 2, y) <= clearance

  // Mirror both spikes onto the same triangle and project onto its upper edge.
  const u = obstacle.side < 0 ? x : width - x
  if (u * halfHeight + y * depth <= depth * halfHeight) return true
  const t = Math.max(0, Math.min(1,
    (u * depth + (halfHeight - y) * halfHeight) / (depth ** 2 + halfHeight ** 2)))
  return Math.hypot(u - depth * t, y - halfHeight * (1 - t)) <= radius
}

export function advance(run: Run, obstacles: Obstacle[], orbs: Orb[]) {
  const player = move(run)
  const distance = run.distance + difficulty(run.distance).speed * step
  const dead = obstacles.some(o => hits(player.x, distance, o))
  const picked = dead ? undefined : orbs.find(o =>
    Math.hypot(player.x - o.x, distance - o.at) <= radius + orbRadius)
  return {
    run: { ...player, distance, dead, orbs: run.orbs + (picked ? 1 : 0) },
    picked,
  }
}

export function score(run: Run) {
  return Math.floor(run.distance / 10) + run.orbs * bonus
}
