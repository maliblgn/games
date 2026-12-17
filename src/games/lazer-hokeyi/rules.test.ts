import { expect, test } from 'vitest'
import { face, half, hidden, initial, maxSpeed, step, tick, width, type Match, type Options } from './rules'

const options: Options = { mode: 'İki kişi', powers: true }
const still = [270, 270]

function rally(): Match {
  const state = initial(.2)
  state.wait = 0
  Object.assign(state.balls[0], { angle: 0, x: face + 1 })
  return state
}

test('a stationary return adds five percent and leaves the input untouched', () => {
  const state = rally()
  const next = tick(state, still, options, .4).state
  expect(next.balls[0]).toMatchObject({ speed: 504, direction: 1, owner: 0, spin: 0 })
  expect(state).toEqual(rally())
})

test('both paddles move independently and a moving return curves further over time', () => {
  const next = tick(rally(), [0, 540], options, .4).state
  expect(next.paddles[1].y).toBeGreaterThan(270)
  expect(next.balls[0].speed).toBeGreaterThan(504)
  expect(next.balls[0].spin).toBeLessThan(0)
  expect(tick(next, still, options, .4).state.balls[0].angle).toBeLessThan(next.balls[0].angle)
})

test('fastest shot cannot cross the paddle and the speed limit holds', () => {
  const state = rally()
  Object.assign(state.balls[0], { speed: maxSpeed, x: face + 10 })
  const next = tick(state, still, options, .4).state
  expect(next.balls[0].direction).toBe(1)
  expect(next.peak).toBe(maxSpeed)
})

test('wall reflection inverts curvature', () => {
  const state = rally()
  Object.assign(state.balls[0], { x: 300, y: 12, angle: -.3, spin: -1 })
  const next = tick(state, still, options, .4)
  expect(next.events[0].kind).toBe('wall')
  expect(next.state.balls[0].spin).toBeGreaterThan(0)
})

test('orb appears after eight active seconds only when enabled', () => {
  const state = rally()
  state.spawn = step
  expect(initial(0).spawn).toBe(8)
  expect(tick(state, still, options, .4).state.orb?.kind).toBe('double')
  expect(tick(state, still, { ...options, powers: false }, .4).state.orb).toBeNull()
})

function collect(kind: 'double' | 'ghost' | 'grow') {
  const state = rally()
  state.orb = { kind, y: 270 }
  Object.assign(state.balls[0], { x: width / 2, owner: 1 })
  return tick(state, still, options, .4).state
}

test('growth belongs to the last hitter and expires after six seconds', () => {
  let state = collect('grow')
  expect(state.paddles.map(p => half(p.grow))).toEqual([54, 81])
  expect(state.paddles[1].grow).toBe(6)
  for (let i = 0; i < 721; i++) state = tick(state, still, options, .4).state
  expect(half(state.paddles[1].grow)).toBe(54)
})

test('cloak is confined to midfield', () => {
  const ball = collect('ghost').balls[0]
  expect(hidden(ball)).toBe(true)
  expect(hidden({ ...ball, x: 200 })).toBe(false)
  expect(hidden({ ...ball, ghost: 0 })).toBe(false)
})

test('a double ball rally awards just one deciding goal', () => {
  const state = collect('double')
  expect(state.balls).toHaveLength(2)
  expect(state.balls[0].angle).not.toBe(state.balls[1].angle)
  state.paddles[1].score = 6
  for (const b of state.balls) b.x = 1
  const next = tick(state, still, options, .4).state
  expect(next.winner).toBe(1)
  expect(next.paddles[1].score).toBe(7)
  expect(next.balls).toHaveLength(0)
})

test.each(['Kolay', 'Orta', 'Zor'] as const)('%s bot moves but cannot catch every shot', mode => {
  let state = rally()
  Object.assign(state.balls[0], { x: 600, y: 35, direction: 1, speed: maxSpeed })
  for (let i = 0; i < 34; i++) state = tick(state, [270, 540], { mode, powers: false }, .5).state
  expect(state.paddles[1].y).toBeLessThan(270)
  expect(state.paddles[0].score).toBe(1)
  expect(state.winner).toBeNull()
})
