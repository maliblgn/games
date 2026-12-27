import { useCallback, useRef } from 'react'
import type { gsap } from 'gsap'

export function useRoundPause() {
  const timer = useRef<gsap.core.Timeline | null>(null)
  const shake = useRef<gsap.core.Timeline | null>(null)
  const stopped = useRef(false)

  const pause = useCallback((value: boolean) => {
    stopped.current = value
    timer.current?.paused(value)
    shake.current?.paused(value)
  }, [])
  return { timer, shake, stopped, pause }
}
