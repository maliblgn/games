import { info, type GameId } from '../games/catalog'
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { shade } from './color'

// z: 0 is the backdrop, 1 the sheet closest to the audience.
export type Sheet = {
  z: number, color?: string, d?: string, art?: ReactNode,
  move?: 'swing' | 'bob' | 'spin' | 'drift', origin?: string,
}
export type Tones = {
  ground: string, far: string, mid: string, near: string, deep: string, frame: string,
  lit: string, main: string, counter: string, white: string, ink: string,
}

// Each act turns the hue and keeps the lightness, so pieces stay as readable as before.
export const turns = [0, 26, -24, 52, -52]
export function tones(game: GameId, act = 1, playing = false): Tones {
  const { field, main, counter } = info(game)
  const turn = turns[(act - 1) % turns.length]
  const ground = shade(field, 0, turn)
  // Behind a running game the set keeps its shapes but steps back in contrast.
  const k = playing ? .4 : 1
  return {
    ground, far: shade(ground, -.045 * k, 4), mid: shade(ground, -.1 * k, 9), near: shade(ground, -.17 * k, 14),
    deep: shade(ground, -.27 * k, 20), frame: shade(ground, -.36 * k, 26, .9), lit: shade(ground, .07 * k, -8),
    main, counter, white: '#fffdf6', ink: '#15191e',
  }
}

export type SceneSet = (t: Tones) => Sheet[]

// Each set is its own chunk. Loading fills the registry, so scene() and wings() stay synchronous.
const files = import.meta.glob<{ default: SceneSet }>('./sets/*.tsx')
const sets: Partial<Record<GameId, SceneSet>> = {}
const loading = new Map<GameId, Promise<void>>()

export const addSet = (game: GameId, set: SceneSet) => { sets[game] = set }

export function loadScene(game: GameId) {
  if (sets[game]) return Promise.resolve()
  let found = loading.get(game)
  if (!found) {
    found = files[`./sets/${game}.tsx`]().then(m => { sets[game] = m.default })
      .catch(error => { loading.delete(game); throw error })
    loading.set(game, found)
  }
  return found
}

// Renders again once the set has arrived.
export function useScene(game: GameId) {
  const [, arrived] = useState<GameId>()
  const ready = !!sets[game]
  useEffect(() => {
    if (sets[game]) return
    let current = true
    loadScene(game).then(() => { if (current) arrived(game) }, () => {})
    return () => { current = false }
  }, [game])
  return ready
}

type Scene = { sheets: Sheet[], ground: string }
const cache = new Map<string, Scene>()
export function scene(game: GameId, act = 1): Scene {
  const key = game + (act - 1) % turns.length
  let found = cache.get(key)
  if (!found) {
    const t = tones(game, act), set = sets[game]
    if (!set) return { sheets: [], ground: t.ground }
    cache.set(key, found = { sheets: set(t), ground: t.ground })
  }
  return found
}

// During play only the plain scenery stays: no props that could be mistaken for pieces.
const plays = new Map<string, Scene>()
export function wings(game: GameId, act = 1): Scene {
  const key = game + (act - 1) % turns.length
  let found = plays.get(key)
  if (!found) {
    const t = tones(game, act, true), set = sets[game]
    if (!set) return { sheets: [], ground: t.ground }
    const own = new Set([t.ground, t.far, t.mid, t.near, t.deep, t.frame, t.lit])
    plays.set(key, found = { ground: t.ground, sheets: set(t).filter(s => s.d && s.color && own.has(s.color)) })
  }
  return found
}
