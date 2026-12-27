import { expect, test } from 'vitest'
import { rules } from './rules'

test('one edge can claim two boxes and keep the turn', () => {
  const s = [0, 1, 5, 6, 30, 32, 31].reduce(rules.play, rules.initial(0))
  expect(s.owners?.slice(0, 2)).toEqual([0, 0])
  expect(s.turn).toBe(0)
  expect(rules.play(s, 31)).toBe(s)
})
