import { useCallback, useRef } from 'react'
import { reminder } from './rules'

export type Phase = 'watch' | 'glitch' | 'recall' | 'won' | 'review' | 'curtain'

// How long a phase lasts, in milliseconds. Recall waits for the player instead.
export function phaseTime(phase: Exclude<Phase, 'recall'>, board: { duration: number, rotate: boolean }, reduced: boolean) {
  if (phase === 'curtain') return 2100
  if (phase === 'review') return reminder * 1000
  if (phase === 'watch') return board.duration
  if (phase === 'won') return 1350
  return reduced ? 200 : board.rotate ? 930 : 280
}

const out = 'cubic-bezier(.5,1,.89,1)', inOut = 'cubic-bezier(.65,0,.35,1)'
// The grid blinks and, in the last act, turns, over the whole of the glitch phase.
export function glitchFrames(time: number, rotate: boolean, reduced: boolean): Keyframe[] {
  if (reduced) return [{ opacity: 1, easing: out }, { opacity: .8 }]
  const blink: Keyframe[] = [
    { offset: 0, scale: '1', rotate: '0deg', easing: out },
    { offset: 140 / time, scale: '0.95', easing: out },
    { offset: 280 / time, scale: '1', rotate: '0deg', easing: inOut },
  ]
  return rotate ? [...blink, { offset: 1, scale: '1', rotate: '90deg' }] : blink
}

// The clock that moves a round on. Its animations stop and go with it, from where they were.
export function countdown(time: number, done: () => void, animations: Animation[] = [], paused = false) {
  let left = time, since = 0, over = false
  let timer: ReturnType<typeof setTimeout> | undefined
  function run() {
    since = performance.now()
    timer = setTimeout(() => {
      over = true
      done()
    }, left)
  }
  if (paused) animations.forEach(a => a.pause())
  else run()
  return {
    paused(value: boolean) {
      if (over || value === (timer === undefined)) return
      if (value) {
        clearTimeout(timer)
        timer = undefined
        left -= performance.now() - since
        animations.forEach(a => { if (a.playState === 'running') a.pause() })
      } else {
        run()
        // Playing a finished animation would start it over.
        animations.forEach(a => { if (a.playState === 'paused') a.play() })
      }
    },
    cancel() {
      clearTimeout(timer)
      animations.forEach(a => a.cancel())
    },
  }
}

export function useRoundPause() {
  const timer = useRef<ReturnType<typeof countdown> | null>(null)
  const shake = useRef<Animation | null>(null)
  const stopped = useRef(false)

  const pause = useCallback((value: boolean) => {
    stopped.current = value
    timer.current?.paused(value)
    const jolt = shake.current
    if (value && jolt?.playState === 'running') jolt.pause()
    if (!value && jolt?.playState === 'paused') jolt.play()
  }, [])
  return { timer, shake, stopped, pause }
}
