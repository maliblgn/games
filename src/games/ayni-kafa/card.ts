import { brand } from '../../shared/Brand'
import { face } from '../../shared/canvas'
import { giveCard } from '../../shared/card'
import { paper, slab } from '../../stage/paper'
import { catalog } from '../catalog'
import { bubble, smile } from './bubbles'
import { result, type Pair } from './rules'

export function share(answers: Pair[], names?: [string, string]) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1080
  const c = canvas.getContext('2d')!
  const { field, on, main, counter } = catalog['ayni-kafa']
  const { percent, title } = result(answers)
  c.fillStyle = field
  c.fillRect(0, 0, 1080, 1080)
  paper(c, slab(944, 770, 30), 540, 560, { fill: main, turn: -.04 })
  paper(c, slab(944, 770, 30), 540, 560, { fill: '#fffdf6', turn: .015 })
  c.textAlign = 'center'
  for (const side of [-1, 1]) {
    const x = 540 + side * 102, y = 154 + side * 18
    const turn = side * .16, sx = .59 * side
    paper(c, new Path2D(bubble), x, y, { fill: side < 0 ? main : counter, turn, sx, sy: .59 })
    paper(c, new Path2D(smile), x, y, { fill: '#fffdf6', turn, sx, sy: .59, depth: .2 })
  }
  c.fillStyle = on
  c.font = face(58, 850)
  c.fillText('Aynı Kafa', 540, 375)
  c.font = face(202, 900)
  c.fillText('%' + percent, 540, 570)
  c.font = face(54)
  c.fillText(title, 540, 666, 860)
  if (names) {
    c.font = face(42, 800)
    c.fillStyle = main
    c.fillText(names[0], 327, 762, 390)
    c.fillStyle = counter
    c.fillText(names[1], 753, 762, 390)
    c.fillStyle = on
    c.fillText('+', 540, 762)
  }
  answers.forEach(([a, b], i) => {
    const x = 180 + i * 80
    const y = names ? 855 : 810
    paper(c, slab(64, 64, 8), x, y, { fill: a === b ? main : counter })
    c.fillStyle = '#fffdf6'
    c.font = face(46, 850)
    c.fillText(a === b ? '=' : '≠', x, y + 14)
  })
  c.fillStyle = on
  c.font = face(48, 850)
  c.fillText(brand, 540, 1030)
  return giveCard(canvas, 'ayni-kafa', 'Aynı Kafa · %' + percent + ' uyum · ' + title)
}
