import { createActs } from '../../shared/acts'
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
const crossing = Math.sqrt((2 * (width - 2 * radius)) / acceleration)
const minGap = Math.ceil(2 * clearance + maxSpeed * (crossing + 2 * step + 0.17))

export type Pole = -1 | 1
export type Obstacle = { at: number; side: Pole | 0; moving?: boolean }
export type Orb = { at: number; x: number; shield?: boolean }
export type Player = { x: number; vx: number; pole: Pole }
export type Run = Player & { distance: number; orbs: number; dead: boolean }
export const initial: Run = { x: width / 2, vx: 0, pole: -1, distance: 0, orbs: 0, dead: false }

export function difficulty(time: number) {
  const level = Math.min(time / 240, 1)
  return { speed: 185 + (maxSpeed - 185) * level, gap: 500 - (500 - minGap) * level }
}

export function nextObstacle(at: number, roll: number, time = 0, act = 1): Obstacle {
  return {
    at: at + difficulty(time).gap,
    moving: act >= 3 && roll < 0.8 && roll % 0.4 < 0.19,
    side: roll < 0.4 ? -1 : roll < 0.8 ? 1 : 0,
  }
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

export function hits(x: number, distance: number, obstacle: Obstacle, time = 0) {
  const y = Math.abs(position(obstacle, time) - distance)
  if (y > clearance) return false
  if (!obstacle.side) return Math.hypot(x - width / 2, y) <= clearance

  // Mirror both spikes onto the same triangle and project onto its upper edge.
  const u = obstacle.side < 0 ? x : width - x
  if (u * halfHeight + y * depth <= depth * halfHeight) return true
  const t = Math.max(0, Math.min(1, (u * depth + (halfHeight - y) * halfHeight) / (depth ** 2 + halfHeight ** 2)))
  return Math.hypot(u - depth * t, y - halfHeight * (1 - t)) <= radius
}

export function advance(run: Run, obstacles: Obstacle[], orbs: Orb[], time = 0, safe = false) {
  const player = move(run)
  const distance = run.distance + difficulty(time).speed * step
  const dead = !safe && obstacles.some(o => hits(player.x, distance, o, time))
  const picked = dead ? undefined : orbs.find(o => Math.hypot(player.x - o.x, distance - o.at) <= radius + orbRadius)
  return {
    run: { ...player, distance, dead, orbs: run.orbs + (picked ? 1 : 0) },
    picked,
  }
}

export function score(run: Run) {
  return Math.floor(run.distance / 10) + run.orbs * bonus
}

export const position = (o: Obstacle, time: number) => o.at + (o.moving ? 30 * Math.sin(time * 3 + o.at) : 0)
export function createWorld(random: () => number) {
  const acts = createActs()
  const w = {
    acts,
    run: initial,
    lives: 3,
    shield: false,
    safe: 0,
    speed: 185,
    obstacles: [{ at: 700, side: -1 }] as Obstacle[],
    orbs: [{ at: 320, x: radius + 4 }] as Orb[],
    step() {
      if (acts.tick(step)) w.lives = Math.min(3, w.lives + 1)
      const time = acts.time
      w.safe = Math.max(0, w.safe - step)
      w.speed = difficulty(time).speed
      let prev = w.obstacles.at(-1)
      while (!prev || prev.at < w.run.distance + 1100) {
        const at = prev?.at ?? w.run.distance + 380
        const next = nextObstacle(at, random(), time, acts.act)
        w.obstacles.push(next)
        const x = random() < 0.35 ? width / 2 : random() < 0.5 ? radius + 4 : width - radius - 4
        w.orbs.push({ at: (at + next.at) / 2, x, shield: random() < 0.045 })
        prev = next
      }
      const { run, picked } = advance(w.run, w.obstacles, w.orbs, time, w.safe > 0)
      if (picked) {
        w.orbs.splice(w.orbs.indexOf(picked), 1)
        if (picked.shield) w.shield = true
      }
      const hit = run.dead
      if (hit) {
        if (!w.shield) w.lives--
        w.shield = false
        w.safe = 1.8
        acts.hurt()
        w.obstacles = w.obstacles.filter(o => o.at > run.distance + 650)
        run.dead = !w.lives
      }
      if (w.obstacles[0]?.at < run.distance - 320) w.obstacles.shift()
      if (w.orbs[0]?.at < run.distance - 320) w.orbs.shift()
      w.run = run
      return { hit, picked }
    },
    revive() {
      w.lives = 1
      w.run.dead = false
      w.safe = 2
    },
  }
  return w
}
