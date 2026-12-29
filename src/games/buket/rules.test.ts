import { expect, test } from 'vitest'
import { hash, seeded, type Random } from '../../shared/seed'
import { actOf, advance, again, allowed, area, begin, bonus, capped, collect, deal, filled, kinds, most, moves, open, order, play, rest, runs, shuffle, tie, wild, type Board, type Power, type Table } from './rules'

// Letters are kinds; a pattern without matches fills the rest.
function board(rows: string[], powers: Record<number, Power> = {}, tied: number[] = []): Board {
  return {
    cells: [...rows.join('')].map((letter, i) => ({ id: -i - 1, kind: powers[i] === 'bloom' ? wild : 'abcdef'.indexOf(letter), power: powers[i] ?? '' })),
    tied: Array.from({ length: area }, (_, i) => tied.includes(i)),
  }
}
const calm = ['abcdefa', 'cdefabc', 'efabcde', 'abcdefa', 'cdefabc', 'efabcde', 'abcdefa']
const change = (rows: string[], at: Record<number, string>) => {
  const all = [...rows.join('')]
  for (const [i, letter] of Object.entries(at)) all[+i] = letter
  return Array.from({ length: 7 }, (_, y) => all.slice(y * 7, y * 7 + 7).join(''))
}

test('opening boards hold a move and no ready match', () => {
  for (let seed = 0; seed < 300; seed++) {
    const b = deal(seeded(seed))
    expect(runs(b)).toEqual([])
    expect(moves(b).length).toBeGreaterThan(0)
  }
})
test('a swap that matches nothing is refused', () => {
  expect(runs(board(calm))).toEqual([])
  expect(allowed(board(calm), 0, 2)).toBe(false)
  expect(allowed(board(calm), 6, 7)).toBe(false)
  expect(play(board(calm), 0, 1, seeded(1))).toBeNull()
})
test('three clear, and the count goes to the right kind', () => {
  const b = board(change(calm, { 42: 'f', 43: 'f', 44: 'a', 37: 'f' }))
  const [first] = play(b, 37, 44, seeded(2))!
  expect(first.gone.sort()).toEqual([42, 43, 44])
  expect(first.picked[5]).toBe(3)
  expect(first.points).toBe(30)
})
test('four leave a line flower, five a bloom', () => {
  const four = board(change(calm, { 42: 'f', 43: 'f', 44: 'a', 45: 'f', 46: 'b', 37: 'f' }))
  const [a] = play(four, 37, 44, seeded(3))!
  expect(a.made).toEqual([44])
  expect(a.after.cells[44]).toMatchObject({ kind: 5, power: 'row' })
  const five = board(change(calm, { 42: 'f', 43: 'f', 44: 'a', 45: 'f', 46: 'f', 37: 'f' }))
  expect(play(five, 37, 44, seeded(3))![0].after.cells[44]).toMatchObject({ kind: wild, power: 'bloom' })
})
test('a line flower takes its row, a bloom one whole kind', () => {
  const b = board(change(calm, { 42: 'f', 43: 'f', 44: 'a', 37: 'f' }), { 42: 'row' })
  expect(play(b, 37, 44, seeded(4))![0].gone).toHaveLength(7)
  const wildOne = board(calm, { 24: 'bloom' })
  const kind = wildOne.cells[25].kind, count = wildOne.cells.filter(c => c.kind === kind).length
  const [step] = play(wildOne, 24, 25, seeded(5))!
  expect(step.picked[kind]).toBe(count)
  expect(step.gone).toHaveLength(count + 1)
  expect(play(board(calm, { 24: 'bloom', 25: 'bloom' }), 24, 25, seeded(6))![0].gone).toHaveLength(area)
})
test('a tied flower stays put and comes free beside a match', () => {
  const rows = change(calm, { 42: 'f', 43: 'f', 44: 'a', 37: 'f' })
  const b = board(rows, {}, [45, 0])
  expect(allowed(b, 45, 46)).toBe(false)
  const [step] = play(b, 37, 44, seeded(7))!
  expect(step.freed).toEqual([45])
  expect(step.after.tied.filter(Boolean)).toHaveLength(1)
  expect(step.after.cells[0]).toBe(b.cells[0])
  expect(step.after.cells[45]).toBe(b.cells[45])
})
test('a stuck board is dealt into one that plays, ribbons in place', () => {
  const b = tie(deal(seeded(8)), 9, seeded(9)), mixed = shuffle(b, seeded(10))
  expect(mixed.tied).toEqual(b.tied)
  expect(moves(mixed).length).toBeGreaterThan(0)
  expect(mixed.cells.map(c => c.id).sort()).toEqual(b.cells.map(c => c.id).sort())
})
test('orders bring ribbons with the second act and never ask one kind twice', () => {
  for (let n = 1; n < 60; n++) {
    const o = order(n, seeded(n))
    expect(new Set(o.goals.map(g => g.kind)).size).toBe(o.goals.length)
    expect(o.goals.every(g => g.kind >= 0 && g.kind < kinds)).toBe(true)
    expect(o.ribbons > 0).toBe(actOf(n) > 1)
    expect(o.moves).toBeGreaterThanOrEqual(12)
  }
})
test('an order is filled by its kinds and its ribbons, and spare moves pay', () => {
  let run = { ...open(4, 0, seeded(1)), order: { goals: [{ kind: 1, need: 2 }], ribbons: 1, moves: 9 } }
  const step = { gone: [], made: [], chain: 1, points: 50, after: board(calm), freed: [], picked: [0, 2, 0, 0, 0, 0] }
  run = collect(run, step)
  expect(filled(run)).toBe(false)
  run = collect(run, { ...step, freed: [3], picked: [0, 0, 0, 0, 0, 0] })
  expect(filled(run)).toBe(true)
  expect(run.score).toBe(100)
  expect(bonus({ ...run, moves: 5 }) - bonus({ ...run, moves: 4 })).toBe(40)
})
test('the same seed and the same moves give the same run', () => {
  const go = () => {
    const random = seeded(77)
    let b = deal(random), points = 0
    for (let i = 0; i < 40; i++) {
      const [move] = moves(b)
      const steps = play(b, move[0], move[1], random)!
      points += steps.reduce((sum, s) => sum + s.points, 0)
      b = steps.at(-1)!.after
      if (!moves(b).length) b = shuffle(b, random)
    }
    return [points, b.cells.map(c => c.kind + c.power)]
  }
  expect(go()).toEqual(go())
})

const ties = ({ tied }: Board) => tied.filter(Boolean).length
// What every player is owed whenever the board is theirs.
function fair({ board, run }: Table) {
  expect(moves(board).length).toBeGreaterThan(0)
  expect(runs(board)).toEqual([])
  expect(ties(board) + run.untied).toBeGreaterThanOrEqual(run.order.ribbons)
}
// One move the way the page plays it.
function turn({ board, run }: Table, a: number, b: number, random: Random): { table: Table, over: boolean } {
  const steps = play(board, a, b, random)!, after = steps.at(-1)!.after
  const next = steps.reduce(collect, { ...run, moves: run.moves - 1 })
  if (filled(next)) return { table: advance({ board: after, run: { ...next, score: capped(next.score + bonus(next)) } }, random), over: false }
  return { table: { run: next, board: next.moves ? rest(after, random) : after }, over: !next.moves }
}

// Two daily seeds that once ended in an order nobody could finish: no move left, a ribbon short. x is the second chance.
test.each([
  [2709322434, 5, '29-30,35-36,9-16,12-19,11-12,6-13,18-25,17-18,23-30,28-29,25-32,31-38,38-45,20-27,24-25,23-30,1-8,17-24,5-6,10-17,16-17,3-10,15-16,4-11,1-8,9-16,12-13,0-1,2-3,3-4,5-12,7-8,10-17,18-25,3-4,8-9,14-15,29-30,15-16,0-7,0-7,2-3,22-29,42-43,14-21,29-30,37-44,x,4-11,30-37,10-11,37-38,18-25,18-25,18-25,17-18,9-10'],
  [2767335844, 4, '30-31,3-10,2-9,37-44,24-31,11-12,12-19,24-25,9-16,24-25,17-24,18-19,15-22,3-4,31-38,30-31,37-38,1-8,2-3,9-16,11-18,12-19,32-33,9-16,40-41,8-15,19-26,6-13,28-29,9-16,14-21,10-17,2-3,0-1,18-25,11-12,21-22,29-36,11-18,2-9,10-17,7-8,15-16,15-16,x,26-27,43-44,22-23'],
])('seed %i opens order %i fairly', (seed, last, moved) => {
  const random = seeded(seed)
  let table = begin(random), over = false
  for (const move of moved.split(',')) {
    if (move === 'x') {
      expect(over).toBe(true)
      table = again(table, random)
      over = false
    } else {
      const [a, b] = move.split('-').map(Number);
      ({ table, over } = turn(table, a, b, random))
    }
    if (!over) fair(table)
  }
  expect(table.run.n).toBe(last)
})
test('four hundred days of play never hand over a dead board or an order that cannot be filled', () => {
  let orders = 0
  for (let day = 0; day < 400; day++) {
    const date = new Date(Date.UTC(2027, 0, 4 + day)).toISOString().slice(0, 10), random = seeded(hash(date + 'buket')), roll = seeded(day)
    let table = begin(random), over = false, chances = 1
    fair(table)
    for (;;) {
      const all = moves(table.board), { order: { goals }, have } = table.run
      const worth = ([a, b]: readonly [number, number]) => goals.filter(g => have[g.kind] < g.need && [a, b].some(i => table.board.cells[i].kind === g.kind)).length
      const [a, b] = [0, 1, 2].map(() => all[Math.floor(roll() * all.length)]).sort((p, q) => worth(q) - worth(p))[0];
      ({ table, over } = turn(table, a, b, random))
      if (over) {
        if (!chances--) break
        table = again(table, random)
      }
      fair(table)
    }
    orders += table.run.n
  }
  expect(orders).toBeGreaterThan(800)
}, 30000)
test('ribbons are all tied even where the first try would close the last move', () => {
  for (let seed = 0; seed < 150; seed++) for (const count of [2, 12, 30]) {
    const b = tie(deal(seeded(seed)), count, seeded(seed + 1))
    expect(ties(b)).toBe(count)
    expect(moves(b).length).toBeGreaterThan(0)
  }
})
test('no luck, however bad, keeps a loop going or loses a ribbon', () => {
  for (const stuck of [() => 0, () => .5, () => .999999]) {
    const b = deal(stuck)
    expect(moves(b).length).toBeGreaterThan(0)
    const tied = tie(b, 9, stuck)
    expect(ties(tied)).toBe(9)
    const mixed = shuffle({ cells: tied.cells.map(c => ({ ...c, kind: 1 })), tied: tied.tied }, stuck)
    expect(ties(mixed)).toBe(9)
    expect(moves(mixed).length).toBeGreaterThan(0)
    expect(runs(mixed)).toEqual([])
    const [move] = moves(b), end = play(b, move[0], move[1], stuck)!.at(-1)!.after
    expect(runs(end)).toEqual([])
  }
})
test('the score stops where the ranking stops', () => {
  const run = { ...open(1, most - 20, seeded(1)) }
  expect(collect(run, { gone: [], made: [], freed: [], chain: 1, points: 50, after: board(calm), picked: [0, 0, 0, 0, 0, 0] }).score).toBe(most)
  expect(capped(most - 1)).toBe(most - 1)
})
