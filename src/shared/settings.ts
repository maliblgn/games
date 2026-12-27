import { useSyncExternalStore } from 'react'
import { read, write } from './storage'

const key = 'salon:settings'
const defaults = {
  sound: read('glitch-matrix:sound') !== 'off' && read('orbit-pulse:muted') !== 'true',
  music: true,
  vibration: true,
  reducedMotion: false,
}
type Settings = typeof defaults

function load() {
  const result = { ...defaults }
  try {
    const stored = JSON.parse(read(key) ?? '{}')
    for (const name of Object.keys(defaults) as (keyof Settings)[]) {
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
