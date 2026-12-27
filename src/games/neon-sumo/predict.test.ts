import { expect, it, vi } from 'vitest'
import { play } from './game'
import { createPredictor } from './predict'
import { goal, type SumoState } from './snapshot'

vi.mock('../../shared/feedback', () => ({ sound: vi.fn(), vibrate: vi.fn() }))
vi.mock('../../shared/settings', () => ({ getSettings: () => ({ reducedMotion: true }) }))

it('konuğun atılışı hemen görünür ve ev sahibinin sonucuna oturur', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('Path2D', class {})
  const canvas = { getContext: () => ({}) } as unknown as HTMLCanvasElement
  const host = play(canvas, goal, () => {}, () => {}, true)
  const predictor = createPredictor(1)
  const step = 1 / 60, trip = 9
  // Frames of history stand for the time a snapshot and a press spend on the way.
  const frames: SumoState[] = [], shown: SumoState[] = []
  for (let n = 0; n < 420; n++) {
    if (n === 240 + trip) host.launch(1)
    host.advance(step)
    frames.push(structuredClone(host.snapshot()))
    const late = frames[Math.max(0, n - trip)]
    if (n === 240) expect(predictor.press(late)).toBe(true)
    shown.push(predictor.apply(late, step))
  }
  const at = (s: SumoState) => s.bodies[1].position
  const apart = (a: SumoState, b: SumoState) => Math.hypot(at(a).x - at(b).x, at(a).y - at(b).y)
  // Three frames after the press the disc is well on its way, while the late state still rests.
  expect(apart(frames[243 - trip], frames[0])).toBeLessThan(.01)
  expect(apart(shown[243], shown[239])).toBeGreaterThan(20)
  expect(apart(shown[400], frames[400 - trip])).toBeLessThan(1)
  // No jump when the answer arrives; a new point does move the discs back.
  for (let n = 241; n < 419; n++) if (shown[n + 1].time > shown[n].time) expect(apart(shown[n + 1], shown[n])).toBeLessThan(18)
  host.stop()
  vi.unstubAllGlobals()
})

it('kurala uymayan basış öne geçmez', () => {
  const state: SumoState = {
    points: [0, 0], hits: 0, time: -1, freeze: 0, shake: 0, end: null, intermission: 0,
    pilots: [{ angle: 0, spin: 1, wait: 0 }, { angle: Math.PI, spin: 1, wait: 0 }],
    bodies: [-78, 78].map(x => ({ position: { x, y: 0 }, velocity: { x: 0, y: 0 } })),
  }
  const p = createPredictor(1)
  expect(p.press(state)).toBe(false)
  expect(p.press({ ...state, time: 2, end: 0 })).toBe(false)
  expect(p.press({ ...state, time: 2 })).toBe(true)
  expect(p.press({ ...state, time: 2 })).toBe(false)
  // Facing the rival, the picture stops at contact; an unanswered press fades.
  for (let i = 0; i < 30; i++) {
    const [a, b] = p.apply({ ...state, time: 2 }, 1 / 60).bodies
    expect(Math.hypot(a.position.x - b.position.x, a.position.y - b.position.y)).toBeGreaterThan(63.9)
  }
  for (let i = 0; i < 30; i++) p.apply({ ...state, time: 2 }, 1 / 60)
  expect(p.apply({ ...state, time: 2 }, 0).bodies[1].position.x).toBe(78)
})
