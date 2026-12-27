import { circle, paper } from '../../stage/paper'
import { catalog } from '../catalog'
import { radius, type Point, type target } from './rules'
const { counter, main, field } = catalog['orbit-pulse']
export function painter(c: CanvasRenderingContext2D) {
  const hoop = circle(radius + 7),
    ball = circle(15),
    dot = circle(6)
  hoop.addPath(circle(radius - 7))
  const spike = new Path2D('M-8 -22L19 -15L-5 -5L25 0L-5 5L19 15L-8 22Z')
  const arcs = new Map<number, Path2D>()
  function arc(a: number) {
    const key = Math.round(a * 200)
    let path = arcs.get(key)
    if (!path) {
      path = new Path2D()
      path.arc(0, 0, radius + 11, -a, a)
      path.arc(0, 0, radius - 11, a, -a, true)
      path.closePath()
      arcs.set(key, path)
    }
    return path
  }
  return {
    ring(p: Point) {
      paper(c, hoop, p.x, p.y, { fill: main })
    },
    goal(g: ReturnType<typeof target>) {
      paper(c, hoop, g.x, g.y, { fill: main, alpha: 0.55 })
      paper(c, arc(g.halfArc), g.x, g.y, { fill: counter, turn: g.facing })
      paper(c, arc(g.halfArc * 0.3), g.x, g.y, { fill: main, turn: g.facing, depth: 0.35 })
      paper(c, dot, g.x + radius * Math.cos(g.facing), g.y + radius * Math.sin(g.facing), { fill: field })
    },
    spike(p: Point, a: number) {
      paper(c, spike, p.x + radius * Math.cos(a), p.y + radius * Math.sin(a), { fill: counter, turn: a })
    },
    orb(p: Point, pulse: number) {
      paper(c, ball, p.x, p.y, { fill: field, sx: 1.34 })
      paper(c, ball, p.x, p.y, { fill: counter, sx: 1 + pulse * 0.2, sy: 1 - pulse * 0.2 })
      paper(c, dot, p.x - 3, p.y - 3, { fill: main, depth: 0 })
    },
  }
}
