import { expect, test } from 'vitest'
import { seeded } from '../../shared/seed'
import { actOf, allowed, area, bonus, collect, deal, filled, kinds, moves, open, order, play, runs, shuffle, tie, wild, type Board, type Power } from './rules'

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
