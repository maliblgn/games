import type { Factory } from '../../online/ArenaGame'
import { getSettings } from '../../shared/settings'
import { play, renderer } from './game'
import { decode, encode, goal, interpolate, valid } from './snapshot'

export const sumo: Factory = (canvas, side) => {
  const host = side === 0 ? play(canvas, goal, () => {}, () => {}, true) : null
  const paint = renderer(canvas)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const controller = new AbortController()
  let dash = 0, local = 0, seen = 0
  function press() { dash = Date.now() }
  window.addEventListener('keydown', e => {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || !['KeyW', 'ArrowUp'].includes(e.code)) return
    e.preventDefault()
    press()
  }, { signal: controller.signal })
  canvas.addEventListener('pointerdown', e => {
    if (e.button === 0) press()
  }, { signal: controller.signal })
  return {
    valid, interpolate,
    input: () => dash,
    advance(dt, remote) {
      if (dash !== local) host!.launch(0)
      if (remote > seen) host!.launch(1)
      local = dash
      seen = Math.max(remote, seen)
      host!.advance(dt)
    },
    snapshot: () => encode(host!.snapshot()),
    restore(data, previousInput) {
      seen = previousInput
      host!.restore(decode(data))
    },
    draw(data) {
      const state = decode(data)
      if (host) host.paint()
      else paint({ ...state, sparks: [], reduced: getSettings().reducedMotion || motion.matches })
      const { points, intermission } = state
      const winner = intermission > 0 ? null : points[0] === goal ? 0 : points[1] === goal ? 1 : null
      return { points, winner }
    },
    stop() {
      controller.abort()
      host?.stop()
    },
  }
}
