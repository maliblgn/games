import type { Engine, Host } from '../../shared/Solo'
import { createLoop } from '../../shared/loop'
import { sound, vibrate } from '../../shared/feedback'
import { getSettings } from '../../shared/settings'
import { drawScraps, moveScraps, tear, type Scrap } from '../../stage/paper'
import { HZ, actOf, step, initial, press, revive } from './rules'
import { draw } from './render'
import { catalog } from '../catalog'
const news = [
  '',
  'Zırhlı taretler iki isabet ister',
  'Hızlı mermiler geliyor',
  'Atış araları kısalıyor',
  'Altıncı taret yaklaşıyor',
]
export function play(canvas: HTMLCanvasElement, host: Host): Engine {
  let state = initial(),
    best = 0,
    pending = 0,
    scale = 1,
    cx = 0,
    cy = 0,
    finger: number | null = null
  const held = new Set<string>()
  const button = document.createElement('button')
  button.className = 'ayna-reflect'
  button.textContent = 'SEKTİR'
  const touch = matchMedia('(pointer: coarse)')
  canvas.after(button)
  let scraps: Scrap[] = [],
    pulse = 0
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const calm = () => motion.matches || getSettings().reducedMotion
  function burst(x: number, y: number, fill: string) {
    if (!calm()) {
      pulse = 1
      scraps.push(...tear(x, y, fill))
    }
  }
  function effects(c: CanvasRenderingContext2D, dt: number) {
    pulse = Math.max(0, pulse - dt * 5)
    scraps = calm() ? [] : moveScraps(scraps, dt)
    drawScraps(c, scraps)
  }
  function reset() {
    held.clear()
    finger = null
  }
  const loop = createLoop(canvas, {
    resize(w, h) {
      reset()
      button.hidden = !touch.matches
      cx = w / 2
      cy = (h - (touch.matches && h > 434 ? 76 : 0)) / 2
      scale = Math.min(cx, cy) / 324
    },
    frame(c, dt) {
      pending += dt * HZ
      const act = actOf(state.wave)
      while (pending >= 1 && state.lives) {
        pending--
        state.angle += ((Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft'))) * 5) / HZ
        const r = step(state)
        state = r.state
        best = Math.max(best, state.combo)
        for (const b of r.bursts) {
          const hit = b.kind === 'hit'
          sound(hit ? 'error' : b.kind === 'break' ? 'score' : 'hit')
          if (b.kind !== 'block') vibrate(hit ? 'error' : 'hit')
          burst(Math.cos(b.angle) * b.radius, Math.sin(b.angle) * b.radius, hit ? catalog.ayna.counter : catalog.ayna.main)
        }
      }
      const next = actOf(state.wave)
      if (act !== next) host.act(next, news[next - 1] ?? 'Daha sık atış')
      c.translate(cx, cy)
      c.scale(scale, scale)
      draw(c, state, pulse)
      effects(c, dt)
      host.hud({ score: state.score, lives: state.lives, note: canvas.clientWidth > 480 ? state.wave + '. dalga' : '' })
      if (!state.lives) host.over({ Dalga: state.wave, 'En uzun seri': best })
    },
  })
  function pointer(e: PointerEvent) {
    if (loop.paused || document.hidden) return
    if (e.pointerType === 'touch') {
      if (finger === null && e.type === 'pointerdown') {
        finger = e.pointerId
        canvas.setPointerCapture(finger)
      }
      if (e.pointerId !== finger) return
    } else if (!e.isPrimary || finger !== null) return
    const r = canvas.getBoundingClientRect(),
      x = e.clientX - r.left - cx,
      y = e.clientY - r.top - cy
    if (x || y) state.angle = Math.atan2(y, x)
    if (e.pointerType !== 'touch' && e.type === 'pointerdown' && !e.button) reflect()
  }
  function reflect() {
    if (!loop.paused && !document.hidden) state = press(state)
  }
  function release(e: PointerEvent) {
    if (e.pointerId === finger) finger = null
  }
  loop.on(canvas, 'pointerdown', pointer)
  loop.on(canvas, 'pointermove', pointer)
  loop.on(canvas, 'pointerup', release)
  loop.on(canvas, 'pointercancel', release)
  loop.on(button, 'pointerdown', e => {
    if (!e.button) reflect()
  })
  loop.on(button, 'click', e => {
    if (!e.detail) reflect()
  })
  loop.on(window, 'keydown', e => {
    if (loop.paused || !['ArrowRight', 'ArrowLeft', 'Space'].includes(e.code)) return
    if (e.target instanceof HTMLButtonElement && e.target !== button) return
    e.preventDefault()
    if (e.repeat) return
    if (e.code === 'Space') reflect()
    else held.add(e.code)
  })
  loop.on(window, 'keyup', e => held.delete(e.code))
  loop.on(window, 'blur', reset)
  loop.setPaused(false)
  return {
    setPaused(value) {
      reset()
      button.disabled = value
      loop.setPaused(value)
    },
    stop() {
      button.remove()
      loop.stop()
    },
    revive() {
      state = revive(state)
    },
  }
}
