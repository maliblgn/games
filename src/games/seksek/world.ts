import { createActs } from '../../shared/acts'
import type { Random } from '../../shared/seed'

export const width = 400
export const gravity = 1500
export const jump = 780
export const run = 330
// Jump height is v²/2g; steps are never placed further apart than most of it.
export const reach = jump * jump / 2 / gravity
export const maxGap = reach * .82
export type StepKind = 'solid' | 'slide' | 'crumble' | 'spring'
export type Step = { x: number, y: number, w: number, kind: StepKind, dir: number, broken?: number }
export type Bird = { x: number, y: number, dir: number, gone?: boolean }
export type Rocket = { x: number, y: number }
export type Event = { type: 'jump' | 'spring' | 'crack' | 'hurt' | 'bird' | 'rocket' | 'act', x: number, y: number }

export function nextStep(last: Step, level: number, act: number, random: Random): Step {
  const gap = Math.min(maxGap, 62 + level * 62 + random() * 34)
  const roll = random()
  // A crumbling step never follows another, so there is always a safe foothold in range.
  const kind: StepKind = roll < .08 ? 'spring' : act > 1 && roll < .1 + .25 * (.4 + level) ? 'slide'
    : last.kind !== 'crumble' && roll > 1 - .3 * level ? 'crumble' : 'solid'
  const w = 92 - level * 26
  return { x: w / 2 + random() * (width - w), y: last.y - gap, w, kind, dir: random() < .5 ? -1 : 1 }
}

export function createWorld(random: Random, tall: number) {
  const acts = createActs()
  const w = {
    acts, x: width / 2, y: 0, vx: 0, vy: -jump, camera: -tall * .55, tall, lives: 3, best: 0, bonus: 0, shield: 0, fly: 0, wind: 0,
    steps: [{ x: width / 2, y: 20, w: width, kind: 'solid', dir: 1 }] as Step[], birds: [] as Bird[], rockets: [] as Rocket[], events: [] as Event[], dead: false,
    get score() { return Math.floor(this.best / 10) + this.bonus },
  }
  function grow() {
    let last: Step = w.steps[w.steps.length - 1] ?? { x: width / 2, y: w.camera + w.tall * .8, w: 90, kind: 'solid', dir: 1 }
    while (last.y > w.camera - 200) {
      const next = nextStep(last, acts.level, acts.act, random)
      w.steps.push(next)
      if (acts.act > 3 && random() < .07 + acts.level * .05) w.birds.push({ x: random() * width, y: next.y - 46, dir: random() < .5 ? -1 : 1 })
      else if (acts.act > 1 && random() < .018) w.rockets.push({ x: next.x, y: next.y - 24 })
      last = next
    }
  }
  function hurt() {
    w.lives--
    acts.hurt()
    w.events.push({ type: 'hurt', x: w.x, y: w.y })
    if (!w.lives) w.dead = true
    else rescue()
  }
  // Back on a wide step in the lower part of the view, with a strong first jump.
  function rescue() {
    const y = w.camera + w.tall * .8
    w.steps = w.steps.filter(s => s.y < y - 40)
    w.steps.unshift({ x: width / 2, y, w: 220, kind: 'solid', dir: 1 })
    w.x = width / 2
    w.y = y - 20
    w.vx = 0
    w.vy = -jump * 1.15
    w.shield = 2.2
  }
  grow()
  return Object.assign(w, {
    revive() { w.dead = false; w.lives = 1; acts.hurt(); rescue() },
    step(dt: number, side: number) {
      if (acts.tick(dt)) {
        w.lives = Math.min(3, w.lives + 1)
        w.events.push({ type: 'act', x: 0, y: 0 })
      }
      w.shield = Math.max(0, w.shield - dt)
      w.fly = Math.max(0, w.fly - dt)
      w.wind = acts.act > 2 ? Math.sin(acts.time * .55) * 46 : 0
      w.vx += (side * run - w.vx) * Math.min(1, dt * 11)
      const before = w.y
      if (w.fly) w.vy = -1050
      else w.vy = Math.min(900, w.vy + gravity * dt)
      w.x = (w.x + (w.vx + w.wind) * dt + width) % width
      w.y += w.vy * dt
      for (const s of w.steps) {
        if (s.kind === 'slide') {
          s.x += s.dir * (46 + acts.level * 60) * dt
          if (s.x < s.w / 2 || s.x > width - s.w / 2) { s.dir *= -1; s.x = Math.max(s.w / 2, Math.min(width - s.w / 2, s.x)) }
        }
        if (s.broken !== undefined) { s.broken += dt; continue }
        if (w.vy > 0 && before <= s.y && w.y >= s.y && Math.abs(w.x - s.x) < s.w / 2 + 13) {
          w.y = s.y
          w.vy = s.kind === 'spring' ? -jump * 1.55 : -jump
          if (s.kind === 'crumble') s.broken = 0
          w.events.push({ type: s.kind === 'spring' ? 'spring' : s.kind === 'crumble' ? 'crack' : 'jump', x: s.x, y: s.y })
        }
      }
      for (const b of w.birds) {
        b.x += b.dir * 70 * dt
        if (b.x < 20 || b.x > width - 20) b.dir *= -1
        if (b.gone || Math.abs(b.x - w.x) > 30 || Math.abs(b.y - w.y + 18) > 30) continue
        b.gone = true
        if (w.vy > 0 || w.shield || w.fly) {
          if (!w.fly) w.vy = -jump
          w.bonus += 25
          w.events.push({ type: 'bird', x: b.x, y: b.y })
        } else hurt()
      }
      w.rockets = w.rockets.filter(r => {
        if (Math.abs(r.x - w.x) > 34 || Math.abs(r.y - w.y + 14) > 36) return r.y < w.camera + w.tall + 40
        w.fly = 1.5
        w.shield = 2.6
        w.events.push({ type: 'rocket', x: r.x, y: r.y })
        return false
      })
      w.best = Math.max(w.best, -w.y)
      w.camera = Math.min(w.camera, w.y - w.tall * .42)
      const floor = w.camera + w.tall + 60
      w.steps = w.steps.filter(s => s.y < floor && !(s.broken! > .8))
      w.birds = w.birds.filter(b => !b.gone && b.y < floor)
      if (!w.dead && w.y > floor) hurt()
      grow()
    },
  })
}
