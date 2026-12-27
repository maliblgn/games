import type { Engine, Host } from '../../shared/Solo'
import { sound, vibrate } from '../../shared/feedback'
import { isTouch } from '../../shared/device'
import { createLoop } from '../../shared/loop'
import { getSettings } from '../../shared/settings'
import { circle, drawScraps, moveScraps, paper, slab, tear, type Scrap } from '../../stage/paper'
import { face } from '../../shared/canvas'
import { brick, createWorld, field, setTall, type Power } from './world'

const coats = ['#ffe0b8', '#1d2b4f', '#fffdf6', '#f0a32f', '#2f7d9a', '#ffe0b8', '#1d2b4f']
const block = slab(brick.w, brick.h, 5), ball = circle(field.r), tray = circle(18)
const crack = new Path2D('M-8-13L-2-4L-9 2L1 13M12-13L8-3L14 4')
const icons: Record<Power, Path2D> = {
  wide: new Path2D('M-12 0L-6-6V-2H6V-6L12 0L6 6V2H-6V6Z'),
  multi: new Path2D('M-7 5a4 4 0 1 0 .1 0M7 5a4 4 0 1 0 .1 0M0-9a4 4 0 1 0 .1 0'),
  slow: new Path2D('M-8-10H8L2 0L8 10H-8L-2 0Z'),
  pierce: new Path2D('M0-12L8 0H3V11H-3V0H-8Z'),
}
const names: Record<Power, string> = { wide: 'Geniş raket', multi: 'Üç top', slow: 'Yavaş top', pierce: 'Delici top' }
const news = ['', 'Sert tuğlalar geldi', 'Top hızlandı', 'Duvarlar sıklaştı', 'Yeni desenler']

export function play(canvas: HTMLCanvasElement, host: Host): Engine {
  const world = createWorld(host.random)
  let view = 1, left = 0, top = 0, to = field.w / 2, key = 0, scraps: Scrap[] = [], squash = 0, shake = 0, note = '', noteFor = 0, ended = false
  const trays = new Map<number, Path2D>()

  function frame(c: CanvasRenderingContext2D, dt: number, now: number) {
    if (key) to = Math.max(0, Math.min(field.w, world.paddle + key * dt * 640))
    if (!world.dead) world.step(dt, to)
    squash = Math.max(0, squash - dt * 6)
    shake = Math.max(0, shake - dt * 5)
    noteFor -= dt
    const calm = getSettings().reducedMotion
    for (const e of world.events.splice(0)) {
      if (e.type === 'brick') { sound('hit'); if (!calm) scraps.push(...tear(e.x, e.y, coats[e.row! % coats.length], 6, 190)) }
      if (e.type === 'crack') sound('hit')
      if (e.type === 'paddle') { squash = 1; vibrate('hit') }
      if (e.type === 'power' || e.type === 'stage') sound('score')
      if (e.type === 'stage') { note = world.stage + 1 + '. duvar'; noteFor = 2 }
      if (e.type === 'lost') { sound('error'); vibrate('error'); if (!calm) shake = 1 }
      if (e.type === 'act') host.act(world.acts.act, news[world.acts.act - 1] ?? 'Yeni duvarlar')
    }
    scraps = moveScraps(scraps, dt)
    c.translate(left + (shake ? Math.sin(now * 70) * shake * 6 : 0), top)
    c.scale(view, view)
    c.fillStyle = '#00000014'
    c.fillRect(0, 0, field.w, field.h)
    for (const b of world.bricks) {
      paper(c, block, b.x, b.y, { fill: coats[b.row % coats.length], depth: .9 })
      if (b.kind === 2) {
        c.save()
        c.translate(b.x, b.y)
        c.strokeStyle = b.row % coats.length === 1 || b.row % coats.length === 6 ? '#ffe0b8' : '#1d2b4f'
        c.lineWidth = 3
        if (b.hits === 2) c.strokeRect(-brick.w / 2 + 5, -brick.h / 2 + 5, brick.w - 10, brick.h - 10)
        else c.stroke(crack)
        c.restore()
      }
      if (b.kind === 3) paper(c, icons.pierce, b.x, b.y, { fill: '#c0432e', sx: .8, depth: .3 })
    }
    for (const d of world.drops) {
      paper(c, tray, d.x, d.y, { fill: '#fffdf6', depth: 1.4 })
      c.save()
      c.translate(d.x, d.y)
      c.fillStyle = '#c0432e'
      c.fill(icons[d.power])
      c.fillStyle = '#fffdf6'
      c.font = face(15, 750)
      c.textAlign = 'center'
      c.fillText(names[d.power], 0, 36)
      c.restore()
    }
    const wide = world.reach * 2
    let shape = trays.get(wide)
    if (!shape) trays.set(wide, shape = slab(wide, 20, 10))
    paper(c, shape, world.paddle, field.paddle + squash * 3, { fill: '#ffe0b8', sy: 1 - squash * .2, depth: 1.5 })
    for (const b of world.balls) paper(c, ball, b.x, b.y, { fill: world.pierce > 0 ? '#ffd23e' : '#fffdf6', depth: 1.8 })
    drawScraps(c, scraps)
    if (world.balls[0]?.stuck && !ended) {
      c.fillStyle = '#fffdf6'
      c.font = face(22, 750)
      c.textAlign = 'center'
      c.fillText(isTouch() ? 'Dokun, top çıksın' : 'Tıkla, top çıksın', field.w / 2, field.h * .7)
    }
    host.hud({ score: world.score, lives: world.lives, note: noteFor > 0 ? note : world.combo > 3 ? 'Seri ×' + world.combo : '' })
    if (world.dead && !ended) {
      ended = true
      host.over({ 'Yıkılan duvar': world.stage, 'En uzun seri': world.best })
    }
  }
  const loop = createLoop(canvas, {
    resize(w, h) {
      setTall(h / w * field.w)
      view = Math.min(w / field.w, h / field.h)
      left = (w - field.w * view) / 2
      top = h - field.h * view
    },
    frame,
  })
  // A second finger may launch the ball but must not pull the paddle to its own side.
  const aim = (e: PointerEvent) => { if (e.isPrimary) to = (e.clientX - canvas.getBoundingClientRect().left - left) / view }
  loop.on(window, 'pointermove', aim)
  loop.on(canvas, 'pointerdown', e => {
    if (e.pointerType === 'mouse') aim(e)
    if (!loop.paused) world.launch()
  })
  loop.on(window, 'keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); key = e.key === 'ArrowLeft' ? -1 : 1 }
    if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); if (!loop.paused) world.launch() }
  })
  loop.on(window, 'keyup', e => { if (e.key.startsWith('Arrow')) key = 0 })
  loop.setPaused(false)
  return { setPaused: loop.setPaused, stop: loop.stop, revive() { ended = false; world.revive() } }
}
