import { mix } from '../../online/arena'
import type { pilot, result } from './rules'

export const goal = 5
type Vector = { x: number, y: number }
export type SumoState = {
  points: number[], hits: number, time: number, freeze: number, shake: number,
  end: ReturnType<typeof result>, intermission: number, pilots: ReturnType<typeof pilot>[],
  bodies: { position: Vector, velocity: Vector }[]
}

export function encode(s: SumoState) {
  return [
    ...s.points, s.hits, s.time, s.freeze, s.shake, s.end === 'tie' ? 2 : s.end ?? -1, s.intermission,
    ...s.bodies.flatMap(({ position, velocity }, i) => {
      const p = s.pilots[i]
      return [position.x, position.y, velocity.x, velocity.y, p.angle, p.spin, p.wait]
    }),
  ]
}

export function valid(a: number[]) {
  return a.length === 22 && [-1, 0, 1, 2].includes(a[6]) &&
    [a[0], a[1]].every(n => Number.isInteger(n) && n >= 0 && n <= goal) &&
    [a[13], a[20]].every(n => Math.abs(n) === 1)
}

export function decode(a: number[]): SumoState {
  const [left, right, hits, time, freeze, shake, outcome, intermission] = a
  const end = outcome === 0 || outcome === 1 ? outcome : outcome === 2 ? 'tie' : null
  return {
    points: [left, right], hits, time, freeze, shake, end, intermission,
    pilots: [12, 19].map(i => ({ angle: a[i], spin: a[i+1], wait: a[i+2] })),
    bodies: [8, 15].map(i => ({
      position: { x: a[i], y: a[i+1] }, velocity: { x: a[i+2], y: a[i+3] },
    })),
  }
}

export function interpolate(a: number[], b: number[], t: number) {
  // Angles are continuous until the start of a new point.
  if (b[3] < a[3] || a[6] !== b[6]) return b
  const frame = b.slice()
  for (const i of [3, 8, 9, 12, 15, 16, 19]) frame[i] = mix(a[i], b[i], t)
  return frame
}
