import type { Engine, Host } from '../../shared/Solo'
import { createLoop } from '../../shared/loop'
import { sound, vibrate } from '../../shared/feedback'
import { getSettings } from '../../shared/settings'
import { drawScraps, moveScraps, tear, type Scrap } from '../../stage/paper'
import { createWorld, score, step, width } from './rules'
import { draw } from './render'
import { catalog } from '../catalog'
const news = ['', 'Dikenler sıklaşıyor', 'Dikenler hareket ediyor', 'Geçitler daralıyor', 'En yüksek hız']
export function play(canvas: HTMLCanvasElement, host: Host): Engine {
  const w = createWorld(host.random)
  let unit = 1,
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
  function action() {
    if (loop.paused || document.hidden) return
    w.run = { ...w.run, pole: w.run.pole === 1 ? -1 : 1 }
    if (!calm()) pulse = 1
  }
  const loop = createLoop(canvas, {
    resize(x, y) {
      unit = Math.min(x / 380, y / 620)
    },
    frame(c, dt) {
      pending += dt
      const act = w.acts.act
      while (pending >= step && w.lives) {
        pending -= step
        const { hit, picked } = w.step()
        if (hit || picked) {
          sound(hit ? 'error' : 'score')
          vibrate(hit ? 'error' : 'hit')
          burst(w.run.x, 0, hit ? catalog.kutup.on : catalog.kutup.main)
        }
      }
      if (act !== w.acts.act) host.act(w.acts.act, news[w.acts.act - 1] ?? 'Tam hızda yeni geçitler')
      c.translate((canvas.clientWidth - width * unit) / 2, canvas.clientHeight * 0.75)
      c.scale(unit, unit)
      draw(c, w, pulse, canvas.clientHeight / unit)
      effects(c, dt)
      host.hud({ score: score(w.run), lives: w.lives })
      if (!w.lives) host.over({ Küre: w.run.orbs, Mesafe: Math.floor(w.run.distance / 10) })
    },
  })
  loop.on(canvas, 'pointerdown', e => {
    if (e.isPrimary && !e.button) action()
  })
  loop.on(window, 'keydown', e => {
    if (e.code !== 'Space' || e.target instanceof HTMLButtonElement || loop.paused || e.altKey || e.ctrlKey || e.metaKey)
      return
    e.preventDefault()
    if (!e.repeat) action()
  })
  loop.setPaused(false)
  return { setPaused: loop.setPaused, stop: loop.stop, revive: w.revive }
}
