import { expect, test } from 'vitest'
import { aimPoint, arena, damage, difficulty, endpoint, hit, initial, release, resolveDash, slowFactor, tickCooldown, timeScale } from './rules'

const start = { x: 50, y: 50 }
const end = { x: 150, y: 150 }

test('range is fixed and the first wall clips the ray', () => {
  expect(endpoint(start, { x: 51, y: 50 }, 800, 600)).toEqual({ x: 330, y: 50 })
  expect(endpoint(start, end, 111, 600)).toEqual({ x: 100, y: 100 })
  expect(endpoint(start, start, 800, 600)).toEqual(start)
})

test('swept hit includes both end caps but excludes the extended line', () => {
  expect(hit(start, end, { x: 110, y: 90 }, 10)).toBe(true)
  expect(hit(start, end, { x: 120, y: 80 }, 10)).toBe(false)
  expect(hit(start, end, { x: 29, y: 50 }, 10)).toBe(true)
  expect(hit(start, end, { x: 171, y: 150 }, 10)).toBe(true)
  expect(hit(start, end, { x: 180, y: 180 }, 10)).toBe(false)
  expect(hit(start, start, start, 10)).toBe(true)
})

test('one chain step per dash, extra points per additional enemy', () => {
  const first = resolveDash(initial, 1)
  expect(first.score).toBe(10)
  const next = resolveDash(first, 3)
  expect(next).toMatchObject({ score: 90, chain: 2, best: 2, cooldown: 0 })
  expect(damage(next)).toMatchObject({ lives: 2, chain: 0, best: 2 })
  expect(resolveDash(next, 0)).toMatchObject({ score: 90, chain: 0, best: 2, cooldown: 0.8 })
})

test('miss recharges in 0.8 seconds', () => {
  const miss = resolveDash(initial, 0)
  expect(tickCooldown(miss.cooldown, 0.75)).toBeCloseTo(0.05)
  expect(tickCooldown(miss.cooldown, 0.8)).toBe(0)
  expect(tickCooldown(0, 1)).toBe(0)
})

test('difficulty ramps up, unlocks runners and remains bounded', () => {
  const early = difficulty(399, 0)
  expect(early.runners).toBe(false)
  expect(difficulty(400, 1).runners).toBe(true)
  const late = difficulty(2000, 12)
  expect(late.interval).toBeLessThan(early.interval)
  expect(late.interval).toBeGreaterThan(0)
  expect(late.speed).toBeGreaterThan(early.speed)
  expect(late.intensity).toBeGreaterThan(early.intensity)
  expect(difficulty(99999, 99)).toEqual(late)
})

test('touch aim and dash range follow the scaled arena below the HUD', () => {
  for (const [w, h] of [[360, 640], [430, 932], [640, 360]]) {
    const view = arena(w, h, true)
    const player = { x: view.width / 2, y: view.height / 2 }
    const aim = aimPoint(w / 2 + 50, (h + view.hud) / 2, view)
    const to = endpoint(player, aim, view.width, view.height)
    expect(to.y).toBeCloseTo(player.y)
    expect((aim.x - player.x) * view.scale).toBeCloseTo(50)
    expect((to.x - player.x) * view.scale).toBeLessThan(280)
    expect(to.x).toBeLessThan(view.width)
  }
  expect(arena(800, 600, false)).toEqual({ width: 800, height: 600, scale: 1, hud: 0 })
})

test('a short touch taps, a drag aims and dragging back cancels', () => {
  expect(release(3, 4, false)).toBe('tap')
  expect(release(0, -40, true)).toBe('aimed')
  expect(release(2, 2, true)).toBe('cancel')
})

test('slow motion needs a held, ready dash and runs out', () => {
  expect(timeScale(0.05, true)).toBe(1)
  expect(timeScale(0.5, true)).toBe(slowFactor)
  expect(timeScale(0.5, false)).toBe(1)
  expect(timeScale(2, true)).toBe(1)
})

