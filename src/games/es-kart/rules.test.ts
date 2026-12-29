import { expect, it } from 'vitest'
import { seeded } from '../../shared/seed'
import { choose, deal, finished, play, remember, shuffle, valid, visible } from './rules'

const deck = shuffle(seeded(42)).sort((a, b) => a - b)
it('rejects duplicate, forged and out of turn moves, and resolves only on the host', () => {
  const a = deal(deck)
  expect(play(a, 1, 0)).toBe(a)
  const b = play(a, 0, 0)
  for (const n of [-1, 24, NaN, 0, 1.3]) expect(play(b, 0, n)).toBe(b)
  const c = play(b, 0, 2)
  expect(play(c, 1, 'close')).toBe(c)
  expect(play(c, 0, 1)).toBe(c)
  expect(play(c, 0, 'close')).toMatchObject({ turn: 1, step: 4, faces: a.faces })
  expect(valid({ ...visible(c), faces: deck })).toBe(false)
  expect(valid({ ...visible(c), taken: [1, 1], scores: [1, 0] })).toBe(false)
})
it.each([true, false])('completes the round and alternates starters (tie %s)', tie => {
  let b = deal(deck)
  for (let i = 0; i < 24; i += 2) {
    if (tie && i === 12) b = play(play(play(b, 0, i), 0, i + 2), 0, 'close')
    b = play(play(play(b, b.turn, i), b.turn, i + 1), 0, 'close')
    expect(valid(visible(b))).toBe(true)
  }
  expect(finished(b)).toBe(true)
  expect(b.winner).toBe(tie ? null : 0)
  expect(play(b, 1, 'again', deck)).toMatchObject({ round: 2, turn: 1 })
})
it('never consults hidden cards, remembers public pairs and forgets old sightings', () => {
  const a = deal(deck)
  const b = visible(play(play(a, 0, 0), 0, 2))
  expect(b.deck).toEqual([])
  const memory = remember([], b, 2)
  const c = visible(play(a, 0, 1))
  Object.defineProperty(c, 'deck', { get() { throw Error('hidden') } })
  expect(choose(memory, c, () => .99)).toBe(0)
  expect(remember(memory, c, 2).map(m => m.at)).toEqual([2, 1])
  expect(choose(remember(memory, c, 3), visible(a), () => .99)).toBe(0)
})
