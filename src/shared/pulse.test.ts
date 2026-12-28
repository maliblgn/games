import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createPulse } from './pulse'

const page = Object.assign(new EventTarget(), { hidden: false })
const net = { onLine: true }
const view = new EventTarget()
const run = vi.fn()
let pulse: ReturnType<typeof createPulse>
const hide = (hidden: boolean) => { page.hidden = hidden; page.dispatchEvent(new Event('visibilitychange')) }

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('document', page)
  vi.stubGlobal('navigator', net)
  vi.stubGlobal('window', view)
  page.hidden = false
  net.onLine = true
  run.mockClear()
  pulse = createPulse(run, 60_000)
})
afterEach(() => { pulse.stop(); vi.useRealTimers(); vi.unstubAllGlobals() })

test('speaks at once and then every minute', () => {
  pulse.beat()
  expect(run).toHaveBeenCalledTimes(1)
  vi.advanceTimersByTime(59_999)
  expect(run).toHaveBeenCalledTimes(1)
  vi.advanceTimersByTime(60_001)
  expect(run).toHaveBeenCalledTimes(3)
})

test('a new place speaks at once and restarts the minute', () => {
  pulse.beat()
  vi.advanceTimersByTime(50_000)
  pulse.beat()
  vi.advanceTimersByTime(50_000)
  expect(run).toHaveBeenCalledTimes(2)
})

test('a hidden tab is silent; coming back speaks only when a minute has passed', () => {
  pulse.beat()
  vi.advanceTimersByTime(10_000)
  hide(true)
  vi.advanceTimersByTime(20_000)
  hide(false)
  expect(run).toHaveBeenCalledTimes(1)
  vi.advanceTimersByTime(30_000)
  expect(run).toHaveBeenCalledTimes(2)
  hide(true)
  vi.advanceTimersByTime(600_000)
  expect(run).toHaveBeenCalledTimes(2)
  hide(false)
  expect(run).toHaveBeenCalledTimes(3)
})

test('a move made in a hidden tab is told on return', () => {
  pulse.beat()
  hide(true)
  pulse.beat()
  expect(run).toHaveBeenCalledTimes(1)
  hide(false)
  expect(run).toHaveBeenCalledTimes(2)
})

test('says nothing offline and catches up with the connection', () => {
  net.onLine = false
  pulse.beat()
  vi.advanceTimersByTime(180_000)
  expect(run).not.toHaveBeenCalled()
  net.onLine = true
  view.dispatchEvent(new Event('online'))
  expect(run).toHaveBeenCalledTimes(1)
})

test('stops for good', () => {
  pulse.beat()
  pulse.stop()
  hide(false)
  vi.advanceTimersByTime(180_000)
  expect(run).toHaveBeenCalledTimes(1)
})
