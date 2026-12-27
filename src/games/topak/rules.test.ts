import { expect, test } from 'vitest'
import { seeded } from '../../shared/seed'
import { actFor, biggest, clampDrop, draw, jar, radii, worth } from './rules'

test('sizes and points grow together', () => {
  for (let i = 1; i <= biggest; i++) {
    expect(radii[i]).toBeGreaterThan(radii[i - 1])
    expect(worth(i)).toBeGreaterThan(worth(i - 1))
  }
})
test('the largest one still fits in the jar', () => expect(radii[biggest] * 2).toBeLessThan(jar.width))
test('drops stay small and mostly the smallest', () => {
  const random = seeded(4), count = Array(10).fill(0)
  for (let i = 0; i < 4000; i++) count[draw(random, 8)]++
  expect(count.slice(5).every(n => n === 0)).toBe(true)
  expect(count[0]).toBeGreaterThan(count[3])
  expect(draw(() => .999, 0)).toBe(2)
})
test('a drop never starts inside the glass', () => {
  expect(clampDrop(-50, 3)).toBeGreaterThan(radii[3])
  expect(clampDrop(999, 3)).toBeLessThan(jar.width - radii[3])
})
test('acts follow the largest size', () => {
  expect(actFor(0)).toBe(1)
  expect(actFor(5)).toBe(2)
  expect(actFor(9)).toBe(6)
})
