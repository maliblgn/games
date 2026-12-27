export type Player = 0 | 1
export type Wall = { at: number, axis: 'h' | 'v' }
export type Action = number | Wall | 'pass'
export type Level = 'Kolay' | 'Orta' | 'Zor'
export type State = {
  pawns: [number, number]
  walls: Wall[]
  stock: [number, number]
  turn: Player
  turns: number
  winner: Player | null
}

export function initial(): State {
  return { pawns: [76, 4], walls: [], stock: [10, 10], turn: 0, turns: 0, winner: null }
}

export const row = (at: number) => Math.floor(at / 9)
export const col = (at: number) => at % 9
const goal = (p: Player) => p === 0 ? 0 : 8
const directions = [-9, 9, -1, 1]

// Duvarın konumu, ortasındaki kesişimin sol üstündeki karedir.
function edges(walls: Wall[]) {
  const blocked = new Set<number>()
  for (const { at, axis } of walls) {
    const edge = 2 * at + (axis === 'h' ? 0 : 1)
    blocked.add(edge)
    blocked.add(edge + (axis === 'h' ? 2 : 18))
  }
  return blocked
}

function open(blocked: Set<number>, at: number, step: number) {
  const to = at + step
  return to >= 0 && to < 81 && Math.abs(col(to) - col(at)) <= 1 &&
    !blocked.has(2 * Math.min(at, to) + (Math.abs(step) === 1 ? 1 : 0))
}

export function moves(state: State): number[] {
  if (state.winner !== null) return []
  const from = state.pawns[state.turn]
  const rival = state.pawns[1 - state.turn]
  const blocked = edges(state.walls)
  const result: number[] = []
  for (const step of directions) {
    if (!open(blocked, from, step)) continue
    if (from + step !== rival) result.push(from + step)
    else if (open(blocked, rival, step)) result.push(rival + step)
    else {
      const side = Math.abs(step) === 1 ? 9 : 1
      for (const d of [side, -side]) {
        if (open(blocked, rival, d)) result.push(rival + d)
      }
    }
  }
  return result
}

// Piyonlar geçicidir. Kalıcı yol kontrolünde yalnız duvarları dikkate al.
function distance(blocked: Set<number>, from: number, player: Player): number {
  const queue = [from]
  const depth = new Int8Array(81).fill(-1)
  depth[from] = 0
  for (let i = 0; i < queue.length; i++) {
    const at = queue[i]
    if (row(at) === goal(player)) return depth[at]
    for (const d of directions) {
      if (depth[at + d] === -1 && open(blocked, at, d)) {
        depth[at + d] = depth[at] + 1
        queue.push(at + d)
      }
    }
  }
  return Infinity
}

function paths(state: State, wall: Wall) {
  const { at, axis } = wall
  if (!state.stock[state.turn] || !Number.isInteger(at) || at < 0 || row(at) >= 8 || col(at) >= 8) return null
  if (state.walls.some(w => w.at === at || (w.axis === axis &&
    Math.abs(w.at - at) === (axis === 'h' ? 1 : 9)))) return null
  const blocked = edges([...state.walls, wall])
  const blue = distance(blocked, state.pawns[0], 0)
  const orange = distance(blocked, state.pawns[1], 1)
  return isFinite(blue + orange) ? [blue, orange] : null
}

export function legalWall(state: State, wall: Wall) {
  return state.winner === null && paths(state, wall) !== null
}

export function play(state: State, action: Action): State {
  if (state.winner !== null) return state
  const p = state.turn
  const next: State = { ...state, turns: state.turns + 1, turn: p === 0 ? 1 : 0 }
  if (typeof action === 'number') {
    if (!moves(state).includes(action)) return state
    next.pawns = [...state.pawns]
    next.pawns[p] = action
    if (row(action) === goal(p)) next.winner = p
  } else if (action !== 'pass') {
    if (!action || typeof action !== 'object') return state
    if (!legalWall(state, action)) return state
    next.walls = [...state.walls, action]
    next.stock = [...state.stock]
    next.stock[p]--
  }
  return next
}

export function bot(state: State, level: Level, roll: number): Action {
  const options = moves(state)
  const blocked = edges(state.walls)
  const own = distance(blocked, state.pawns[1], 1)
  const rival = distance(blocked, state.pawns[0], 0)
  const easy = level === 'Kolay'
  const step = easy ? options[Math.floor(roll * options.length)] :
    options.sort((a, b) => distance(blocked, a, 1) - distance(blocked, b, 1))[0]
  const defend = level === 'Zor' ? rival <= own : rival < own
  const tryWall = easy ? roll < .25 : step === undefined || (row(step) !== 8 && defend)
  if (!state.stock[1] || !tryWall) return step ?? 'pass'

  // En fazla 128 aday. Orta ilk yararlı duvarı, zor en büyük net kazancı seçer.
  let best: Action = step ?? 'pass'
  let gain = 0
  const legal: Wall[] = []
  for (let at = 0; at < 72; at++) {
    if (col(at) === 8) continue
    for (const axis of ['h', 'v'] as const) {
      const wall = { at, axis }
      const after = paths(state, wall)
      if (!after) continue
      if (easy) {
        legal.push(wall)
        continue
      }
      const value = after[0] - rival - (after[1] - own)
      if (value > gain) {
        if (level === 'Orta' && rival < own) return wall
        gain = value
        best = wall
      }
    }
  }
  if (easy) return legal[Math.floor(roll * 4 * legal.length)] ?? step ?? 'pass'
  return best
}
