import type { Engine, Host } from '../../shared/Solo'
import { pixelRatio } from '../../shared/quality'
import { sound, vibrate } from '../../shared/feedback'
import { createActs } from '../../shared/acts'
import { circle, drawScraps, moveScraps, paper, slab, tear, type Scrap } from '../../stage/paper'
import { face } from '../../shared/canvas'
import { catalog } from '../catalog'
import { floorsPerAct, land, points, recover, regrow, startWidth, swing, type Floor } from './rules'

const { main, counter } = catalog.kule
const tall = 46
const coats = ['#fffdf6', main, '#2f7d9a', '#fffdf6', '#d9472f', main]
type Falling = Floor & { y: number, vy: number, turn: number, spin: number, fill: string }
const news = ['', 'Rüzgâr çıktı: vinç salınıyor', 'Gece vardiyası: katlar daralıyor', 'Yükseklik arttı, dikkat', 'Fırtına başladı']

export function play(canvas: HTMLCanvasElement, host: Host): Engine {
  const c = canvas.getContext('2d')!
  const acts = createActs(Infinity)
  let tower: Floor[] = [{ x: 0, w: startWidth + 40 }, { x: 0, w: startWidth }]
  let lives = 3, score = 0, streak = 0, best = 0, exact = 0
  let phase = host.random() * 6, camera = 0, wobble = 0, flash = 0
  let drop: { x: number, y: number, vy: number } | null = null
  let falling: Falling[] = [], scraps: Scrap[] = []
  let w = 0, h = 0, ratio = 0, view = 1, frame = 0, last = 0, paused = true, over = false
  let note = ''
  const window4 = slab(1, 1, .18), knot = circle(9)
  const shapes = new Map<number, Path2D>()
  const body = (width: number) => {
    const key = Math.round(width)
    let found = shapes.get(key)
    if (!found) shapes.set(key, found = slab(key, tall, 6))
    return found
  }

  function resize() {
    ratio = pixelRatio()
    w = canvas.clientWidth
    h = canvas.clientHeight
    canvas.width = w * ratio
    canvas.height = h * ratio
    view = Math.min(1.25, w / 470, h / 560)
    c.setTransform(ratio, 0, 0, ratio, 0, 0)
  }
  const width = () => tower[tower.length - 1].w
  const level = () => Math.min(1, acts.level)
  const crane = () => {
    const { reach } = swing(level())
    return tower[tower.length - 1].x + Math.sin(phase) * reach
  }

  function release(event?: Event) {
    if (paused || over || drop || document.hidden) return
    if (event instanceof KeyboardEvent) {
      if (event.code !== 'Space' && event.code !== 'Enter' || event.target instanceof HTMLButtonElement) return
      event.preventDefault()
      if (event.repeat) return
    } else if (event instanceof PointerEvent && event.button) return
    drop = { x: crane(), y: 0, vy: 260 }
  }

  function settle() {
    const base = tower[tower.length - 1]
    const result = land({ x: drop!.x, w: width() }, base, swing(level()).slack)
    const at = drop!.x
    drop = null
    if (result.kind === 'miss') {
      falling.push({ x: at, w: base.w, y: tower.length, vy: 0, turn: 0, spin: at > base.x ? 2.4 : -2.4, fill: coats[tower.length % coats.length] })
      lives--
      streak = 0
      acts.hurt()
      sound('error')
      vibrate('error')
      tower[tower.length - 1] = { x: base.x, w: recover(base.w) }
      if (!lives) {
        over = true
        host.hud({ score, lives, note })
        host.over({ 'Kat sayısı': tower.length - 2, 'Tam oturan': exact, 'En uzun seri': best })
      }
      return
    }
    if (result.kind === 'perfect') {
      streak++
      exact++
      best = Math.max(best, streak)
      flash = 1
      sound('score')
      vibrate('hit')
      scraps.push(...tear(result.floor.x, tower.length * -tall, counter, 10, 260))
    } else {
      streak = 0
      sound('hit')
      wobble = Math.min(1, wobble + Math.abs(result.offset) / 60)
    }
    if (result.cut) falling.push({ ...result.cut, y: tower.length, vy: 0, turn: 0, spin: result.offset > 0 ? 3 : -3, fill: coats[tower.length % coats.length] })
    tower.push({ x: result.floor.x, w: regrow(result.floor.w, streak) })
    score += points(result.kind, streak)
    note = streak > 1 ? 'Seri ×' + streak : ''
    if ((tower.length - 2) % floorsPerAct === 0) {
      acts.next()
      lives = Math.min(3, lives + 1)
      host.act(acts.act, news[(acts.act - 1) % 5] || 'Kule büyüyor')
    }
  }

  function update(dt: number) {
    acts.tick(dt)
    phase += dt * swing(level()).speed
    wobble = Math.max(0, wobble - dt * .5)
    flash = Math.max(0, flash - dt * 2.5)
    if (drop) {
      drop.vy += 2600 * dt
      drop.y += drop.vy * dt
      if (drop.y >= 170) settle()
    }
    camera += ((tower.length - 2) - camera) * Math.min(1, dt * 5)
    falling = falling.filter(f => {
      f.vy += 1500 * dt
      f.y -= f.vy * dt / tall
      f.turn += f.spin * dt
      return f.y > camera - 14
    })
    scraps = moveScraps(scraps, dt)
  }

  function storey(x: number, y: number, width: number, fill: string, turn = 0, lit = 0) {
    paper(c, body(width), x, y, { fill, turn, depth: 1.1 })
    const n = Math.max(1, Math.floor(width / 44)), gap = width / n
    const glass = fill === main ? counter : main
    for (let i = 0; i < n; i++) {
      const at = (i - (n - 1) / 2) * gap
      c.save()
      c.translate(x, y)
      c.rotate(turn)
      c.translate(at, 1)
      c.scale(18, 22)
      c.fillStyle = lit && (i * 7 + Math.round(y)) % 3 ? '#ffe27a' : glass
      c.fill(window4)
      c.restore()
    }
  }

  function draw(time: number) {
    c.clearRect(0, 0, w, h)
    c.save()
    c.translate(w / 2, h - 90 * view)
    c.scale(view, view)
    // The camera follows the top; tall towers lean a little after a rough landing.
    const top = tower.length - 1
    const slide = tower[top].x * .8
    const lift = Math.max(0, camera - 3.2) * tall
    c.translate(-slide, lift)
    const night = acts.act % 5 > 2 || acts.act % 5 === 0 ? 1 : 0
    for (let i = Math.max(0, Math.floor(camera) - 7); i < tower.length; i++) {
      const lean = Math.sin(time * 2.2 + i * .12) * wobble * (i / Math.max(6, tower.length)) * 7
      storey(tower[i].x + lean, -i * tall, tower[i].w, i ? coats[i % coats.length] : '#2a1233', 0, night)
    }
    if (flash) {
      c.strokeStyle = '#fffdf6'
      c.globalAlpha = flash
      c.lineWidth = 5
      c.beginPath()
      c.ellipse(tower[top].x, -top * tall, tower[top].w / 2 + 60 * (1 - flash), 40 * (1.4 - flash), 0, 0, 7)
      c.stroke()
      c.globalAlpha = 1
    }
    for (const f of falling) storey(f.x, -f.y * tall, f.w, f.fill, f.turn)
    const hang = -tower.length * tall - 170
    const x = drop ? drop.x : crane()
    if (!over) {
      const tilt = drop ? 0 : Math.cos(phase) * .07
      c.strokeStyle = '#2a1233'
      c.lineWidth = 4
      c.beginPath()
      const hook = crane()
      c.moveTo(hook * .5 + slide * .5, hang - 400)
      c.lineTo(hook, hang - 62)
      if (!drop) {
        c.moveTo(hook - width() * .4, hang - tall / 2)
        c.lineTo(hook, hang - 62)
        c.lineTo(hook + width() * .4, hang - tall / 2)
      }
      c.stroke()
      paper(c, knot, hook, hang - 62, { fill: counter, depth: .7 })
      storey(x, hang + (drop?.y ?? 0), width(), coats[tower.length % coats.length], tilt)
    }
    drawScraps(c, scraps)
    c.restore()
    if (tower.length === 2 && !drop && acts.time < 6) {
      c.fillStyle = '#2a1233'
      c.textAlign = 'center'
      c.font = face(20, 750)
      c.fillText('Üst üste gelince bırak', w / 2, h - 26)
    }
  }

  function loop(now: number) {
    if (paused || document.hidden) return
    const dt = last ? Math.min((now - last) / 1000, .04) : 0
    last = now
    update(dt)
    if (ratio !== pixelRatio()) resize()
    draw(now / 1000)
    host.hud({ score, lives, note })
    if (!over) frame = requestAnimationFrame(loop)
  }
  function setPaused(value: boolean) {
    if (value === paused) return
    paused = value
    cancelAnimationFrame(frame)
    last = 0
    if (!paused) frame = requestAnimationFrame(loop)
  }

  resize()
  canvas.addEventListener('pointerdown', release)
  addEventListener('keydown', release)
  addEventListener('resize', resize)
  setPaused(false)
  return {
    setPaused,
    revive() {
      over = false
      lives = 1
      acts.hurt()
      tower[tower.length - 1].w = recover(tower[tower.length - 1].w)
    },
    stop() {
      cancelAnimationFrame(frame)
      canvas.removeEventListener('pointerdown', release)
      removeEventListener('keydown', release)
      removeEventListener('resize', resize)
    },
  }
}
