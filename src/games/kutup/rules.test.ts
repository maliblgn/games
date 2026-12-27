import { describe, expect, it } from 'vitest'
import {
  createWorld,
  advance,
  bonus,
  depth,
  difficulty,
  halfHeight,
  hits,
  initial,
  move,
  nextObstacle,
  radius,
  score,
  step,
  width,
  type Obstacle,
  type Run,
} from './rules'

describe('Kutup', () => {
  it('accelerates, retains momentum after switching and stops safely at either wall', () => {
    const a = move(initial)
    const b = move(a)
    expect(b.vx).toBeLessThan(a.vx)
    expect(move({ ...b, pole: 1 }).x).toBeLessThan(b.x)
    for (const pole of [-1, 1] as const) {
      let run: Run = { ...initial, pole }
      for (let i = 0; i < 120; i++) run = advance(run, [], []).run
      expect(run).toMatchObject({ x: pole < 0 ? radius : width - radius, vx: 0, dead: false })
    }
  })

  it('matches spike tips, slopes and circular obstacles', () => {
    const left: Obstacle = { at: 100, side: -1 }
    expect(hits(depth + radius, 100, left)).toBe(true)
    expect(hits(depth + radius + 1, 100, left)).toBe(false)
    expect(hits(depth - 1, 100 + halfHeight, left)).toBe(false)
    expect(hits(width - radius, 100, { ...left, side: 1 })).toBe(true)
    expect(hits(width / 2, 100 + halfHeight + radius, { ...left, side: 0 })).toBe(true)
    expect(hits(initial.x, 0, { at: 2, side: 0 })).toBe(true)
  })

  it('adds only collected energy to distance points', () => {
    const orb = { at: 101, x: initial.x }
    const result = advance({ ...initial, distance: 100 }, [], [{ ...orb, x: 0 }, orb])
    expect(result.picked).toBe(orb)
    expect(score(result.run)).toBe(10 + bonus)
  })

  it('increases speed and frequency up to a cap', () => {
    const end = difficulty(240)
    expect(end.speed).toBeGreaterThan(difficulty(120).speed)
    expect(end.gap).toBeLessThan(difficulty(120).gap)
    expect(difficulty(1e6)).toEqual(end)
  })

  it('can cross from rest between any two obstacles even at maximum speed', () => {
    const max = difficulty(1e6)
    let player = move({ x: radius, vx: 0, pole: 1 })
    let ticks = 1
    while (player.x < width - radius && ticks < 120) {
      player = move(player)
      ticks++
    }
    expect(player.x).toBe(width - radius)
    expect((ticks + 2) * step * max.speed + 2 * (halfHeight + radius)).toBeLessThan(max.gap)
  })

  it('survives generated rows by switching after the previous row clears', () => {
    let run = initial
    let prev: Obstacle = { at: 700, side: -1 }
    for (const roll of [0, 0.5, 0.9, 0, 0.9, 0.5, 0.5, 0, 0]) {
      for (let i = 0; i < 12; i++) {
        const next = nextObstacle(prev.at, i % 2 ? roll : 1 - roll)
        if (prev.side === run.pole) run = { ...run, pole: run.pole === -1 ? 1 : -1 }
        while (run.distance <= prev.at + halfHeight + radius) {
          run = advance(run, [prev, next], []).run
          if (run.dead) break
        }
        expect(run.dead).toBe(false)
        expect(run.vx).toBe(0)
        prev = next
      }
    }
    expect(run.distance).toBeGreaterThan(15000)
  })
})

it('absorbs one crash and clears the road before losing lives', () => {
  const w = createWorld(() => 0.1)
  w.orbs = [{ x: w.run.x, at: 1, shield: true }]
  w.step()
  expect(w.shield).toBe(true)
  for (const lives of [3, 2, 1, 0]) {
    w.safe = 0
    w.obstacles = [{ at: w.run.distance, side: 0 }]
    w.step()
    expect(w.lives).toBe(lives)
    expect(w.shield).toBe(false)
    expect(w.safe).toBeGreaterThan(0)
    expect(w.obstacles.every(o => o.at > w.run.distance + 650)).toBe(true)
  }
  w.revive()
  expect(w.run.dead).toBe(false)
  expect(nextObstacle(0, 0.1, 120, 3).moving).toBe(true)
})
