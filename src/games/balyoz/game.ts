import type { Engine, Host } from '../../shared/Solo'
import { createLoop } from '../../shared/loop'
import { sound, vibrate } from '../../shared/feedback'
import { getSettings } from '../../shared/settings'
import { drawScraps, moveScraps, tear, type Scrap } from '../../stage/paper'
import { catalog } from '../catalog'
import { draw } from './render'
import { createWorld, drag, type Point, arena, inside, radius, playerRadius, ballRadius, step } from './rules'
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
const news = ['', 'Ağır düşmanlar geldi', 'Kalkanı iki vuruşla kır', 'Bölünen düşmanlar geldi', 'Düşmanlar hızlanıyor']
const { main, counter } = catalog.balyoz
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
  const mobile = matchMedia('(pointer: coarse)')
  let view = arena(canvas.clientWidth, canvas.clientHeight, mobile.matches),
    scale = view.scale
  const field = view.bounds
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
      aim = { x, y }
    }
  }
  function release(e: PointerEvent) {
    if (e.pointerId === finger?.id) reset()
  }
  const loop = createLoop(canvas, {
    resize(x, y) {
      reset()
      scraps = []
      view = arena(x, y, mobile.matches)
      scale = view.scale
      const dx = w.ball.x - w.player.x,
        dy = w.ball.y - w.player.y
      for (const p of [w.player, ...w.enemies, ...w.gifts]) {
        p.x *= view.bounds.width / field.width
        p.y *= view.bounds.height / field.height
      }
      Object.assign(field, view.bounds)
      w.player = inside(w.player, playerRadius, field)
      Object.assign(w.ball, inside({ x: w.player.x + dx, y: w.player.y + dy }, ballRadius, field))
      for (const e of w.enemies) Object.assign(e, inside(e, radius(e), field))
    },
    frame(c, dt) {
      pending += dt
      const act = w.acts.act
      while (pending >= step && w.stats.lives) {
        pending -= step
        let target = aim ?? w.player
        if (keys.size) {
          target = { ...w.player }
          for (const key of keys) {
            const [x, y] = directions[key]
            target.x += x * 100
            target.y += y * 100
          }
        }
        const { hurt, killed, cracked, gift } = w.step(target)
        if (hurt) {
          sound('error')
          vibrate('error')
          burst(w.player.x, w.player.y, counter)
        }
        if (gift) {
          sound('score')
          burst(gift.x, gift.y, main)
        }
        if (killed.length || cracked.length) {
          sound('hit')
          vibrate('hit')
          for (const e of [...killed, ...cracked]) burst(e.x, e.y, counter)
        }
      }
      if (act !== w.acts.act) host.act(w.acts.act, news[w.acts.act - 1] ?? 'Düşmanlar sıklaşıyor')
      c.scale(scale, scale)

      draw(c, w, field, pulse, scale)
      effects(c, dt)
      host.hud({ score: w.stats.score, lives: w.stats.lives })
      if (!w.stats.lives) host.over({ Düşman: w.kills, 'En uzun zincir': w.stats.best })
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
