import { catalog } from '../catalog'
import { sound, vibrate } from '../../shared/feedback'
import { getSettings } from '../../shared/settings'
import { collect, coreRadius, drag, distance, goal, hz, initial, move, radius, replay, spawn, type Point } from './rules'
import { draw, type Spark } from './render'

export type Result = { round: number, score: number, cores: number }
const directions: Record<string, number[]> = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
}

export function play(canvas: HTMLCanvasElement, finish: (result: Result) => void) {
  const ctx = canvas.getContext('2d')!
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const reducedMotion = () => motion.matches || getSettings().reducedMotion
  let paused = false
  const keys = new Set<string>()
  const mobile = matchMedia('(pointer: coarse)')
  let finger: (Point & { id: number }) | null = null
  let aim: Point | null = null
  let player = { x: 0.5, y: 0.5 }
  let path = [player]
  let state = initial
  let field = { width: 0, height: 0 }
  let scale = 1
  let sparks: Spark[] = []
  let shake = 0
  let dead = false
  let ticks = 0

  function resize() {
    if (finger) endDrag()
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    const ratio = Math.min(devicePixelRatio, 2)
    canvas.width = w * ratio
    canvas.height = h * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    scale = Math.max(0.01, Math.min(1, w / 408, (h - 60) / 408))
    field = { width: w / scale - 48, height: (h - 60) / scale - 48 }
    for (const g of state.ghosts) {
      if (distance(g.path[g.index], player, field) <= 2 * radius) g.safe = true
    }
  }

  function nextCore() {
    return spawn(player, state.ghosts, field, Array.from({ length: 16 }, () => ({
      x: 0.04 + Math.random() * 0.92, y: 0.04 + Math.random() * 0.92,
    })))
  }

  resize()
  let core = nextCore()

  function point(event: PointerEvent) {
    if (paused || !event.isPrimary || document.hidden) return
    if (event.pointerType === 'touch') {
      const current = { id: event.pointerId, x: event.clientX, y: event.clientY }
      if (event.type === 'pointerdown') {
        canvas.setPointerCapture(event.pointerId)
        aim = player
      } else {
        if (finger?.id !== event.pointerId) return
        const delta = { x: current.x - finger.x, y: current.y - finger.y }
        aim = drag(aim ?? player, delta, field, scale)
      }
      finger = current
      return
    }
    if (finger) return
    const rect = canvas.getBoundingClientRect()
    aim = {
      x: ((event.clientX - rect.left) / scale - 24) / field.width,
      y: ((event.clientY - rect.top - 60) / scale - 24) / field.height,
    }
  }

  function endDrag(event?: PointerEvent) {
    if (event && event.pointerId !== finger?.id) return
    finger = null
    aim = null
  }

  function key(event: KeyboardEvent) {
    if (paused || document.hidden || event.repeat) return
    if (!Object.hasOwn(directions, event.code)) return
    event.preventDefault()
    if (event.type === 'keydown') {
      keys.add(event.code)
      aim = null
    } else keys.delete(event.code)
  }

  function clearInput() {
    keys.clear()
    endDrag()
  }

  function burst(at: Point, color: string) {
    if (reducedMotion()) return
    shake = dead ? 8 : 3
    for (let i = 0; i < 18; i++) {
      const a = i * Math.PI / 9
      const speed = 1 + Math.random() * 4
      sparks.push({ ...at, dx: Math.cos(a) * speed, dy: Math.sin(a) * speed, life: 18, color })
    }
  }

  function step() {
    shake = Math.max(0, shake - 0.6)
    sparks = sparks.filter(s => {
      s.x += s.dx / field.width
      s.y += s.dy / field.height
      return --s.life > 0
    })
    if (dead) return
    ticks++
    if (keys.size) {
      const target = { ...player }
      for (const code of keys) {
        const [x, y] = directions[code]
        target.x += x * 100 / field.width
        target.y += y * 100 / field.height
      }
      player = move(player, target, field)
    } else if (aim) player = move(player, aim, field)
    path.push(player)
    state = { ...state, ghosts: state.ghosts.map(g => {
      const next = replay(g, player, field, path.length - 1)
      if (next.hit) dead = true
      return next.ghost
    }) }
    if (dead) {
      sound('error')
      vibrate('error')
      burst(player, catalog.yanki.counter)
    } else if (distance(player, core, field) <= radius + coreRadius) {
      burst(core, catalog.yanki.main)
      state = collect(state, path)
      sound(state.collected ? 'hit' : 'score')
      vibrate('hit')
      if (!state.collected) path = [player]
      core = nextCore()
    }
  }

  let frame = 0
  let last = 0
  let pending = 0
  function loop(now: number) {
    if (paused || document.hidden) return
    if (last) pending += Math.min(100, now - last) * hz / 1000
    last = now
    while (pending >= 1) {
      step()
      pending--
    }
    draw(ctx, field, scale, state, path, core, ticks, sparks, shake, dead, mobile.matches, reducedMotion())
    if (dead && !sparks.length) {
      return finish({ round: state.round, score: state.score, cores: (state.round - 1) * goal + state.collected })
    }
    frame = requestAnimationFrame(loop)
  }

  function setPaused(value: boolean) {
    paused = value
    cancelAnimationFrame(frame)
    clearInput()
    last = 0
    if (!paused) frame = requestAnimationFrame(loop)
  }

  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  canvas.addEventListener('pointerdown', point, options)
  canvas.addEventListener('pointermove', point, options)
  canvas.addEventListener('pointerup', endDrag, options)
  canvas.addEventListener('pointercancel', endDrag, options)
  window.addEventListener('keydown', key, options)
  window.addEventListener('keyup', key, options)
  window.addEventListener('blur', clearInput, options)
  window.addEventListener('resize', resize, options)
  setPaused(false)

  function stop() {
    cancelAnimationFrame(frame)
    listeners.abort()
  }
  return { setPaused, stop }
}
