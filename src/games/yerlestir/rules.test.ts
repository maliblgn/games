import { test, expect } from 'vitest'
import { deal, fits, spot, place, rescue } from './rules'
test('overlaps and wrapping are rejected, crosses count both ways', () => {
  const board = Array.from({ length: 64 }, (_, i) => (i && (i < 8 || i % 8 === 0) ? 1 : 0))
  expect(fits(board, [0, 1], 15)).toBe(false)
  expect(place(board, [0, 1], 0, 1, 0)).toBeNull()
  const r = place(board, [0], 0, 1, 2)!
  expect(r.cells.every((v) => !v)).toBe(true)
  expect(r.chain).toBe(3)
  expect(r.points).toBe(605)
  expect(r.cleared.size).toBe(15)
})
test('one gap still gets a playable deal, three fullest rows return', () => {
  const board = Array(64).fill(1)
  board[0] = 0
  const hand = deal(board, 10, () => 0.99)
  expect(hand.some((p) => spot(board, p) >= 0)).toBe(true)
  expect(rescue(board).filter(Boolean)).toHaveLength(39)
})
