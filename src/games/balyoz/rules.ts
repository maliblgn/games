import { createActs } from '../../shared/acts'
export type Point = { x: number; y: number }
export type Bounds = { width: number; height: number }
export type Ball = Point & { vx: number; vy: number }
export type Enemy = Point & { heavy: boolean; shell?: boolean; split?: boolean; small?: boolean; warning: number }
export type Stats = { lives: number; shield: number; score: number; chain: number; best: number }

export const initial: Stats = { lives: 3, shield: 0, score: 0, chain: 0, best: 0 }
export const step = 1 / 120
export const reach = 112
export const playerRadius = 12
export const ballRadius = 19
export const playerSpeed = 340
export const threshold = 355
export const heavyThreshold = 475
export const speed = (b: Ball) => Math.hypot(b.vx, b.vy)
export const radius = (e: Enemy) => (e.small ? 10 : e.heavy || e.split || e.shell ? 21 : 14)

export function inside(p: Point, r: number, { width, height }: Bounds): Point {
  const limit = (v: number, size: number) => (size < 2 * r ? size / 2 : Math.max(r, Math.min(size - r, v)))
  return { x: limit(p.x, width), y: limit(p.y, height) }
}

export function follow(p: Point, target: Point, rate: number): Point {
  const dx = target.x - p.x
  const dy = target.y - p.y
  const fraction = Math.min(1, (rate * step) / (Math.hypot(dx, dy) || 1))
  return { x: p.x + dx * fraction, y: p.y + dy * fraction }
}

export function swing(ball: Ball, player: Point, bounds: Bounds): Ball {
  let vx = ball.vx * (1 - 0.85 * step)
  let vy = ball.vy * (1 - 0.85 * step)
  let x = ball.x + vx * step
  let y = ball.y + vy * step
  // A slack chain exerts no force. At full extension only correct radial motion.
  const distance = Math.hypot(x - player.x, y - player.y)
  if (distance > reach) {
    x = player.x + ((x - player.x) * reach) / distance
    y = player.y + ((y - player.y) * reach) / distance
    vx = (x - ball.x) / step
    vy = (y - ball.y) / step
  }
  const point = inside({ x, y }, ballRadius, bounds)
  if (point.x !== x) vx *= -0.55
  if (point.y !== y) vy *= -0.55
  return { ...point, vx, vy }
}

export function difficulty(level: number, act: number) {
  return {
    interval: 5.2 - 4.1 * level,
    pace: 22 + 84 * level ** 2,
    heavyChance: act >= 2 ? 0.12 : 0,
    shell: act >= 3 ? 0.18 : 0,
    split: act >= 4 ? 0.18 : 0,
  }
}

export function resolve(stats: Stats, player: Point, ball: Ball, enemies: Enemy[], extra = 0) {
  const velocity = speed(ball)
  const next = { ...stats, shield: Math.max(0, stats.shield - step) }
  if (velocity <= threshold) next.chain = 0
  const survivors: Enemy[] = []
  const killed: Enemy[] = [],
    cracked: Enemy[] = []
  const touches = (p: Point, r: number, e: Enemy) => Math.hypot(p.x - e.x, p.y - e.y) <= r + radius(e)
  for (const enemy of enemies) {
    if (enemy.warning > 0) {
      survivors.push(enemy)
    } else if (velocity > (enemy.heavy ? heavyThreshold : threshold) && touches(ball, ballRadius + extra, enemy)) {
      if (enemy.shell) {
        cracked.push(enemy)
        survivors.push({ ...enemy, shell: false, warning: 0.55 })
        continue
      }
      killed.push(enemy)
      next.chain++
      next.best = Math.max(next.best, next.chain)
      next.score += (enemy.heavy ? 200 : 100) * next.chain
    } else if (!next.shield && touches(player, playerRadius, enemy)) {
      next.lives--
      next.shield = 1.5
    } else {
      survivors.push(enemy)
    }
  }
  return { stats: next, survivors, killed, cracked }
}

export function arena(width: number, height: number, mobile: boolean) {
  const top = 0
  const available = height
  const scale = mobile ? Math.max(0.01, Math.min(1, width / 480, available / 400)) : Math.max(1, Math.min(1.6, width / 900, available / 560))
  return { width, height, top, scale, bounds: { width: width / scale, height: available / scale } }
}

export function drag(target: Point, delta: Point, bounds: Bounds, scale: number): Point {
  return inside({ x: target.x + delta.x / scale, y: target.y + delta.y / scale }, playerRadius, bounds)
}

export type Gift = Point & { power: 'wide' | 'slow' }
export function createWorld(random: () => number, bounds: Bounds) {
  const acts = createActs()
  let spawn = 1
  const player = { x: bounds.width / 2, y: bounds.height / 2 }
  const w = {
    acts,
    player,
    ball: { ...player, x: player.x + reach, vx: 0, vy: 0 },
    stats: initial,
    kills: 0,
    enemies: [] as Enemy[],
    gifts: [] as Gift[],
    wide: 0,
    slow: 0,
    revive() {
      w.stats = { ...w.stats, lives: 1, shield: 2 }
      w.enemies = []
      spawn = 2
      acts.hurt()
    },
    step(aim: Point) {
      if (acts.tick(step)) {
        w.stats = { ...w.stats, lives: Math.min(3, w.stats.lives + 1) }
        w.enemies = []
        spawn = 8
        const y = bounds.height * (w.ball.y < bounds.height / 2 ? 0.7 : 0.3)
        w.gifts = [
          { x: bounds.width * 0.32, y, power: 'wide' },
          { x: bounds.width * 0.68, y, power: 'slow' },
        ]
      }
      w.player = inside(follow(w.player, aim, playerSpeed), playerRadius, bounds)
      w.ball = swing(w.ball, w.player, bounds)
      w.wide = Math.max(0, w.wide - step)
      w.slow = Math.max(0, w.slow - step)
      const gift = spawn > 6 ? undefined : w.gifts.find(g => Math.hypot(g.x - w.ball.x, g.y - w.ball.y) < ballRadius + 26)
      if (gift) {
        w[gift.power] = 60
        w.gifts = []
      }
      const d = difficulty(acts.level, acts.act)
      if ((spawn -= step) <= 0) {
        w.gifts = []
        const side = Math.floor(random() * 4)
        const p = inside(
          { x: (side < 2 ? side : random()) * bounds.width, y: (side >= 2 ? side - 2 : random()) * bounds.height },
          22,
          bounds,
        )
        const r = random()
        const heavy = r < d.heavyChance,
          shell = !heavy && r < d.heavyChance + d.shell
        w.enemies.push({
          ...p,
          heavy,
          shell,
          split: !heavy && !shell && r < d.heavyChance + d.shell + d.split,
          warning: 0.85,
        })
        spawn += d.interval
      }
      for (const e of w.enemies) {
        if (e.warning > 0) e.warning -= step
        else Object.assign(e, follow(e, w.player, d.pace * (e.heavy ? 0.72 : e.small ? 1.2 : 1) * (w.slow ? 0.78 : 1)))
      }
      const result = resolve(w.stats, w.player, w.ball, w.enemies, w.wide ? 10 : 0)
      const hurt = result.stats.lives < w.stats.lives
      w.stats = result.stats
      w.enemies = result.survivors
      w.kills += result.killed.length
      for (const e of result.killed)
        if (e.split)
          for (const sign of [-1, 1]) {
            w.enemies.push({
              ...inside({ x: e.x + sign * 30, y: e.y }, 12, bounds),
              heavy: false,
              small: true,
              warning: 0.8,
            })
          }
      if (hurt) {
        acts.hurt()
        w.enemies = w.enemies.filter(e => Math.hypot(e.x - w.player.x, e.y - w.player.y) > 420)
        spawn = Math.max(4, spawn)
      }
      return { ...result, hurt, gift }
    },
  }
  return w
}
