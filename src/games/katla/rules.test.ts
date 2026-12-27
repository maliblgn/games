import { test, expect } from 'vitest'
import { slide, stuck, rescue, spawn, curtain } from './rules'
const rest = Array(12).fill(0)
test('each tile folds once, both paths end on the same cell', () => {
  const r = slide([2, 2, 4, 4, ...rest], 'left')
  expect(r.cells.slice(0, 4)).toEqual([4, 8, 0, 0])
  expect(r.paths.map((p) => p.to)).toEqual([0, 0, 1, 1])
  expect(r.points).toBe(12)
  expect(slide([2, 2, 2, 2, ...rest], 'right').cells.slice(0, 4)).toEqual([0, 0, 4, 4])
  expect(slide([2, 0, 0, 0, ...rest], 'down').cells[12]).toBe(2)
})
test('loss and rescue', () => {
  const b = Array.from({ length: 16 }, (_, i) => 2 ** (1 + ((i + Math.floor(i / 4)) % 2)))
  expect(stuck(b)).toBe(true)
  expect(rescue(b)).toEqual(Array(16).fill(0))
  expect(stuck(rescue(b.map((x) => x * 4)))).toBe(false)
  expect(spawn(rest, () => 0)[0]).toBe(2)
  expect(curtain([2048])).toBe(7)
})
