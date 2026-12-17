import { sound, vibrate } from '../../shared/feedback'
import { getSettings } from '../../shared/settings'
import Matter from 'matter-js'
import { chooseWord, difficulty, letter, placeCapsule, points, risk, typeKey, type Language, type Lock, type Placement } from './rules'
import { words } from './words'

const { Engine, Composite, Bodies, Body } = Matter
const STEP = 1000 / 60
const COLLISIONS = true
type Capsule = { word: string; body: Matter.Body; node: HTMLDivElement; width: number }

export const initial = { lives: 3, score: 0, combo: 0, best: 0, wpm: 0 }
export type Stats = typeof initial

// Resolve contacts sideways only, preserving each flight's vertical velocity.
function separate(items: Capsule[], width: number, size: number) {
  for (const [i, a] of items.entries()) {
    for (const b of items.slice(i + 1)) {
      const [left, right] = a.body.position.x < b.body.position.x ? [a, b] : [b, a]
      const l = left.body.position
      const r = right.body.position
      if (Math.abs(l.y - r.y) > size + 12) continue
      const gap = (left.width + right.width) / 2 + 8
      const overlap = gap - (r.x - l.x)
      if (overlap <= 0) continue
      const push = Math.min(6, overlap / 2)
      Body.translate(left.body, { x: -Math.min(push, l.x - left.width / 2), y: 0 })
      Body.translate(right.body, { x: Math.min(push, width - right.width / 2 - r.x), y: 0 })
      Body.setVelocity(left.body, { x: -Math.abs(left.body.velocity.x), y: left.body.velocity.y })
      Body.setVelocity(right.body, { x: Math.abs(right.body.velocity.x), y: right.body.velocity.y })
    }
  }
}

export function play(field: HTMLElement, lang: Language,
  update: (stats: Stats) => void) {
  const touch = window.matchMedia('(pointer: coarse)').matches
  const reduced = getSettings().reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches
  let paused = false
  const size = touch ? 32 : 46
  const engine = Engine.create()
  const stats = { ...initial }
  let items: Capsule[] = []
  let lock: Lock = null
  let elapsed = 0, next = 0, letters = 0
  let width = field.clientWidth, height = field.clientHeight

  function highlight() {
    for (const item of items) {
      const selected = lock?.word === item.word
      item.node.classList.toggle('locked', selected)
      item.node.classList.toggle('dim', !!lock && !selected)
      const count = selected ? lock!.typed : 0
      const prefix = document.createElement('b')
      prefix.textContent = item.word.slice(0, count)
      item.node.replaceChildren(prefix, item.word.slice(count))
    }
  }

  function launch() {
    const { tier, interval } = difficulty(stats.score)
    const word = chooseWord(words[lang][tier], items.map(i => i.word), Math.random())
    if (!word) return
    const node = document.createElement('div')
    node.className = 'capsule'
    node.textContent = word
    field.append(node)
    const w = node.offsetWidth
    const x = w / 2 + Math.random() * (width - w)
    const body = Bodies.rectangle(x, height + size / 2, w, size, {
      frictionAir: 0, isSensor: true, collisionFilter: { mask: 0 },
    })
    // Matter uses pixels per base step. Choose an apex and solve v² = 2gh.
    const rise = (height - (touch ? size : 12)) * (0.72 + Math.random() * 0.27)
    const gravity = engine.gravity.scale * STEP ** 2
    Body.setVelocity(body, {
      x: (Math.random() < 0.5 ? -1 : 1) * (1 + Math.random() * 2.6),
      y: -Math.sqrt(2 * gravity * rise),
    })
    Composite.add(engine.world, body)
    items.push({ body, node, word, width: w })
    highlight()
    next = elapsed + interval
  }

  function remove(item: Capsule) {
    Composite.remove(engine.world, item.body)
    items = items.filter(i => i !== item)
    item.node.remove()
    if (lock?.word === item.word) lock = null
  }

  function keydown(event: KeyboardEvent) {
    if (paused || event.key === 'Escape' || event.ctrlKey || event.metaKey || event.altKey || event.repeat || document.hidden || !stats.lives) return
    // Reserve P for pause unless it types the next letter of a live word.
    if (event.key.toLowerCase() === 'p') {
      if (lock ? lock.word[lock.typed] !== 'p' : !items.some(item => item.word.startsWith('p'))) return
      event.stopPropagation()
    }
    if (event.key === 'Backspace') event.preventDefault()
    press(event.key)
  }

  function press(key: string) {
    if (paused || document.hidden || !stats.lives) return
    if (key !== 'Backspace' && !letter(key, lang)) return
    const result = typeKey(items.map(i => i.word), lock, key, lang)
    lock = result.lock
    if (result.mistake) {
      sound('error')
      stats.combo = 0
      const target = items.find(i => i.word === lock?.word)
      target?.node.animate({ translate: reduced || touch ? ['0'] : ['0', '-7px', '7px', '-4px', '0'], color: ['#ff4b91', '#fff'] }, 190)
    }
    if (result.lock && !result.mistake) sound('hit')
    if (result.popped) {
      const item = items.find(i => i.word === result.popped)!
      const { x, y } = item.body.position
      const factor = risk(y, height)
      const earned = points(item.word, stats.combo, factor)
      sound('score')
      vibrate('hit')
      stats.score += earned
      stats.best = Math.max(stats.best, ++stats.combo)
      letters += item.word.length
      const burst = document.createElement('div')
      burst.className = 'burst'
      burst.style.left = Math.max(62, Math.min(width - 62, x)) + 'px'
      burst.style.top = Math.max(60, Math.min(height - 28, y)) + 'px'
      burst.textContent = '+' + earned + ' ×' + factor.toFixed(1)
      field.append(burst)
      burst.addEventListener('animationend', e => {
        if (!e.pseudoElement) burst.remove()
      })
      remove(item)
    }
    highlight()
    update({ ...stats })
  }

  function step() {
    elapsed += STEP
    // Roughly two seconds to the apex, independent of viewport height.
    engine.gravity.scale = 2 * height / 2000 ** 2
    if (elapsed >= next) launch()
    Engine.update(engine, STEP)
    for (const item of items) {
      const { body, width: w } = item
      const { x, y } = body.position
      if (x < w / 2 || x > width - w / 2) {
        Body.setPosition(body, { x: Math.max(w / 2, Math.min(width - w / 2, x)), y })
        Body.setVelocity(body, { x: -body.velocity.x, y: body.velocity.y })
      }
      if (body.velocity.y > 0 && y > height + size / 2) {
        remove(item)
        highlight()
        stats.combo = 0
        stats.lives--
        vibrate('error')
        if (stats.lives) sound('error')
        stats.wpm = Math.round(letters / 5 * 60000 / elapsed)
        update({ ...stats })
        if (!stats.lives) return
      }
    }
    if (COLLISIONS) separate(items, width, size)
  }

  let frame = 0, last = 0, lag = 0
  function draw(time: number) {
    if (last) lag += Math.min(time - last, 80)
    last = time
    while (lag >= STEP && stats.lives) {
      step()
      lag -= STEP
    }
    const placed: Placement[] = []
    for (const { node, body, width: w } of items) {
      const { x, y } = body.position
      let left = x - w / 2, top = y - size / 2
      if (touch) {
        const position = placeCapsule({
          x: Math.max(0, Math.min(left, width - w)),
          y: Math.max(0, Math.min(top, height - size)), width: w,
        }, placed, width, height, size)
        placed.push(position)
        left = position.x
        top = position.y
      }
      node.style.transform = `translate3d(${left}px,${top}px,0)`
    }
    if (stats.lives) frame = requestAnimationFrame(draw)
  }

  function setPaused(value: boolean) {
    if (paused === value) return
    paused = value
    cancelAnimationFrame(frame)
    last = 0
    for (const animation of field.getAnimations({ subtree: true })) {
      if (animation.playState === 'finished') continue
      if (paused) animation.pause()
      else animation.play()
    }
    if (!paused) {
      resize()
      frame = requestAnimationFrame(draw)
    }
  }

  function resize() {
    const h = field.clientHeight, w = field.clientWidth
    if (paused || !h || !w) return
    for (const { body } of items) {
      Body.setPosition(body, { x: body.position.x * w / width, y: body.position.y * h / height })
      Body.setVelocity(body, { x: body.velocity.x, y: body.velocity.y * h / height })
    }
    height = h
    width = w
  }

  const observer = new ResizeObserver(resize)
  observer.observe(field)
  window.addEventListener('keydown', keydown, true)
  frame = requestAnimationFrame(draw)
  return {
    press,
    setPaused,
    stop() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('keydown', keydown, true)
      field.replaceChildren()
      Engine.clear(engine)
    },
  }
}
