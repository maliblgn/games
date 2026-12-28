import { useSyncExternalStore } from 'react'
import type { GameId } from '../games/catalog'
import { onRun, setDaily, type Run } from '../shared/runs'
import { readRecord, setRecordOwner, type RecordKey } from '../shared/records'
import { read, write } from '../shared/storage'
import { db } from '../online/client'
import { type Next, standing } from '../online/ranking'
import { scoreGames } from '../online/scores'
import { forgetTops, refreshTop, topOf } from '../online/top'
import { programme, today } from './program'

export type Gain = { gained: number, tickets: number, level: number, streak: number, won: string[], place?: number, next?: Next }
export const frames = [['sade', 'Sade', 1], ['zikzak', 'Zikzak', 2], ['dantel', 'Dantel', 4], ['yildiz', 'Yıldızlı', 6], ['perde', 'Perde', 9], ['altin', 'Altın', 13]] as const
export const ticketsFor = (level: number) => (level - 1) ** 2 * 40

let gain: Gain | null = null
const listeners = new Set<() => void>()
const tell = (next: Gain | null) => { gain = next; listeners.forEach(notify => notify()) }
export const clearGain = () => tell(null)
const subscribe = (notify: () => void) => { listeners.add(notify); return () => { listeners.delete(notify) } }
export const useGain = () => useSyncExternalStore(subscribe, () => gain)
// Where the last run left its player. Stays for as long as the result is on screen.
let line = ''
export const useStanding = () => useSyncExternalStore(subscribe, () => line)

// Today's results stay on the device as well, so the programme fills up without a connection.
let owner = ''
const key = () => 'salon:daily' + (owner && ':' + owner)
export function localDaily(): Partial<Record<GameId, number>> {
  try {
    const saved = JSON.parse(read(key()) ?? '{}')
    return saved.day === today() && saved.scores ? saved.scores : {}
  } catch { return {} }
}
function keepDaily(played: string, game: GameId, score: number) {
  // A run that crossed midnight belongs to the day it began.
  if (played !== today()) return
  const scores = localDaily()
  write(key(), JSON.stringify({ day: played, scores: { ...scores, [game]: Math.max(scores[game] ?? 0, score) } }))
}

// Each account keeps its own programme on a shared device.
// Called while rendering, so an earning of the previous account is dropped without telling anyone.
export function setOwner(name: string) {
  if (name === owner) return
  owner = name
  gain = null
  line = ''
  forgetTops()
  setRecordOwner(name)
}

let day: string | null = null
let opened: GameId | null = null
// Called on every render, so it only looks at the clock when another game is opened:
// midnight must not change the seed under a run.
export function openDaily(game: GameId | null) {
  if (game === opened) return day !== null
  opened = game
  const entry = game && programme(today()).find(p => p.game === game)
  day = entry ? today() : null
  setDaily(entry ? { game: entry.game, seed: entry.seed } : null)
  return !!entry
}

export function listenRuns() {
  return onRun((run: Run) => {
    line = ''
    const game = scoreGames[run.key as keyof typeof scoreGames]
    if (!game) return
    const score = Math.floor(run.score)
    if (run.daily && day) keepDaily(day, run.game, score)
    // Balance totals carry no user; see the privacy note.
    // Kept for the request: the programme may close while the library is still loading.
    const daily = run.daily ? day : null
    void db(supabase => supabase.rpc('log_run', { p_game: game, p_act: run.act, p_seconds: run.seconds })).then(() => {}, () => {})
    if (!(score > 0)) return
    db(supabase => supabase.rpc('finish_run', { p_game: game, p_score: score, p_act: run.act, p_seconds: run.seconds, p_daily: daily }))
      .then(({ data, error }) => {
        if (error) return console.warn('run not saved:', error.message)
        const earned = data as Gain
        // The best may have been made on another device, where only the server's table knows it.
        const best = Math.max(score, readRecord(run.key as RecordKey), topOf(game)?.me?.value ?? 0)
        line = standing(game, earned.place, earned.next, best)
        tell(earned)
        refreshTop(game)
      })
  })
}
