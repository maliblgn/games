import { expect, it } from 'vitest'
import { plan, resolve, summary, type Match } from './rules'

const match: Match = { scores: [2, 1], times: [[], []] }

it('aynı karede iki basış erken olsa da puan vermez', () => {
  for (const signal of [null, 100]) {
    expect(resolve(match, [281, 281.2], signal)).toMatchObject({ winner: null, scores: [2, 1] })
  }
})

it('erken basanın rakibine puan verir ve tepki kaydetmez', () => {
  expect(resolve(match, [null, 0], null)).toMatchObject({ scores: [3, 1], times: [[], []] })
  expect(resolve(match, [null, null], null)).toBeNull()
})

it('sinyalden sonraki süreleri oyuncu bazında toplar', () => {
  const round = resolve(match, [null, 384], 200)!
  expect(round.scores).toEqual([2, 2])
  expect(summary(resolve(round, [null, 500], 300)!.times[1])).toBe('192 / 184')
  expect(match.times[1]).toEqual([])
})

it('uyarılar seyrek ve sinyalden önce', () => {
  for (const n of [0, .5, .9999]) {
    const { delay, warnings } = plan(() => n)
    expect(delay).toBeGreaterThanOrEqual(2000)
    expect(delay).toBeLessThanOrEqual(6000)
    expect(warnings.length).toBeGreaterThan(0)
    warnings.forEach(({ at }, i) => {
      expect(at + 620).toBeLessThan(delay)
      if (i) expect(at - warnings[i - 1].at).toBeGreaterThanOrEqual(850)
    })
  }
})

it('separates shots that land in the same frame', () => {
  const match = { scores: [2, 1] as [number, number], times: [[], []] as [number[], number[]] }
  expect(resolve(match, [286, 281], 100)).toMatchObject({ winner: 1, scores: [2, 2], times: [[186], [181]] })
  expect(resolve(match, [281, 286], null)).toMatchObject({ winner: 1, pressed: 0, early: true })
})
