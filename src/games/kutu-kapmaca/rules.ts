import type { Position, Rules } from '../../shared/TurnMatch'

// Horizontal edges come first, followed by vertical edges in row order.
const edges = Array.from({ length: 60 }, (_, i) => i)
const boxes = Array.from({ length: 25 }, (_, i) => {
  const left = 30 + i + Math.floor(i / 5)
  return [i, i + 5, left, left + 1]
})
const adjacent = edges.map(e => boxes.flatMap((box, i) => box.includes(e) ? [i] : []))

function play(s: Position, m: number): Position {
  if (s.result !== null || !Number.isInteger(m) || s.cells[m] !== -1) return s
  const cells = s.cells.slice(), owners = s.owners!.slice()
  cells[m] = s.turn
  const closed = adjacent[m].filter(i => boxes[i].every(e => cells[e] !== -1))
  for (const i of closed) owners[i] = s.turn
  return { cells, owners, changed: [m], turn: closed.length ? s.turn : s.turn ? 0 : 1,
    result: owners.includes(-1) ? null : owners.filter(p => p === 0).length > 12 ? 0 : 1 }
}

// Follow all forced captures after offering a third side, including branched chains.
function cost(cells: number[], edge: number) {
  const taken = new Set([edge])
  const queue = [...adjacent[edge]]
  const lost = new Set<number>()
  for (const i of queue) {
    if (lost.has(i)) continue
    const open = boxes[i].filter(e => cells[e] === -1 && !taken.has(e))
    if (open.length > 1) continue
    lost.add(i)
    if (open.length) {
      taken.add(open[0])
      queue.push(...adjacent[open[0]])
    }
  }
  return lost.size
}

export const rules: Rules = {
  initial: turn => ({ cells: Array(60).fill(-1), owners: Array(25).fill(-1), turn, result: null }),
  moves: s => edges.filter(i => s.cells[i] === -1),
  play,
  bot(s, level, roll) {
    const moves = rules.moves(s)
    const pick = (a: number[]) => a[Math.floor(roll * a.length)]
    if (level === 'Kolay') return pick(moves)
    const open = boxes.map(b => b.filter(e => s.cells[e] === -1).length)
    const capture = moves.filter(m => adjacent[m].some(i => open[i] === 1))
    if (capture.length) return pick(capture)
    if (level === 'Orta') return pick(moves)
    const safe = moves.filter(m => adjacent[m].every(i => open[i] > 2))
    if (safe.length) return pick(safe)
    const loss = moves.map(m => cost(s.cells, m))
    const min = Math.min(...loss)
    return pick(moves.filter((_, i) => loss[i] === min))
  },
}
