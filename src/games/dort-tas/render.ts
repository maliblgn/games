import { type Board, pieces } from '../../shared/TurnMatch'
import { circle, slab, paper } from '../../stage/paper'
import { face } from '../../shared/canvas'

export function board(): Board {
  const { ink, token, fill } = pieces('dort-tas')
  const rack = slab(574, 494, 24), foot = slab(104, 24), hole = circle(35)
  const point = (i: number): [number, number] => [60 + i % 7 * 80, 122 + Math.floor(i / 7) * 80]
  for (let i = 0; i < 42; i++) {
    const [x, y] = point(i)
    rack.addPath(hole, new DOMMatrix().translate(x - 300, y - 322))
  }
  return {
    point, hit: x => Math.floor((x - 20) / 80),
    draw(c, s, legal, focus, t) {
      for (const x of [80, 520]) paper(c, foot, x, 572, { fill: ink })
      c.font = face(27, 850)
      c.textAlign = 'center'
      for (let i = 0; i < 7; i++) {
        const x = point(i)[0]
        if (focus === i && legal.includes(i)) paper(c, hole, x, 38, { fill: fill(s.turn), sx: .83 })
        c.fillStyle = focus === i && legal.includes(i) ? '#fffdf6' : ink
        c.fillText(String(i + 1), x, 47)
      }
      s.cells.forEach((p, i) => {
        const [x, y] = point(i)
        if (p === -1) paper(c, hole, x, y, { fill: '#fffdf6', depth: 0 })
        else token(c, x, s.changed?.[0] === i ? 32 + (y - 32) * Math.min(1, t * t * 1.3) : y, p)
      })
      paper(c, rack, 300, 322, { fill: '#f4b92e', depth: 1.3 })
      if (s.win && t > .86) for (const i of s.win) {
        const [x, y] = point(i)
        paper(c, hole, x, y, { fill: ink, sx: 1.16 })
        token(c, x, y, s.cells[i], .92)
      }
    },
  }
}
