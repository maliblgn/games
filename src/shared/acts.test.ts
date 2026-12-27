import { expect, it } from 'vitest'
import { createActs, pressure } from './acts'
import { seeded } from './seed'

it('opens every act calmer than the last one closed, and still climbs overall', () => {
  for (let act = 1; act < 12; act++) {
    expect(pressure(act + 1, 0)).toBeLessThan(pressure(act, 1))
    expect(pressure(act + 1, 1)).toBeGreaterThan(pressure(act, 1))
    expect(pressure(act, 1)).toBeLessThan(1.02)
  }
})

it('takes minutes, not seconds, to become hard', () => {
  expect(pressure(1, 1)).toBeLessThan(.25)
  expect(pressure(3, 1)).toBeLessThan(.56)
  expect(pressure(5, 1)).toBeGreaterThan(.6)
})

it('eases off after a lost life and recovers', () => {
  const acts = createActs(10)
  for (let i = 0; i < 95; i++) acts.tick(.25)
  const before = acts.level
  acts.hurt()
  expect(acts.level).toBeLessThan(before * .6)
  expect(acts.act).toBe(3)
})

it('deals the same numbers for the same seed', () => {
  const a = seeded(42), b = seeded(42)
  expect([a(), a(), a()]).toEqual([b(), b(), b()])
})
