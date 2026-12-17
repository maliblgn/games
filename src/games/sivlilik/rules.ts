export type Side = 0 | 1
export type Power = 'double' | 'big' | 'calm' | 'glow'
export type Level = 'Kolay' | 'Orta' | 'Zor'

export const WIDTH = 1000
export const HEIGHT = 560
export const GROUND = 500
export const HOMES = [110, 890] as const
export const LAUNCH_Y = 392
export const TARGET_Y = 432
export const ARCH = { left: 458, right: 542, top: 318 }
export const GOAL = 100
export const powers: Power[] = ['double', 'big', 'calm', 'glow']

const GRAVITY = 600
const WIND_PUSH = 90
const ANGLE = 52 * Math.PI / 180
const STEP = 1 / 60

export type Point = { x: number, y: number }
export type Flight = { path: Point[], end: 'hit' | 'near' | 'arch' | 'miss' }

export function fly(side: Side, power: number, wind: number, big = false): Flight {
  const speed = 420 + Math.min(1, Math.max(0, power)) * 520
  let x = HOMES[side] + (side ? -34 : 34), y = LAUNCH_Y
  let vx = Math.cos(ANGLE) * speed * (side ? -1 : 1), vy = -Math.sin(ANGLE) * speed
  const rival = HOMES[side ? 0 : 1]
  const scale = big ? 1.5 : 1
  const path = [{ x, y }]
  let closest = Infinity
  while (y < GROUND && x > -80 && x < WIDTH + 80) {
    vx += wind * WIND_PUSH * STEP
    vy += GRAVITY * STEP
    x += vx * STEP
    y += vy * STEP
    path.push({ x, y })
    if (x > ARCH.left && x < ARCH.right && y > ARCH.top) return { path, end: 'arch' }
    const distance = Math.hypot(x - rival, y - TARGET_Y)
    closest = Math.min(closest, distance)
    if (distance <= 44 * scale) return { path, end: 'hit' }
  }
  return { path, end: closest <= 100 * scale ? 'near' : 'miss' }
}

export type State = {
  bars: [number, number]
  turn: Side
  wind: number
  seed: number
  used: [Power[], Power[]]
  armed: Power | null
  shots: number
  winner: Side | null
}

// A small seeded generator keeps the wind reproducible from the state alone.
function breeze(seed: number) {
  const next = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return { seed: next, wind: Math.round((next / 2 ** 32 * 2 - 1) * 10) / 10 }
}

export function initial(seed: number): State {
  return { bars: [0, 0], turn: 0, ...breeze(seed), used: [[], []], armed: null, shots: 1, winner: null }
}

export const windOf = (state: State) => state.armed === 'calm' ? 0 : state.wind

export function arm(state: State, power: Power): State {
  const { turn } = state
  if (state.winner !== null || state.armed || state.used[turn].includes(power)) return state
  const used: State['used'] = [...state.used]
  used[turn] = [...used[turn], power]
  if (power !== 'glow') return { ...state, used, armed: power, shots: power === 'double' ? 2 : 1 }
  // Light from your own lantern helps, but only a delivered treat can finish the match.
  const bars: State['bars'] = [...state.bars]
  bars[turn] = Math.min(GOAL - 1, bars[turn] + 15)
  return { ...state, used, armed: power, bars }
}

export function points(end: Flight['end'], big: boolean) {
  const base = end === 'hit' ? 20 : end === 'near' ? 8 : 0
  return big ? Math.round(base * 1.5) : base
}

export function shoot(state: State, power: number): State {
  if (state.winner !== null) return state
  const { turn } = state
  const big = state.armed === 'big'
  const flight = fly(turn, power, windOf(state), big)
  const bars: State['bars'] = [...state.bars]
  bars[turn] = Math.min(GOAL, bars[turn] + points(flight.end, big))
  if (bars[turn] >= GOAL) return { ...state, bars, winner: turn }
  if (state.shots > 1) return { ...state, bars, shots: state.shots - 1 }
  return { ...state, bars, turn: turn ? 0 : 1, armed: null, shots: 1, ...breeze(state.seed) }
}

export function aim(side: Side, wind: number, big: boolean) {
  const rival = HOMES[side ? 0 : 1]
  let best = .5, gap = Infinity
  for (let power = 0; power <= 1; power += .005) {
    const flight = fly(side, power, wind, big)
    if (flight.end === 'arch') continue
    const distance = Math.min(...flight.path.map(p => Math.hypot(p.x - rival, p.y - TARGET_Y)))
    if (distance < gap) [best, gap] = [power, distance]
  }
  return best
}

export function botPower(state: State, level: Level, roll: number) {
  const error = { Kolay: .18, Orta: .1, Zor: .04 }[level]
  return Math.min(1, Math.max(0, aim(state.turn, windOf(state), state.armed === 'big') + (roll * 2 - 1) * error))
}

export function botChoice(state: State, level: Level): Power | null {
  if (state.armed || level === 'Kolay') return null
  const { turn, bars, wind } = state
  const rival = bars[turn ? 0 : 1]
  const free = (p: Power) => !state.used[turn].includes(p)
  if (Math.abs(wind) >= .7 && free('calm')) return 'calm'
  if (bars[turn] >= 60 && free('big')) return 'big'
  if (rival >= 60 && free('double')) return 'double'
  if (bars[turn] + 25 < rival && free('glow')) return 'glow'
  return null
}
