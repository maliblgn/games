import { expect, it, vi } from 'vitest'
import { play } from './game'

vi.mock('../../shared/feedback', () => ({ sound: vi.fn(), vibrate: vi.fn() }))
vi.mock('../../shared/settings', () => ({ getSettings: () => ({ reducedMotion: true }) }))

it('aynı motorla iki tur üst üste çarpışma ve saha dışı puanı üretir', () => {
  let frame: FrameRequestCallback
  const keys = new EventTarget()
  vi.stubGlobal('window', keys)
  vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => { frame = fn; return 1 })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('devicePixelRatio', 1)
  vi.stubGlobal('Path2D', class {})
  vi.stubGlobal('document', { hidden: false })
  const canvas = Object.assign(new EventTarget(), {
    clientWidth: 800, clientHeight: 600,
    getContext: () => new Proxy({}, { get: () => () => {} }),
  })
  const update = vi.fn()
  const finish = vi.fn()
  const game = play(canvas as unknown as HTMLCanvasElement, 2, update, finish)
  try {
    for (let ms = 0; ms < 11000 && !finish.mock.calls.length; ms += 10) {
      frame!(ms + 1)
      keys.dispatchEvent(Object.assign(new Event('keydown'), { key: 'w' }))
    }
    expect(update).toHaveBeenCalledTimes(2)
    expect(finish).toHaveBeenCalledWith({ points: [2, 0], hits: 2 })
  } finally {
    game.stop()
    vi.unstubAllGlobals()
  }
})
