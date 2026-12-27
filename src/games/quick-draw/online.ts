import { plan, type Player, type Shots, type Match } from './rules'
import type { Duel } from '../../online/duel'

export const limit = 5000
export type Draw = Duel & Match & {
  ready: boolean, target: number, schedule: ReturnType<typeof plan> | null,
  shots: Shots, done: boolean, point: Player | null
}
export const lobby: Draw = {
  round: 1, step: 0, winner: null, ready: false, target: 5, scores: [0, 0], times: [[], []],
  schedule: null, shots: [null, null], done: false, point: null,
}

type Action = 'ready' | 'next' | { target: number } | { ms: number }
export const reaction = (signal: number | null, now: number) =>
  signal === null ? -1 : Math.min(limit, Math.max(0, Math.round(now - signal)))

function begin(game: Draw): Draw {
  return { ...game, step: game.step + 1, schedule: plan(Math.random), shots: [null, null], done: false, point: null }
}

// What the rival's device sent must hold a schedule the round can run on.
export const drawable = ({ schedule }: Draw) => schedule === null || Number.isFinite(schedule.delay) && Array.isArray(schedule.warnings)

export function playDraw(game: Draw, side: Player, action: Action): Draw {
  if (!game.schedule) {
    if (side === 1 && action === 'ready') return { ...game, ready: true }
    if (!side && game.ready && action && typeof action === 'object' && 'target' in action)
      return begin({ ...game, target: action.target })
    return game
  }
  if (game.done) {
    if (action !== 'next') return game
    return begin(game.winner === null ? game :
      { ...lobby, step: game.step, target: game.target, round: game.round + 1 })
  }
  if (!action || typeof action !== 'object' || !('ms' in action) || game.shots[side] !== null ||
      !Number.isInteger(action.ms) || action.ms < -1 || action.ms > limit) return game
  const shots: Shots = [...game.shots]
  shots[side] = action.ms
  const times: Match['times'] = [...game.times]
  if (action.ms >= 0 && action.ms < limit) times[side] = [...times[side], action.ms]
  const other = side === 0 ? 1 : 0
  const rival = shots[other]
  if (action.ms >= 0 && rival === null) return { ...game, shots, times }
  const point = action.ms < 0 ? other : action.ms === rival ? null : action.ms < rival! ? side : other
  const scores: Match['scores'] = [...game.scores]
  if (point !== null) scores[point]++
  return { ...game, step: game.step + 1, done: true, shots, times, scores, point,
    winner: scores.includes(game.target) ? point : null }
}
