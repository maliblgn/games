export const TAU = Math.PI * 2
export const radius = 80
export const spacing = 204
export const perfectFraction = 0.3
export type Point = { x: number, y: number }
export type Hit = 'perfect' | 'normal' | 'miss'
export const initial = { score: 0, combo: 0, perfect: 0 }

export function offset(p: Point, angle: number, distance: number): Point {
  return { x: p.x + Math.cos(angle) * distance, y: p.y + Math.sin(angle) * distance }
}

export function difficulty(score: number) {
  return {
    speed: Math.min(3.6, 1.65 + score * 0.045),
    halfArc: Math.max(0.52, 1.04 - score * 0.014),
    spikes: score > 10,
  }
}

export function target(center: Point, bearing: number, score: number) {
  return { ...offset(center, bearing, spacing), facing: bearing + Math.PI,
    halfArc: difficulty(score).halfArc }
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
  const hit: Hit = error <= goal.halfArc * perfectFraction ? 'perfect'
    : error <= goal.halfArc ? 'normal' : 'miss'
  return { distance, hit, angle: landing }
}

export function award(stats: typeof initial, hit: Exclude<Hit, 'miss'>) {
  const bonus = Number(hit === 'perfect')
  const combo = stats.combo + bonus
  return { score: stats.score + (1 + bonus) * Math.max(1, combo),
    combo, perfect: stats.perfect + bonus }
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
