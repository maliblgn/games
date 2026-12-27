import { expect, test } from 'vitest'
import { rules } from './rules'

test('gravity, full columns and wins in every direction', () => {
  const full = [0, 0, 0, 0, 0, 0].reduce(rules.play, rules.initial(0))
  expect(rules.play(full, 0)).toBe(full)
  for (const moves of [[0, 1, 0, 1, 0, 1, 0], [0, 0, 1, 1, 2, 2, 3],
    [0, 1, 1, 2, 5, 2, 2, 3, 3, 3, 3], [6, 5, 5, 4, 1, 4, 4, 3, 3, 3, 3]]) {
    const end = moves.reduce(rules.play, rules.initial(0))
    expect(end.result).toBe(0)
    expect(end.win).toHaveLength(4)
    expect(rules.play(end, 4)).toBe(end)
  }
})
