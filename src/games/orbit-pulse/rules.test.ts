import { expect, it } from 'vitest'
import {
  createWorld,
  award,
  collides,
  difficulty,
  frameAxis,
  initial,
  offset,
  radius,
  shoot,
  spacing,
  spikeAngle,
  target,
  TAU,
} from './rules'

const origin = { x: 12, y: -40 }

it('keeps the whole arc visible and reachable in every direction', () => {
  for (const score of [0, 11, 1000]) {
    for (let i = 0; i < 32; i++) {
      const bearing = (TAU * i) / 32
      const goal = target(origin, bearing, score)
      expect(spacing).toBeGreaterThan(2 * radius)
      expect(goal.halfArc).toBeLessThan(Math.acos(radius / spacing))
      expect(shoot(origin, bearing, goal).distance).toBeCloseTo(spacing - radius)
      for (const fraction of [-0.99, -0.4, 0, 0.28, 0.99, 1.06]) {
        const p = offset(goal, goal.facing + fraction * goal.halfArc, radius)
        const shot = shoot(origin, Math.atan2(p.y - origin.y, p.x - origin.x), goal)
        expect(shot.hit).toBe(Math.abs(fraction) > 1 ? 'miss' : Math.abs(fraction) < 0.3 ? 'perfect' : 'normal')
      }
    }
  }
})

it('rejects empty space and circles behind the launch', () => {
  for (const angle of [Math.PI, Math.PI / 2]) {
    expect(shoot(origin, angle, target(origin, 0, 0)).hit).toBe('miss')
  }
})

it('preserves the multiplier on normal landings', () => {
  const one = award(initial, 'normal')
  expect(one.score).toBe(1)
  const two = award(one, 'perfect')
  expect(two.score).toBe(3)
  expect(award(award(two, 'perfect'), 'normal')).toEqual({ score: 9, combo: 2, perfect: 2 })
})

it('caps difficulty and gives a clean first revolution before the spikes', () => {
  expect(difficulty(1, 2).spikes).toBe(false)
  expect(difficulty(0, 3).spikes).toBe(true)
  expect(difficulty(1000)).toEqual(difficulty(100))
  expect(difficulty(100).halfArc).toBeGreaterThan(0)
  expect(difficulty(100).speed).toBeGreaterThan(difficulty(0).speed)
  for (const sign of [-1, 1]) {
    expect(Math.cos(spikeAngle(0, TAU, sign))).toBeLessThan(0.9)
  }
  expect(collides(TAU)).toBe(false)
  expect(collides(1.8 * TAU)).toBe(true)
})

it('keeps both rings in frame even when the camera trails a second jump', () => {
  for (const direction of [-1, 1]) {
    const center = direction * spacing
    const goal = center * 2
    const camera = frameAxis(0, center, goal, 610)
    for (const point of [center, goal]) {
      expect(Math.abs(point - camera) + radius + 16).toBeLessThanOrEqual(305)
    }
    expect(frameAxis(0, center, goal, 1100)).toBe(0)
  }
})

it('keeps the current ring and goal on a miss, including the last chance', () => {
  const w = createWorld(() => 0.5)
  const first = w.center,
    goal = w.goal
  for (let i = 2; i >= 0; i--) {
    w.launch()
    for (let k = 0; k < 10; k++) w.step(0.05)
    expect(w.center).toBe(first)
    expect(w.goal).toBe(goal)
    expect(w.lives).toBe(i)
  }
  w.revive()
  expect(w.lives).toBe(1)
  expect(w.distance).toBe(radius)
})
