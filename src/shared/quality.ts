import { useSyncExternalStore } from 'react'
import { getSettings, useSettings } from './settings'
import { read, write } from './storage'

// 0 full, 1 medium, 2 light.
export type Level = 0 | 1 | 2
// A verdict on this device; done means it is not questioned again until it expires.
export type Verdict = { level: Level, done: boolean }

const size = 90
const slow = 21
const better = .87

// Typical frame time: the slowest twentieth is left out, so single hitches do not count.
const typical = (gaps: number[]) => {
  const kept = [...gaps].sort((a, b) => a - b).slice(0, Math.ceil(gaps.length * .95))
  return kept.reduce((sum, gap) => sum + gap, 0) / kept.length
}

// Steps down when frames stay slow. Every step has to earn its place: a screen capped at 30 or 60
// is no faster in light quality, so there the picture goes back to what it was and stays.
export function createJudge(start: Verdict) {
  let { level, done } = start
  let gaps: number[] = [], strikes = 0
  let trial: { from: Level, before: number } | null = null
  function move(to: Level) {
    level = to
    gaps = []
    strikes = 0
  }
  return {
    get verdict(): Verdict { return { level, done } },
    get trying() { return trial !== null },
    // Pauses, hidden tabs and set changes: whatever was being collected is void.
    forget() { gaps = [] },
    // Returns true when the verdict changed.
    add(gap: number) {
      if (done) return false
      gaps.push(gap)
      if (gaps.length < size) return false
      const now = typical(gaps)
      gaps = []
      if (trial) {
        if (now <= trial.before * better) {
          trial = null
          done = level === 2
          return true
        }
        // Medium may be too small a step to show on a screen that shows whole frames only.
        if (level === 1) move(2)
        else {
          move(trial.from)
          trial = null
          done = true
        }
        return true
      }
      strikes = now > slow ? strikes + 1 : 0
      if (strikes < 2) return false
      trial = { from: level, before: now }
      move(level + 1 as Level)
      return true
    },
  }
}

const key = 'salon:quality'
const week = 7 * 864e5

function stored(): Verdict {
  try {
    const { level, done, at } = JSON.parse(read(key) ?? '{}')
    if ([0, 1, 2].includes(level) && typeof done === 'boolean' && Date.now() - at < week) return { level, done }
  } catch { /* Judge this device afresh. */ }
  return { level: 0, done: false }
}

let judge = createJudge(stored())
const listeners = new Set<() => void>()

export function getQuality(): Level {
  const { picture } = getSettings()
  return picture === 'full' ? 0 : picture === 'light' ? 2 : judge.verdict.level
}

export function useQuality() {
  useSettings()
  return useSyncExternalStore(notify => {
    listeners.add(notify)
    return () => { listeners.delete(notify) }
  }, getQuality)
}

// Canvas pixels per page pixel. Read it before each frame and resize when it has changed.
export const pixelRatio = () => Math.min(devicePixelRatio, [2, 1.5, 1][getQuality()])

// Follows frame times while a set is on screen and gives up after half a minute of smooth running.
export function watchFrames() {
  if (getSettings().picture !== 'auto' || judge.verdict.done) return () => {}
  let last = 0, resume = 0, smooth = 0
  let frame = requestAnimationFrame(function tick(now) {
    // The player picked a fixed quality: what is on screen no longer follows the judge.
    if (getSettings().picture !== 'auto') return
    const gap = now - last
    last = now
    resume ||= now + 1500
    if (gap > 250 || document.querySelector('.salon-overlay,dialog[open]')) {
      judge.forget()
      resume = now + 500
    } else if (now > resume) {
      smooth = gap > slow ? 0 : smooth + gap
      if (judge.add(gap)) {
        resume = now + 700
        // An unfinished trial is not worth keeping: a reload would take it for a result.
        if (!judge.trying) write(key, JSON.stringify({ ...judge.verdict, at: Date.now() }))
        listeners.forEach(notify => notify())
      }
    }
    if (!judge.verdict.done && (smooth < 30_000 || judge.trying)) frame = requestAnimationFrame(tick)
  })
  return () => {
    cancelAnimationFrame(frame)
    judge.forget()
  }
}
