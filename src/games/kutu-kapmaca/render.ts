import { type Board, pieces } from '../../shared/TurnMatch'
import { circle, slab, paper } from '../../stage/paper'

export function board(): Board {
  const { ink, token, fill } = pieces('kutu-kapmaca')
  const pad = slab(578, 578, 30), square = slab(76, 76, 11), pin = circle(12), line = slab(100, 15)
  const point = (i: number): [number, number] => i < 30
    ? [100 + i % 5 * 100, 50 + Math.floor(i / 5) * 100]
    : [50 + i % 6 * 100, 100 + Math.floor((i - 30) / 6) * 100]
  return {
    point,
    hit(x, y) {
      let best = 50, edge = -1
      for (let i = 0; i < 60; i++) {
        const [a, b] = point(i)
        const d = Math.abs(x - a) + Math.abs(y - b)
        if (d < best) { edge = i; best = d }
      }
      return edge
    },
    draw(c, s, _, focus, t) {
      paper(c, pad, 300, 300, { fill: '#fffdf6' })
      s.owners!.forEach((p, i) => {
        if (p === -1) return
        const x = 100 + i % 5 * 100, y = 100 + Math.floor(i / 5) * 100
        const last = s.changed && point(s.changed[0])
        const fresh = last && Math.abs(last[0] - x) + Math.abs(last[1] - y) === 50
        token(c, x, y, p, fresh ? 1 + Math.sin(t * Math.PI) * .11 : 1, 1, square)
      })
      s.cells.forEach((p, i) => {
        const [x, y] = point(i)
        const open = p === -1
        const selected = open && i === focus
        const turn = i < 30 ? 0 : Math.PI / 2
        if (open && !selected) {
          c.save()
          c.translate(x, y)
          c.rotate(turn)
          c.fillStyle = '#c9b8aa'
          for (let j = -30; j <= 30; j += 15) c.fillRect(j - 4, -2, 8, 4)
          c.restore()
        } else paper(c, line, x, y, { fill: fill(open ? s.turn : p), turn, depth: .4,
          sx: s.changed?.[0] === i ? Math.min(1, .5 + t * 3) : 1, sy: selected ? 1.5 : 1 })
      })
      for (let i = 0; i < 36; i++) paper(c, pin, 50 + i % 6 * 100, 50 + Math.floor(i / 6) * 100, { fill: ink, depth: .4 })
    },
  }
}
