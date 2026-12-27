import { test, expect } from 'vitest'
import { seeded } from '../../shared/seed'
import { generate, neighbours, solvable, reveal, type Mark } from './rules'
test('every size opens safely and solves by local deductions', () => {
  let peak = 0
  for (let i = 0; i < 500; i++) {
    const size = 8 + (i % 9),
      first = i % 5 ? (i * 17) % (size * size) : 0
    const start = performance.now()
    const field = generate(size, first, i === 0 ? () => 0 : seeded(i))
    peak = Math.max(peak, performance.now() - start)
    expect(field.values[first]).toBe(0)
    expect(solvable(field, first)).toBe(true)
  }
  console.log('500 fields, peak ms', peak)
  expect(peak).toBeLessThan(300)
})
test('chord respects flags and spent mines stay marked', () => {
  const f = { size: 2, around: neighbours(2), values: [1, -1, 1, 1] }
  const m: Mark[] = ['open', 'hidden', 'hidden', 'hidden']
  expect(reveal(f, m, 0, 3).points).toBe(0)
  const hit = reveal(f, m, 1, 3)
  expect(hit.lives).toBe(2)
  expect(reveal(f, hit.marks, 1, 2).lives).toBe(2)
  expect(reveal(f, hit.marks, 0, 2).cleared).toBe(true)
  m[1] = 'flag'
  expect(reveal(f, m, 0, 3).cleared).toBe(true)
})
