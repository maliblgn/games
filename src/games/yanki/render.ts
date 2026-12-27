import { circle, paper } from '../../stage/paper'
import { catalog } from '../catalog'
import { face } from '../../shared/canvas'
import { type createWorld, type Field } from './rules'
const { main, counter } = catalog.yanki,
  white = '#fffdf6'
const ghost = new Path2D('M-14 15V-2A14 14 0 1 1 14 -2V15L7 9L0 15L-7 9Z')
const eye = circle(3),
  body = circle(15),
  halo = circle(22)
const star = new Path2D('M0 -19L6 -6L18 0L6 6L0 19L-6 6L-18 0L-6 -6Z')
const leaf = new Path2D('M-10 10Q-15 -12 11 -11Q14 11 -10 10Z')
export function draw(
  c: CanvasRenderingContext2D,
  w: ReturnType<typeof createWorld>,
  field: Field,
  pulse: number,
  scale: number,
) {
  const { width, height } = field
  for (const g of w.state.ghosts) {
    const p = g.path[g.index],
      x = p.x * width,
      y = p.y * height
    paper(c, ghost, x, y, { fill: counter, alpha: g.safe || w.safe ? 0.48 : 1 })
    for (const side of [-1, 1]) paper(c, eye, x + side * 5, y - 3, { fill: white, depth: 0 })
  }
  const x = w.core.x * width,
    y = w.core.y * height
  paper(c, halo, x, y, { fill: main })
  paper(c, w.erase ? leaf : star, x, y, { fill: white, turn: w.erase ? 0 : w.acts.time * 0.75 })
  if (w.erase) {
    c.fillStyle = main
    c.textAlign = 'center'
    c.font = face(Math.max(16, 14 / scale))
    c.fillText('Hayalet sil', Math.max(62, Math.min(width - 62, x)), y > 60 ? y - 33 : y + 47)
  }
  const px = w.player.x * width,
    py = w.player.y * height
  if (w.safe) paper(c, halo, px, py, { fill: white, alpha: 0.75 })
  paper(c, body, px, py, { fill: main, sx: 1 + pulse * 0.2, sy: 1 - pulse * 0.2 })
  for (const side of [-1, 1]) paper(c, eye, px + side * 5, py - 2, { fill: white, depth: 0 })
}
