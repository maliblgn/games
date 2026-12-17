import { useCallback, useRef, useState } from 'react'
import type { gsap } from 'gsap'

export function useRoundPause() {
  const timer = useRef<gsap.core.Timeline | null>(null)
  const shake = useRef<gsap.core.Timeline | null>(null)
  const stopped = useRef(false)
  const [paused, setPaused] = useState(false)
  const pause = useCallback((value: boolean) => {
    stopped.current = value
    timer.current?.paused(value)
    shake.current?.paused(value)
    setPaused(value)
  }, [])
  return { timer, shake, stopped, paused, pause }
}
