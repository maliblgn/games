import { mix } from '../../online/arena'
import { initial, type Match } from './rules'

const powers = ['grow', 'double', 'ghost'] as const

export function encode(s: Match) {
  return [
    ...s.paddles.flatMap(p => [p.y, p.grow, p.score]),
    s.wait, s.spawn, s.peak, s.orb ? powers.indexOf(s.orb.kind) : -1, s.orb?.y ?? 0,
    ...s.balls.flatMap(b => [b.x, b.y, b.angle, b.direction, b.speed, b.spin, b.owner ?? -1, b.ghost]),
  ]
}

export function valid(a: number[]) {
  const won = a[2] === 7 || a[5] === 7
  return (won ? a.length === 11 : a.length === 19 || a.length === 27) &&
    [a[2], a[5]].every(n => Number.isInteger(n) && n >= 0 && n <= 7) &&
    [-1, 0, 1, 2].includes(a[9]) && a[6] >= 0
}

export function decode(a: number[]): Match {
  const s = initial(0)
  s.paddles = [0, 3].map(i => ({ y: a[i], grow: a[i+1], score: a[i+2] }))
  s.winner = a[2] === 7 ? 0 : a[5] === 7 ? 1 : null
  s.wait = a[6]
  s.spawn = a[7]
  s.peak = a[8]
  s.orb = a[9] < 0 ? null : { kind: powers[a[9]], y: a[10] }
  s.balls = []
  for (let i = 11; i < a.length; i += 8) {
    const [x, y, angle, direction, speed, spin, owner, ghost] = a.slice(i, i + 8)
    s.balls.push({ x, y, angle, direction, speed, spin, owner: owner === 0 || owner === 1 ? owner : null, ghost })
  }
  return s
}

export function interpolate(a: number[], b: number[], t: number) {
  const frame = b.slice()
  for (const i of [0, 3]) frame[i] = mix(a[i], b[i], t)
  // A goal replaces all balls with a new serve.
  if (a[2] === b[2] && a[5] === b[5]) {
    for (let i = 11; i < Math.min(a.length, b.length); i += 8) {
      frame[i] = mix(a[i], b[i], t)
      frame[i+1] = mix(a[i+1], b[i+1], t)
    }
  }
  return frame
}
