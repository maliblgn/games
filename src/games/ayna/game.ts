import { sound, vibrate } from '../../shared/feedback'
import { getSettings } from '../../shared/settings'
import { HZ, initial, press, step } from './rules'
import { draw, type Effect } from './render'

export type Result = { score: number, wave: number, best: number }

export function play(canvas: HTMLCanvasElement, reflect: HTMLButtonElement, finish: (result: Result) => void) {
  const ctx = canvas.getContext('2d')!
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let paused = false
  let best = 0
  let state = initial()
  let effects: Effect[] = []
  let width = 0, height = 0
  let frame = 0, last = performance.now(), remainder = 0
  const mobile = matchMedia('(pointer: coarse)')
  let finger: number | null = null
  const held = new Set<string>()

  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  }

  function update(now: number) {
    if (paused || document.hidden || !state.lives) return
    remainder += Math.min(100, Math.max(0, now - last)) * HZ / 1000
    last = Math.max(now, last)
    while (remainder >= 1 && state.lives) {
      remainder--
      const turn = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft'))
      const next = step({ ...state, angle: state.angle + turn * 5 / HZ })
      state = next.state
      effects = effects.filter(e => ++e.age < 36)
      for (const burst of next.bursts) {
        effects.push({ ...burst, age: 0 })
        if (burst.kind === 'hit') {
          sound('error')
          vibrate('error')
        } else if (burst.kind === 'reflect') {
          best = Math.max(best, state.combo)
          sound('hit')
          vibrate('hit')
        } else if (burst.kind === 'break') sound('score')
      }
    }
  }

  function loop(now: number) {
    if (paused || document.hidden) return
    update(now)
    draw(ctx, width, height, state, effects, motion.matches || getSettings().reducedMotion, mobile.matches)
    if (state.lives) frame = requestAnimationFrame(loop)
    else finish({ score: state.score, wave: state.wave, best })
  }

  function pointer(event: PointerEvent) {
    if (paused || document.hidden) return
    if (event.pointerType === 'touch') {
      if (event.type === 'pointerdown' && finger === null) {
        finger = event.pointerId
        canvas.setPointerCapture(finger)
      }
      if (finger !== event.pointerId) return
    } else if (!event.isPrimary || finger !== null) return
    update(performance.now())
    const rect = canvas.getBoundingClientRect()
    const x = event.clientX - rect.left - width / 2
    const y = event.clientY - rect.top - height / 2
    if (x || y) state.angle = Math.atan2(y, x)
    if (event.pointerType !== 'touch' && event.type === 'pointerdown' && event.button === 0) state = press(state)
  }

  function release(event: PointerEvent) {
    if (event.pointerId === finger) finger = null
  }

  function deflect(event: PointerEvent) {
    if (paused || document.hidden || event.button !== 0) return
    update(performance.now())
    state = press(state)
  }

  function key(event: KeyboardEvent) {
    if (paused || document.hidden || !['ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) return
    event.preventDefault()
    if (event.repeat) return
    update(performance.now())
    if (event.type === 'keyup') held.delete(event.code)
    else if (event.code === 'Space') state = press(state)
    else held.add(event.code)
  }

  function resetInput() {
    finger = null
    held.clear()
    last = performance.now()
  }

  function setPaused(value: boolean) {
    if (paused === value) return
    paused = value
    reflect.disabled = paused
    cancelAnimationFrame(frame)
    resetInput()
    if (!paused) frame = requestAnimationFrame(loop)
  }

  resize()
  frame = requestAnimationFrame(loop)
  const controller = new AbortController()
  const options = { signal: controller.signal }
  window.addEventListener('resize', resize, options)
  window.addEventListener('keydown', key, options)
  window.addEventListener('keyup', key, options)
  window.addEventListener('blur', resetInput, options)
  canvas.addEventListener('pointermove', pointer, options)
  canvas.addEventListener('pointerdown', pointer, options)
  canvas.addEventListener('pointerup', release, options)
  canvas.addEventListener('pointercancel', release, options)
  reflect.addEventListener('pointerdown', deflect, options)
  function stop() {
    reflect.disabled = false
    cancelAnimationFrame(frame)
    controller.abort()
  }
  return { setPaused, stop }
}
