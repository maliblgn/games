import { treat } from './treat'
import { GROUND, HOMES, type Side } from '../rules'
import { type Ctx, fade, oval, path } from './paint'
import { gold, ink, portrait, skin } from './portrait'

export type Action = 'idle' | 'aim' | 'charge' | 'throw' | 'happy' | 'win' | 'lose'
export type Pose = { action: Action; age: number; charge: number }
const silk = [
  ['#083047', '#08605d', '#0caa79', '#72f3bb'],
  ['#511a42', '#972043', '#e74745', '#ff9a5c'],
]

function arm(c: Ctx, side: Side, mirror: boolean, shoulder: number, elbow: number, palm: number, gift = 0) {
  c.save()
  if (mirror) c.scale(-1, 1)
  c.translate(17, -74)
  c.rotate(shoulder)
  path(
    c,
    'M-3 -10 Q-12 -4 -8 7 Q0 14 22 10 L24 -10 Q6 -15 -3 -10Z',
    fade(c, 0, 12, 0, -13, ...silk[side]),
    ink,
  )
  path(c, 'M1 -10 Q8 -12 17 -10', null, '#ffeb9c', 1.5)
  c.translate(20, 0)
  c.rotate(elbow)
  path(c, 'M-7 -6 Q-4 -11 9 -10 L22 -13 L23 12 Q-8 15 -9 2', fade(c, 0, 12, 0, -12, ...silk[side]), ink)
  path(c, 'M-6 7 L12 2 L6 8Z', silk[side][0])
  path(c, 'M15 -10 L16 12 M20 -11 L21 11', null, gold, 2)
  c.translate(23, 0)
  if (gift > 0) {
    c.save()
    c.rotate(-shoulder - elbow)
    treat(c, side, 5, -20, 0.76 * gift, 0)
    c.restore()
  }
  c.rotate(palm)
  path(c, 'M0 7 Q-3 2 0 -6 Q4 -14 7 -10 L7 -6 Q17 -9 17 -3 Q18 9 0 7Z', skin, ink, 1.8)
  path(c, 'M3 -6 Q6 -1 10 -3 M12 2 L16 1', null, '#c75c46', 1.4)
  path(c, 'M9 -5 L14 -5', null, '#ffebbe', 1.8)
  c.restore()
}

function coat(c: Ctx, side: Side, sway: number) {
  c.save()
  c.translate(0, -80)
  c.transform(1, 0, sway / 80, 1, 0, 0)
  const fabric = fade(c, -38, 0, 76, 0, ...silk[side])
  path(c, 'M-20 -4 Q0 -13 20 -4 Q23 39 40 71 Q6 84 -43 72 Q-24 42 -20 -4Z', fabric, ink, 2.6)
  path(c, 'M-18 19 Q-18 54 -35 71 L-22 70Z M19 23 L25 70 L32 70Z', silk[side][0])
  path(c, 'M-9 -1 L15 -2 L19 75 H-12 L3 19Z', side ? '#232453' : '#efe2ba', ink)
  path(c, 'M-9 0 L3 20 L-13 74 M14 1 L20 73 M-38 68 Q0 78 36 68', null, gold, 2.5)
  for (let i = 0; i < 4; i++) oval(c, side ? gold : '#a5623b', 8, 36 + i * 9, 1.8)
  path(c, 'M-23 24 Q0 31 23 23 L25 33 Q0 41 -25 34Z', '#652842', ink)
  path(c, 'M-22 26 Q0 33 22 25 M-23 32 Q0 39 23 31', null, gold, 1.6)
  path(c, 'M6 23 L14 30 L6 38 L-2 31Z', '#0d8c92', gold)
  path(c, 'M22 14 Q26 40 38 68', null, '#ffecad', 2)
  c.restore()
}

function ease(t: number) {
  const u = Math.min(1, Math.max(0, t))
  return u * u * (3 - 2 * u)
}

// The game clears charge on release. Keep the previous reach for the first
// frames of the forward swing, separately for each player and canvas.
const reach = new WeakMap<Ctx, number[]>()

export function character(c: Ctx, side: Side, time: number, pose: Pose) {
  const { action, age, charge } = pose
  const breath = Math.sin(time * 2.7 + side * 2)
  const wave = Math.sin(time * 3.4 + side)
  const held = reach.get(c) ?? [0, 0]
  if (!reach.has(c)) reach.set(c, held)
  const release = action === 'throw'
  const ready = action === 'aim' || action === 'charge'
  const aim = ready ? (action === 'aim' ? ease(age / 0.29) : 1) : release ? 1 - ease((age - 0.17) / 0.42) : 0
  if (!release) held[side] = action === 'charge' ? ease(charge) * ease(age / 0.2) : 0
  const pull = held[side] * (release ? 1 - ease(age / 0.095) : 1)
  const sweep = release ? ease(age / 0.11) * (1 - ease((age - 0.12) / 0.4)) : 0
  const bow = action === 'lose' ? ease(age / 0.7) * (0.8 + 0.14 * wave) : 0
  const victory = action === 'win'
  const joy =
    action === 'happy' ? ease(age / 0.24) * (1 - ease((age - 1) / 0.48)) : victory ? ease(age / 0.4) : 0
  const lift = joy * (0.5 + 0.5 * Math.sin(age * 7 - 1))
  const lean = 0.035 * aim - 0.19 * pull + 0.18 * sweep + 0.105 * bow - 0.05 * lift
  c.save()
  c.lineJoin = c.lineCap = 'round'
  c.translate(HOMES[side], GROUND)
  if (side) c.scale(-1, 1)
  oval(c, '#130e2e92', 0, 2, 49, 8)
  for (const x of [-20, 15]) {
    oval(c, ink, x, -9, 10, 10)
    oval(c, ink, x, -2, 15, 6)
    oval(c, '#9a4833', x + 3, -4, 11, 3)
  }
  c.translate(0, -5)
  c.scale(1, 1 + 0.011 * breath - 0.055 * pull - 0.028 * bow + 0.055 * lift)
  c.transform(1, 0, -lean, 1, 0, 0)
  // Far arm presents the gift, draws inward, then opens along the launch line.
  arm(
    c,
    side,
    false,
    1.18 - 0.88 * aim + 1.15 * pull - 0.56 * sweep - 1.81 * joy - 0.23 * lift,
    -0.62 - 0.55 * aim - 1.06 * pull + 0.73 * sweep + 0.4 * joy,
    0.1 + 0.27 * aim,
    ready ? aim : 0,
  )
  coat(c, side, 3 * wave - 4 * sweep)
  arm(
    c,
    side,
    true,
    1.42 + 0.14 * aim - 0.88 * pull + 0.15 * sweep - (victory ? 2.09 : 0.64) * joy + 0.08 * breath,
    0.85 + 0.48 * aim - 1.25 * pull + 0.74 * bow - 1.12 * joy + 0.36 * lift,
    -0.1,
  )
  c.translate(0, -101)
  c.transform(1, 0, lean, 1, 0, 0)
  c.rotate(0.032 * wave - 0.09 * aim - 0.11 * pull + 0.2 * bow - 0.12 * lift)
  portrait(c, side, time, joy, pull, bow)
  c.restore()
}
