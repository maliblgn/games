export type Point = { x: number, y: number }
export type Field = { width: number, height: number }
export type Ghost = { path: readonly Point[], index: number, safe: boolean }
export type Round = { round: number, collected: number, score: number, ghosts: Ghost[] }

export const hz = 60
export const grace = 54
export const radius = 11
export const coreRadius = 10
export const goal = 5
export const initial: Round = { round: 1, collected: 0, score: 0, ghosts: [] }

// Store positions as fractions of the field so recordings survive a resize.
export function distance(a: Point, b: Point, field: Field) {
  return Math.hypot((a.x - b.x) * field.width, (a.y - b.y) * field.height)
}

export function move(player: Point, target: Point, field: Field): Point {
  const speed = Math.min(600, Math.max(310, Math.min(field.width, field.height) * 0.55))
  const t = Math.min(1, speed / hz / (distance(player, target, field) || 1))
  const clamp = (v: number) => Math.max(0, Math.min(1, v))
  return {
    x: clamp(player.x + (target.x - player.x) * t),
    y: clamp(player.y + (target.y - player.y) * t),
  }
}

export function collect(state: Round, path: readonly Point[]): Round {
  const score = state.score + 10 * state.round
  if (state.collected + 1 < goal) return { ...state, collected: state.collected + 1, score }
  const recordings = [...state.ghosts.map(g => g.path), path].slice(-8)
  return {
    score, round: state.round + 1, collected: 0,
    ghosts: recordings.map(path => ({ path, index: 0, safe: true })),
  }
}

export function replay(ghost: Ghost, player: Point, field: Field, tick: number) {
  const index = (ghost.index + 1) % ghost.path.length
  const touching = distance(ghost.path[index], player, field) <= 2 * radius
  const safe = tick <= grace || (touching && (index === 0 || ghost.safe))
  return { ghost: { ...ghost, index, safe }, hit: touching && !safe }
}

export function spawn(player: Point, ghosts: Ghost[], field: Field, candidates: Point[]) {
  const occupied = [player, ...ghosts.map(g => g.path[g.index])]
  const clearance = (p: Point) => Math.min(...occupied.map(q => distance(p, q, field)))
  for (const p of candidates) {
    if (clearance(p) >= 72) return p
  }
  // A bounded fallback also works with a constant random source.
  let best = player
  let max = 0
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 6; j++) {
      const p = { x: (i + 0.5) / 6, y: (j + 0.5) / 6 }
      const gap = clearance(p)
      if (gap > max) {
        best = p
        max = gap
      }
    }
  }
  return best
}

export function drag(target: Point, delta: Point, field: Field, scale: number): Point {
  return {
    x: Math.max(0, Math.min(1, target.x + delta.x / (scale * field.width))),
    y: Math.max(0, Math.min(1, target.y + delta.y / (scale * field.height))),
  }
}
