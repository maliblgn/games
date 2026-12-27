import type { Random } from '../../shared/seed'
export type Rack = number[][]
export const colors = (level: number) => Math.min(10, 3 + Math.floor((level - 1) / 10))
export const points = (level: number, moves: number) => 100 + level * 5 + Math.round((600 * colors(level)) / moves)
const uniform = (b: number[]) => b.every((c) => c === b[0])
export const complete = (b: number[]) => b.length === 4 && uniform(b)
export const solved = (rack: Rack) => rack.every((b) => !b.length || complete(b))
export function pour(rack: Rack, from: number, to: number) {
  const a = rack[from],
    b = rack[to],
    color = a.at(-1)
  if (from === to || color === undefined || b.length === 4 || (b.length && b.at(-1) !== color)) return null
  let count = 1
  while (b.length + count < 4 && a.at(-1 - count) === color) count++
  const next = rack.slice()
  next[from] = a.slice(0, -count)
  next[to] = b.concat(a.slice(-count))
  return next
}

// Bottles with the same contents are interchangeable. Prefer joining runs over opening empties.
export function solvable(rack: Rack) {
  const seen = new Set<string>()
  function visit(state: Rack, depth: number): boolean {
    if (solved(state)) return true
    if (depth > 90 || seen.size >= 600) return false
    const key = state
      .map((b) => b.join(''))
      .sort()
      .join('/')
    if (seen.has(key)) return false
    seen.add(key)
    const empty = state.findIndex((b) => !b.length)
    for (const useEmpty of [false, true]) {
      for (let i = 0; i < state.length; i++) {
        if (!state[i].length || complete(state[i]) || (useEmpty && uniform(state[i]))) continue
        for (let j = 0; j < state.length; j++) {
          if (useEmpty ? j !== empty : !state[j].length) continue
          const next = pour(state, i, j)
          if (next && visit(next, depth + 1)) return true
        }
      }
    }
    return false
  }
  return visit(rack, 0)
}

export function generate(level: number, random: Random): Rack {
  const n = colors(level)
  for (let attempt = 0; attempt < 8; attempt++) {
    const pool = Array.from({ length: n * 4 }, (_, i) => i % n)
    const rack = Array.from({ length: n }, () =>
      Array.from({ length: 4 }, () => pool.splice(Math.floor(random() * pool.length), 1)[0])
    )
    rack.push([], [])
    if (!rack.some(complete) && solvable(rack)) return rack
  }
  // One displaced layer per bottle forms a cycle that can unwind into one spare.
  return [...Array.from({ length: n }, (_, i) => [i, i, i, (i + 1) % n]), [], []]
}
