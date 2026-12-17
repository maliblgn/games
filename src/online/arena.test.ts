import { afterEach, expect, it, vi } from 'vitest'
import { compact, runArena, type Side, type Status } from './arena'
import type { Link } from './rooms'
import { hockey } from '../games/lazer-hokeyi/online'
import { sumo } from '../games/neon-sumo/online'
import * as puck from '../games/lazer-hokeyi/snapshot'
import * as discs from '../games/neon-sumo/snapshot'
import { initial } from '../games/lazer-hokeyi/rules'
import { pilot } from '../games/neon-sumo/rules'

vi.mock('../shared/feedback', () => ({ sound: vi.fn(), vibrate: vi.fn() }))
vi.mock('../shared/settings', () => ({ getSettings: () => ({ reducedMotion: true }) }))
afterEach(() => vi.unstubAllGlobals())

it('hokeyde iki topu ve güçleri taşır, gol sonrası yeni servisi kaydırmaz', () => {
  const s = initial(.2)
  s.orb = { kind: 'grow', y: 300 }
  s.balls.push({ ...s.balls[0], owner: 1, ghost: .4 })
  const a = puck.encode(s)
  expect(puck.valid(a)).toBe(true)
  expect(puck.decode(a)).toEqual(s)
  s.balls[1].x += 40
  s.paddles[0].y -= 20
  const b = puck.encode(s)
  const mid = puck.decode(puck.interpolate(a, b, .5))
  expect(mid.balls[1].x).toBe(500)
  expect(mid.paddles[0].y).toBe(260)
  s.paddles[0].score++
  s.balls = [initial(.7).balls[0]]
  s.balls[0].x = 400
  expect(puck.decode(puck.interpolate(b, puck.encode(s), .5))).toEqual(s)
  expect(puck.valid(a.slice(1))).toBe(false)
})

it('sumoda hız ve yönü korur, yeni puanda konumu sıfırlar', () => {
  const s: discs.SumoState = {
    time: 5, points: [0, 2], hits: 4, shake: 0, freeze: 0, end: null, intermission: 0,
    pilots: [pilot(0), pilot(1)],
    bodies: [-78, 78].map(x => ({ position: { x, y: 0 }, velocity: { x: 2, y: -3 } })),
  }
  const a = discs.encode(s)
  expect(discs.valid(a)).toBe(true)
  expect(discs.decode(a)).toEqual(s)
  s.bodies[0].position.y = 80
  s.pilots[1].angle += 1
  const b = discs.encode(s)
  const mid = discs.decode(discs.interpolate(a, b, .25))
  expect(mid.bodies[0].position.y).toBe(20)
  expect(mid.pilots[1].angle).toBe(Math.PI + .25)
  s.time = -3
  expect(discs.decode(discs.interpolate(a, discs.encode(s), .2))).toEqual(s)
  expect(discs.valid([])).toBe(false)
})

function pair() {
  let now = 0, id = 0
  const frames = new Map<number, FrameRequestCallback>()
  const storage = new Map<string, string>()
  vi.stubGlobal('performance', { now: () => now })
  vi.stubGlobal('sessionStorage', { getItem: (k: string) => storage.get(k), setItem: (k: string, v: string) => storage.set(k, v) })
  vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => { frames.set(++id, fn); return id })
  vi.stubGlobal('cancelAnimationFrame', (n: number) => frames.delete(n))
  function run(ms: number) {
    for (const end = now + ms; now < end;) {
      now += 10
      for (const [n, fn] of [...frames]) {
        frames.delete(n)
        fn(now)
      }
    }
  }
  const receive = new Map<number, (message: unknown) => void>()
  const drop = [false, false]
  const reports = [vi.fn(), vi.fn()]
  const traffic = [0, 0]
  const status: Status[] = []
  const ticks = [0, 0]
  let finish = false
  function mount(side: Side) {
    const link: Link = {
      side, names: ['A', 'B'], roomId: 'room', report: reports[side],
      listen(fn) { receive.set(side, fn); return () => receive.delete(side) },
      send(m) {
        traffic[side]++
        if (!drop[side]) receive.get(1-side)?.(m)
      },
    }
    return runArena(link, () => {
      let value = 0
      return {
        input: () => now, valid: a => a.length === 1, interpolate: (_, b) => b,
        advance() { ticks[side]++; value = finish ? 99999 : value + 1 },
        draw: ([v]) => ({ points: [v, 0], winner: v === 99999 ? 1 : null }),
        snapshot: () => [value], restore([v]) { value = v }, stop() {},
      }
    }, s => { status[side] = s })
  }
  return { run, mount, drop, ticks, reports, status, traffic, finish(v: boolean) { finish = v } }
}

it('geç katılımı, tek yönlü kopmayı ve iki tarafta yenilemeyi karşılar', () => {
  const p = pair()
  let host = p.mount(0)
  p.run(12000)
  expect(p.ticks).toEqual([0, 0])
  expect(p.status[0].cancelled).toBe(false)
  let guest = p.mount(1)
  p.run(1000)
  p.traffic.fill(0)
  p.run(1000)
  expect(p.traffic).toEqual([20, 20])
  expect(p.ticks[1]).toBe(0)
  const score = p.status[1].points[0]
  expect(score).toBeGreaterThan(100)
  host.stop()
  p.run(1000)
  expect(p.status[1].waiting).toBe(true)
  host = p.mount(0)
  p.run(500)
  expect(p.status[1].points[0]).toBeGreaterThan(score)
  guest.stop()
  p.run(1000)
  const frozen = p.ticks[0]
  p.run(500)
  expect(p.ticks[0]).toBe(frozen)
  guest = p.mount(1)
  p.run(500)
  expect(p.ticks[0]).toBeGreaterThan(frozen)
  p.drop[0] = true
  p.run(1200)
  const stopped = p.ticks[0]
  p.run(500)
  expect(p.ticks[0]).toBe(stopped)
  p.run(10000)
  p.drop[0] = false
  p.run(500)
  expect(p.status.every(s => s.cancelled)).toBe(true)
  for (const report of p.reports) expect(report).not.toHaveBeenCalled()
  guest.stop()
  host.stop()
})

it('sonuç ulaşmadan rövanşa geçmez ve iki taraftan gelen rövanşı işler', () => {
  const p = pair()
  const host = p.mount(0), guest = p.mount(1)
  p.run(500)
  p.drop[0] = true
  p.finish(true)
  p.run(100)
  host.rematch()
  p.finish(false)
  p.run(800)
  expect(p.reports[1]).not.toHaveBeenCalled()
  p.drop[0] = false
  p.run(800)
  expect(p.status[1].winner).toBeNull()
  p.finish(true)
  p.run(500)
  guest.rematch()
  p.finish(false)
  p.run(900)
  expect(p.status[0].winner).toBeNull()
  p.finish(true)
  p.run(500)
  for (const report of p.reports) expect(report.mock.calls).toEqual([[1, 1], [2, 1], [3, 1]])
  host.stop()
  guest.stop()
})

it.each([hockey, sumo])('konuk yalnız ikinci oyuncuyu hareket ettirir ve maç sonucunu aynı görür (%#)', create => {
  vi.stubGlobal('window', new EventTarget())
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('devicePixelRatio', 1)
  vi.stubGlobal('Path2D', class {})
  const canvas = Object.assign(new EventTarget(), {
    clientWidth: 800, clientHeight: 600, parentElement: new EventTarget(),
    getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }),
  }) as unknown as HTMLCanvasElement
  const host = create(canvas, 0)
  const guest = create(canvas, 1)
  for (let n = 0; n < 61; n++) host.advance(.05, create === hockey ? -1 : 0)
  host.advance(.05, create === hockey ? 500 : 1)
  const frame = host.snapshot()
  expect(JSON.stringify(compact(frame)).length).toBeLessThan(256)
  expect(guest.valid(frame)).toBe(true)
  expect(guest.draw(frame, .05)).toEqual(host.draw(frame, .05))
  if (create === hockey) {
    const [a, b] = puck.decode(frame).paddles
    expect(a.y).toBe(270)
    expect(b.y).toBeGreaterThan(270)
    const s = puck.decode(frame)
    s.paddles[1].score = 6
    s.balls[0].x = 1
    s.balls[0].direction = -1
    host.restore(puck.encode(s), -1)
  } else {
    const [a, b] = discs.decode(frame).bodies
    expect(a.position.x).toBe(-78)
    expect(b.position.x).toBeLessThan(78)
    const s = discs.decode(frame)
    s.points[1] = discs.goal - 1
    s.bodies[0].position.x = -300
    host.restore(discs.encode(s), 1)
  }
  for (let n = 0; n < 30; n++) host.advance(.05, create === hockey ? -1 : 1)
  const result = compact(host.snapshot())
  expect(guest.valid(result)).toBe(true)
  expect(guest.draw(result, .05).winner).toBe(1)
  expect(host.draw(result, .05).winner).toBe(1)
  host.stop()
  guest.stop()
})
