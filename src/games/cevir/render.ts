import { type Board, pieces } from '../../shared/TurnMatch'
import { circle, slab, paper } from '../../stage/paper'
import { shade } from '../../stage/color'
import { catalog } from '../catalog'

export function board(): Board {
  const { token, fill } = pieces('cevir')
  const pad = slab(584, 584, 23), tile = slab(66, 66, 7), dot = circle(11)
  const green = catalog.cevir.field
  const rim = shade(green, -.31), light = shade(green, .09)
  const point = (i: number): [number, number] => [55 + i % 8 * 70, 55 + Math.floor(i / 8) * 70]
  return {
    point,
    hit(x, y) {
      if (x < 20 || x >= 580 || y < 20 || y >= 580) return -1
      return Math.floor((x - 20) / 70) + Math.floor((y - 20) / 70) * 8
    },
    draw(c, s, legal, focus, t) {
      paper(c, pad, 300, 300, { fill: rim })
      s.cells.forEach((p, i) => {
        const [x, y] = point(i)
        c.save()
        c.translate(x, y)
        c.fillStyle = (i + Math.floor(i / 8)) % 2 ? green : light
        c.fill(tile)
        c.restore()
        if (p !== -1) {
          const flipped = s.changed?.includes(i) && s.changed[0] !== i
          const angle = flipped ? t * Math.PI : Math.PI
          token(c, x, y - 12 * Math.sin(angle), angle < Math.PI / 2 ? 1 - p : p, .8, Math.abs(Math.cos(angle)))
        } else if (legal.includes(i)) {
          paper(c, dot, x, y, { fill: '#fffdf6', sx: focus === i ? 2.7 : 1.5 })
          paper(c, dot, x, y, { fill: fill(s.turn), sx: focus === i ? 2.1 : 1, depth: 0 })
        }
      })
    },
  }
}
