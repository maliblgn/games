import { describe, expect, it } from 'vitest'
import { createWorld, collect, distance, drag, grace, initial, move, replay, spawn, type Ghost } from './rules'

const field = { width: 800, height: 400 }
const a = { x: 0.2, y: 0.5 }
const b = { x: 0.8, y: 0.5 }
const ghost: Ghost = { path: [a, a, b], index: 0, safe: false }

describe('Yankı', () => {
  it('limits movement in every direction and stops at the target or boundary', () => {
    const diagonal = move(a, { x: 1, y: 1 }, field)
    expect(distance(a, diagonal, field)).toBeCloseTo(distance(a, move(a, b, field), field))
    expect(distance(a, diagonal, field)).toBeLessThan(6)
    const near = { x: 0.201, y: 0.5 }
    expect(move(a, near, field)).toEqual(near)
    expect(move({ x: 0, y: 0 }, { x: -1, y: -1 }, field)).toEqual({ x: 0, y: 0 })
  })

  it('scores the fifth core before advancing and resets every recording', () => {
    let state = initial
    for (let i = 0; i < 4; i++) state = collect(state, [a])
    expect(state).toEqual({ score: 40, round: 1, collected: 4, ghosts: [] })
    const next = collect(state, ghost.path)
    expect(next).toEqual({ score: 50, round: 2, collected: 0, ghosts: [{ ...ghost, safe: true }] })
    expect(collect(next, [a]).score).toBe(70)
    const third = collect({ ...next, collected: 4, ghosts: [{ ...ghost, index: 2 }] }, [b])
    expect(third.ghosts.map(g => [g.index, g.safe])).toEqual([
      [0, true],
      [0, true],
    ])
  })

  it('keeps only the last five paths', () => {
    let state = initial
    for (let i = 0; i < 30; i++) state = collect(state, i < 5 ? [a] : [b])
    expect(state.ghosts).toHaveLength(5)
    expect(state.ghosts.every(g => g.path[0] === b)).toBe(true)
  })

  it('replays stationary samples and wraps without skipping the first point', () => {
    let g = ghost
    const samples = []
    for (let i = 1; i <= 6; i++) {
      g = replay(g, b, field, i).ghost
      samples.push(g.path[g.index])
    }
    expect(samples).toEqual([a, b, a, a, b, a])
  })

  it('protects through grace and continued overlap, then makes contact lethal', () => {
    const during = replay(ghost, b, field, grace)
    expect(during.ghost.safe).toBe(true)
    const touching = replay(during.ghost, b, field, grace + 1)
    expect(touching.hit).toBe(false)
    const apart = replay(touching.ghost, b, field, grace + 2)
    expect(apart.ghost.safe).toBe(false)
    expect(replay(apart.ghost, a, field, grace + 3).hit).toBe(true)
  })

  it('protects a player under a looping ghost until separation', () => {
    const wrap = replay({ ...ghost, index: 2 }, a, field, 300)
    expect(wrap.hit).toBe(false)
    expect(wrap.ghost.safe).toBe(true)
    const overlap = replay(wrap.ghost, a, field, 301)
    expect(overlap.hit).toBe(false)
    expect(replay(overlap.ghost, a, field, 302).ghost.safe).toBe(false)
  })

  it('avoids both player and ghost even when all candidates are occupied', () => {
    const center = { x: 0.5, y: 0.5 }
    expect(spawn(b, [ghost], field, [a, b, center])).toBe(center)
    const fallback = spawn(b, [ghost], field, [a, b])
    for (const p of [a, b]) expect(distance(fallback, p, field)).toBeGreaterThan(72)
  })
})

it('maps finger deltas to the scaled field and stops at its edges', () => {
  expect(drag(a, { x: 40, y: -50 }, field, 0.5).x).toBeCloseTo(0.3)
  expect(drag(a, { x: 40, y: -50 }, field, 0.5).y).toBe(0.25)
  expect(drag(b, { x: 400, y: -200 }, field, 0.5)).toEqual({ x: 1, y: 0 })
})

it('a special core retires the oldest recording', () => {
  const w = createWorld(() => 0.4, field)
  w.state = { ...initial, ghosts: [ghost, { ...ghost, path: [b] }] }
  w.erase = true
  w.core = w.player
  expect(w.step(w.player)).toBe('erase')
  expect(w.state.ghosts.map(g => g.path)).toEqual([[b]])
  expect(w.lives).toBe(3)
})
