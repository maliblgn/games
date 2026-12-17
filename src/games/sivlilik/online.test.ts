import { expect, test, vi } from 'vitest'
import { createDuel, receive } from '../../online/duel'
import type { Link } from '../../online/rooms'
import { aim, shoot } from './rules'
import { playback, playSivlilik, startSivlilik } from './online'

const start = startSivlilik(42)
const miss = { type: 'shoot', power: 0 } as const

test('only the current side can arm or shoot, and invalid inputs leave the snapshot intact', () => {
  expect(playSivlilik(start, 1, miss)).toBe(start)
  expect(playSivlilik(start, 1, { type: 'arm', power: 'glow' })).toBe(start)
  expect(playSivlilik(start, 0, { type: 'rematch' })).toBe(start)
  for (const power of [NaN, Infinity, -1, 1.1]) {
    expect(playSivlilik(start, 0, { type: 'shoot', power })).toBe(start)
  }
  const lit = playSivlilik(start, 0, { type: 'arm', power: 'glow' })
  expect(lit.field.bars).toEqual([15, 0])
  expect(playSivlilik(lit, 0, { type: 'arm', power: 'big' })).toBe(lit)
})

test('missing the first snapshot of a double still plays both throws in order', () => {
  const armed = playSivlilik(start, 0, { type: 'arm', power: 'double' })
  const first = playSivlilik(armed, 0, miss)
  expect(playSivlilik(first, 1, miss)).toBe(first)
  const second = playSivlilik(first, 0, miss)
  expect(playback(second, 0, 1)).toMatchObject({ state: armed.field, shot: { id: 1 }, canAct: false })
  expect(playback(second, 1, 1)).toMatchObject({ state: first.field, shot: { id: 2 }, canAct: false })
  expect(playback(second, 2, 1)).toEqual({ state: second.field, shot: undefined, canAct: true, round: 1 })
  expect(playback(second, 2, 0).canAct).toBe(false)
})

test('guest retries and repeated clicks cannot spend the second shot', () => {
  const game = playSivlilik(start, 0, miss)
  const input = { step: game.step, ack: 0, actions: [{ type: 'arm', power: 'double' } as const, miss, miss] }
  const next = receive({ game, version: 1, ack: 0 }, input, playSivlilik)
  expect(next.game.field).toMatchObject({ turn: 1, shots: 1, armed: 'double' })
  expect(receive(next, input, playSivlilik)).toBe(next)
})

test('two devices agree on wind, big, winning throw, report and rematch', () => {
  const listeners = [(_: unknown) => {}, (_: unknown) => {}]
  const reports = [vi.fn(), vi.fn()]
  const link = (side: 0 | 1): Link => ({
    side, names: ['Ada', 'Efe'], report: reports[side],
    send(message) { listeners[1 - side](JSON.parse(JSON.stringify(message))) },
    listen(fn) { listeners[side] = fn; return () => {} },
  })
  const host = createDuel(link(0), start, playSivlilik)
  const guest = createDuel(link(1), startSivlilik(0), playSivlilik)
  let a = start, b = start
  const stop = host.start(game => { a = game })
  const leave = guest.start(game => { b = game })
  try {
    expect(b).toEqual(start)
    host.act({ type: 'arm', power: 'calm' })
    host.act(miss)
    expect(b.throws[0]).toMatchObject({ side: 0, wind: 0, power: 0, big: false })
    guest.act({ type: 'arm', power: 'big' })
    const wind = b.field.wind
    const power = aim(1, wind, true)
    guest.act({ type: 'shoot', power })
    expect(a.throws[0]).toMatchObject({ side: 1, wind, power, big: true })
    expect(a.field).toEqual(shoot(b.throws[0].before, power))
    for (let i = 0; i < 10 && a.winner === null; i++) {
      host.act(miss)
      guest.act({ type: 'shoot', power: aim(1, b.field.wind, false) })
    }
    expect(a).toEqual(b)
    expect(a.winner).toBe(1)
    expect(playback(a, a.step - 1, 0).state.winner).toBeNull()
    expect(playback(a, a.step, 0).state.winner).toBe(1)
    expect(playSivlilik(a, 1, miss)).toBe(a)
    guest.act({ type: 'rematch' })
    expect(a).toEqual(b)
    expect(a).toMatchObject({ round: 2, winner: null, throws: [], field: { turn: 0, bars: [0, 0] } })
    for (const report of reports) {
      expect(report).toHaveBeenCalledTimes(1)
      expect(report).toHaveBeenCalledWith(1, 1)
    }
  } finally {
    stop()
    leave()
  }
})
