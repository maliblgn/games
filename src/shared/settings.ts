import { useSyncExternalStore } from 'react'
import { read, write } from './storage'

const key = 'salon:settings'
const defaults = {
  sound: read('glitch-matrix:sound') !== 'off' && read('orbit-pulse:muted') !== 'true',
  music: true,
  vibration: true,
  reducedMotion: false,
  picture: 'auto' as 'auto' | 'full' | 'light',
}
type Settings = typeof defaults

function load() {
  const result = { ...defaults }
  try {
    const stored = JSON.parse(read(key) ?? '{}')
    if (['full', 'light'].includes(stored?.picture)) result.picture = stored.picture
    for (const name of ['sound', 'music', 'vibration', 'reducedMotion'] as const) {
      if (typeof stored?.[name] === 'boolean') result[name] = stored[name]
    }
  } catch { /* Ignore malformed preferences. */ }
  return result
}

let current = load()
const listeners = new Set<() => void>()

export function getSettings(): Readonly<Settings> { return current }

export function updateSettings(patch: Partial<Settings>) {
  current = { ...current, ...patch }
  write(key, JSON.stringify(current))
  listeners.forEach(notify => notify())
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  return () => { listeners.delete(notify) }
}

export function useSettings() {
  return useSyncExternalStore(subscribe, getSettings)
}
