import { expect, test } from 'vitest'
import { isStale, merge } from './turns'

// Toy game: sides alternate, four moves end it.
const rules = {
  legal: (actions: number[]) => !actions.includes(0),
  turn: (actions: number[]) => actions.length >= 4 ? null : (actions.length % 2) as 0 | 1,
}

test('accepts only the move of the side to play', () => {
  const local = { round: 1, actions: [1] }
  expect(merge(local, { round: 1, actions: [1, 2] }, 1, rules).actions).toEqual([1, 2])
  expect(merge(local, { round: 1, actions: [1, 2] }, 0, rules)).toBe(local)
  expect(merge(local, { round: 1, actions: [1, 2, 3] }, 1, rules)).toBe(local)
  expect(merge(local, { round: 1, actions: [9, 2] }, 1, rules)).toBe(local)
  expect(merge(local, { round: 1, actions: [1, 0] }, 1, rules)).toBe(local)
})

test('allows a rematch only after the game ends', () => {
  const running = { round: 1, actions: [1] }
  const over = { round: 1, actions: [1, 2, 3, 4] }
  expect(merge(running, { round: 2, actions: [] }, 1, rules)).toBe(running)
  expect(merge(over, { round: 2, actions: [] }, 1, rules).round).toBe(2)
})

test('restores a reloaded player and spots a peer that fell behind', () => {
  const blank = { round: 1, actions: [] as number[] }
  expect(merge(blank, { round: 3, actions: [1, 2] }, 1, rules).round).toBe(3)
  expect(isStale({ round: 1, actions: [1, 2] }, blank)).toBe(true)
  expect(isStale(blank, blank)).toBe(false)
})
