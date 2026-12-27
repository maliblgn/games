import type { Random } from '../../shared/seed'
export const shapes = [
  [0],
  [0, 1],
  [0, 8],
  [0, 1, 2],
  [0, 8, 16],
  [0, 1, 8],
  [0, 1, 9],
  [0, 8, 9],
  [1, 8, 9],
  [0, 1, 8, 9],
  [0, 1, 2, 9],
  [0, 8, 16, 17],
  [0, 1, 2, 3],
  [0, 8, 16, 24],
  [0, 1, 9, 10],
  [1, 2, 8, 9],
  [0, 1, 2, 8, 9, 10, 16, 17, 18],
]
export type Piece = number[]
export const width = (p: Piece) => 1 + Math.max(...p.map((x) => x % 8))
export const height = (p: Piece) => 1 + Math.floor(Math.max(...p) / 8)
export const fits = (board: number[], p: Piece, i: number) =>
  p.length > 0 && i >= 0 && (i % 8) + width(p) <= 8 && p.every((x) => board[x + i] === 0)
export const spot = (board: number[], p: Piece) => board.findIndex((_, i) => fits(board, p, i))
export function deal(board: number[], act: number, random: Random) {
  const hand = Array.from({ length: 3 }, () => shapes[Math.floor(random() * Math.min(shapes.length, 12 + act))])
  if (!hand.some((p) => spot(board, p) >= 0)) hand[0] = shapes[0]
  return hand
}
const range = Array.from({ length: 8 }, (_, i) => i)
const rows = range.map((y) => range.map((x) => 8 * y + x))
const lines = rows.concat(range.map((x) => range.map((y) => 8 * y + x)))
export function place(board: number[], p: Piece, i: number, color: number, chain: number) {
  if (!fits(board, p, i)) return null
  const cells = board.slice()
  for (const x of p) cells[i + x] = color
  const full = lines.filter((line) => line.every((j) => cells[j]))
  const cleared = new Set(full.flat())
  for (const j of cleared) cells[j] = 0
  const streak = full.length ? chain + 1 : 0
  return { cells, cleared, chain: streak, points: p.length * 5 + 50 * full.length ** 2 * streak }
}
export function rescue(board: number[]) {
  const count = (line: number[]) => line.filter((i) => board[i]).length
  const clear = rows
    .slice()
    .sort((a, b) => count(b) - count(a))
    .slice(0, 3)
    .flat()
  return board.map((v, i) => (clear.includes(i) ? 0 : v))
}
