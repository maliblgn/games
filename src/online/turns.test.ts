import { expect, test } from 'vitest'
import { isStale, merge } from './turns'

const ok = () => true

test('takes a longer history that extends the local one', () => {
  expect(merge({ round: 1, actions: [1] }, { round: 1, actions: [1, 2] }, ok).actions).toEqual([1, 2])
})

test('ignores diverging, older or illegal histories', () => {
  const local = { round: 2, actions: [1, 2] }
  expect(merge(local, { round: 2, actions: [9, 2, 3] }, ok)).toBe(local)
  expect(merge(local, { round: 1, actions: [1, 2, 3] }, ok)).toBe(local)
  expect(merge(local, { round: 2, actions: [1, 2, 3] }, () => false)).toBe(local)
})

test('follows a rematch and spots a peer that fell behind', () => {
  const local = { round: 1, actions: [1, 2] }
  expect(merge(local, { round: 2, actions: [] }, ok).round).toBe(2)
  expect(isStale(local, { round: 1, actions: [] })).toBe(true)
  expect(isStale(local, { round: 1, actions: [1, 2] })).toBe(false)
})
