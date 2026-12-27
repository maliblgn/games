import { paper, slab } from '../../stage/paper'
import { catalog } from '../catalog'
import { face } from '../../shared/canvas'
import { placeCapsule, type Placement, type createWorld } from './rules'
const { field, main, counter } = catalog['gravity-type']
export function painter() {
  const shapes = new Map<number, Path2D>()
  return (c: CanvasRenderingContext2D, w: ReturnType<typeof createWorld>, pulse: number) => {
    const width = c.canvas.clientWidth,
      height = c.canvas.clientHeight - 7
    const size = Math.max(28, Math.min(52, Math.floor(height / 5)))
    c.font = face(Math.floor(size * 0.55), 800)
    c.textBaseline = 'middle'
    const placed: Placement[] = []
    for (const item of w.items) {
      const len = c.measureText(item.word).width,
        b = Math.ceil(len) + 32
      const box = placeCapsule(
        { x: item.x * (width - b), y: item.y * (height - size), width: b },
        placed,
        width,
        height,
        size,
      )
      placed.push(box)
      const key = b * 100 + size
      let shape = shapes.get(key)
      if (!shape) {
        shape = slab(b, size, 9)
        for (const x of [-b / 2, b / 2]) {
          const inset = x - Math.sign(x) * 6
          shape.moveTo(inset + 3, 0)
          shape.arc(inset, 0, 3, 0, Math.PI * 2)
        }
        shapes.set(key, shape)
      }
      const locked = w.lock?.word === item.word
      const prefix = locked ? item.word.slice(0, w.lock!.typed) : ''
      c.save()
      c.translate(box.x + b / 2, box.y + size / 2)
      paper(c, shape, 0, 0, { fill: item.gold ? counter : main, sy: 1 - pulse * 0.08, depth: locked ? 2 : 1 })
      const split = c.measureText(prefix).width
      if (prefix) {
        c.fillStyle = field
        c.fillRect(-len / 2 - 4, -size * 0.38, split + 5, size * 0.76)
        c.fillStyle = main
        c.fillText(prefix, -len / 2, 0)
      }
      c.fillStyle = field
      c.fillText(item.word.slice(prefix.length), -len / 2 + split, 0)
      c.restore()
    }
  }
}
