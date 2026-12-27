import { createActs } from '../../shared/acts'
import type { Random } from '../../shared/seed'

export type Point = { x: number, y: number }
export type Fruit = Point & { gold: boolean, left: number }
export type Thorn = Point & { warn: number, r: number }
export type Event = Point & { type: 'eat' | 'gold' | 'hurt' | 'act' }
export const girth = 13
const spacing = 4

// Shortest way round on a field whose edges meet.
export const wrapped = (d: number, size: number) => ((d + size / 2) % size + size) % size - size / 2
export function steer(angle: number, to: number, limit: number) {
  const d = Math.atan2(Math.sin(to - angle), Math.cos(to - angle))
  return angle + Math.max(-limit, Math.min(limit, d))
}

export function createWorld(random: Random, width: number, height: number) {
  const acts = createActs()
  const w = {
    acts, width, height, head: { x: width / 2, y: height / 2 }, angle: 0, trail: [] as Point[], length: 90, lives: 3, score: 0, combo: 0, since: 9,
    fruits: [] as Fruit[], thorns: [] as Thorn[], shield: 2, eaten: 0, longest: 90, dead: false, events: [] as Event[],
    get speed() { return 118 + acts.level * 125 },
  }
  let run = 0
  const near = (a: Point, b: Point) => Math.hypot(wrapped(a.x - b.x, w.width), wrapped(a.y - b.y, w.height))
  function spot(clear: number): Point {
    let best = { x: random() * w.width, y: random() * w.height }, most = -1
    for (let i = 0; i < 14; i++) {
      const p = { x: 30 + random() * (w.width - 60), y: 30 + random() * (w.height - 60) }
      const room = Math.min(near(p, w.head), ...w.thorns.map(t => near(p, t) - t.r), ...w.trail.filter((_, i) => i % 6 === 0).map(t => near(p, t) + 40))
      if (room > clear) return p
      if (room > most) { most = room; best = p }
    }
    return best
  }
  function hurt() {
    w.lives--
    acts.hurt()
    w.combo = 0
    w.shield = 2.4
    w.length = Math.max(90, w.length * .55)
    w.events.push({ type: 'hurt', ...w.head })
    if (!w.lives) w.dead = true
  }
  const fruit = (gold: boolean) => w.fruits.push({ ...spot(110), gold, left: gold ? 8 : Infinity })
  fruit(false)
  return Object.assign(w, {
    revive() { w.dead = false; w.lives = 1; w.shield = 3; w.thorns = [] },
    // turn: -1 to 1 from keys; to: a heading in radians from a pointer.
    step(dt: number, turn: number, to: number | null) {
      if (acts.tick(dt)) {
        w.lives = Math.min(3, w.lives + 1)
        for (let i = 0; i < acts.act - 2 && i < 2 && w.thorns.length < 9; i++) w.thorns.push({ ...spot(130), warn: 2.5, r: 17 + random() * 9 })
        w.events.push({ type: 'act', x: 0, y: 0 })
      }
      w.since += dt
      w.shield = Math.max(0, w.shield - dt)
      const limit = 3.7 * dt
      w.angle = turn ? w.angle + turn * limit : to === null ? w.angle : steer(w.angle, to, limit)
      const go = w.speed * dt
      w.head = { x: (w.head.x + Math.cos(w.angle) * go + w.width) % w.width, y: (w.head.y + Math.sin(w.angle) * go + w.height) % w.height }
      run += go
      while (run >= spacing) { run -= spacing; w.trail.unshift({ ...w.head }) }
      w.trail.length = Math.min(w.trail.length, Math.ceil(w.length / spacing))
      for (const t of w.thorns) t.warn = Math.max(0, t.warn - dt)
      w.fruits = w.fruits.filter(f => {
        f.left -= dt
        if (near(f, w.head) < girth + 19) {
          w.eaten++
          w.combo = w.since < 4.5 ? Math.min(w.combo + 1, 8) : 1
          w.since = 0
          w.score += (f.gold ? 40 : 10) * w.combo
          w.length = f.gold ? Math.max(90, w.length * .7) : Math.min(w.length + 30, 2000)
          w.longest = Math.max(w.longest, w.length)
          w.events.push({ type: f.gold ? 'gold' : 'eat', x: f.x, y: f.y })
          return false
        }
        return f.left > 0
      })
      if (!w.fruits.some(f => !f.gold)) {
        fruit(false)
        if (w.eaten % 7 === 6 && !w.fruits.some(f => f.gold)) fruit(true)
      }
      if (w.shield) return
      if (w.thorns.some(t => !t.warn && near(t, w.head) < t.r + girth * .7)) return hurt()
      // The neck is always close; only the body behind it counts.
      for (let i = Math.ceil(girth * 3.4 / spacing); i < w.trail.length; i += 2) if (near(w.trail[i], w.head) < girth * 1.25) return hurt()
    },
  })
}
