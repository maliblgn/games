import { pixelRatio } from './quality'

type Handlers = {
  resize: (w: number, h: number) => void
  frame: (c: CanvasRenderingContext2D, dt: number, now: number) => void
  // True when the last picture still holds, so this frame need not be drawn.
  idle?: () => boolean
}

// The part every canvas game repeats: sizing, the clock, pausing and removing listeners.
export function createLoop(canvas: HTMLCanvasElement, { resize, frame, idle }: Handlers) {
  const c = canvas.getContext('2d')!
  const cleanup: (() => void)[] = []
  let request = 0, last = 0, paused = true
  let w = 0, h = 0, ratio = 0, blank = true
  function scale() {
    blank = true
    ratio = pixelRatio()
    canvas.width = w * ratio
    canvas.height = h * ratio
    c.setTransform(ratio, 0, 0, ratio, 0, 0)
  }
  function fit() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    scale()
    resize(w, h)
  }
  function tick(now: number) {
    if (paused || document.hidden) return
    const dt = last ? Math.min((now - last) / 1000, .05) : 0
    last = now
    // Asked for first: the game may end inside this frame and pause the loop.
    request = requestAnimationFrame(tick)
    // Quality changes the pixels only; the game must not see it as a new size.
    if (ratio !== pixelRatio()) scale()
    if (!blank && idle?.()) return
    blank = false
    c.clearRect(0, 0, w, h)
    c.save()
    frame(c, dt, now / 1000)
    c.restore()
  }
  function on<K extends keyof WindowEventMap>(target: EventTarget, type: K, handler: (event: WindowEventMap[K]) => void) {
    target.addEventListener(type, handler as EventListener)
    cleanup.push(() => target.removeEventListener(type, handler as EventListener))
  }
  on(window, 'resize', fit)
  fit()
  return {
    on,
    get paused() { return paused },
    setPaused(value: boolean) {
      if (value === paused) return
      paused = value
      cancelAnimationFrame(request)
      last = 0
      if (!paused) request = requestAnimationFrame(tick)
    },
    stop() {
      paused = true
      cancelAnimationFrame(request)
      cleanup.forEach(remove => remove())
    },
  }
}

// Held direction from keys or from a finger on the left or right half.
export function heldSides(loop: ReturnType<typeof createLoop>, canvas: HTMLCanvasElement) {
  const keys = new Set<number>()
  const fingers = new Map<number, number>()
  const side = (key: string) => key === 'ArrowLeft' || key.toLowerCase() === 'a' ? -1 : key === 'ArrowRight' || key.toLowerCase() === 'd' ? 1 : 0
  loop.on(window, 'keydown', e => {
    const s = side(e.key)
    if (!s || e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    keys.add(s)
  })
  loop.on(window, 'keyup', e => keys.delete(side(e.key)))
  loop.on(window, 'blur', () => { keys.clear(); fingers.clear() })
  const press = (e: PointerEvent) => fingers.set(e.pointerId, e.clientX < canvas.getBoundingClientRect().left + canvas.clientWidth / 2 ? -1 : 1)
  loop.on(canvas, 'pointerdown', e => { canvas.setPointerCapture(e.pointerId); press(e) })
  loop.on(canvas, 'pointermove', e => { if (fingers.has(e.pointerId)) press(e) })
  loop.on(canvas, 'pointerup', e => fingers.delete(e.pointerId))
  loop.on(canvas, 'pointercancel', e => fingers.delete(e.pointerId))
  return () => {
    if (keys.size) return keys.size === 2 ? 0 : [...keys][0]
    return [...fingers.values()].at(-1) ?? 0
  }
}
