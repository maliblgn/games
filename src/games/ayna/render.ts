import { circle, paper, slab } from '../../stage/paper'
import { catalog } from '../catalog'
import { ARC, ORBIT, SHIELD, WARNING, distance, ready, type State } from './rules'
const { main, counter, field } = catalog.ayna
const shield = new Path2D()
shield.arc(0, 0, SHIELD + 8, -ARC, ARC)
shield.arc(0, 0, SHIELD - 8, ARC, -ARC, true)
shield.closePath()
const cannon = new Path2D('M-30 -10H-14V-21H14L23 -12V12L14 21H-14V10H-30Z')
const bolt = circle(11),
  hub = circle(24),
  rivet = circle(6),
  plate = slab(8, 48, 2)
export function draw(c: CanvasRenderingContext2D, s: State, pulse: number) {
  paper(c, hub, 0, 0, { fill: main, sx: 1 + pulse * 0.2, sy: 1 - pulse * 0.2 })
  paper(c, bolt, 0, 0, { fill: field })
  paper(c, shield, 0, 0, { fill: s.target !== null ? counter : main, turn: s.angle, alpha: s.cooldown ? 0.5 : 1 })
  for (const t of s.turrets) {
    c.save()
    c.rotate(t.angle)
    const active = t.ticks <= t.flight + WARNING
    paper(c, cannon, ORBIT, 0, { fill: active ? counter : main, alpha: active ? 1 : 0.62 })
    paper(c, rivet, ORBIT + 4, 0, { fill: field })
    if (t.hp === 2) paper(c, plate, ORBIT - 11, 0, { fill: main })
    if (t.ticks <= t.flight) {
      const x = distance(t)
      const lit = ready(s, t) || (t.ticks <= 0 && !t.missed)
      paper(c, bolt, x, 0, { fill: lit ? main : counter, sx: lit ? 1.45 : 1 })
      paper(c, rivet, x, 0, { fill: lit ? counter : field, depth: 0 })
    } else if (active) paper(c, bolt, ORBIT - 32, 0, { fill: main, sx: 1 - (t.ticks - t.flight) / WARNING })
    c.restore()
  }
}
