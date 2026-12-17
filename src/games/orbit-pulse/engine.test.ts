import { afterEach, expect, it, vi } from 'vitest'
import { run } from './engine'
import type { Point } from './rules'

const orb = vi.hoisted(() => vi.fn<(position: Point) => void>())
vi.mock('./draw', () => ({
  painter: () => ({ orb, sky() {}, goal() {}, ring() {}, dot() {} }),
}))
vi.mock('../../shared/feedback', () => ({ sound() {}, vibrate() {} }))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('freezes the orbit and ignores shots until the countdown ends', () => {
  let now = 0
  let frame: FrameRequestCallback | undefined
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('document', { hidden: false })
  vi.stubGlobal('devicePixelRatio', 1)
  vi.stubGlobal('requestAnimationFrame', (next: FrameRequestCallback) => { frame = next; return 1 })
  vi.stubGlobal('cancelAnimationFrame', () => { frame = undefined })
  const canvas = {
    clientWidth: 600, clientHeight: 600,
    getContext: () => ({ setTransform() {}, scale() {}, translate() {}, fillText() {} }),
  } as unknown as HTMLCanvasElement
  const game = run(canvas, () => {})
  game.restart()
  frame!(now)
  const before = orb.mock.lastCall![0]
  game.setPaused(true)
  expect(frame).toBeUndefined()
  game.act()
  now += 10000
  game.setPaused(false)
  frame!(now)
  expect(orb.mock.lastCall![0]).toEqual(before)
  frame!(now + 16)
  const after = orb.mock.lastCall![0]
  expect(after).not.toEqual(before)
  expect(Math.hypot(after.x, after.y)).toBeCloseTo(Math.hypot(before.x, before.y))
  game.stop()
  expect(frame).toBeUndefined()
})
