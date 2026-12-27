import type { Host } from '../../shared/Solo'
import { createLoop } from '../../shared/loop'
import { sound, vibrate } from '../../shared/feedback'
import { getSettings } from '../../shared/settings'
import { drawScraps, moveScraps, tear, type Scrap } from '../../stage/paper'
import { createWorld, letter, type Language } from './rules'
import { catalog } from '../catalog'
import { painter } from './render'
const news = ['', 'Orta boy kelimeler', 'Uzun kelimeler', 'En uzun kelimeler', 'Kelimeler sıklaşıyor']
export function play(canvas: HTMLCanvasElement, host: Host, lang: Language) {
  const w = createWorld(host.random, lang),
    draw = painter()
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
  const loop = createLoop(canvas, {
    resize() {
      scraps = []
    },
    frame(c, dt) {
      const act = w.acts.act
      const lost = w.step(dt)
      if (lost) {
        sound('error')
        vibrate('error')
        burst(lost.x * canvas.clientWidth, canvas.clientHeight, catalog['gravity-type'].counter)
      }
      if (w.acts.act !== act) host.act(w.acts.act, news[w.acts.act - 1] ?? 'Düşüş hızlanıyor')
      draw(c, w, pulse)
      effects(c, dt)
      host.hud({
        score: w.score,
        lives: w.lives,
        note: w.slow ? 'Yavaş' : w.combo > 1 && canvas.clientWidth >= 400 ? '×' + w.combo : '',
      })
      if (!w.lives) host.over({ 'En iyi kombo': w.best, 'Kelime/dk': Math.round((w.letters * 12) / w.acts.time) })
    },
  })
  function press(key: string) {
    if (loop.paused || document.hidden || !w.lives || (key !== 'Backspace' && !letter(key, lang))) return
    const result = w.press(key)
    if (result) {
      sound('score')
      vibrate('hit')
      burst(result.x * canvas.clientWidth, result.y * canvas.clientHeight, catalog['gravity-type'].counter)
    } else if (result === false) sound('error')
    else if (key !== 'Backspace') sound('hit')
  }
  loop.on(window, 'keydown', e => {
    if (loop.paused || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'Backspace') e.preventDefault()
    press(e.key)
  })
  const observer = new ResizeObserver(() => {
    if (canvas.clientHeight !== Math.round(canvas.height / Math.min(devicePixelRatio, 2)))
      window.dispatchEvent(new Event('resize'))
  })
  observer.observe(canvas)
  loop.setPaused(false)
  return {
    press,
    setPaused: loop.setPaused,
    stop() {
      observer.disconnect()
      loop.stop()
    },
    revive: w.revive,
  }
}
