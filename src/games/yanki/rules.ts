import { createActs } from '../../shared/acts'
export type Point = { x: number; y: number }
export type Field = { width: number; height: number }
export type Ghost = { path: readonly Point[]; index: number; safe: boolean }
export type Round = { round: number; collected: number; score: number; ghosts: Ghost[] }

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
  const recordings = [...state.ghosts.map(g => g.path), path].slice(-5)
  return {
    score,
    round: state.round + 1,
    collected: 0,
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

export function createWorld(random: () => number, field: Field) {
  const acts = createActs()
  const start = { x: 0.5, y: 0.5 }
  const w = {
    acts,
    player: start,
    path: [start],
    core: start,
    erase: false,
    state: initial,
    lives: 3,
    safe: 0,
    revive() {
      w.lives = 1
      w.safe = 3 * hz
      acts.hurt()
    },
    step(aim: Point) {
      if (acts.tick(1 / hz)) w.lives = Math.min(3, w.lives + 1)
      w.player = move(w.player, aim, field)
      if (w.path.length < 120 * hz) w.path.push(w.player)
      let hurt = false
      if (w.safe) w.safe--
      for (let i = 0; i < w.state.ghosts.length; i++) {
        const r = replay(w.state.ghosts[i], w.player, field, w.path.length - 1)
        w.state.ghosts[i] = r.ghost
        if (!w.safe && r.hit) hurt = true
      }
      if (hurt) {
        w.lives--
        w.safe = hz * 3
        acts.hurt()
        w.state.ghosts.shift()
        return 'hurt'
      }
      if (distance(w.player, w.core, field) > radius + coreRadius) return
      const erased = w.erase
      if (erased) w.state.ghosts.shift()
      w.state = collect(w.state, w.path)
      if (!w.state.collected) {
        w.safe = Math.max(w.safe, Math.round(hz * (5.5 - acts.level * 4)))
        w.path = [w.player]
        w.state.ghosts = w.state.ghosts.slice(-Math.min(5, acts.act))
      }
      next()
      return erased ? 'erase' : 'core'
    },
  }
  function next() {
    w.core = spawn(
      w.player,
      w.state.ghosts,
      field,
      Array.from({ length: 16 }, () => ({ x: 0.04 + random() * 0.92, y: 0.04 + random() * 0.92 })),
    )
    w.erase = w.state.ghosts.length > 0 && random() < 0.16
  }
  next()
  return w
}
