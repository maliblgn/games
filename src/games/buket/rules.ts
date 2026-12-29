import type { Random } from '../../shared/seed'

export const size = 7
export const area = size * size
export const kinds = 6
// A bloom belongs to no kind, so it never sits in a match of its own.
export const wild = -1
export type Power = '' | 'row' | 'col' | 'bloom'
export type Cell = { id: number, kind: number, power: Power }
// A tied flower cannot be moved or matched until something is picked right beside it.
export type Board = { cells: Cell[], tied: boolean[] }
export type Step = { gone: number[], freed: number[], made: number[], picked: number[], chain: number, points: number, after: Board }
export type Goal = { kind: number, need: number }
export type Order = { goals: Goal[], ribbons: number, moves: number }

const row = (i: number) => Math.floor(i / size)
const col = (i: number) => i % size
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const pick = (n: number, random: Random) => Math.floor(random() * n)
export const touching = (a: number, b: number) => Math.abs(row(a) - row(b)) + Math.abs(col(a) - col(b)) === 1
const around = (i: number) => [i - size, i + size, i - 1, i + 1].filter(j => j >= 0 && j < area && touching(i, j))
export const beside = (i: number, dx: number, dy: number) => {
  const x = col(i) + dx, y = row(i) + dy
  return x < 0 || y < 0 || x >= size || y >= size ? -1 : y * size + x
}

let last = 0
const flower = (random: Random): Cell => ({ id: ++last, kind: pick(kinds, random), power: '' })

const lines = [...range(size).map(y => range(size).map(x => y * size + x)), ...range(size).map(x => range(size).map(y => y * size + x))]
export function runs({ cells, tied }: Board) {
  const found: number[][] = []
  for (const line of lines) {
    let run: number[] = []
    for (const i of [...line, -1]) {
      const same = i >= 0 && !tied[i] && cells[i].kind !== wild && run.length > 0 && cells[i].kind === cells[run[0]].kind
      if (same) { run.push(i); continue }
      if (run.length > 2) found.push(run)
      run = i >= 0 && !tied[i] && cells[i].kind !== wild ? [i] : []
    }
  }
  return found
}

function swapped(board: Board, a: number, b: number): Board {
  const cells = board.cells.slice()
  cells[a] = board.cells[b]
  cells[b] = board.cells[a]
  return { cells, tied: board.tied }
}
const special = ({ cells }: Board, a: number, b: number) =>
  cells[a].power === 'bloom' || cells[b].power === 'bloom' || !!cells[a].power && !!cells[b].power
export function allowed(board: Board, a: number, b: number) {
  if (a < 0 || b < 0 || !touching(a, b) || board.tied[a] || board.tied[b]) return false
  return special(board, a, b) || runs(swapped(board, a, b)).length > 0
}
export function moves(board: Board) {
  return range(area).flatMap(i => [beside(i, 1, 0), beside(i, 0, 1)].filter(j => allowed(board, i, j)).map(j => [i, j] as const))
}

// The order ahead is met by hand, so the opening board never clears itself.
export function deal(random: Random): Board {
  for (;;) {
    const board: Board = { cells: range(area).map(() => flower(random)), tied: Array(area).fill(false) }
    for (let i = 0; i < area; i++) while (runs(board).some(run => run.includes(i))) board.cells[i] = flower(random)
    if (moves(board).length) return board
  }
}

export function shuffle(board: Board, random: Random): Board {
  const free = range(area).filter(i => !board.tied[i])
  for (let attempt = 0; attempt < 200; attempt++) {
    const pool = free.map(i => board.cells[i]), cells = board.cells.slice()
    for (const i of free) cells[i] = pool.splice(pick(pool.length, random), 1)[0]
    const next = { cells, tied: board.tied }
    if (!runs(next).length && moves(next).length) return next
  }
  // What is left cannot be arranged into a move: new stock, and the ribbons go with the old.
  return deal(random)
}

// Everything a picked flower sets off. A ribbon takes the blow and only comes undone.
function blast(board: Board, start: Iterable<number>, keep: Set<number>) {
  const gone = new Set<number>(), freed = new Set<number>(), queue = [...start]
  for (const i of queue) {
    if (gone.has(i)) continue
    if (board.tied[i]) { freed.add(i); continue }
    gone.add(i)
    const { power } = board.cells[i]
    if (keep.has(i) || !power) continue
    if (power === 'row') queue.push(...lines[row(i)])
    else if (power === 'col') queue.push(...lines[size + col(i)])
    else queue.push(...same(board, favourite(board)))
  }
  for (const i of gone) for (const j of around(i)) if (board.tied[j]) freed.add(j)
  return { gone, freed }
}
const same = ({ cells }: Board, kind: number) => range(area).filter(i => cells[i].kind === kind)
const favourite = (board: Board) => {
  const count = range(kinds).map(kind => same(board, kind).length)
  return count.indexOf(Math.max(...count))
}

function apply(board: Board, start: Iterable<number>, made: Map<number, Power>, chain: number, random: Random): Step {
  const { gone, freed } = blast(board, start, new Set())
  const picked = Array(kinds).fill(0)
  for (const i of gone) if (board.cells[i].kind !== wild) picked[board.cells[i].kind]++
  const cells: (Cell | null)[] = board.cells.map((cell, i) => {
    const power = made.get(i)
    if (power) return { id: ++last, kind: power === 'bloom' ? wild : cell.kind, power }
    return gone.has(i) ? null : cell
  })
  const tied = board.tied.map((t, i) => t && !freed.has(i))
  // Flowers slide past the ones still tied, so no gap can stay under a ribbon.
  for (let x = 0; x < size; x++) {
    const slots = range(size).map(y => (size - 1 - y) * size + x).filter(i => !tied[i])
    const stay = slots.map(i => cells[i]).filter(cell => cell !== null)
    slots.forEach((i, n) => { cells[i] = stay[n] ?? flower(random) })
  }
  return {
    gone: [...gone], freed: [...freed], made: [...made.keys()], picked, chain,
    points: gone.size * 10 * chain + made.size * 40 + freed.size * 30,
    after: { cells: cells as Cell[], tied },
  }
}

// The whole answer to one move, wave by wave. Null means the flowers go back where they were.
export function play(board: Board, a: number, b: number, random: Random): Step[] | null {
  if (!allowed(board, a, b)) return null
  const steps: Step[] = []
  let now = swapped(board, a, b)
  if (special(board, a, b)) {
    const pair = [now.cells[a], now.cells[b]], blooms = pair.filter(cell => cell.power === 'bloom').length
    const start = blooms === 2 ? range(area) : [a, b]
    if (blooms === 1) {
      const partner = pair.find(cell => cell.power !== 'bloom')!
      start.push(...same(now, partner.kind))
      // The bloom has already chosen its kind; it must not choose a second one.
      const at = now.cells[a].power === 'bloom' ? a : b
      now = { ...now, cells: now.cells.map((cell, i) => i === at ? { ...cell, power: '' } : cell) }
    }
    steps.push(apply(now, start, new Map(), 1, random))
    now = steps[0].after
  }
  for (let found = runs(now); found.length; found = runs(now)) {
    const made = new Map<number, Power>()
    for (const run of found) if (run.length > 3) {
      const at = run.find(i => i === b || i === a) ?? run[run.length >> 1]
      made.set(at, run.length > 4 ? 'bloom' : run[1] - run[0] === 1 ? 'row' : 'col')
    }
    steps.push(apply(now, found.flat(), made, steps.length + 1, random))
    now = steps.at(-1)!.after
  }
  return steps
}
export const swap = swapped

export const actOf = (n: number) => Math.ceil(n / 3)
// Orders open an act a little easier than the last one closed.
export function order(n: number, random: Random): Order {
  const act = actOf(n), place = (n - 1) % 3
  const names = range(kinds), wanted = Math.min(4, 2 + (act > 1 ? 1 : 0) + (act > 4 ? 1 : 0))
  const goals = range(wanted).map(() => names.splice(pick(names.length, random), 1)[0]).sort()
    .map((kind, i) => ({ kind, need: Math.round((wanted === 2 ? 9 : 6) + act * 1.2 + place + (i ? 0 : 1)) }))
  return { goals, ribbons: act === 1 ? 0 : Math.min(12, act + place), moves: Math.max(14, 22 - act) }
}
export function tie(board: Board, count: number, random: Random): Board {
  const free = range(area).filter(i => !board.tied[i] && !board.cells[i].power)
  const tied = board.tied.slice()
  while (count-- > 0 && free.length) {
    const i = free.splice(pick(free.length, random), 1)[0]
    tied[i] = true
    if (!moves({ cells: board.cells, tied }).length) tied[i] = false
  }
  return { cells: board.cells, tied }
}

export type Run = { n: number, order: Order, have: number[], untied: number, moves: number, score: number }
export const open = (n: number, score: number, random: Random): Run => {
  const next = order(n, random)
  return { n, order: next, have: Array(kinds).fill(0), untied: 0, moves: next.moves, score }
}
export const collect = (run: Run, step: Step): Run => ({
  ...run, score: run.score + step.points, untied: run.untied + step.freed.length, have: run.have.map((v, i) => v + step.picked[i]),
})
export const filled = ({ order, have, untied }: Run) => untied >= order.ribbons && order.goals.every(({ kind, need }) => have[kind] >= need)
export const bonus = ({ n, moves }: Run) => 100 + 50 * actOf(n) + moves * 40
