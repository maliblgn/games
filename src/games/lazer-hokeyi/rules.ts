export const width = 960, height = 540, radius = 12, face = 60
export const step = 1 / 120, maxSpeed = 1350, reach = 590
const initialSpeed = 480
export type Side = 0 | 1
export type Mode = 'İki kişi' | 'Kolay' | 'Orta' | 'Zor'
export type Options = { mode: Mode, powers: boolean }
type Power = 'grow' | 'double' | 'ghost'
type Point = { x: number, y: number }
export type Ball = Point & {
  angle: number, direction: number, speed: number, spin: number,
  owner: Side | null, ghost: number
}
export type Event = Point & { kind: 'wall' | 'hit' | 'goal' | 'power', side?: Side }
export type Match = {
  paddles: { y: number, grow: number, score: number }[]
  balls: Ball[], peak: number, wait: number, winner: Side | null,
  orb: { kind: Power, y: number } | null, spawn: number,
  reaction: number, target: number
}

function serve(random: number): Ball {
  return {
    x: width / 2, y: height / 2, speed: initialSpeed, direction: random < .5 ? -1 : 1,
    angle: (random % .25 * 1.2 + .18) * (random % .5 < .25 ? -1 : 1),
    spin: 0, owner: null, ghost: 0,
  }
}

export function initial(random: number): Match {
  return {
    paddles: [0, 1].map(() => ({ y: height / 2, grow: 0, score: 0 })),
    balls: [serve(random)], peak: initialSpeed, wait: .85, winner: null,
    orb: null, spawn: 8, reaction: 0, target: height / 2,
  }
}

export const half = (grow: number) => grow > 0 ? 81 : 54
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(value, limit))
const bots = {
  Kolay: { delay: .30, speed: 265, error: 66 },
  Orta: { delay: .18, speed: 365, error: 40 },
  Zor: { delay: .10, speed: 465, error: 23 },
}

// The bot samples visible positions periodically and cannot see through a cloak.
export function hidden(ball: Ball) {
  return ball.ghost > 0 && Math.abs(ball.x - width / 2) < 115
}

export function tick(previous: Match, targets: number[], options: Options, random: number) {
  const events: Event[] = []
  const state: Match = {
    ...previous, balls: previous.balls.map(b => ({ ...b })),
    paddles: previous.paddles.map(p => ({ ...p })),
  }
  const bot = options.mode === 'İki kişi' ? null : bots[options.mode]
  if (bot && (state.reaction -= step) <= 0) {
    const incoming = state.balls.filter(b => b.direction > 0 && !hidden(b)).sort((a,b) => b.x - a.x)[0]
    state.target = incoming ? incoming.y + (2 * random - 1) * bot.error : height / 2
    state.reaction = bot.delay
  }

  const movement = state.paddles.map((p, i) => {
    p.grow = Math.max(0, p.grow - step)
    const size = half(p.grow)
    const old = p.y
    const auto = i === 1 && bot
    const target = auto ? state.target : targets[i]
    p.y += clamp(target - p.y, (auto ? auto.speed : reach) * step)
    p.y = Math.max(size, Math.min(height - size, p.y))
    return (p.y - old) / step
  })

  state.wait = Math.max(0, state.wait - step)
  if (state.wait > 0 || state.winner !== null) return { state, events }

  if (options.powers && (state.spawn -= step) <= 1e-9) {
    const kind = (['grow', 'double', 'ghost'] as const)[Math.floor(random * 3)]
    state.orb = { kind, y: 120 + (random * 3 % 1) * 300 }
    state.spawn = 8
  }

  // A fixed step travels at most 11.25 units, less than the ball radius.
  for (const b of state.balls.slice()) {
    const oldX = b.x
    b.ghost = Math.max(0, b.ghost - step)
    b.angle = clamp(b.angle + b.spin * step, 1.05)
    b.spin *= Math.exp(-3 * step)
    b.x += Math.cos(b.angle) * b.direction * b.speed * step
    b.y += Math.sin(b.angle) * b.speed * step
    if (b.y < radius || b.y > height - radius) {
      const edge = b.y < radius ? radius : height - radius
      b.y = 2 * edge - b.y
      b.angle *= -1
      b.spin *= -1
      events.push({ kind: 'wall', x: b.x, y: edge === radius ? 0 : height })
    }

    const side = b.direction < 0 ? 0 : 1
    const plane = side === 0 ? face : width - face
    const paddle = state.paddles[side]
    const offset = b.y - paddle.y
    if ((oldX - plane) * b.direction < 0 && (b.x - plane) * b.direction >= 0 &&
        Math.abs(offset) <= half(paddle.grow) + radius) {
      b.x = 2 * plane - b.x
      b.direction *= -1
      b.angle = clamp(offset / half(paddle.grow), 1) * .74
      b.spin = movement[side] / 350
      b.speed = Math.min(maxSpeed, b.speed * 1.05 * (b.spin ? 1.1 : 1))
      state.peak = Math.max(state.peak, b.speed)
      b.owner = side
      b.ghost = 0
      events.push({ kind: 'hit', x: plane, y: b.y, side })
    }

    const orb = state.orb
    if (orb && b.owner !== null && Math.hypot(b.x - width / 2, b.y - orb.y) <= radius + 25) {
      if (orb.kind === 'grow') state.paddles[b.owner].grow = 6
      if (orb.kind === 'double' && state.balls.length === 1) {
        state.balls.push({ ...b, angle: b.angle > 0 ? -.55 : .55, spin: 0 })
      }
      if (orb.kind === 'ghost') b.ghost = .48
      events.push({ kind: 'power', x: width / 2, y: orb.y, side: b.owner })
      state.orb = null
    }

    if (b.x <= 0 || b.x >= width) {
      const scorer = side === 0 ? 1 : 0
      events.push({ kind: 'goal', x: b.x, y: b.y, side: scorer })
      if (++state.paddles[scorer].score === 7) state.winner = scorer
      state.wait = .95
      state.balls = state.winner === null ? [serve(random)] : []
      break
    }
  }
  return { state, events }
}
