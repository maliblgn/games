import { expect, test } from 'vitest'
import { aim, arm, botPower, fly, GOAL, initial, shoot, windOf, type Side } from './rules'

test('both sides can reach each other in any wind', () => {
  for (const side of [0, 1] as Side[]) {
    for (const wind of [-1, -.5, 0, .5, 1]) expect(fly(side, aim(side, wind, false), wind).end).toBe('hit')
  }
})

test('weak throws fall short and strong ones overshoot', () => {
  expect(['arch', 'miss']).toContain(fly(0, 0, 0).end)
  expect(fly(0, 1, 0).end).toBe('miss')
})

test('a hit fills the thrower bar and passes the turn with new wind', () => {
  const state = initial(7)
  const next = shoot(state, aim(0, state.wind, false))
  expect(next.bars).toEqual([20, 0])
  expect(next.turn).toBe(1)
  expect(next.seed).not.toBe(state.seed)
})

test('powers work once and behave as described', () => {
  const state = initial(3)
  const double = arm(state, 'double')
  expect(shoot(double, 1).turn).toBe(0)
  expect(shoot(shoot(double, 1), 1).turn).toBe(1)
  expect(windOf(arm(state, 'calm'))).toBe(0)
  expect(arm(state, 'glow').bars).toEqual([15, 0])
  expect(arm(double, 'big')).toBe(double)
  const spent = { ...state, used: [['big'], []] as typeof state.used }
  expect(arm(spent, 'big')).toBe(spent)
})

test('the last treat wins, lantern light alone does not', () => {
  const close = { ...initial(5), bars: [95, 0] as [number, number] }
  expect(arm(close, 'glow').bars[0]).toBe(GOAL - 1)
  expect(shoot(close, aim(0, close.wind, false)).winner).toBe(0)
})

test('the strong bot lands on its target', () => {
  const state = initial(11)
  expect(fly(0, botPower(state, 'Zor', .5), state.wind).end).toBe('hit')
})
