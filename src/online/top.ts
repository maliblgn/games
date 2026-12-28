import { useEffect, useSyncExternalStore } from 'react'
import { db } from './client'
import type { Ranking } from './ranking'

// The first three of each game: asked once, and again after a run that may have changed them.
const known = new Map<string, Ranking>()
const asking = new Map<string, object>()
const stale = new Set<string>()
const failed = new Set<string>()
const listeners = new Set<() => void>()
const tell = () => listeners.forEach(notify => notify())

function ask(game: string) {
  if (asking.has(game) || (known.has(game) && !stale.has(game)) || navigator.onLine === false) return
  const mine = {}
  asking.set(game, mine)
  stale.delete(game)
  void db(supabase => supabase.rpc('game_top', { p_game: game })).then(({ data, error }) => error ? null : data as Ranking, () => null).then(top => {
    if (asking.get(game) !== mine) return
    asking.delete(game)
    failed.delete(game)
    if (Array.isArray(top?.rows)) known.set(game, top)
    else failed.add(game)
    tell()
  })
}

export const topOf = (game: string) => known.get(game)
export function refreshTop(game: string) {
  stale.add(game)
  asking.delete(game)
  if (listeners.size) tell()
}
// Another account sees its own row in the same tables.
export function forgetTops() {
  known.clear()
  asking.clear()
  stale.clear()
  failed.clear()
}

const subscribe = (notify: () => void) => { listeners.add(notify); return () => { listeners.delete(notify) } }
export function useTop(game: string, ready: boolean) {
  const top = useSyncExternalStore(subscribe, () => known.get(game))
  const old = useSyncExternalStore(subscribe, () => stale.has(game))
  const lost = useSyncExternalStore(subscribe, () => failed.has(game))
  useEffect(() => { if (ready) ask(game) }, [game, ready, old])
  return { top, lost: lost && !top }
}
