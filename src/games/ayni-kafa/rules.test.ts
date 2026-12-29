import { expect, it } from 'vitest'
import { questions } from './questions'
import { draw, lobby, play, recentLimit, result, subject, valid, visible } from './rules'

const start = () => draw([], () => 0)
const initial = play(lobby, 1, { recent: [] }, start)

it('offers distinct compact prompts and four distinct answers each', () => {
  expect(questions.length).toBeGreaterThanOrEqual(160)
  expect(new Set(questions.map(q => q.text)).size).toBe(questions.length)
  for (const { text, options } of questions) {
    expect(text.length).toBeLessThanOrEqual(42)
    expect(options).toHaveLength(4)
    expect(new Set(options).size).toBe(4)
    expect(options.every(o => o.trim() && o.length <= 20)).toBe(true)
  }
})
it('excludes the combined recent history of both devices', () => {
  const ids = draw(Array.from({ length: 2 * recentLimit }, (_, i) => i), () => 0)
  expect(new Set(ids).size).toBe(10)
  expect(Math.min(...ids)).toBe(2 * recentLimit)
})
it('keeps both the host display and guest snapshot free of answers until reveal', () => {
  const host = play(initial, 0, 3)
  expect(visible(host)).toEqual(visible(play(initial, 0, 0)))
  expect(play(host, 0, 2)).toBe(host)
  expect(play(host, 1, 2)).toBe(host)
  const both = play(host, 1, 'ready')
  expect(visible(both)).toMatchObject({ host: null, ready: [true, true], answers: [] })
  expect(valid(visible(both))).toBe(true)
  expect(valid(both)).toBe(false)
  expect(play(both, 1, 4)).toBe(both)
  expect(play(both, 1, 0).answers).toEqual([[3, 0]])
})
it('rejects bad input and malformed snapshots', () => {
  expect(play(lobby, 1, { recent: [-1] }, start)).toBe(lobby)
  expect(valid({ ...initial, ids: Array(10).fill(0) })).toBe(false)
  expect(valid({ ...initial, winner: 0 })).toBe(false)
  expect(valid({ ...initial, answers: [[1, -1]], ready: [true, true] })).toBe(false)
})
it('finishes ten questions without declaring a winner and resets on replay', () => {
  let q = initial
  expect(q.ids.map((_, i) => subject(i)).filter(v => v !== null)).toEqual([0, 1, 0, 1, 0])
  for (let i = 0; i < 10; i++) {
    q = play(q, 1, 'ready')
    expect(play(q, 1, 1)).toBe(q)
    q = play(play(q, 0, 1), 1, i % 2)
    expect(play(q, 1, 2)).toBe(q)
    q = play(q, 0, 'next')
    expect(q.winner).toBeNull()
    expect(valid(q)).toBe(true)
  }
  expect(result(q.answers).percent).toBe(50)
  expect(play(q, 1, 'again')).toMatchObject({ answers: [], ids: [], round: 2 })
})
