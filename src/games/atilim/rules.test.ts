import { expect, test } from 'vitest'
import { damage, difficulty, endpoint, hit, initial, resolveDash, tickCooldown } from './rules'

const start = { x: 50, y: 50 }
const end = { x: 150, y: 150 }

test('range is fixed and the first wall clips the ray', () => {
  expect(endpoint(start, { x: 51, y: 50 }, 800, 600)).toEqual({ x: 330, y: 50 })
  expect(endpoint(start, end, 111, 600)).toEqual({ x: 100, y: 100 })
  expect(endpoint(start, start, 800, 600)).toEqual(start)
})

test('swept hit includes both end caps but excludes the extended line', () => {
  expect(hit(start, end, { x: 110, y: 90 }, 10)).toBe(true)
  expect(hit(start, end, { x: 120, y: 80 }, 10)).toBe(false)
  expect(hit(start, end, { x: 29, y: 50 }, 10)).toBe(true)
  expect(hit(start, end, { x: 171, y: 150 }, 10)).toBe(true)
  expect(hit(start, end, { x: 180, y: 180 }, 10)).toBe(false)
  expect(hit(start, start, start, 10)).toBe(true)
})

test('one chain step per dash, extra points per additional enemy', () => {
  const first = resolveDash(initial, 1)
  expect(first.score).toBe(10)
  const next = resolveDash(first, 3)
  expect(next).toMatchObject({ score: 90, chain: 2, best: 2, cooldown: 0 })
  expect(damage(next)).toMatchObject({ lives: 2, chain: 0, best: 2 })
  expect(resolveDash(next, 0)).toMatchObject({ score: 90, chain: 0, best: 2, cooldown: 0.8 })
})

test('miss recharges in 0.8 seconds', () => {
  const miss = resolveDash(initial, 0)
  expect(tickCooldown(miss.cooldown, 0.75)).toBeCloseTo(0.05)
  expect(tickCooldown(miss.cooldown, 0.8)).toBe(0)
  expect(tickCooldown(0, 1)).toBe(0)
})

test('difficulty ramps up, unlocks runners and remains bounded', () => {
  const early = difficulty(399, 0)
  expect(early.runners).toBe(false)
  expect(difficulty(400, 1).runners).toBe(true)
  const late = difficulty(2000, 12)
  expect(late.interval).toBeLessThan(early.interval)
  expect(late.interval).toBeGreaterThan(0)
  expect(late.speed).toBeGreaterThan(early.speed)
  expect(late.intensity).toBeGreaterThan(early.intensity)
  expect(difficulty(99999, 99)).toEqual(late)
})
