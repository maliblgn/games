import { expect, test } from 'vitest'
import { land, points, recover, regrow, startWidth, swing } from './rules'

const base = { x: 0, w: 100 }
test('an exact landing keeps the full width and snaps', () => {
  expect(land({ x: 5, w: 100 }, base, 8)).toMatchObject({ kind: 'perfect', floor: { x: 0, w: 100 }, cut: null })
})
test('an overhang is cut on the side it hangs', () => {
  const right = land({ x: 30, w: 100 }, base, 8)
  expect(right).toMatchObject({ kind: 'cut', floor: { x: 15, w: 70 }, cut: { x: 65, w: 30 } })
  const left = land({ x: -30, w: 100 }, base, 8)
  expect(left).toMatchObject({ floor: { x: -15, w: 70 }, cut: { x: -65, w: 30 } })
})
test('a floor beside the tower is lost', () => {
  expect(land({ x: 120, w: 100 }, base, 8).kind).toBe('miss')
})
test('three exact landings widen the tower up to its start', () => {
  expect(regrow(100, 3)).toBe(126)
  expect(regrow(100, 2)).toBe(100)
  expect(regrow(startWidth, 6)).toBe(startWidth)
})
test('streaks pay more, and a lost floor never leaves an unplayable width', () => {
  expect(points('perfect', 4)).toBeGreaterThan(points('perfect', 1))
  expect(recover(20)).toBe(96)
})
test('swing stays playable at the hardest level', () => {
  expect(swing(1).slack).toBeGreaterThan(5)
  expect(swing(1).speed).toBeLessThan(3.2)
})
