import { newRound, owner, pick, press, target, type Language, type Round, type Side } from './rules'
import type { Duel } from '../../online/duel'

export type Tug = Duel & {
  ready: boolean, scores: number[], field: Round | null, best: 3 | 5, language: Language, seed: number
}
export const lobby: Tug = {
  round: 1, step: 0, ready: false, scores: [0, 0], field: null,
  best: 3, language: 'tr', seed: 0, winner: null,
}
type Action = 'ready' | 'next' | { language: Language, best: 3 | 5 } | { key: string }

// Both keyboards draw from both halves of the dictionary. The host's seed
// lets the guest display the next word without waiting for a round trip.
function word(game: Tug, side: Side, index: number, last = '') {
  let n = game.seed + index * 2 + side
  n = Math.imul(n ^ n >>> 16, 0x45d9f3b)
  n = Math.imul(n ^ n >>> 16, 0x45d9f3b)
  return pick(game.language, n & 1 ? 1 : 0, index, (n >>> 0) / 2 ** 32, last)
}

function begin(game: Tug): Tug {
  const next = { ...game, step: game.step + 1, seed: Math.floor(Math.random() * 2 ** 32) }
  return { ...next, field: newRound(word(next, 0, 0), word(next, 1, 0)) }
}

export function playTug(game: Tug, side: Side, action: Action): Tug {
  if (!game.field) {
    if (side === 1 && action === 'ready') return { ...game, ready: true }
    if (!side && game.ready && action && typeof action === 'object' && 'language' in action)
      return begin({ ...game, best: action.best, language: action.language })
    return game
  }
  if (game.field.winner !== null) {
    if (action !== 'next') return game
    return begin(game.winner === null ? game :
      { ...game, round: game.round + 1, winner: null, scores: [0, 0] })
  }
  if (!action || typeof action !== 'object' || !('key' in action) || typeof action.key !== 'string') return game
  const input = owner(action.key, game.language)
  if (!input) return game
  const p = game.field.players[side]
  const field = press(game.field, side, input.letter, word(game, side, p.completed + 1, p.word))
  if (field.winner === null) return { ...game, field }
  const scores = [...game.scores]
  scores[side]++
  return { ...game, field, scores, step: game.step + 1, winner: scores[side] === target(game.best) ? side : null }
}

export function preview(game: Tug, actions: Action[]): Tug {
  if (!game.field || game.field.winner !== null) return game
  const predicted = actions.reduce<Tug>((g, a) => playTug(g, 1, a), game)
  return { ...game, field: { ...game.field, players: [game.field.players[0], predicted.field!.players[1]] } }
}
