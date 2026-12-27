import { lamp } from './lamp'
import { shade } from './color'

const lights = new Map<string, string>()
function lit(color: string) {
  let found = lights.get(color)
  if (!found) lights.set(color, found = shade(color, .11))
  return found
}

type Look = { fill: string, turn?: number, sx?: number, sy?: number, depth?: number, alpha?: number }

// One cut-out on the canvas: shadow, lit edge, face. The shadow stays in screen space
// while the piece turns, and it is drawn without blur because blur is slow on phones.
export function paper(c: CanvasRenderingContext2D, path: Path2D, x: number, y: number, look: Look) {
  const { fill, turn = 0, sx = 1, sy = sx, depth = 1, alpha = 1 } = look
  function lay(dx: number, dy: number, color: string, a: number) {
    c.save()
    c.translate(x + dx, y + dy)
    if (turn) c.rotate(turn)
    if (sx !== 1 || sy !== 1) c.scale(sx, sy)
    c.globalAlpha = a * alpha
    c.fillStyle = color
    c.fill(path, 'evenodd')
    c.restore()
  }
  const dx = -lamp.x * 7 * depth, dy = (5.5 - lamp.y * 4) * depth
  // At depth 0 a solid face covers its own shadow.
  if (depth || alpha < 1) {
    lay(dx, dy, '#000', .13)
    lay(dx * .5, dy * .5, '#000', .15)
  }
  lay(0, -1.3, lit(fill), 1)
  lay(0, 0, fill, 1)
}

export function circle(r: number) {
  const p = new Path2D()
  p.arc(0, 0, r, 0, Math.PI * 2)
  return p
}
export function slab(w: number, h: number, r = 8) {
  const p = new Path2D()
  p.roundRect(-w / 2, -h / 2, w, h, r)
  return p
}

// Torn scraps for hits and falls.
export type Scrap = { x: number, y: number, vx: number, vy: number, turn: number, spin: number, size: number, life: number, fill: string }
let triangle: Path2D | undefined
export function tear(x: number, y: number, fill: string, count = 9, force = 230): Scrap[] {
  return Array.from({ length: count }, (_, i) => {
    const a = (i + Math.random()) * Math.PI * 2 / count, v = force * (.35 + Math.random() * .75)
    return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, turn: a, spin: Math.random() * 12 - 6, size: 5 + Math.random() * 8, life: .7, fill }
  })
}
export function moveScraps(scraps: Scrap[], dt: number, gravity = 420) {
  return scraps.filter(s => {
    s.x += s.vx * dt
    s.y += s.vy * dt
    s.vy += gravity * dt
    s.vx *= 1 - dt * 1.4
    s.turn += s.spin * dt
    return (s.life -= dt) > 0
  })
}
export function drawScraps(c: CanvasRenderingContext2D, scraps: Scrap[]) {
  triangle ??= new Path2D('M1 0L-.9 .75L-.55-.95Z')
  // The third axis: a scrap flutters by narrowing and widening.
  for (const s of scraps) paper(c, triangle, s.x, s.y,
    { fill: s.fill, turn: s.turn, sx: s.size, sy: s.size * Math.cos(s.turn * 1.7), depth: .6, alpha: Math.min(1, s.life * 3) })
}
