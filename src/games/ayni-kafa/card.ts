import { brand } from '../../shared/Brand'
import { face } from '../../shared/canvas'
import { giveCard } from '../../shared/card'
import { paper, slab } from '../../stage/paper'
import { catalog } from '../catalog'
import { result, type Pair } from './rules'

export function share(answers: Pair[]) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1080
  const c = canvas.getContext('2d')!
  const { field, on, main, counter } = catalog['ayni-kafa']
  const { percent, title } = result(answers)
  c.fillStyle = field
  c.fillRect(0, 0, 1080, 1080)
  paper(c, slab(942, 780, 30), 540, 499, { fill: main, turn: -.05 })
  paper(c, slab(942, 780, 30), 540, 499, { fill: '#fffdf6', turn: .02 })
  c.textAlign = 'center'
  c.fillStyle = on
  c.font = face(72, 850)
  c.fillText('Aynı Kafa', 540, 255)
  c.font = face(220, 900)
  c.fillText('%' + percent, 540, 525)
  c.font = face(54)
  c.fillText(title, 540, 638, 860)
  answers.forEach(([a, b], i) => {
    const x = 180 + i * 80
    paper(c, slab(64, 64, 8), x, 762, { fill: a === b ? main : counter })
    c.fillStyle = '#fffdf6'
    c.font = face(46, 850)
    c.fillText(a === b ? '=' : '≠', x, 776)
  })
  c.fillStyle = on
  c.font = face(48, 850)
  c.fillText(brand, 540, 1000)
  return giveCard(canvas, 'ayni-kafa', 'Aynı Kafa · %' + percent + ' uyum · ' + title)
}
