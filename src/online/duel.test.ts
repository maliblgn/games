import { afterEach, expect, test, vi } from 'vitest'
import { createDuel, receive, reconcile } from './duel'
import type { Link } from './rooms'
import { drawable, lobby, playDraw, reaction, limit, type Draw } from '../games/quick-draw/online'
import { lobby as tug, playTug, preview } from '../games/tug-of-type/online'
import { newRound } from '../games/tug-of-type/rules'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test('each full keyboard controls only its own word, prediction never awards points', () => {
  const start = { ...tug, field: newRound('pul', 'ara') }
  const host = playTug(start, 0, { key: 'P' })
  expect(host.field!.players.map(p => p.typed)).toEqual([1, 0])
  const actions = [...'para'].map(key => ({ key }))
  const view = preview(host, actions)
  expect(view.field!.players[1]).toMatchObject({ completed: 1, errors: 1, combo: 0 })
  expect(view.field!.position).toBe(0)
  const first = receive({ game: host, version: 0, ack: 0 }, { step: 0, ack: 0, actions: actions.slice(0, 2) }, playTug)
  const input = { step: 0, actions, ack: 0 }
  const last = receive(first, input, playTug)
  expect(last.game.field!.players).toEqual(view.field!.players)
  expect(last.game.field!.position).toBe(-3)
  expect(receive(last, input, playTug)).toBe(last)
  expect(reconcile(input, first).actions).toEqual(actions.slice(2))
})

test('Tug awards a match only at the target and discards old input on rematch', () => {
  let game = playTug(playTug(tug, 1, 'ready'), 0, { best: 3, language: 'en' })
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 10 && game.field!.winner === null; j++) {
      for (const key of game.field!.players[1].word) game = playTug(game, 1, { key })
    }
    expect(game.scores).toEqual([0, i + 1])
    expect(game.winner).toBe(i ? 1 : null)
    game = playTug(game, 1, 'next')
  }
  expect(game).toMatchObject({ scores: [0, 0], winner: null, round: 2 })
  const state = { game, version: 40, ack: 0 }
  expect(receive(state, { step: game.step - 2, ack: 0, actions: [{ key: 'p' }] }, playTug)).toBe(state)
})

test('Quick-Draw compares local elapsed times independent of arrival order and ignores a second shot', () => {
  const start = playDraw(playDraw(lobby, 1, 'ready'), 0, { target: 3 })
  const slow = { ms: reaction(15000, 15300) }
  const fast = { ms: reaction(100, 299) }
  const first = playDraw(start, 0, slow)
  expect(first.done).toBe(false)
  expect(playDraw(first, 0, fast)).toBe(first)
  const end = playDraw(first, 1, fast)
  expect(end).toEqual(playDraw(playDraw(start, 1, fast), 0, slow))
  expect(end.point).toBe(1)
  expect(playDraw(first, 1, slow).point).toBeNull()
  expect(playDraw(first, 1, { ms: reaction(100, 10000) }).point).toBe(0)
  expect(playDraw(start, 1, { ms: reaction(null, 20) }).point).toBe(0)
  expect(playDraw(start, 1, { ms: limit + 1 })).toBe(start)
})

test('a host reload without storage brings both screens back to the lobby', () => {
  vi.useFakeTimers()
  let hostListen = (_: unknown) => {}
  let guestListen = (_: unknown) => {}
  let view = lobby
  const mount = () => createDuel({
    side: 0, names: ['Ada', 'Efe'], report: vi.fn(),
    send: m => guestListen(m), listen(fn) { hostListen = fn; return () => {} },
  }, lobby, playDraw)
  const guest = createDuel({
    side: 1, names: ['Ada', 'Efe'], report: vi.fn(),
    send: m => hostListen(m), listen(fn) { guestListen = fn; return () => {} },
  }, lobby, playDraw)
  const host = mount()
  const stop = host.start(() => {})
  const leave = guest.start(game => { view = game })
  guest.act('ready')
  host.act({ target: 3 })
  expect(view.schedule).toBeTruthy()
  stop()
  vi.advanceTimersByTime(100)
  const close = mount().start(() => {})
  expect(view).toEqual(lobby)
  close()
  leave()
})

test.each([0, 1] as const)('lost handshake, disconnect, reload, reporting and rematch by side %i', side => {
  vi.useFakeTimers()
  const saved = new Map()
  vi.stubGlobal('sessionStorage', { getItem: saved.get.bind(saved), setItem: saved.set.bind(saved) })
  let connected = false
  const listeners: ((msg: unknown) => void)[] = []
  const reports = [vi.fn(), vi.fn()]
  const views = [lobby, lobby]
  function mount(i: 0 | 1) {
    const link: Link = {
      side: i, names: ['Ada', 'Efe'], roomId: 'test', report: reports[i],
      listen(fn) { listeners[i] = fn; return () => { delete listeners[i] } },
      send(msg) { if (connected) listeners[1 - i]?.(structuredClone(msg)) },
    }
    const duel = createDuel<Draw, Parameters<typeof playDraw>[2]>(link, lobby, playDraw)
    const stop = duel.start(game => { views[i] = game })
    return { stop, act: duel.act }
  }
  let guest = mount(1)
  let host = mount(0)
  guest.act('ready')
  connected = true
  vi.advanceTimersByTime(700)
  expect(views[0].ready).toBe(true)
  host.act({ target: 3 })
  connected = false
  guest.act({ ms: 120 })
  host.act({ ms: 201 })
  guest.stop()
  host.stop()
  host = mount(0)
  guest = mount(1)
  connected = true
  vi.advanceTimersByTime(700)
  expect(views[1]).toEqual(views[0])
  expect(views[0].scores).toEqual([0, 1])
  guest.act('next')
  host.act({ ms: -1 })
  host.act('next')
  connected = false
  host.act({ ms: -1 })
  if (!side) host.act('next')
  connected = true
  vi.advanceTimersByTime(4000)
  if (side) guest.act('next')
  expect(views[0]).toMatchObject({ round: 2, scores: [0, 0], done: false })
  expect(views[1]).toEqual(views[0])
  for (const report of reports) {
    expect(report).toHaveBeenCalledExactlyOnceWith(1, 1)
  }
  host.stop()
  guest.stop()
})

test('a guest ignores a state its screen could not draw', () => {
  let hear: (message: unknown) => void = () => {}
  const link = { side: 1, roomId: '', names: ['a', 'b'], send() {}, report() {}, listen: (fn: typeof hear) => { hear = fn; return () => {} } } as unknown as Link
  const drawn: Draw[] = []
  const stop = createDuel(link, lobby, playDraw, undefined, drawable).start(game => drawn.push(game))
  hear({ type: 'state', state: { version: 9, ack: 0, game: { schedule: {}, done: true } } })
  hear({ type: 'state', state: { version: 10, ack: 0, game: { ...lobby, schedule: {} } } })
  expect(drawn).toEqual([])
  hear({ type: 'state', state: { version: 11, ack: 0, game: { ...lobby, ready: true } } })
  expect(drawn.map(game => game.ready)).toEqual([true])
  stop()
})
