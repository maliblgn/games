import type { Player, Position, Rules } from '../../shared/TurnMatch'

const indices = Array.from({ length: 64 }, (_, i) => i)
const corners = [0, 7, 56, 63]
const rays = indices.map(i => [-9, -8, -7, -1, 1, 7, 8, 9].map(d => {
  const ray = []
  for (let j = i + d; j >= 0 && j < 64 && Math.abs(j % 8 - (j - d) % 8) <= 1; j += d) ray.push(j)
  return ray
}))

function flips(cells: number[], m: number, p: Player) {
  const changed: number[] = []
  if (!Number.isInteger(m) || cells[m] !== -1) return changed
  for (const ray of rays[m]) {
    let n = 0
    while (cells[ray[n]] === 1 - p) n++
    if (n && cells[ray[n]] === p) changed.push(...ray.slice(0, n))
  }
  return changed
}

const legal = (cells: number[], p: Player) => indices.filter(i => flips(cells, i, p).length)
function play(s: Position, m: number): Position {
  const changed = flips(s.cells, m, s.turn)
  if (s.result !== null || !changed.length) return s
  const cells = s.cells.slice()
  changed.unshift(m)
  for (const i of changed) cells[i] = s.turn
  const other = s.turn ? 0 : 1
  if (legal(cells, other).length) return { cells, turn: other, result: null, changed }
  if (legal(cells, s.turn).length) return { cells, turn: s.turn, result: null, changed, passed: true }
  const lead = cells.filter(v => v === 0).length - cells.filter(v => v === 1).length
  return { cells, turn: other, changed, result: lead === 0 ? 'draw' : lead > 0 ? 0 : 1 }
}

function score(s: Position, p: Player) {
  if (s.result !== null) return s.result === 'draw' ? 0 : s.result === p ? 10000 : -10000
  const weight = (side: Player) => 80 * corners.filter(i => s.cells[i] === side).length
    + 4 * legal(s.cells, side).length + s.cells.filter(v => v === side).length
  return weight(p) - weight(p ? 0 : 1)
}

export const rules: Rules = {
  initial(turn) {
    const cells = Array(64).fill(-1)
    cells[27] = cells[36] = 1
    cells[28] = cells[35] = 0
    return { cells, turn, result: null }
  },
  play,
  moves: s => legal(s.cells, s.turn),
  bot(s, level, roll) {
    const moves = rules.moves(s)
    if (level === 'Kolay') return moves[Math.floor(moves.length * roll)]
    let best = -Infinity, choice = moves[0]
    for (const m of moves) {
      const next = play(s, m)
      let value = score(next, s.turn)
      if (level === 'Zor' && next.result === null && next.turn !== s.turn) {
        value = Infinity
        for (const reply of rules.moves(next)) {
          value = Math.min(value, score(play(next, reply), s.turn))
          if (value <= best) break
        }
      }
      if (value > best) { best = value; choice = m }
    }
    return choice
  },
}
