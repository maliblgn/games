import { expect, test } from 'vitest'
import { rules } from './rules'

test('only bracketed discs flip and a blocked player passes', () => {
  const start = rules.initial(0)
  expect(rules.moves(start)).toEqual([19, 26, 37, 44])
  expect(rules.play(start, 19).changed).toEqual([19, 27])
  const cells = Array(64).fill(0)
  cells[0] = cells[56] = -1
  cells[1] = cells[57] = 1
  const next = rules.play({ ...start, cells }, 0)
  expect(next.passed).toBe(true)
  expect(next.turn).toBe(0)
  expect(rules.play(next, 56).result).toBe(0)
})
