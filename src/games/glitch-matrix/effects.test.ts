import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { countdown, glitchFrames, phaseTime } from './effects'
import { settings } from './rules'

beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }) })
afterEach(() => { vi.useRealTimers() })

function animation() {
  const a = {
    playState: 'running', pause: vi.fn(() => { a.playState = 'paused' }), play: vi.fn(() => { a.playState = 'running' }), cancel: vi.fn(),
  }
  return a
}
const make = (time: number, done: () => void, a = animation(), paused = false) => [countdown(time, done, [a as unknown as Animation], paused), a] as const

test('a paused countdown goes on from exactly where it stopped', () => {
  const done = vi.fn()
  const [clock, a] = make(2400, done)
  vi.advanceTimersByTime(500)
  clock.paused(true)
  clock.paused(true)
  expect(a.playState).toBe('paused')
  vi.advanceTimersByTime(60000)
  expect(done).not.toHaveBeenCalled()
  clock.paused(false)
  expect(a.playState).toBe('running')
  vi.advanceTimersByTime(700)
  clock.paused(true)
  vi.advanceTimersByTime(5000)
  clock.paused(false)
  vi.advanceTimersByTime(1199)
  expect(done).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect(done).toHaveBeenCalledOnce()
})

test('one made during a pause waits to be resumed', () => {
  const done = vi.fn()
  const [clock, a] = make(1350, done, animation(), true)
  expect(a.playState).toBe('paused')
  vi.advanceTimersByTime(5000)
  expect(done).not.toHaveBeenCalled()
  clock.paused(false)
  vi.advanceTimersByTime(1350)
  expect(done).toHaveBeenCalledOnce()
})

test('pausing after the end neither fires again nor replays the movement', () => {
  const done = vi.fn()
  const [clock, a] = make(280, done)
  vi.advanceTimersByTime(280)
  a.playState = 'finished'
  clock.paused(true)
  clock.paused(false)
  vi.advanceTimersByTime(5000)
  expect(done).toHaveBeenCalledOnce()
  expect(a.play).not.toHaveBeenCalled()
})

test('a cancelled countdown never fires', () => {
  const done = vi.fn()
  const [clock, a] = make(100, done)
  clock.cancel()
  vi.advanceTimersByTime(200)
  expect(done).not.toHaveBeenCalled()
  expect(a.cancel).toHaveBeenCalled()
})

test('every phase keeps its length', () => {
  const first = settings(1), last = settings(21)
  expect([phaseTime('curtain', first, false), phaseTime('review', first, false), phaseTime('won', first, false)]).toEqual([2100, 1200, 1350])
  expect(phaseTime('watch', first, false)).toBe(2377)
  expect([phaseTime('glitch', first, false), phaseTime('glitch', last, false), phaseTime('glitch', last, true)]).toEqual([280, 930, 200])
  expect(glitchFrames(930, true, false).map(f => f.offset)).toEqual([0, 140 / 930, 280 / 930, 1])
  expect(glitchFrames(280, false, false).map(f => f.offset)).toEqual([0, .5, 1])
})
