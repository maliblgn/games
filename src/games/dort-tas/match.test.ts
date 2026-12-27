import { expect, test, vi } from 'vitest'
import type { Link } from '../../online/rooms'
import { createMatch, type Player } from '../../shared/TurnMatch'
import { seeded } from '../../shared/seed'
import { rules as four } from './rules'
import { rules as boxes } from '../kutu-kapmaca/rules'
import { rules as flip } from '../cevir/rules'

for (const [name, rules] of Object.entries({ four, boxes, flip })) {
  test(name + ' bots always move legally and hard usually wins', () => {
    const roll = seeded(162)
    let wins = 0, peak = 0
    for (let i = 0; i < 40; i++) {
      let state = rules.initial(i % 2 ? 1 : 0)
      while (state.result === null) {
        const legal = rules.moves(state)
        expect(legal).toContain(rules.bot(state, 'Orta', roll()))
        const start = performance.now()
        const m = rules.bot(state, state.turn ? 'Kolay' : 'Zor', roll())
        peak = Math.max(peak, performance.now() - start)
        expect(legal).toContain(m)
        const next = rules.play(state, m)
        expect(next).not.toBe(state)
        state = next
      }
      if (state.result === 0) wins++
    }
    console.log(name, wins + '/40', peak.toFixed(2) + 'ms peak')
    expect(wins).toBeGreaterThan(20)
  }, 30000)

  test(name + ' links reject illegal moves, resync, finish and alternate', () => {
    vi.useFakeTimers()
    let drop = false
    const listeners = new Map<number, (message: unknown) => void>()
    const reports: number[][] = [[], []]
    function endpoint(side: Player): Link {
      return {
        side, names: ['A', 'B'],
        send(message) {
          if (!drop) listeners.get(1 - side)?.(structuredClone(message))
        },
        listen(fn) { listeners.set(side, fn); return () => { listeners.delete(side) } },
        report: (_, winner) => reports[side].push(winner),
      }
    }
    const make = (side: Player) => createMatch(rules, () => {}, endpoint(side))
    const pair = [make(0), make(1)]
    const stops = pair.map(p => p.connect()!)
    try {
      endpoint(1).send({ round: 1, actions: [rules.moves(pair[0].state)[0]] })
      endpoint(0).send({ round: 1, actions: [-1] })
      expect(pair.map(m => m.history.actions)).toEqual([[], []])
      const roll = seeded(124)
      for (let i = 0; i < 2; i++) {
        expect(pair[0].state.turn).toBe(i)
        while (pair[0].state.result === null) {
          const state = pair[0].state
          const p = state.turn, other = 1 - p as Player
          const reconnect = pair[p].history.actions.length === 4
          if (reconnect) stops[other]()
          pair[p].move(rules.bot(state, 'Kolay', roll()))
          if (reconnect) {
            pair[other] = make(other)
            drop = true
            stops[other] = pair[other].connect()!
            drop = false
            vi.advanceTimersByTime(2300)
          }
          expect(pair[0].state).not.toBe(state)
          expect(pair[0].history).toEqual(pair[1].history)
          expect(pair[0].state).toEqual(pair[1].state)
        }
        expect(reports[0]).toEqual(reports[1])
        const score = pair[0].score()
        pair[i].rematch()
        expect(pair[1 - i].score()).toEqual(score)
      }
    } finally { stops.forEach(stop => stop()); vi.useRealTimers() }
    expect(listeners.size).toBe(0)
  })
}
