import type { Engine, Host } from '../../shared/Solo'
import { createActs } from '../../shared/acts'
import { pixelRatio } from '../../shared/quality'
import { sound, vibrate } from '../../shared/feedback'
import { getSettings } from '../../shared/settings'
import { drawScraps, moveScraps, tear, type Scrap } from '../../stage/paper'
import { aimPoint, arena, clamp, damage, difficulty, dragThreshold, endpoint, hit, initial, offer, pickKind, powers, radius, release, resolveDash, shockwave, tickCooldown, timeScale, type Kind, type Point, type Power } from './rules'
import { colors, draw } from './render'

export type Enemy = Point & { size: number, warning: number, kind: Kind, shell: boolean, small?: boolean, target: Point | null }
export type Gem = Point & { power: Power }
type Dash = { from: Point, to: Point, elapsed: number, kills: number }
const duration = 0.085
const news = ['', 'Koşucular düz çizgide saldırır', 'Kalkanlılar iki vuruş ister', 'Bölünenler ikiye ayrılır', 'Hepsi birden']

export function play(canvas: HTMLCanvasElement, host: Host): Engine {
  const ctx = canvas.getContext('2d')!
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const touch = matchMedia('(pointer: coarse)')
  const acts = createActs()
  const { random } = host
  let view = arena(canvas.clientWidth, canvas.clientHeight, touch.matches)
  let { width, height } = view
  let player = { x: width / 2, y: height / 2 }
  let aim = { x: player.x + 1, y: player.y }
  let stats = initial
  let dash: Dash | null = null
  let enemies: Enemy[] = [{
    x: player.x + Math.min(185, width * 0.35), y: player.y,
    size: 15, warning: 0, kind: 'drone', shell: false, target: null,
  }]
  let gems: Gem[] = []
  const taken: Record<Power, number> = { range: 0, wing: 0, blast: 0, calm: 0, life: 0 }
  let scraps: Scrap[] = []
  let kills = 0
  let time = 0
  let spawnIn = 3.5
  let shield = 0
  let freeze = 0
  let shake = 0
  let frame = 0
  let ratio = 0
  let paused = true
  let last = 0
  // One finger at a time: hold, drag to aim, lift to dash.
  let press: { id: number, x: number, y: number, dx: number, dy: number, held: number, aimed: boolean } | null = null
  const range = () => 280 + taken.range * 55
  const reach = () => radius + 4 + taken.wing * 7

  function rescale() {
    ratio = pixelRatio()
    canvas.width = canvas.clientWidth * ratio
    canvas.height = canvas.clientHeight * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  }

  function resize() {
    view = arena(canvas.clientWidth, canvas.clientHeight, touch.matches)
    width = view.width
    height = view.height
    rescale()
    function constrain(p: Point) {
      p.x = clamp(p.x, radius, width - radius)
      p.y = clamp(p.y, radius, height - radius)
    }
    constrain(player)
    for (const enemy of enemies) {
      constrain(enemy)
      if (enemy.target) constrain(enemy.target)
    }
    if (dash) {
      constrain(dash.from)
      constrain(dash.to)
    }
  }

  function pointAt(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    aim = aimPoint(event.clientX - rect.left, event.clientY - rect.top, view)
  }

  function move(event: PointerEvent) {
    if (paused) return
    if (press?.id === event.pointerId) {
      press.dx = event.clientX - press.x
      press.dy = event.clientY - press.y
      if (Math.hypot(press.dx, press.dy) >= dragThreshold) press.aimed = true
    } else if (event.isPrimary && event.pointerType === 'mouse') pointAt(event)
  }

  // The direction follows the drag, not the finger, so the thumb never hides the target.
  function follow() {
    if (press?.aimed && Math.hypot(press.dx, press.dy) >= dragThreshold)
      aim = { x: player.x + press.dx * 10, y: player.y + press.dy * 10 }
  }

  function lift(event: PointerEvent) {
    if (press?.id !== event.pointerId) return
    move(event)
    const action = release(press.dx, press.dy, press.aimed)
    if (action === 'tap') pointAt(event)
    else follow()
    press = null
    if (action !== 'cancel') launch()
  }

  function drop(event?: PointerEvent) {
    if (!event || press?.id === event.pointerId) press = null
  }

  function launch() {
    if (paused || document.hidden || dash || stats.cooldown || !stats.lives) return
    const to = endpoint(player, aim, width, height, range())
    if (Math.hypot(to.x - player.x, to.y - player.y) < 1) return
    dash = { from: player, to, elapsed: 0, kills: 0 }
  }

  function click(event: PointerEvent) {
    if (paused) return
    if (event.pointerType === 'mouse') {
      if (event.button !== 0) return
      pointAt(event)
      launch()
    } else if (!press && event.isPrimary) {
      canvas.setPointerCapture(event.pointerId)
      press = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0, held: 0, aimed: false }
    }
  }

  function key(event: KeyboardEvent) {
    if (!paused && !(event.target instanceof HTMLButtonElement) && event.code === 'Space') {
      event.preventDefault()
      if (!event.repeat) launch()
    }
  }

  function spawn(kind: Kind) {
    const side = Math.floor(random() * 4)
    const x = side < 2 ? (side ? width - 20 : 20) : 20 + random() * (width - 40)
    const y = side >= 2 ? (side === 2 ? height - 20 : 20) : 20 + random() * (height - 40)
    enemies.push({ x, y, size: kind === 'splitter' ? 21 : 15, warning: 0.85, kind, shell: kind === 'armoured', target: null })
  }

  function burst(p: Point, fill: string) {
    if (motion.matches || getSettings().reducedMotion) return
    shake = 0.12
    scraps.push(...tear(p.x, p.y, fill))
  }

  // Returns true when the enemy is gone; a shell only cracks.
  function strike(enemy: Enemy) {
    sound('hit')
    vibrate('hit')
    freeze = 0.045
    if (enemy.shell) {
      enemy.shell = false
      enemy.warning = 0.5
      burst(enemy, '#fffdf6')
      return false
    }
    burst(enemy, colors[enemy.kind])
    kills++
    if (enemy.kind === 'splitter' && !enemy.small) for (const side of [-1, 1]) born.push({
      x: clamp(enemy.x + side * 34, 20, width - 20), y: enemy.y, size: 11, warning: 0.7, kind: 'splitter', small: true, shell: false, target: null,
    })
    return true
  }
  let born: Enemy[] = []
  let shocked: Point | null = null

  function curtain() {
    host.act(acts.act, news[acts.act - 1] ?? 'Daha hızlı')
    // A new act opens on an empty stage with a gift to choose.
    enemies.forEach(e => burst(e, colors[e.kind]))
    enemies = []
    spawnIn = 5
    stats = { ...stats, lives: Math.min(4, stats.lives + 1) }
    const [a, b] = offer(random, taken, stats.lives)
    const gap = Math.min(130, width * 0.24)
    gems = [{ x: width / 2 - gap, y: height * 0.4, power: a }, { x: width / 2 + gap, y: height * 0.4, power: b }]
  }

  function take(gem: Gem) {
    taken[gem.power]++
    if (gem.power === 'life') stats = { ...stats, lives: Math.min(4, stats.lives + 1) }
    gems = []
    spawnIn = Math.min(spawnIn, 1.2)
    burst(gem, colors.gem)
    sound('score')
  }

  function update(dt: number) {
    time += dt
    if (freeze > 0) {
      freeze -= dt
      return
    }
    if (acts.tick(dt)) curtain()
    shield = Math.max(0, shield - dt)
    shake = Math.max(0, shake - dt)
    stats = { ...stats, cooldown: tickCooldown(stats.cooldown, dt) }
    const level = difficulty(acts.level, acts.act, stats.chain)
    const step = dt * (1 - taken.calm * 0.09)
    if (!enemies.length && !gems.length) spawnIn = Math.min(spawnIn, 0.45)
    spawnIn -= step
    if (spawnIn <= 0) {
      if (enemies.length < level.crowd) spawn(pickKind(random(), level))
      spawnIn = level.interval
    }
    scraps = moveScraps(scraps, dt, 0)

    const blasts: Point[] = []
    const previous = player
    if (dash) {
      dash.elapsed += step
      const t = Math.min(1, dash.elapsed / duration)
      player = {
        x: dash.from.x + (dash.to.x - dash.from.x) * t,
        y: dash.from.y + (dash.to.y - dash.from.y) * t,
      }
    }

    const gem = dash && gems.find(g => hit(previous, player, g, 24, reach()))
    if (gem) take(gem)

    enemies = enemies.filter(enemy => {
      if (enemy.warning > 0) {
        enemy.warning -= step
        if (enemy.warning <= 0 && enemy.kind === 'runner') enemy.target = { ...player }
        return true
      }
      const target = enemy.target ?? player
      const dx = target.x - enemy.x
      const dy = target.y - enemy.y
      const distance = Math.hypot(dx, dy)
      const travel = step * (enemy.kind === 'runner' ? 300 + 240 * acts.level : enemy.small ? level.speed * 1.25 : level.speed)
      const fraction = Math.min(1, travel / (distance || 1))
      const before = { x: enemy.x, y: enemy.y }
      enemy.x += dx * fraction
      enemy.y += dy * fraction
      // Sweep in the enemy's frame so fast runners cannot cross between frames.
      const relativeEnd = { x: player.x - dx * fraction, y: player.y - dy * fraction }
      if (dash && hit(previous, relativeEnd, before, enemy.size, reach())) {
        dash.kills++
        if (!strike(enemy)) return true
        blasts.push({ x: enemy.x, y: enemy.y })
        return false
      }
      if (!dash && !shield && hit(before, enemy, player, enemy.size)) {
        stats = damage(stats)
        acts.hurt()
        sound('error')
        vibrate('error')
        shield = 2.2
        shocked = { ...player }
        burst(enemy, colors[enemy.kind])
        return false
      }
      if (enemy.kind === 'runner' && distance <= travel) enemy.warning = 1.25 - 0.5 * acts.level
      return true
    })
    if (taken.blast && blasts.length) {
      const near = 48 + taken.blast * 26
      enemies = enemies.filter(e => {
        if (!blasts.some(b => Math.hypot(b.x - e.x, b.y - e.y) < near)) return true
        if (dash) dash.kills++
        return !strike(e)
      })
    }
    if (shocked) {
      const at = shocked
      enemies = enemies.filter(e => {
        if (Math.hypot(e.x - at.x, e.y - at.y) > shockwave) return true
        burst(e, colors[e.kind])
        return false
      })
      shocked = null
    }
    enemies.push(...born)
    born = []
    if (dash && dash.elapsed >= duration) {
      if (dash.kills) sound('score')
      stats = resolveDash(stats, dash.kills)
      dash = null
    }
  }

  function loop(now: number) {
    if (paused || document.hidden) return
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0
    last = now
    if (press) press.held += dt
    update(dt * (press ? timeScale(press.held, !stats.cooldown && !dash) : 1))
    follow()
    if (ratio !== pixelRatio()) rescale()
    draw(ctx, {
      ...view, player, end: endpoint(player, aim, width, height, range()), trail: dash?.from,
      stats, time, enemies, gems, scraps, wing: 1 + taken.wing * 0.22, shield, shake: motion.matches ? 0 : shake, aiming: !!press?.aimed,
    })
    host.hud({ score: stats.score, lives: stats.lives, note: stats.chain > 1 ? 'Zincir ×' + stats.chain : '' })
    if (!stats.lives) host.over({ 'En uzun zincir': '×' + stats.best, 'Düşman': kills })
    else frame = requestAnimationFrame(loop)
  }

  function setPaused(value: boolean) {
    if (value === paused) return
    paused = value
    cancelAnimationFrame(frame)
    last = 0
    drop()
    if (!paused) frame = requestAnimationFrame(loop)
  }

  resize()
  setPaused(false)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerdown', click)
  canvas.addEventListener('pointerup', lift)
  canvas.addEventListener('pointercancel', drop)
  window.addEventListener('keydown', key)
  window.addEventListener('resize', resize)
  function stop() {
    cancelAnimationFrame(frame)
    canvas.removeEventListener('pointermove', move)
    canvas.removeEventListener('pointerdown', click)
    canvas.removeEventListener('pointerup', lift)
    canvas.removeEventListener('pointercancel', drop)
    window.removeEventListener('keydown', key)
    window.removeEventListener('resize', resize)
  }
  return {
    setPaused, stop,
    revive() {
      stats = { ...stats, lives: 1, cooldown: 0 }
      enemies.forEach(e => burst(e, colors[e.kind]))
      enemies = []
      spawnIn = 1.5
      shield = 2.5
      acts.hurt()
    },
  }
}
