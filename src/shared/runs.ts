import type { GameId } from '../games/catalog'

export type Run = { game: GameId, key: string, score: number, act: number, seconds: number, daily: boolean, won?: boolean }
const listeners = new Set<(run: Run) => void>()
export function onRun(listener: (run: Run) => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
export const reportRun = (run: Run) => listeners.forEach(tell => tell(run))

// The day's programme gives everyone the same seed. The page that opens a game sets it.
let daily: { game: GameId, seed: number } | null = null
export const setDaily = (next: typeof daily) => { daily = next }
export const dailySeed = (game: GameId) => daily?.game === game ? daily.seed : null
