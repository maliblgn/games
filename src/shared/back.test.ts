import { expect, test, vi } from 'vitest'
import { createBack } from './back'

type Entry = { hash: string, state: unknown }

// A browser window with just enough history to press the back button on.
function phone(start = '#/') {
  let entries: Entry[] = [{ hash: start, state: null }], at = 0, now = 0
  const listeners: Record<string, ((event: unknown) => void)[]> = {}
  const emit = (type: string) => listeners[type]?.forEach(run => run({ type }))
  const activation = { isActive: true }
  const left = vi.fn()
  function go(steps: number) {
    if (at + steps < 0) return left()
    const from = entries[at].hash
    at += steps
    emit('popstate')
    if (entries[at].hash !== from) emit('hashchange')
  }
  const open = (hash: string, replace = false) => {
    if (hash === entries[at].hash) return
    entries = entries.slice(0, replace ? at : at + 1).concat({ hash, state: null })
    at = entries.length - 1
    emit('popstate')
    emit('hashchange')
  }
  const w = {
    history: {
      get state() { return entries[at].state },
      replaceState: (state: unknown) => { entries[at].state = state },
      pushState(state: unknown) { entries = entries.slice(0, at + 1).concat({ hash: entries[at].hash, state }); at++ },
      go, back: () => go(-1),
    },
    location: { get hash() { return entries[at].hash }, replace: (hash: string) => open(hash, true) },
    navigator: { userActivation: activation },
    performance: { now: () => now },
    addEventListener: (type: string, run: (event: unknown) => void) => { (listeners[type] ??= []).push(run) },
  }
  return {
    back: createBack(w as never), press: () => { now += 5000; go(-1) }, open, emit, activation, left,
    wait: () => { now += 5000 },
    get hash() { return entries[at].hash }, get length() { return entries.length },
  }
}

test('back pauses a running game, and back again leaves it', () => {
  const p = phone()
  p.open('#/kule')
  const pause = vi.fn()
  let release = p.back.intercept(pause)
  expect(p.length).toBe(3)
  p.press()
  expect(pause).toHaveBeenCalledOnce()
  expect(p.hash).toBe('#/kule')
  release()
  release = p.back.intercept(pause, false)
  p.press()
  expect(p.hash).toBe('#/')
  expect(pause).toHaveBeenCalledOnce()
})

test('pausing again and again never grows the history', () => {
  const p = phone()
  p.open('#/kule')
  for (let i = 0; i < 6; i++) {
    const release = p.back.intercept(() => {})
    p.press()
    release()
  }
  p.back.intercept(() => {})
  expect(p.length).toBe(3)
})

test('leaving goes back to the page behind instead of adding one', () => {
  const p = phone()
  p.open('#/kule')
  p.back.intercept(() => {})
  p.back.leave('#/')
  expect(p.hash).toBe('#/')
  p.press()
  expect(p.left).toHaveBeenCalledOnce()
})

test('leaving a shared link replaces it, because nothing is behind', () => {
  const p = phone('#/oda/neon-sumo/ABCDE')
  p.back.intercept(() => {})
  p.back.leave('#/')
  expect(p.hash).toBe('#/')
  p.wait()
  p.press()
  expect(p.left).toHaveBeenCalledOnce()
})

test('the guard waits for a touch, or the browser would skip it', () => {
  const p = phone()
  p.activation.isActive = false
  p.back.intercept(() => {})
  expect(p.length).toBe(1)
  p.activation.isActive = true
  p.emit('pointerup')
  expect(p.length).toBe(2)
})

test('a guard nobody owns any more does not swallow a press', () => {
  const p = phone()
  p.open('#/kule')
  p.back.intercept(() => {})()
  p.press()
  expect(p.hash).toBe('#/')
})

test('the newest layer answers first', () => {
  const p = phone()
  const game = vi.fn(), sheet = vi.fn()
  p.back.intercept(game)
  const close = p.back.intercept(sheet)
  p.press()
  expect(sheet).toHaveBeenCalledOnce()
  expect(game).not.toHaveBeenCalled()
  close()
  p.emit('pointerup')
  p.press()
  expect(game).toHaveBeenCalledOnce()
})
