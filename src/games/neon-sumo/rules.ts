export const cooldown = .48
export const disc = 32
export const radius = (seconds: number) => Math.max(0, 260 - Math.max(0, seconds - 10) * 13)

export function pilot(i: number) {
  return { angle: i * Math.PI, spin: 1, wait: 0 }
}

export function dash(p: ReturnType<typeof pilot>) {
  if (p.wait > 0) return null
  return {
    pilot: { ...p, spin: -p.spin, wait: cooldown },
    velocity: { x: 21 * Math.cos(p.angle), y: 21 * Math.sin(p.angle) },
  }
}

export function rotate(p: ReturnType<typeof pilot>, dt: number) {
  return { ...p, angle: p.angle + p.spin * dt * 2.55, wait: Math.max(0, p.wait - dt) }
}

export function result(distances: number[], limit: number) {
  const [a, b] = distances.map(distance => distance > limit)
  if (a && b) return 'tie'
  if (a) return 1
  if (b) return 0
  return null
}
