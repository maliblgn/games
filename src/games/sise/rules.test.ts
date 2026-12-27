import { expect, test } from 'vitest'
import { generate, colors, pour, points, solvable, solved } from './rules'
import { seeded } from '../../shared/seed'
test('pour stops at the rim or the first other colour', () => {
  const a = [[0, 1, 1], [1, 1, 1], [0], []]
  expect(pour(a, 0, 1)).toEqual([[0, 1], [1, 1, 1, 1], [0], []])
  expect(pour(a, 0, 2)).toBeNull()
  expect(pour(a, 0, 3)).toEqual([[0], [1, 1, 1], [0], [1, 1]])
  expect(solved([[1, 1, 1, 1], []])).toBe(true)
  expect(points(3, 12)).toBeGreaterThan(points(3, 13))
})
test('all colour counts are balanced and solvable without the bonus', () => {
  for (let i = 1; i <= 160; i++) {
    const rack = generate(i, seeded(i))
    expect(rack.flat().sort()).toEqual(Array.from({ length: colors(i) * 4 }, (_, i) => Math.floor(i / 4)))
    expect(solved(rack)).toBe(false)
    expect(solvable(rack)).toBe(true)
  }
  expect(colors(1000)).toBe(10)
})
