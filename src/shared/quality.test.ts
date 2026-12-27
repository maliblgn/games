import { expect, it } from 'vitest'
import { createJudge, type Level, type Verdict } from './quality'

// Runs a pretend device whose frame time depends on the level.
function run(gap: (level: Level, i: number) => number, frames = 3000, start: Verdict = { level: 0, done: false }) {
  const judge = createJudge(start), path: Level[] = [start.level]
  for (let i = 0; i < frames; i++) if (judge.add(gap(judge.verdict.level, i))) path.push(judge.verdict.level)
  return { path, ...judge.verdict }
}

it('leaves a smooth device alone, even with single hitches', () => {
  expect(run((_, i) => i % 40 ? 16.7 : 180).path).toEqual([0])
})

it('stops at medium when medium is enough', () => {
  const { path, level, done } = run(level => level ? 16.7 : 33.3)
  expect(new Set(path)).toEqual(new Set([0, 1]))
  expect([level, done]).toEqual([1, false])
})

it('goes on to light when medium helps but stays slow', () => {
  const { path, level, done } = run(level => [50, 33.3, 16.7][level])
  expect([...new Set(path)]).toEqual([0, 1, 2])
  expect([level, done]).toEqual([2, true])
})

it('tries light when medium changes nothing', () => {
  expect(run(level => level === 2 ? 16.7 : 33.3)).toMatchObject({ level: 2, done: true })
})

it('does not take a capped screen for a slow device', () => {
  expect(run(() => 16.7).path).toEqual([0])
  expect(run(() => 33.3)).toEqual({ path: [0, 1, 2, 0], level: 0, done: true })
})

it('returns to medium when light adds nothing to it', () => {
  expect(run(level => level ? 33.3 : 50, 3000)).toMatchObject({ level: 1, done: true })
})

it('drops what was collected before a pause', () => {
  const judge = createJudge({ level: 0, done: false })
  for (let i = 0; i < 1000; i++) {
    if (i % 80 === 0) judge.forget()
    expect(judge.add(50)).toBe(false)
  }
})
