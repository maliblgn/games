import { useState } from 'react'
import { useDuel, type Duel } from '../../online/duel'
import type { Link } from '../../online/rooms'
import { arm, initial, powers, shoot, windOf, type Power, type Side, type State } from './rules'

export type Shot = {
  id: number, side: Side, power: number, wind: number, big: boolean, before: State
}
type Game = Duel & { field: State, throws: Shot[], pending?: boolean }
type Action = { type: 'arm', power: Power } | { type: 'shoot', power: number } | { type: 'rematch' }

export function startSivlilik(seed: number, round = 1, step = 0): Game {
  return { field: initial(seed), round, step, winner: null, throws: [] }
}

export function playSivlilik(game: Game, side: Side, action: Action): Game {
  const { field, step, round } = game
  if (action?.type === 'rematch') {
    return game.winner === null ? game : startSivlilik(field.seed, round + 1, step + 1)
  }
  if (game.winner !== null || field.turn !== side) return game
  if (action?.type === 'arm' && powers.includes(action.power)) {
    const next = arm(field, action.power)
    return next === field ? game : { ...game, field: next }
  }
  if (action?.type !== 'shoot' || !Number.isFinite(action.power) || action.power < 0 || action.power > 1) return game

  const shot = {
    id: step + 1, side, power: action.power, wind: windOf(field), big: field.armed === 'big', before: field,
  }
  const next = shoot(field, action.power)
  // A double can complete before the other device receives the first snapshot.
  const throws = game.throws[0]?.side === side ? [...game.throws, shot] : [shot]
  return { field: next, winner: next.winner, round, step: shot.id, throws }
}

// Show the guest's skill immediately, but wait for the host to confirm a throw.
function preview(game: Game, actions: Action[]): Game {
  for (const action of actions) {
    if (action.type !== 'arm') return { ...game, pending: true }
    game = playSivlilik(game, 1, action)
  }
  return game
}

export function playback(game: Game, landed: number, side: Side) {
  const shot = game.throws.find(item => item.id > landed)
  const state = shot?.before ?? game.field
  const canAct = !shot && !game.pending && state.winner === null && state.turn === side
  return { state, shot, canAct, round: game.round }
}

export function useSivlilikOnline(link: Link) {
  const [start] = useState(() => startSivlilik(link.side ? 0 : Math.random() * 2 ** 32 >>> 0))
  const [game, act] = useDuel(link, start, playSivlilik, preview)
  const [landed, setLanded] = useState(0)
  const view = playback(game, landed, link.side)
  return {
    ...view,
    arm(power: Power) { if (view.canAct) act({ type: 'arm', power }) },
    shoot(power: number) { if (view.canAct) act({ type: 'shoot', power }) },
    land(id: number) { setLanded(previous => Math.max(previous, id)) },
    rematch() { if (view.state.winner !== null && !game.pending) act({ type: 'rematch' }) },
  }
}
