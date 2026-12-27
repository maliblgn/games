import type { Factory } from '../../online/ArenaGame'
import { getSettings } from '../../shared/settings'
import { sound } from '../../shared/feedback'
import { renderer } from './render'
import { half, height, initial, reach, step, tick, width, type Event } from './rules'
import { decode, encode, interpolate, valid } from './snapshot'

export const hockey: Factory = (canvas, side) => {
  canvas.width = width * 2
  canvas.height = height * 2
  const ctx = canvas.getContext('2d')!
  ctx.scale(2, 2)
  const draw = renderer(ctx, true)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let state = initial(Math.random())
  let bank = 0, own = height / 2
  const events: Event[] = []
  const keys = new Set<string>()
  let touch: number | null = null, y = 0
  const area = canvas.parentElement!
  const controller = new AbortController()
  const { signal } = controller
  function keyboard(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey || !['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown'].includes(e.code)) return
    e.preventDefault()
    if (e.type === 'keydown') keys.add(e.code)
    else keys.delete(e.code)
  }
  function pointer(e: PointerEvent) {
    if (e.type === 'pointerdown' && touch === null && e.button === 0 && !(e.target instanceof Element && e.target.closest('button'))) {
      touch = e.pointerId
      area.setPointerCapture(touch)
    }
    if (touch !== e.pointerId) return
    if (e.type !== 'pointermove' && e.type !== 'pointerdown') touch = null
    const box = canvas.getBoundingClientRect()
    y = Math.round(height * Math.max(0, Math.min(1, (e.clientY - box.top) / box.height)))
  }
  for (const name of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture'] as const)
    area.addEventListener(name, pointer, { signal })
  window.addEventListener('keydown', keyboard, { signal })
  window.addEventListener('keyup', keyboard, { signal })
  window.addEventListener('blur', () => { keys.clear(); touch = null }, { signal })

  // Neutral means hold the authoritative position, even on a delayed display.
  function input() {
    if (touch !== null) return y
    const up = keys.has('KeyW') || keys.has('ArrowUp')
    const down = keys.has('KeyS') || keys.has('ArrowDown')
    return up === down ? -1 : up ? 0 : height
  }
  // The guest's paddle answers its own finger at once; the ball and the points stay the host's.
  function lead(dt: number) {
    const paddle = state.paddles[side], target = input(), size = half(paddle.grow)
    if (target >= 0) own += Math.max(-reach * dt, Math.min(reach * dt, target - own))
    else own += (paddle.y - own) * (1 - Math.exp(-10 * dt))
    own = paddle.y = Math.max(size, Math.min(height - size, own))
  }
  return {
    input, valid, interpolate,
    snapshot: () => encode(state),
    restore(data) { state = decode(data) },
    advance(dt, remote) {
      bank += dt
      const targets = [input(), remote].map((v, i) => v >= 0 && v <= height ? v : state.paddles[i].y)
      while (bank >= step) {
        const next = tick(state, targets, { mode: 'İki kişi', powers: true }, Math.random())
        state = next.state
        events.push(...next.events)
        bank -= step
      }
    },
    draw(data, dt) {
      if (side) {
        state = decode(data)
        lead(dt)
      }
      for (const e of events) sound(e.kind === 'goal' ? 'score' : e.kind === 'power' ? 'record' : 'hit')
      draw(state, events, dt, getSettings().reducedMotion || motion.matches)
      events.length = 0
      return { points: state.paddles.map(p => p.score), winner: state.wait ? null : state.winner }
    },
    stop: () => controller.abort(),
  }
}
