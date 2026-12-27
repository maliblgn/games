import { useSyncExternalStore } from 'react'
import type { GameId } from '../games/catalog'
import { onRun, setDaily, type Run } from '../shared/runs'
import { read, write } from '../shared/storage'
import { supabase } from '../online/client'
import { scoreGames } from '../online/scores'
import { programme, today } from './program'

export type Gain = { gained: number, tickets: number, level: number, streak: number, won: string[] }
export const frames = [['sade', 'Sade', 1], ['zikzak', 'Zikzak', 2], ['dantel', 'Dantel', 4], ['yildiz', 'Yıldızlı', 6], ['perde', 'Perde', 9], ['altin', 'Altın', 13]] as const
export const ticketsFor = (level: number) => (level - 1) ** 2 * 40

let gain: Gain | null = null
const listeners = new Set<() => void>()
const tell = (next: Gain | null) => { gain = next; listeners.forEach(notify => notify()) }
export const clearGain = () => tell(null)
export const useGain = () => useSyncExternalStore(notify => { listeners.add(notify); return () => listeners.delete(notify) }, () => gain)

// Today's results stay on the device as well, so a guest sees their own programme fill up.
const key = 'salon:daily'
export function localDaily(): Partial<Record<GameId, number>> {
  try {
    const saved = JSON.parse(read(key) ?? '{}')
    return saved.day === today() && saved.scores ? saved.scores : {}
  } catch { return {} }
}
function keepDaily(game: GameId, score: number) {
  const scores = localDaily()
  write(key, JSON.stringify({ day: today(), scores: { ...scores, [game]: Math.max(scores[game] ?? 0, score) } }))
}

let day: string | null = null
export function openDaily(game: GameId | null) {
  const entry = game && programme(today()).find(p => p.game === game)
  day = entry ? today() : null
  setDaily(entry ? { game: entry.game, seed: entry.seed } : null)
  return !!entry
}

export function listenRuns(signedIn: () => boolean) {
  return onRun((run: Run) => {
    const game = scoreGames[run.key as keyof typeof scoreGames]
    if (!game) return
    const score = Math.floor(run.score)
    if (run.daily) keepDaily(run.game, score)
    // Balance totals carry no user; see the privacy note.
    void supabase.rpc('log_run', { p_game: game, p_act: run.act, p_seconds: run.seconds }).then(() => {}, () => {})
    if (!signedIn() || !(score > 0)) return
    supabase.rpc('finish_run', { p_game: game, p_score: score, p_act: run.act, p_seconds: run.seconds, p_daily: run.daily ? day : null })
      .then(({ data, error }) => {
        if (error) console.warn('run not saved:', error.message)
        else tell(data as Gain)
      })
  })
}
