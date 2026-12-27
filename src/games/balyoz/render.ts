import { circle, paper, slab } from '../../stage/paper'
import { catalog } from '../catalog'
import { face } from '../../shared/canvas'
import { speed, threshold, radius, type createWorld, type Bounds } from './rules'
const { main, counter } = catalog.balyoz,
  white = '#fffdf6'
const enemy = new Path2D('M-17 -18L0 -12L17 -18L18 6L9 17H-9L-18 6ZM-12 -5L-2 0L-9 3ZM12 -5L2 0L9 3Z')
const shell = new Path2D('M0 -26L24 -13V14L0 27L-24 14V-13ZM0 -20L-18 -10V10L0 20L18 10V-10Z')
const link = slab(13, 8, 4),
  body = circle(15),
  weight = circle(20),
  pin = circle(6),
  gem = circle(26)
const split = new Path2D('M0 -14H6L0 -3H5L-5 14L-2 1H-7Z')
const hourglass = new Path2D('M-12 -15H12L4 0L12 15H-12L-4 0Z')
export function draw(
  c: CanvasRenderingContext2D,
  w: ReturnType<typeof createWorld>,
  field: Bounds,
  pulse: number,
  scale: number,
) {
  for (const g of w.gifts) {
    paper(c, gem, g.x, g.y, { fill: white })
    paper(c, g.power === 'wide' ? body : hourglass, g.x, g.y, { fill: main })
    c.textAlign = 'center'
    c.font = face(Math.max(18, 14 / scale), 800)
    c.fillStyle = main
    c.fillText(g.power === 'wide' ? 'Büyük top' : 'Yavaşlat', g.x, g.y + 55, field.width * 0.32)
  }
  for (const e of w.enemies) {
    const look = { sx: radius(e) / 17, alpha: e.warning > 0 ? 0.45 : 1 }
    paper(c, enemy, e.x, e.y, { fill: e.heavy ? main : counter, ...look })
    if (e.shell || e.split) paper(c, e.split ? split : shell, e.x, e.y, { fill: white, ...look })
  }
  const { ball: b, player: p } = w
  const turn = Math.atan2(b.y - p.y, b.x - p.x)
  for (let i = 1; i < 9; i++)
    paper(c, link, p.x + ((b.x - p.x) * i) / 9, p.y + ((b.y - p.y) * i) / 9, {
      turn,
      fill: i % 2 ? main : white,
      depth: 0.45,
    })
  if (w.stats.shield) paper(c, gem, p.x, p.y, { fill: white, alpha: 0.7 })
  paper(c, body, p.x, p.y, { fill: main })
  paper(c, pin, p.x, p.y, { fill: white })
  const fast = speed(b) > threshold,
    size = w.wide ? 1.45 : 1
  paper(c, weight, b.x, b.y, { fill: fast ? white : main, sx: size * (1 + 0.15 * pulse), sy: size * (1 - 0.15 * pulse) })
  paper(c, shell, b.x, b.y, { fill: fast ? counter : white, sx: 0.63 * size, turn })
  paper(c, pin, b.x, b.y, { fill: fast ? counter : white })
}
