import { expect, test } from 'vitest'
import { initial, nextLevel, pattern, rotate, select, settings } from './rules'

test('every five levels open a new act', () => {
  expect([1, 5, 6, 11, 16, 21].map(n => settings(n).size)).toEqual([3, 3, 4, 5, 6, 6])
  expect(settings(1).count).toBe(3)
  expect(settings(10).traps).toBe(0)
  expect(settings(11).traps).toBeGreaterThan(0)
  expect(settings(99)).toMatchObject({ count: 18, duration: 850 })
})

test('targets and traps never overlap and answers turn clockwise from act five', () => {
  const samples = Array(36).fill(0)
  const board = pattern(21, samples)
  expect(new Set([...board.targets, ...board.hazards]).size).toBe(9)
  expect(board.answers.slice(0, 2)).toEqual([5, 11])
  expect(rotate(35, 6)).toBe(30)
  expect(rotate(30, 6)).toBe(0)
  const earlier = pattern(20, samples)
  expect(earlier.answers).toEqual(earlier.targets)
  expect(select(initial, earlier.answers, 'classic', earlier.hazards[0]).lives).toBe(2)
})

test('classic accepts any order, ignores repeats and awards a perfect bonus', () => {
  const play = (s: typeof initial, i: number) => select(s, [1, 2, 3, 4], 'classic', i)
  const end = [4, 4, 3, 2, 1].reduce(play, initial)
  expect(end).toMatchObject({ score: 1000, hits: 4, lives: 3 })
  expect(play(end, 0)).toBe(end)
})

test('early target costs one life, stays playable in turn and cancels bonus', () => {
  const play = (s: typeof initial, i: number) => select(s, [1, 2, 3], 'ordered', i)
  const miss = [1, 3, 3].reduce(play, initial)
  expect(miss).toMatchObject({ found: [1], combo: 0, lives: 2 })
  expect([2, 3].reduce(play, miss)).toMatchObject({ hits: 3, score: 300 })
  const end = [4, 5, 6].reduce(play, miss)
  expect(end.lives).toBe(0)
  expect(play(end, 2)).toBe(end)
})

test('restores one life after each five levels', () => {
  const state = { ...initial, lives: 1, found: [1], mistakes: [0] }
  expect(nextLevel(state, 4).lives).toBe(1)
  expect(nextLevel(state, 5)).toMatchObject({ lives: 2, found: [], mistakes: [] })
  expect(nextLevel(initial, 10).lives).toBe(3)
})
