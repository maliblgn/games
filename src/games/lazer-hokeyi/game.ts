import { sound, vibrate } from '../../shared/feedback'
import { getSettings } from '../../shared/settings'
import { height, initial, step, tick, width, type Event, type Options } from './rules'
import { renderer } from './render'

export type Result = { winner: number, score: string, peak: number }

export function play(canvas: HTMLCanvasElement, options: Options, finish: (result: Result) => void) {
  const ctx = canvas.getContext('2d')!
  const draw = renderer(ctx)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const keys = new Set<string>()
  const touches = new Map<number, { side: number, y: number }>()
  let state = initial(Math.random())
  let last = 0, elapsed = 0, frame = 0
  let paused = true

  function keyboard(e: KeyboardEvent) {
    if (paused || !['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown'].includes(e.code)) return
    e.preventDefault()
    if (e.type === 'keyup') keys.delete(e.code)
    else if (!e.repeat) keys.add(e.code)
  }

  function pointer(e: PointerEvent) {
    if (paused) return
    const box = canvas.getBoundingClientRect()
    const y = (e.clientY - box.top) * height / box.height
    if (e.type === 'pointerdown') {
      const side = e.clientX < box.left + box.width / 2 ? 0 : 1
      if (side && options.mode !== 'İki kişi') return
      if ([...touches.values()].some(t => t.side === side)) return
      canvas.setPointerCapture(e.pointerId)
      touches.set(e.pointerId, { side, y })
    } else {
      const touch = touches.get(e.pointerId)
      if (touch && e.type === 'pointermove') touch.y = y
      else touches.delete(e.pointerId)
    }
  }

  function reset() {
    keys.clear()
    touches.clear()
  }

  function update(now: number) {
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0
    last = now
    elapsed += dt
    const events: Event[] = []
    const targets = state.paddles.map((p, i) => {
      const alone = options.mode !== 'İki kişi'
      const up = keys.has(i ? 'ArrowUp' : 'KeyW') || (alone && !i && keys.has('ArrowUp'))
      const down = keys.has(i ? 'ArrowDown' : 'KeyS') || (alone && !i && keys.has('ArrowDown'))
      return p.y + (Number(down) - Number(up)) * height
    })
    for (const touch of touches.values()) targets[touch.side] = touch.y
    while (elapsed >= step) {
      const next = tick(state, targets, options, Math.random())
      state = next.state
      events.push(...next.events)
      elapsed -= step
    }
    for (const e of events) {
      if (e.kind === 'goal') {
        sound('score')
        vibrate('error')
      } else if (e.kind === 'power') sound('record')
      else {
        sound('hit')
        if (e.kind === 'hit') vibrate('hit')
      }
    }
    draw(state, events, dt, getSettings().reducedMotion || motion.matches)
    if (state.winner !== null && !state.wait) {
      sound('end')
      finish({ winner: state.winner, score: state.paddles.map(p => p.score).join(' – '), peak: Math.round(state.peak) })
      return
    }
    frame = requestAnimationFrame(update)
  }

  function setPaused(value: boolean) {
    if (value === paused) return
    paused = value
    reset()
    cancelAnimationFrame(frame)
    last = elapsed = 0
    if (!paused) frame = requestAnimationFrame(update)
  }

  canvas.width = width * 2
  canvas.height = height * 2
  ctx.scale(2, 2)
  const pointers = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture'] as const
  for (const name of pointers) canvas.addEventListener(name, pointer)
  window.addEventListener('keydown', keyboard)
  window.addEventListener('keyup', keyboard)
  window.addEventListener('blur', reset)
  setPaused(false)
  return {
    setPaused,
    stop() {
      setPaused(true)
      for (const name of pointers) canvas.removeEventListener(name, pointer)
      window.removeEventListener('keydown', keyboard)
      window.removeEventListener('keyup', keyboard)
      window.removeEventListener('blur', reset)
    },
  }
}
