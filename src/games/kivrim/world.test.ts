import { expect, test } from 'vitest'
import { seeded } from '../../shared/seed'
import { createWorld, steer, wrapped } from './world'

test('distance wraps round the edges', () => {
  expect(wrapped(390, 400)).toBe(-10)
  expect(wrapped(-390, 400)).toBe(10)
  expect(wrapped(50, 400)).toBe(50)
})
test('turning takes the short way and respects its limit', () => {
  expect(steer(3, -3, .1)).toBeCloseTo(3.1)
  expect(steer(0, .04, .1)).toBeCloseTo(.04)
})
test('going straight never ends a run: walls lead to the other side', () => {
  const w = createWorld(seeded(3), 500, 700)
  w.angle = .3
  for (let i = 0; i < 60 * 25; i++) {
    w.step(1 / 60, 0, null)
    expect(w.head.x).toBeGreaterThanOrEqual(0)
    expect(w.head.x).toBeLessThan(500)
  }
  expect(w.lives).toBe(3)
})
test('biting the tail costs a life, shortens it and shields for a moment', () => {
  const w = createWorld(seeded(3), 500, 700)
  w.length = 700
  for (let i = 0; i < 60 * 12 && w.lives === 3; i++) w.step(1 / 60, 1, null)
  expect(w.lives).toBe(2)
  expect(w.length).toBeLessThan(700)
  expect(w.shield).toBeGreaterThan(1)
})
