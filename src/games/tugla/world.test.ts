import { expect, test } from 'vitest'
import { seeded } from '../../shared/seed'
import { pattern, stages } from './patterns'
import { bounce, createWorld, field, steepen } from './world'

test('drawn and generated walls are ten wide and never empty', () => {
  const random = seeded(2)
  expect(stages).toBeGreaterThanOrEqual(12)
  for (let i = 0; i < 80; i++) {
    const wall = pattern(i, random)
    expect(wall.every(row => row.length === 10)).toBe(true)
    expect(wall.flat().some(Boolean)).toBe(true)
  }
})
test('the paddle aims the ball and always sends it up', () => {
  expect(bounce(0, 300).vx).toBeCloseTo(0)
  expect(bounce(-1, 300).vx).toBeLessThan(-200)
  for (const at of [-3, -1, 0, .5, 1, 3]) expect(bounce(at, 300).vy).toBeLessThan(-100)
})
test('a level ball is steepened without changing its speed', () => {
  const { vx, vy } = steepen(400, 3)
  expect(Math.hypot(vx, vy)).toBeCloseTo(Math.hypot(400, 3))
  expect(Math.abs(vy)).toBeGreaterThan(90)
})
test('a perfect paddle clears stages, keeps balls inside and earns acts', () => {
  const w = createWorld(seeded(5))
  for (let i = 0; i < 60 * 400; i++) {
    const low = w.balls.filter(b => b.vy > 0).sort((a, b) => b.y - a.y)[0]
    if (w.balls[0]?.stuck) w.launch()
    w.step(1 / 60, (low?.x ?? w.paddle) + Math.sin(i / 50) * 30)
    for (const b of w.balls) {
      expect(b.x).toBeGreaterThanOrEqual(field.r)
      expect(b.x).toBeLessThanOrEqual(field.w - field.r)
    }
  }
  expect(w.stage).toBeGreaterThan(4)
  expect(w.acts.act).toBeGreaterThan(1)
})
test('three lost balls end the run and the second chance resumes it', () => {
  const w = createWorld(seeded(5))
  for (let i = 0; i < 60 * 200 && !w.dead; i++) {
    if (w.balls[0]?.stuck) w.launch()
    w.step(1 / 60, w.balls[0]?.x > 300 ? 0 : 600)
  }
  expect(w.dead).toBe(true)
  w.revive()
  expect(w).toMatchObject({ dead: false, lives: 1 })
})
