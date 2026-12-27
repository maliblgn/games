import { useEffect, useState } from 'react'
import type { Link } from './rooms'

type Side = 0 | 1
export type Duel = { round: number, step: number, winner: Side | null }
type Snapshot<S> = {
  game: S, version: number, ack: number,
  result?: { round: number, winner: Side }
}
type Input<A> = { step: number, ack: number, actions: A[] }
type Play<S, A> = (game: S, side: Side, action: A) => S

// Only the host advances the snapshot. A new step invalidates all in-flight
// input, including a second click on next round or rematch.
export function advance<S extends Duel, A>(state: Snapshot<S>, side: Side, action: A, play: Play<S, A>): Snapshot<S> {
  const game = play(state.game, side, action)
  if (game === state.game) return state
  return {
    game, version: state.version + 1, ack: game.step === state.game.step ? state.ack : 0,
    result: game.winner === null ? state.result : { round: game.round, winner: game.winner },
  }
}

export function receive<S extends Duel, A>(state: Snapshot<S>, input: Input<A>, play: Play<S, A>) {
  if (input.step !== state.game.step || !Number.isSafeInteger(input.ack) || input.ack < 0 ||
      input.ack > state.ack || !Array.isArray(input.actions)) return state
  for (const action of input.actions.slice(state.ack - input.ack)) {
    const next = advance(state, 1, action, play)
    if (next.game.step !== input.step) return next
    state = { ...next, ack: state.ack + 1, version: state.version + 1 }
  }
  return state
}

export function reconcile<S extends Duel, A>(input: Input<A>, state: Snapshot<S>): Input<A> {
  const actions = input.step === state.game.step && state.ack >= input.ack
    ? input.actions.slice(state.ack - input.ack) : []
  return { step: state.game.step, ack: state.ack, actions }
}

// The rival's device is not trusted: a state that lacks what the screen draws is ignored.
function complete(game: object, model: object): boolean {
  return Object.entries(model).every(([key, value]) => {
    const got = (game as Record<string, unknown>)[key]
    if (value === null) return got !== undefined
    if (Array.isArray(value)) return Array.isArray(got) && got.length >= value.length
    if (typeof value === 'object') return !!got && typeof got === 'object' && complete(got, value)
    return typeof got === typeof value
  })
}

export function createDuel<S extends Duel, A>(link: Link, initial: S, play: Play<S, A>, preview?: (game: S, actions: A[]) => S, valid: (game: S) => boolean = () => true) {
  const key = 'duel:' + JSON.stringify([link.roomId, link.names, link.side])
  // A fresh host without session storage must supersede its old snapshot.
  // Only the host assigns versions, so device clocks need not agree.
  let state: Snapshot<S> = { game: initial, version: link.side ? -1 : Date.now() * 1000, ack: 0 }
  let input: Input<A> = { step: initial.step, ack: 0, actions: [] }
  try {
    const saved = link.roomId && sessionStorage.getItem(key)
    if (saved) {
      if (link.side) input = JSON.parse(saved)
      else state = JSON.parse(saved)
    }
  } catch { /* Storage can be disabled. */ }

  let reported = 0
  let render: (game: S) => void = () => {}
  function publish() {
    try {
      if (link.roomId) sessionStorage.setItem(key, JSON.stringify(link.side ? input : state))
    } catch { /* Keep playing in memory. */ }
    // Carry the last result through a rematch in case its final packet was lost.
    if (state.result && state.result.round > reported) {
      reported = state.result.round
      link.report(reported, state.result.winner)
    }
    render(link.side && preview ? preview(state.game, input.actions) : state.game)
    if (!link.side) link.send({ type: 'state', state })
  }
  const poll = () => link.send({ type: 'input', input, version: state.version })
  function start(update: typeof render) {
    render = update
    const stop = link.listen(message => {
      const packet = message as { type: string, state: Snapshot<S>, input: Input<A>, version: number }
      if (!link.side && packet?.type === 'input' && packet.input) {
        const next = receive(state, packet.input, play)
        if (next !== state || packet.version !== state.version) {
          state = next
          publish()
        }
      } else if (link.side && packet?.type === 'state' && packet.state?.game &&
          packet.state.version > state.version && complete(packet.state.game, initial) && valid(packet.state.game)) {
        state = packet.state
        input = reconcile(input, state)
        publish()
      }
    })
    if (link.side) poll()
    else publish()
    // An action that waits for its answer is repeated quickly. With nothing pending, a look
    // every few seconds is enough to notice a snapshot that never came.
    let quiet = 0
    const timer = link.side ? setInterval(() => {
      if (input.actions.length || state.version < 0 || ++quiet % 6 === 0) poll()
    }, 650) : undefined
    return () => {
      stop()
      clearInterval(timer)
    }
  }
  function act(action: A) {
    if (link.side) {
      input = { ...input, actions: [...input.actions, action] }
      publish()
      poll()
    } else {
      const next = advance(state, 0, action, play)
      if (next === state) return
      state = next
      publish()
    }
  }
  return { start, act, initial: state.game }
}

export function useDuel<S extends Duel, A>(link: Link, initial: S, play: Play<S, A>, preview?: (game: S, actions: A[]) => S, valid?: (game: S) => boolean) {
  const [duel] = useState(() => createDuel(link, initial, play, preview, valid))
  const [game, setGame] = useState(duel.initial)
  useEffect(() => duel.start(setGame), [duel])
  return [game, duel.act] as const
}
