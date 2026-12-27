import { afterEach, expect, test, vi } from 'vitest'
import { installWay } from './device'
import { isCovered } from './typing'
import { keepAwake } from './wake'

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })

const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
const android = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
const way = (ua: string, more = {}) => installWay({ ua, touches: 5, standalone: false, prompt: false, ...more })

test('installing is offered only where it can work', () => {
  expect(way(iphone)).toBe('share')
  expect(way(android, { prompt: true })).toBe('ask')
  expect(way(android)).toBeNull()
  expect(way(iphone, { standalone: true })).toBeNull()
  expect(way(iphone.replace(' Safari/604.1', ' Instagram 350.0'))).toBeNull()
  expect(way(iphone.replace(' Safari/604.1', ''))).toBeNull()
  expect(way(android.replace('Pixel 8', 'Pixel 8; wv'), { prompt: true })).toBeNull()
})

test('a keyboard is told apart from a toolbar and from a pinch', () => {
  expect(isCovered(640, 350)).toBe(true)
  expect(isCovered(640, 584)).toBe(false)
  expect(isCovered(640, 320, 2)).toBe(false)
})

function screen() {
  let look = () => {}
  const locks: { released: boolean, release: () => Promise<void> }[] = []
  const document = { hidden: false, addEventListener: (_: string, run: () => void) => { look = run }, removeEventListener: () => { look = () => {} } }
  const request = vi.fn(async () => {
    const lock = { released: false, release: async () => { lock.released = true } }
    locks.push(lock)
    return lock
  })
  return { s: { document, navigator: { wakeLock: { request } } } as never, document, locks, request, look: () => look() }
}
const settle = () => new Promise(done => setTimeout(done))

test('the screen lock comes back with the page and goes with the round', async () => {
  const p = screen()
  const release = keepAwake(p.s)
  await settle()
  p.locks[0].released = true
  p.document.hidden = true
  p.look()
  expect(p.request).toHaveBeenCalledTimes(1)
  p.document.hidden = false
  p.look()
  await settle()
  expect(p.request).toHaveBeenCalledTimes(2)
  release()
  expect(p.locks[1].released).toBe(true)
})

test('a lock granted after the round is given straight back, and a missing one is no error', async () => {
  const p = screen()
  keepAwake(p.s)()
  await settle()
  expect(p.locks[0].released).toBe(true)
  expect(() => keepAwake({ document: p.document, navigator: {} } as never)()).not.toThrow()
})

test('an audio context left stuck by a call is replaced on a later touch', async () => {
  const made: { state: string, close: () => Promise<void> }[] = []
  let now = 1000
  vi.stubGlobal('performance', { now: () => now })
  vi.stubGlobal('document', { hidden: false })
  vi.stubGlobal('AudioContext', class {
    state = 'interrupted'
    resume = () => new Promise<void>(() => {})
    close = async () => { this.state = 'closed' }
    constructor() { made.push(this) }
  })
  const { audio, touchAudio } = await import('./audio')
  audio()
  touchAudio()
  now += 500
  touchAudio()
  expect(made.length).toBe(1)
  now += 2000
  touchAudio()
  expect(made.length).toBe(2)
  expect(made[0].state).toBe('closed')
})
