import { expect, test } from 'vitest'
import { seeded } from '../../shared/seed'
import { createWorld, maxGap, nextStep, reach, run, gravity, jump, width, type Step } from './world'

test('every step can be reached from the one below, at any level', () => {
  const random = seeded(9)
  let last: Step = { x: 200, y: 0, w: 90, kind: 'solid', dir: 1 }
  for (let i = 0; i < 3000; i++) {
    const next = nextStep(last, i / 3000, 5, random)
    expect(last.y - next.y).toBeLessThanOrEqual(maxGap)
    expect(next.w).toBeGreaterThan(60)
    if (last.kind === 'crumble') expect(next.kind).not.toBe('crumble')
    last = next
  }
  expect(maxGap).toBeLessThan(reach)
})
test('the wrap makes any column reachable within one jump', () => {
  expect(run * 2 * jump / gravity).toBeGreaterThan(width / 2)
})
test('falling costs a life, returns to play and ends after three', () => {
  const w = createWorld(seeded(1), 700)
  let falls = 0
  for (let i = 0; i < 60 * 120 && !w.dead; i++) {
    // Nothing to land on: every step within reach is out of the way.
    for (const s of w.steps) if (w.shield < 1.5) s.broken = 0
    w.step(1 / 60, 1)
    falls += w.events.splice(0).filter(e => e.type === 'hurt').length
    if (falls === 1) expect(w.lives).toBe(2)
  }
  expect(falls).toBe(3)
  w.revive()
  expect(w.dead).toBe(false)
})
