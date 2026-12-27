import { circle, paper, slab } from '../../stage/paper'
import { catalog } from '../catalog'
import { width, position, type createWorld } from './rules'
const { main, counter, on } = catalog.kutup,
  white = '#fffdf6'
const wall = slab(24, 98, 4),
  sign = slab(14, 4, 1),
  orb = circle(11),
  pip = circle(4),
  ball = circle(15)
const spike = new Path2D('M0 -36L148 0L0 36Z'),
  fold = new Path2D('M0 0H148L0 36Z')
const saw = new Path2D(
  'M0 -38L10 -25L27 -27L25 -10L38 0L25 10L27 27L10 25L0 38L-10 25L-27 27L-25 10L-38 0L-25 -10L-27 -27L-10 -25Z',
)
const shield = new Path2D('M0 -19L17 -12V1Q16 14 0 21Q-16 14 -17 1V-12Z')
export function draw(c: CanvasRenderingContext2D, w: ReturnType<typeof createWorld>, pulse: number, height: number) {
  const { distance, x, pole } = w.run
  for (const side of [-1, 1]) {
    const fill = side < 0 ? main : counter,
      at = side < 0 ? -12 : width + 12
    for (let y = (distance % 100) - Math.ceil((height * 0.75) / 100) * 100 - 100; y < height * 0.25 + 50; y += 100) {
      paper(c, wall, at, y, { fill })
      paper(c, sign, at, y, { fill: white, depth: 0 })
      if (side < 0) paper(c, sign, at, y, { fill: white, turn: Math.PI / 2, depth: 0 })
    }
  }
  for (const o of w.obstacles) {
    const y = distance - position(o, w.acts.time),
      at = o.side === -1 ? 0 : width
    if (!o.side) {
      paper(c, saw, width / 2, y, { fill: on, turn: w.acts.time })
      paper(c, orb, width / 2, y, { fill: white })
    } else {
      paper(c, spike, at, y, { fill: on, sx: -o.side, sy: 1 })
      paper(c, fold, at, y, { fill: o.side < 0 ? main : counter, sx: -o.side, sy: 1, depth: 0 })
      if (o.moving) paper(c, orb, at - 28 * o.side, y, { fill: white })
    }
  }
  for (const o of w.orbs) {
    paper(c, o.shield ? shield : orb, o.x, distance - o.at, { fill: o.shield ? main : on })
    paper(c, o.shield ? sign : pip, o.x, distance - o.at, { fill: white })
  }
  if (w.shield || w.safe) paper(c, shield, x, 0, { fill: on, sx: 1.45, alpha: w.safe ? 0.55 : 1 })
  paper(c, ball, x, 0, { fill: white, sx: 1.2 })
  paper(c, ball, x, 0, { fill: pole < 0 ? main : counter, sx: 1 + pulse * 0.15, sy: 1 - pulse * 0.15 })
  paper(c, sign, x, 0, { fill: white, depth: 0 })
  if (pole < 0) paper(c, sign, x, 0, { fill: white, turn: Math.PI / 2, depth: 0 })
}
