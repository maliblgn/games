import type { Engine, Host } from '../../shared/Solo'
import { createLoop } from '../../shared/loop'
import { sound, vibrate } from '../../shared/feedback'
import { getSettings } from '../../shared/settings'
import { drawScraps, moveScraps, tear, type Scrap } from '../../stage/paper'
import { catalog } from '../catalog'
import { draw } from './render'
import { createWorld, drag, type Point, hz, distance, radius, goal } from './rules'
const directions: Record<string, number[]> = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
}
const news = ['', 'İkinci hayalet', 'Üçüncü hayalet', 'Dördüncü hayalet', 'Beşinci hayalet']
const { main, counter } = catalog.yanki
export function play(canvas: HTMLCanvasElement, host: Host): Engine {
  const keys = new Set<string>()
  let finger: (Point & { id: number }) | null = null,
    aim: Point | null = null,
    pending = 0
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
  let scale = 1
  const field = { width: canvas.clientWidth, height: canvas.clientHeight }
  const step = 1 / hz
  const w = createWorld(host.random, field)
  function reset() {
    finger = null
    aim = null
    keys.clear()
  }
  function pointer(e: PointerEvent) {
    if (loop.paused || !e.isPrimary || document.hidden) return
    if (e.pointerType === 'touch') {
      if (e.type === 'pointerdown') {
        canvas.setPointerCapture(e.pointerId)
        aim = w.player
      } else {
        if (finger?.id !== e.pointerId) return
        aim = drag(aim ?? w.player, { x: e.clientX - finger.x, y: e.clientY - finger.y }, field, scale)
      }
      finger = { id: e.pointerId, x: e.clientX, y: e.clientY }
    } else if (!finger) {
      const rect = canvas.getBoundingClientRect()
      const x = (e.clientX - rect.left) / scale,
        y = (e.clientY - rect.top) / scale
      aim = { x: (x - 24) / field.width, y: (y - 24) / field.height }
    }
  }
  function release(e: PointerEvent) {
    if (e.pointerId === finger?.id) reset()
  }
  const loop = createLoop(canvas, {
    resize(x, y) {
      reset()
      scraps = []
      scale = Math.min(1.45, x / 480, y / 480)
      field.width = x / scale - 48
      field.height = y / scale - 48
      for (const g of w.state.ghosts) if (distance(w.player, g.path[g.index], field) <= radius * 2) g.safe = true
    },
    frame(c, dt) {
      pending += dt
      const act = w.acts.act
      while (pending >= step && w.lives) {
        pending -= step
        let target = aim ?? w.player
        if (keys.size) {
          target = { ...w.player }
          for (const key of keys) {
            const [x, y] = directions[key]
            target.x += (x * 100) / field.width
            target.y += (y * 100) / field.height
          }
        }
        const core = w.core
        const event = w.step(target)
        if (event) {
          const hurt = event === 'hurt',
            p = hurt ? w.player : core
          sound(hurt ? 'error' : event === 'erase' || !w.state.collected ? 'score' : 'hit')
          vibrate(hurt ? 'error' : 'hit')
          burst(p.x * field.width, p.y * field.height, hurt ? counter : main)
        }
      }
      if (act !== w.acts.act) host.act(w.acts.act, news[w.acts.act - 1] ?? 'Koruma kısalıyor')
      c.scale(scale, scale)
      c.translate(24, 24)
      draw(c, w, field, pulse, scale)
      effects(c, dt)
      host.hud({ score: w.state.score, lives: w.lives, note: w.state.collected + '/' + goal })
      if (!w.lives) host.over({ Tur: w.state.round, Çekirdek: (w.state.round - 1) * goal + w.state.collected })
    },
  })
  loop.on(window, 'keydown', e => {
    if (loop.paused || !directions[e.code] || e.ctrlKey || e.altKey || e.metaKey) return
    e.preventDefault()
    keys.add(e.code)
    aim = null
  })
  loop.on(window, 'keyup', e => keys.delete(e.code))
  loop.on(window, 'blur', reset)
  loop.on(canvas, 'pointerdown', pointer)
  loop.on(canvas, 'pointermove', pointer)
  loop.on(canvas, 'pointerup', release)
  loop.on(canvas, 'pointercancel', release)
  loop.setPaused(false)
  return {
    stop: loop.stop,
    revive: w.revive,
    setPaused(value) {
      reset()
      loop.setPaused(value)
    },
  }
}
