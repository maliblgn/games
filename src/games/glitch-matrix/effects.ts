import { updateSettings, useSettings } from '../../shared/settings'
import { useEffect, useRef } from 'react'
import type { Mode } from './rules'

function read(key: string) {
  try { return localStorage.getItem('glitch-matrix:' + key) }
  catch { return null }
}

function save(key: string, value: string) {
  try { localStorage.setItem('glitch-matrix:' + key, value) }
  catch { /* Storage may be blocked. */ }
}

export function best(mode: Mode) {
  return Number(read(mode)) || 0
}

export function record(mode: Mode, level: number) {
  if (level > best(mode)) save(mode, String(level))
}

export function useSound() {
  const context = useRef<AudioContext | null>(null)
  const { sound: enabled } = useSettings()
  useEffect(() => () => { void context.current?.close() }, [])

  function tone(frequency: number) {
    if (!enabled || !window.AudioContext) return
    const ctx = context.current ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    oscillator.frequency.value = frequency
    gain.gain.value = 0.08
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.19)
    oscillator.connect(gain).connect(ctx.destination)
    oscillator.start()
    oscillator.stop(ctx.currentTime + 0.2)
  }

  function toggle() {
    updateSettings({ sound: !enabled })
    if (enabled) {
      void context.current?.close()
      context.current = null
    }
  }
  return { enabled, toggle, tone }
}

// Count only the time the player can see the pattern.
export function visibleDelay(ms: number, done: () => void) {
  let started = performance.now()
  let timer: number | undefined
  function change() {
    if (document.hidden) {
      if (timer !== undefined) ms -= performance.now() - started
      clearTimeout(timer)
      timer = undefined
    } else {
      started = performance.now()
      timer = window.setTimeout(done, ms)
    }
  }
  change()
  document.addEventListener('visibilitychange', change)
  return () => {
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', change)
  }
}
