import type { Engine, Host } from '../../shared/Solo'
import { createLoop } from '../../shared/loop'
import { sound, vibrate } from '../../shared/feedback'
import { getSettings } from '../../shared/settings'
import { drawScraps, moveScraps, tear, type Scrap } from '../../stage/paper'
import { createWorld, frameAxis, spikeAngle } from './rules'
import { painter } from './draw'
import { catalog } from '../catalog'
const news = ['', 'Dönüş hızlanıyor', 'Dikenler peşinde', 'Hedef yayı daralıyor']
export function play(canvas: HTMLCanvasElement, host: Host): Engine {
  const world = createWorld(host.random),
    draw = painter(canvas.getContext('2d')!)
  const camera = { ...world.center }
  let scale = 1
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
    if (!loop.paused && !document.hidden) world.launch()
  }
  const loop = createLoop(canvas, {
    resize(w, h) {
      scale = Math.min(w, h) / 520
    },
    frame(c, dt) {
      const act = world.acts.act
      const result = world.step(dt)
      const { acts, center, goal, stats, lives, start, travel, direction } = world
      if (acts.act !== act) host.act(acts.act, news[acts.act - 1] ?? 'Daha hızlı dönüş')
      if (result) {
        const { point, hit } = result
        burst(point.x, point.y, catalog['orbit-pulse'].counter)
        sound(hit === 'miss' ? 'error' : hit === 'perfect' ? 'score' : 'hit')
        vibrate(hit === 'miss' ? 'error' : 'hit')
      }
      const w = canvas.clientWidth,
        h = canvas.clientHeight
      for (const key of ['x', 'y'] as const) {
        const mid = (center[key] + goal[key]) / 2
        camera[key] = frameAxis(
          calm() ? mid : camera[key] + (mid - camera[key]) * Math.min(1, dt * 9),
          center[key],
          goal[key],
          (key === 'x' ? w : h) / scale,
        )
      }
      c.translate(w / 2, h / 2)
      c.scale(scale, scale)
      c.translate(-camera.x, -camera.y)
      draw.ring(center)
      draw.goal(goal)
      if (world.spikes) draw.spike(center, spikeAngle(start, travel, direction))
      draw.orb(world.point, pulse)
      effects(c, dt)
      host.hud({ score: stats.score, lives })
      if (!lives) host.over({ Mükemmel: stats.perfect })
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
  return { setPaused: loop.setPaused, stop: loop.stop, revive: world.revive }
}
