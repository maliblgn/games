import { expect, test } from 'vitest'
import { initial, pattern, rotate, select, settings } from './rules'

test('level boundaries, floors and caps', () => {
  expect([1,2,3,4,5,7,8,99].map(n => settings(n).size)).toEqual([3,3,4,4,5,5,6,6])
  expect(settings(1)).toMatchObject({ count: 3, duration: 1600 })
  expect(settings(4)).toMatchObject({ traps: 0, duration: 1300 })
  expect(settings(5).traps).toBeGreaterThan(0)
  expect(settings(99)).toMatchObject({ count: 18, duration: 700 })
})

test('targets and traps never overlap and answers turn clockwise from level eight', () => {
  const samples = Array(36).fill(0)
  const board = pattern(8, samples)
  expect(new Set([...board.targets, ...board.hazards]).size).toBe(12)
  expect(board.answers.slice(0, 2)).toEqual([5, 11])
  expect(rotate(35, 6)).toBe(30)
  expect(rotate(30, 6)).toBe(0)
  const earlier = pattern(7, samples)
  expect(earlier.answers).toEqual(earlier.targets)
  expect(select(initial, earlier.answers, 'classic', earlier.hazards[0]).lives).toBe(2)
})

test('classic accepts any order, ignores repeats and awards a perfect bonus', () => {
  const play = (s: typeof initial, i: number) => select(s, [1,2,3,4], 'classic', i)
  const end = [4,4,3,2,1].reduce(play, initial)
  expect(end).toMatchObject({ score: 1000, hits: 4, lives: 3 })
  expect(play(end, 0)).toBe(end)
})

test('early target costs one life, stays playable in turn and cancels bonus', () => {
  const play = (s: typeof initial, i: number) => select(s, [1,2,3], 'ordered', i)
  const miss = [1,3,3].reduce(play, initial)
  expect(miss).toMatchObject({ found: [1], combo: 0, lives: 2 })
  expect([2,3].reduce(play, miss)).toMatchObject({ hits: 3, score: 300 })
  const end = [4,5,6].reduce(play, miss)
  expect(end.lives).toBe(0)
  expect(play(end, 2)).toBe(end)
})
