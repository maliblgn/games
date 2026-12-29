import type { Duel } from '../../online/duel'

type Side = 0 | 1
export type Board = Duel & {
  deck: number[], faces: number[], taken: number[], turn: Side, scores: number[]
}
export type Action = number | 'close' | 'again'

export function shuffle(random: () => number) {
  const cards = Array.from({ length: 24 }, (_, i) => i % 12)
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[cards[i], cards[j]] = [cards[j], cards[i]]
  }
  return cards
}

export function deal(deck: number[], round = 1, step = 1): Board {
  return { deck, round, step, winner: null, turn: round % 2 ? 0 : 1,
    scores: [0, 0], faces: Array(24).fill(-1), taken: [] }
}

export const visible = (b: Board): Board => ({ ...b, deck: [] })
export const finished = (b: Board) => b.taken.length === 24
export const open = (b: Board) => b.faces.flatMap((v, i) => v >= 0 && !b.taken.includes(i) ? [i] : [])
const winner = ([a, b]: number[]) => a + b < 12 || a === b ? null : a > b ? 0 : 1

export function play(b: Board, side: Side, action: Action, fresh: number[] = []): Board {
  const step = b.step + 1
  if (finished(b)) return action === 'again' && fresh.length === 24 ? deal(fresh, b.round + 1, step) : b
  const up = open(b)
  const faces = [...b.faces]
  if (up.length === 2) {
    if (side !== 0 || action !== 'close') return b
    const [i, j] = up
    if (faces[i] !== faces[j]) {
      faces[i] = faces[j] = -1
      return { ...b, step, faces, turn: b.turn ? 0 : 1 }
    }
    const scores = [...b.scores]
    scores[b.turn]++
    return { ...b, step, scores, winner: winner(scores), taken: [...b.taken, i, j] }
  }
  if (side !== b.turn || typeof action !== 'number' || !Number.isInteger(action) || faces[action] !== -1) return b
  faces[action] = b.deck[action]
  return { ...b, step, faces }
}

export function valid(b: Board) {
  if (!Number.isSafeInteger(b.round) || b.round < 1 || !Number.isSafeInteger(b.step) || b.step < b.round ||
    b.deck.length || b.faces.length !== 24 || ![0, 1].includes(b.turn) ||
    b.scores.length !== 2 || !b.scores.every(n => Number.isInteger(n) && n >= 0 && n <= 12) ||
    b.taken.length !== 2 * (b.scores[0] + b.scores[1]) || b.winner !== winner(b.scores)) return false
  return b.faces.every(v => Number.isInteger(v) && v >= -1 && v < 12 &&
    (v < 0 || b.faces.filter(f => f === v).length <= 2)) &&
    new Set(b.taken).size === b.taken.length && b.taken.every((i, k) =>
      Number.isInteger(i) && b.faces[i] >= 0 && b.faces[i] === b.faces[b.taken[k ^ 1]]) &&
    open(b).length <= 2 && (!finished(b) || b.turn === 0 && b.scores[0] > 0 || b.turn === 1 && b.scores[1] > 0)
}

type Memory = { at: number, face: number }[]
export function remember(memory: Memory, board: Board, capacity: number): Memory {
  const seen = open(board)
  return [...memory.filter(m => !board.taken.includes(m.at) && !seen.includes(m.at)),
    ...seen.map(at => ({ at, face: board.faces[at] }))].slice(-capacity)
}

export function choose(memory: Memory, board: Board, random: () => number) {
  const [first] = open(board)
  const known = memory.filter(m => board.faces[m.at] === -1)
  const pair = known.find(m => first === undefined
    ? known.some(n => n.at !== m.at && n.face === m.face)
    : m.face === board.faces[first])
  if (pair) return pair.at
  const closed = board.faces.flatMap((v, i) => v < 0 ? [i] : [])
  const unknown = closed.filter(i => !known.some(m => m.at === i))
  const pool = unknown.length ? unknown : closed
  return pool[Math.floor(random() * pool.length)]
}
