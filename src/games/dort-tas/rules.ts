import type { Position, Rules } from '../../shared/TurnMatch'

const order = [3, 2, 4, 1, 5, 0, 6]
const lines: number[][] = []
for (let i = 0; i < 42; i++) {
  for (const d of [1, 7, 6, 8]) {
    if (i + 3 * d >= 42 || (d === 6 ? i % 7 < 3 : d !== 7 && i % 7 > 3)) continue
    lines.push([i, i + d, i + 2 * d, i + 3 * d])
  }
}
const through = Array.from({ length: 42 }, (_, i) => lines.filter(line => line.includes(i)))

function play(s: Position, column: number): Position {
  if (s.result !== null || !order.includes(column) || s.cells[column] !== -1) return s
  const cells = s.cells.slice()
  let at = column
  while (cells[at + 7] === -1) at += 7
  cells[at] = s.turn
  const win = through[at].find(line => line.every(i => cells[i] === s.turn))
  return { cells, turn: s.turn ? 0 : 1, changed: [at], win,
    result: win ? s.turn : cells.includes(-1) ? null : 'draw' }
}

function value(s: Position) {
  let score = 0
  for (const line of lines) {
    let own = 0, other = 0
    for (const i of line) {
      if (s.cells[i] === s.turn) own++
      else if (s.cells[i] !== -1) other++
    }
    if (!other) score += 5 ** own
    if (!own) score -= 5 ** other
  }
  return score
}

function search(s: Position, depth: number, alpha: number, beta: number): number {
  if (s.result !== null) return s.result === 'draw' ? 0 : -100000 - depth
  if (!depth) return value(s)
  for (const m of order) {
    const next = play(s, m)
    if (next === s) continue
    alpha = Math.max(alpha, -search(next, depth - 1, -beta, -alpha))
    if (alpha >= beta) break
  }
  return alpha
}

export const rules: Rules = {
  initial: turn => ({ cells: Array(42).fill(-1), turn, result: null }),
  play,
  moves: s => s.result === null ? order.filter(i => s.cells[i] === -1) : [],
  bot(s, level, roll) {
    const moves = rules.moves(s)
    if (level === 'Kolay') return moves[Math.floor(roll * moves.length)]
    let best = -Infinity, choice = moves[0]
    for (const m of moves) {
      const score = -search(play(s, m), level === 'Zor' ? 3 : 1, -Infinity, -best)
      if (score > best) { best = score; choice = m }
    }
    return choice
  },
}
