import { createActs } from '../../shared/acts'
export const TAU = Math.PI * 2
export const radius = 80
export const spacing = 204
export const perfectFraction = 0.3
export type Point = { x: number; y: number }
export type Hit = 'perfect' | 'normal' | 'miss'
export const initial = { score: 0, combo: 0, perfect: 0 }

export function offset(p: Point, angle: number, distance: number): Point {
  return { x: p.x + Math.cos(angle) * distance, y: p.y + Math.sin(angle) * distance }
}

export function difficulty(level: number, act = 1) {
  const pressure = Math.min(1, level)
  return { speed: 1.25 + 2.65 * pressure, halfArc: 1.08 - 0.73 * pressure, spikes: act >= 3 }
}

export function target(center: Point, bearing: number, level: number) {
  return { ...offset(center, bearing, spacing), facing: bearing + Math.PI, halfArc: difficulty(level).halfArc }
}

export function shoot(center: Point, angle: number, goal: ReturnType<typeof target>) {
  const dx = goal.x - center.x
  const dy = goal.y - center.y
  const along = dx * Math.cos(angle) + dy * Math.sin(angle)
  const across = dy * Math.cos(angle) - dx * Math.sin(angle)
  if (along <= 0 || Math.abs(across) > radius) {
    return { distance: spacing + radius, hit: 'miss' as const, angle: 0 }
  }
  // Only the nearer root is visible from the launch orbit.
  const distance = along - Math.sqrt(radius ** 2 - across ** 2)
  const point = offset(center, angle, distance)
  const landing = Math.atan2(point.y - goal.y, point.x - goal.x)
  const error = Math.acos(Math.min(1, Math.max(-1, Math.cos(landing - goal.facing))))
  const hit: Hit = error <= goal.halfArc * perfectFraction ? 'perfect' : error <= goal.halfArc ? 'normal' : 'miss'
  return { distance, hit, angle: landing }
}

export function award(stats: typeof initial, hit: Exclude<Hit, 'miss'>) {
  const bonus = Number(hit === 'perfect')
  const combo = stats.combo + bonus
  return { score: stats.score + (1 + bonus) * Math.max(1, combo), combo, perfect: stats.perfect + bonus }
}

// The slower cluster starts behind the player, leaving over a full turn to aim.
export function spikeAngle(start: number, travel: number, direction: number) {
  return start + direction * (travel * 0.6 - 1.6)
}

export function collides(travel: number) {
  return travel * 0.4 + 1.6 >= TAU - 0.24
}

// Leave room for the spike tips and camera shake on both axes.
export function frameAxis(camera: number, center: number, goal: number, span: number) {
  const margin = span / 2 - radius - 16
  return Math.max(Math.max(center, goal) - margin, Math.min(camera, Math.min(center, goal) + margin))
}

export function createWorld(random: () => number) {
  const acts = createActs()
  const center = { x: 0, y: 0 }
  const goal = target(center, random() * TAU, 0)
  let flight: ReturnType<typeof shoot> | undefined
  const w = {
    acts,
    center,
    goal,
    stats: initial,
    lives: 3,
    start: goal.facing - Math.PI - 1.85,
    travel: 0,
    direction: 1,
    distance: radius,
    get angle() {
      return w.start + w.direction * w.travel
    },
    get point(): Point {
      return offset(w.center, w.angle, w.distance)
    },
    get spikes() {
      return acts.act >= 3
    },
    launch() {
      if (w.lives && !flight) flight = shoot(w.center, w.angle, w.goal)
    },
    revive() {
      w.lives = 1
      acts.hurt()
    },
    step(dt: number) {
      if (acts.tick(dt)) w.lives = Math.min(3, w.lives + 1)
      const level = difficulty(acts.level, acts.act)
      if (!flight) {
        w.travel += dt * level.speed
        w.goal.halfArc = level.halfArc
      } else w.distance = Math.min(flight.distance, w.distance + 510 * dt)
      const hit = flight
        ? w.distance >= flight.distance
          ? flight.hit
          : null
        : level.spikes && collides(w.travel)
          ? 'miss'
          : null
      if (!hit) return
      const point = w.point
      if (hit === 'miss') {
        w.lives--
        acts.hurt()
        w.start = w.goal.facing - Math.PI - w.direction * 1.85
      } else {
        w.stats = award(w.stats, hit)
        w.center = { x: w.goal.x, y: w.goal.y }
        w.goal = target(w.center, random() * TAU, acts.level)
        w.start = flight!.angle
        w.direction = random() < 0.5 ? 1 : -1
      }
      w.travel = 0
      w.distance = radius
      flight = undefined
      return { hit, point }
    },
  }
  return w
}
