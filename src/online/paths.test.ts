import { afterEach, expect, it, vi } from 'vitest'
import { runArena, type Side, type Status } from './arena'
import { createDuel } from './duel'
import type { Link } from './rooms'
import { lobby, playDraw, type Draw } from '../games/quick-draw/online'
import { createMatch, type Player } from '../shared/TurnMatch'
import { rules } from '../games/dort-tas/rules'
import { seeded } from '../shared/seed'

vi.mock('../shared/feedback', () => ({ sound: vi.fn(), vibrate: vi.fn() }))
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

// While the path changes, a message may come late, twice, after a newer one, or never.
function roughNetwork(seed: number, { loss, twice, slow }: { loss: number, twice: number, slow: number }) {
  const roll = seeded(seed)
  const listeners = [new Set<(m: unknown) => void>(), new Set<(m: unknown) => void>()]
  const sent = [0, 0]
  const reports: [number, number][][] = [[], []]
  const net = { loss, twice, slow }
  const link = (side: Side, extra: Partial<Link> = {}): Link => ({
    side, names: ['A', 'B'], roomId: 'r',
    send(message) {
      sent[side]++
      const deliver = () => setTimeout((m: unknown) => listeners[1 - side].forEach(fn => fn(m)), 20 + roll() * net.slow, structuredClone(message))
      if (roll() >= net.loss) deliver()
      if (roll() < net.twice) deliver()
    },
    listen(fn) { listeners[side].add(fn); return () => { listeners[side].delete(fn) } },
    report: (round, winner) => { reports[side].push([round, winner]) },
    ...extra,
  })
  return { link, reports, sent, net }
}

it('duello ve düello çekişmesi sıra bozulması, çift gelme ve kayıpla aynı sonuca varır', () => {
  for (const seed of [1, 2, 3]) {
    vi.useFakeTimers()
    const { link, reports, net } = roughNetwork(seed, { loss: .15, twice: .3, slow: 300 })
    const views: Draw[] = [lobby, lobby]
    const duels = ([0, 1] as const).map(side => createDuel<Draw, Parameters<typeof playDraw>[2]>(link(side), lobby, playDraw))
    const stops = duels.map((d, i) => d.start(game => { views[i] = game }))
    duels[1].act('ready')
    vi.advanceTimersByTime(6000)
    duels[0].act({ target: 3 })
    for (let round = 0; round < 3; round++) {
      vi.advanceTimersByTime(8000)
      duels[0].act({ ms: 200 })
      duels[1].act({ ms: 300 })
      vi.advanceTimersByTime(8000)
      expect(views[0].scores).toEqual([round + 1, 0])
      if (round < 2) duels[round % 2].act('next')
    }
    net.loss = 0
    vi.advanceTimersByTime(9000)
    expect(views[1]).toEqual(views[0])
    for (const r of reports) expect(r).toEqual([[1, 0]])
    stops.forEach(stop => stop())
    vi.useRealTimers()
  }
})

it('sıra tabanlı oyun sıra bozulması, çift gelme ve kayıpla aynı tahtada kalır', () => {
  for (const seed of [4, 5, 6]) {
    vi.useFakeTimers()
    const { link, reports } = roughNetwork(seed, { loss: .15, twice: .3, slow: 300 })
    const pair = ([0, 1] as const).map(side => createMatch(rules, () => {}, link(side)))
    const stops = pair.map(p => p.connect()!)
    const roll = seeded(seed)
    for (let game = 0; game < 2; game++) {
      while (pair[0].state.result === null) {
        const turn = pair[0].state.turn as Player
        pair[turn].move(rules.bot(pair[turn].state, 'Kolay', roll()))
        vi.advanceTimersByTime(12000)
        expect(pair[1].history).toEqual(pair[0].history)
      }
      pair[game].rematch()
      vi.advanceTimersByTime(12000)
      expect(pair[1].history).toEqual(pair[0].history)
    }
    expect(reports[1]).toEqual(reports[0])
    stops.forEach(stop => stop?.())
    vi.useRealTimers()
  }
})

it('sıra tabanlı oyun boşta seyrek, hamlede hızlı konuşur', () => {
  vi.useFakeTimers()
  const { link, sent, net } = roughNetwork(9, { loss: 0, twice: 0, slow: 10 })
  const pair = ([0, 1] as const).map(side => createMatch(rules, () => {}, link(side)))
  const stops = pair.map(p => p.connect()!)
  vi.advanceTimersByTime(20000)
  sent.fill(0)
  vi.advanceTimersByTime(88000)
  expect(sent).toEqual([10, 10])
  net.loss = 1
  pair[0].move(3)
  net.loss = 0
  vi.advanceTimersByTime(1200)
  expect(pair[1].history.actions).toEqual([3])
  stops.forEach(stop => stop())
})

it('düelloda boş yoklama seyrek, yanıt bekleyen hamle hızlıdır', () => {
  vi.useFakeTimers()
  const { link, sent, net } = roughNetwork(9, { loss: 0, twice: 0, slow: 10 })
  const views: Draw[] = [lobby, lobby]
  const duels = ([0, 1] as const).map(side => createDuel<Draw, Parameters<typeof playDraw>[2]>(link(side), lobby, playDraw))
  const stops = duels.map((d, i) => d.start(game => { views[i] = game }))
  vi.advanceTimersByTime(5000)
  sent.fill(0)
  vi.advanceTimersByTime(39000)
  expect(sent).toEqual([0, 10])
  net.loss = 1
  duels[1].act('ready')
  net.loss = 0
  vi.advanceTimersByTime(700)
  expect(views[0].ready).toBe(true)
  stops.forEach(stop => stop())
})

function arenas(network: ReturnType<typeof roughNetwork>, pace: () => number) {
  const frames = new Map<number, FrameRequestCallback>()
  const saved = new Map<string, string>()
  const setItem = vi.fn((k: string, v: string) => { saved.set(k, v) })
  let id = 0
  vi.stubGlobal('sessionStorage', { getItem: (k: string) => saved.get(k), setItem })
  vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => { frames.set(++id, fn); return id })
  vi.stubGlobal('cancelAnimationFrame', (n: number) => frames.delete(n))
  const shown: number[][] = [[], []], status: Status[] = []
  let ticks = 0, input = 0
  const runs = ([0, 1] as const).map(side => {
    let value = 0
    return runArena(network.link(side, { pace }), () => ({
      input: () => input, valid: a => a.length === 1, interpolate: (a, b, t) => [a[0] + (b[0] - a[0]) * t],
      advance(dt) { ticks++; value += dt * 1000 },
      draw: ([v]) => { shown[side].push(v); return { points: [0, 0], winner: null } },
      snapshot: () => [value], restore([v]) { value = v }, stop() {},
    }), s => { status[side] = s })
  })
  return {
    shown, status, setItem, ticks: () => ticks, press() { input++ }, stop: () => runs.forEach(r => r.stop()),
    run(ms: number, each = () => {}) {
      for (let t = 0; t < ms; t += 16) {
        vi.advanceTimersByTime(16)
        each()
        for (const [n, fn] of [...frames]) { frames.delete(n); fn(performance.now()) }
      }
    },
  }
}

it('sunucu yolunda bir maç sürekli hareketle bile saniyede 40 mesajı aşmaz, kaydı saniyede bir yazar', () => {
  vi.useFakeTimers()
  const network = roughNetwork(3, { loss: 0, twice: 0, slow: 20 })
  const arena = arenas(network, () => 85)
  arena.run(2000)
  network.sent.fill(0)
  arena.setItem.mockClear()
  arena.run(30000, arena.press)
  const rate = (network.sent[0] + network.sent[1]) * 2 / 30
  console.log('relay: durum', network.sent[0] / 30, 'girdi', network.sent[1] / 30, 'toplam', rate)
  expect(rate).toBeLessThanOrEqual(40)
  expect(network.sent[0] / 30).toBeGreaterThan(11)
  expect(arena.setItem.mock.calls.length).toBeLessThanOrEqual(31)
  network.sent.fill(0)
  arena.run(30000)
  expect(network.sent[1] / 30).toBeLessThan(3.5)
  arena.stop()
})

it.each([['doğrudan', 1000 / 30], ['sunucu', 85], ['yavaşlatılmış', 340]])('200 ms gecikme ve %%5 kayıpta oyun durmaz, geriye sarmaz (%s)', (_, pace) => {
  vi.useFakeTimers()
  const network = roughNetwork(7, { loss: .05, twice: .05, slow: 60 })
  const slow = network.net
  const arena = arenas(network, () => pace)
  arena.run(2000)
  slow.slow = 180
  arena.shown[1].length = 0
  const before = arena.ticks()
  let paused = 0
  arena.run(30000, () => { if (arena.status.some(s => s.waiting)) paused++ })
  expect(paused).toBe(0)
  expect(arena.ticks() - before).toBeGreaterThan(1850)
  const view = arena.shown[1]
  expect(view.every((v, i) => !i || v >= view[i - 1] - .001)).toBe(true)
  arena.stop()
})

it('yol değişirken bir saniyelik sessizlik oyunu durdurmaz', () => {
  vi.useFakeTimers()
  const network = roughNetwork(8, { loss: 0, twice: 0, slow: 20 })
  let pace = 1000 / 30
  const arena = arenas(network, () => pace)
  arena.run(2000)
  network.net.loss = 1
  const before = arena.ticks()
  arena.run(1250)
  network.net.loss = 0
  pace = 85
  arena.run(1000)
  expect(arena.ticks() - before).toBeGreaterThan(135)
  expect(arena.status.some(s => s.waiting || s.cancelled)).toBe(false)
  arena.stop()
})
