import { createActs, pressure } from '../../shared/acts'
import type { Random } from '../../shared/seed'
import { pattern } from './patterns'

export const field = { w: 600, h: 700, paddle: 652, r: 9 }
// Upright screens give the ball a taller court instead of leaving the space empty.
export function setTall(h: number) {
  field.h = Math.max(700, Math.min(1080, h))
  field.paddle = field.h - 48
}
export const brick = { w: 56, h: 26, gap: 3, top: 62 }
export type Power = 'wide' | 'multi' | 'slow' | 'pierce'
export const powers: Power[] = ['wide', 'multi', 'slow', 'pierce']
export type Ball = { x: number, y: number, vx: number, vy: number, stuck: boolean }
export type Brick = { x: number, y: number, kind: number, hits: number, row: number }
export type Drop = { x: number, y: number, power: Power }
export type Event = { type: 'brick' | 'crack' | 'paddle' | 'power' | 'lost' | 'stage' | 'act', x: number, y: number, row?: number }

// The bounce depends on where the ball meets the paddle, up to 62 degrees off vertical.
export function bounce(offset: number, speed: number) {
  const angle = Math.max(-1, Math.min(1, offset)) * 62 * Math.PI / 180
  return { vx: Math.sin(angle) * speed, vy: -Math.cos(angle) * speed }
}
// Keeps a ball from sliding along almost level for ever.
export function steepen(vx: number, vy: number) {
  const speed = Math.hypot(vx, vy), least = speed * .24
  if (Math.abs(vy) >= least) return { vx, vy }
  const up = vy > 0 ? least : -least
  return { vx: Math.sign(vx || 1) * Math.sqrt(speed * speed - least * least), vy: up }
}

function wall(stage: number, random: Random): Brick[] {
  return pattern(stage, random).flatMap((cells, row) => cells.flatMap((kind, col) => kind ? [{
    x: field.w / 2 + (col - 4.5) * (brick.w + brick.gap), y: brick.top + row * (brick.h + brick.gap), kind, hits: kind === 2 ? 2 : 1, row,
  }] : []))
}

export function createWorld(random: Random) {
  const acts = createActs(Infinity)
  const start = (): Ball => ({ x: field.w / 2, y: field.paddle - 20, vx: 0, vy: 0, stuck: true })
  const w = {
    acts, stage: 0, bricks: wall(0, random), balls: [start()], drops: [] as Drop[], paddle: field.w / 2, lives: 3, score: 0, combo: 0, best: 0,
    wide: 0, slow: 0, pierce: 0, quiet: 0, hurtAt: -Infinity, dead: false, events: [] as Event[],
    get reach() { return this.wide > 0 ? 86 : 58 },
    get level() { return pressure(acts.act, (this.stage % 3) / 3, acts.time - this.hurtAt) },
    get speed() { return (335 + this.level * 300) * (this.slow > 0 ? .7 : 1) },
  }
  function smash(b: Brick, ball: Ball) {
    w.quiet = 0
    b.hits--
    if (b.hits > 0) return void w.events.push({ type: 'crack', x: b.x, y: b.y, row: b.row })
    w.bricks = w.bricks.filter(o => o !== b)
    w.combo++
    w.best = Math.max(w.best, w.combo)
    w.score += 10 + Math.min(w.combo, 20)
    w.events.push({ type: 'brick', x: b.x, y: b.y, row: b.row })
    if (b.kind === 3 || random() < .09) w.drops.push({ x: ball.x, y: b.y, power: powers[Math.floor(random() * powers.length)] })
  }
  function clear() {
    w.stage++
    w.score += 100
    w.bricks = wall(w.stage, random)
    w.balls = [start()]
    w.drops = []
    w.quiet = 0
    w.events.push({ type: 'stage', x: 0, y: 0 })
    if (w.stage % 3 === 0) {
      acts.next()
      w.lives = Math.min(4, w.lives + 1)
      w.events.push({ type: 'act', x: 0, y: 0 })
    }
  }
  function move(ball: Ball, dt: number) {
    const speed = w.speed, now = Math.hypot(ball.vx, ball.vy) || 1
    ball.vx *= speed / now
    ball.vy *= speed / now
    // Steps shorter than half a brick: the ball can never jump across one.
    const n = Math.ceil(speed * dt / 8)
    for (let i = 0; i < n; i++) {
      ball.x += ball.vx * dt / n
      ball.y += ball.vy * dt / n
      const { r } = field
      if (ball.x < r) { ball.x = r; ball.vx = Math.abs(ball.vx) }
      if (ball.x > field.w - r) { ball.x = field.w - r; ball.vx = -Math.abs(ball.vx) }
      if (ball.y < r) { ball.y = r; ball.vy = Math.abs(ball.vy) }
      if (ball.vy > 0 && ball.y > field.paddle - r - 8 && ball.y < field.paddle + 12 && Math.abs(ball.x - w.paddle) < w.reach + r) {
        Object.assign(ball, bounce((ball.x - w.paddle) / w.reach, speed), { y: field.paddle - r - 8 })
        w.combo = 0
        w.events.push({ type: 'paddle', x: ball.x, y: field.paddle })
      }
      for (const b of w.bricks) {
        const dx = ball.x - Math.max(b.x - brick.w / 2, Math.min(b.x + brick.w / 2, ball.x))
        const dy = ball.y - Math.max(b.y - brick.h / 2, Math.min(b.y + brick.h / 2, ball.y))
        if (dx * dx + dy * dy > r * r) continue
        if (w.pierce <= 0 || b.hits > 1) {
          const overX = brick.w / 2 + r - Math.abs(ball.x - b.x), overY = brick.h / 2 + r - Math.abs(ball.y - b.y)
          if (overX < overY) { ball.vx = Math.abs(ball.vx) * Math.sign(ball.x - b.x || 1); ball.x += overX * Math.sign(ball.x - b.x || 1) }
          else { ball.vy = Math.abs(ball.vy) * Math.sign(ball.y - b.y || 1); ball.y += overY * Math.sign(ball.y - b.y || 1) }
        }
        smash(b, ball)
        break
      }
      Object.assign(ball, steepen(ball.vx, ball.vy))
    }
  }
  return Object.assign(w, {
    revive() { w.dead = false; w.lives = 1; w.balls = [start()]; w.wide = 12; w.hurtAt = acts.time },
    launch() {
      for (const ball of w.balls) if (ball.stuck) Object.assign(ball, bounce((random() - .5) * .7, w.speed), { stuck: false })
    },
    step(dt: number, to: number) {
      acts.tick(dt)
      const limit = Math.min(w.reach, field.w / 2)
      w.paddle = Math.max(limit, Math.min(field.w - limit, to))
      w.wide -= dt
      w.slow -= dt
      w.pierce -= dt
      for (const ball of w.balls) {
        if (ball.stuck) { ball.x = w.paddle; ball.y = field.paddle - field.r - 8 }
        else move(ball, dt)
      }
      if (w.balls.some(b => !b.stuck)) w.quiet += dt
      // The last few bricks crumble on their own instead of dragging a stage out.
      if (w.quiet > 9 && w.bricks.length <= 4 && w.bricks.length) { w.bricks[0].hits = 1; smash(w.bricks[0], w.balls[0]); w.quiet = 7.5 }
      w.balls = w.balls.filter(b => b.y < field.h + 30)
      w.drops = w.drops.filter(d => {
        d.y += 150 * dt
        if (Math.abs(d.y - field.paddle) < 20 && Math.abs(d.x - w.paddle) < w.reach + 18) {
          w.score += 25
          w.events.push({ type: 'power', x: d.x, y: d.y })
          if (d.power === 'multi') w.balls.push(...w.balls.filter(b => !b.stuck).slice(0, 3).flatMap(b => [-.45, .45].map(turn => ({
            ...b, vx: b.vx * Math.cos(turn) - b.vy * Math.sin(turn), vy: b.vx * Math.sin(turn) + b.vy * Math.cos(turn) }))))
          else w[d.power] = d.power === 'pierce' ? 6 : 14
          return false
        }
        return d.y < field.h + 20
      })
      if (!w.bricks.length) return clear()
      if (!w.balls.length) {
        w.lives--
        w.hurtAt = acts.time
        w.combo = 0
        w.drops = []
        w.events.push({ type: 'lost', x: w.paddle, y: field.paddle })
        if (w.lives) w.balls = [start()]
        else w.dead = true
      }
    },
  })
}
