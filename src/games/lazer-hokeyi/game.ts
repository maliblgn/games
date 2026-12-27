import { createLoop } from '../../shared/loop'
import { seeded } from '../../shared/seed'
import { sound, vibrate } from '../../shared/feedback'
import { getSettings } from '../../shared/settings'
import { height, initial, step, tick, width, type Event, type Options } from './rules'
import { renderer } from './render'

export type Result = { winner: number, score: string, peak: number }

export function play(canvas: HTMLCanvasElement, options: Options, finish: (result: Result) => void, score: (points: number[]) => void) {
  const ctx = canvas.getContext('2d')!
  // Thumbs rest beside the field, where they do not cover the paddles.
  const area = canvas.parentElement!
  const draw = renderer(ctx)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const keys = new Set<string>()
  const touches = new Map<number, { side: number, y: number }>()
  const host = { random: seeded(Date.now()) }
  let state = initial(host.random())
  let elapsed = 0

  function keyboard(e: KeyboardEvent) {
    if (loop.paused || !['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown'].includes(e.code)) return
    e.preventDefault()
    if (e.type === 'keyup') keys.delete(e.code)
    else if (!e.repeat) keys.add(e.code)
  }

  function pointer(e: PointerEvent) {
    if (loop.paused) return
    const box = canvas.getBoundingClientRect()
    const y = (e.clientY - box.top) * height / box.height
    if (e.type === 'pointerdown') {
      if (e.target instanceof Element && e.target.closest('button')) return
      const side = e.clientX < box.left + box.width / 2 ? 0 : 1
      if (side && options.mode !== 'İki kişi') return
      if ([...touches.values()].some(t => t.side === side)) return
      area.setPointerCapture(e.pointerId)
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

  function update(c: CanvasRenderingContext2D, dt: number) {
    c.scale(canvas.clientWidth / width, canvas.clientHeight / height)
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
      const next = tick(state, targets, options, host.random())
      state = next.state
      events.push(...next.events)
      elapsed -= step
    }
    for (const e of events) {
      if (e.kind === 'goal') {
        score(state.paddles.map(p => p.score))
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
      loop.setPaused(true)
      sound('end')
      finish({ winner: state.winner, score: state.paddles.map(p => p.score).join(' – '), peak: Math.round(state.peak) })
      return
    }
  }

  const loop = createLoop(canvas, { frame: update, resize() {} })
  for (const name of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    loop.on(area, name, pointer)
  }
  loop.on(window, 'keydown', keyboard)
  loop.on(window, 'keyup', keyboard)
  loop.on(window, 'blur', reset)
  loop.setPaused(false)
  return {
    setPaused(value: boolean) {
      reset()
      elapsed = 0
      loop.setPaused(value)
    },
    stop: loop.stop,
  }
}
