import { catalog } from '../catalog'
import { face, half, height, hidden, maxSpeed, radius, width, type Event, type Match } from './rules'

const { main, counter, field, on } = catalog['lazer-hokeyi']
// The shared canvas module creates a Path2D at import time, including in headless arena tests.
const font = (size: number, weight = 700) => `${weight} ${size}px Archivo, system-ui, sans-serif`
const colors = [main, counter]
const white = '#fff'
const mid = width / 2
type Flash = Event & { age: number }

export function renderer(c: CanvasRenderingContext2D) {
  let flashes: Flash[] = []
  const trails: { x: number, y: number }[][] = [[], []]

  function disc(x: number, y: number, r: number, color: string) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }

  return (state: Match, events: Event[], dt: number, reduced: boolean) => {
    flashes = reduced ? [] : flashes.filter(f => (f.age += dt) < .6)
    if (!reduced) for (const event of events) flashes.push({ ...event, age: 0 })
    const goal = flashes.find(f => f.kind === 'goal')
    const wave = goal ? (1 - goal.age / .6) ** 2 : 0
    c.save()
    c.fillStyle = field
    c.fillRect(0, 0, width, height)
    if (goal) c.translate(Math.sin(goal.age * 90) * wave * 8, Math.cos(goal.age * 120) * wave * 5)
    c.fillStyle = white
    c.fillRect(mid - 3, 0, 6, height)
    c.strokeStyle = white
    c.lineWidth = 6
    c.beginPath()
    c.arc(mid, height / 2, 94, 0, Math.PI * 2)
    c.stroke()
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    state.paddles.forEach((p, i) => {
      const color = colors[i]
      const x = i ? width - face + radius : face - radius - 16
      const center = mid * (i + .5)
      c.fillStyle = color
      c.font = font(115 + (goal?.side === i ? wave * 32 : 0), 850)
      c.fillText(String(p.score), center, height / 2)
      c.fillStyle = color
      for (const y of [2, height - 6]) c.fillRect(i * mid, y, mid, 4)
      const size = half(p.grow)
      c.beginPath()
      c.roundRect(x, p.y - size, 16, size * 2, 8)
      c.fill()
      if (p.grow) {
        c.font = font(26)
        c.fillStyle = on
        c.fillText('Uzun raket', center, 33)
        c.fillStyle = color
        c.fillRect(center - 78, 50, 156 * p.grow / 6, 6)
      }
    })

    if (state.orb) {
      const { kind, y } = state.orb
      disc(mid, y, 25, on)
      c.fillStyle = white
      if (kind === 'grow') {
        c.fillRect(mid - 5, y - 18, 10, 36)
      } else if (kind === 'double') {
        disc(mid - 9, y, 7, white)
        disc(mid + 9, y, 7, white)
      } else {
        c.beginPath()
        c.arc(mid, y, 15, 0, Math.PI * 2)
        c.strokeStyle = white
        c.setLineDash([8, 5])
        c.stroke()
        c.setLineDash([])
      }
      c.font = font(26)
      c.fillStyle = on
      c.fillText({ grow: 'Uzun raket', double: 'Çift top', ghost: 'Gizli top' }[kind], mid, y - 48)
    }
    if (state.balls.some(hidden)) {
      c.font = font(28, 800)
      c.fillStyle = on
      c.fillText('Top gizli', mid, height - 32)
    }

    if (state.wait > 0) trails.forEach(t => t.length = 0)
    state.balls.forEach((b, i) => {
      const trail = trails[i]
      const cloaked = hidden(b)
      if (cloaked) {
        trail.length = 0
        if (reduced || b.ghost < .435) return
        c.globalAlpha = (b.ghost - .435) / .045
      }
      const heat = (b.speed - 480) / (maxSpeed - 480)
      if (!reduced && !state.wait && !cloaked) {
        trail.unshift({ x: b.x, y: b.y })
        trail.splice(7 + Math.floor(heat * 12))
        trail.forEach((point, j) => {
          const fade = 1 - j / trail.length
          c.globalAlpha = fade * .58
          disc(point.x, point.y, radius * fade, on)
        })
        c.globalAlpha = 1
      }
      disc(b.x, b.y, radius + 2, white)
      disc(b.x, b.y, radius, on)
      if (heat > .35 || Math.abs(b.spin) > .35) disc(b.x, b.y, heat > .9 ? 7 : 4, white)
      c.globalAlpha = 1
    })

    for (const f of flashes) {
      const burst = f.kind === 'goal'
      const color = f.side === undefined ? on : colors[f.side]
      c.globalAlpha = (1 - f.age / .6) ** 2
      c.fillStyle = color
      if (f.kind === 'wall') c.fillRect(f.x - 45, f.y - 6, 90, 12)
      c.strokeStyle = color
      c.beginPath()
      c.arc(f.x, f.y, 10 + f.age * (burst ? 430 : 125), 0, Math.PI * 2)
      c.stroke()
      for (let j = 0; j < (burst ? 86 : 22); j++) {
        const d = f.age * (100 + j * 71 % 260) * (burst ? 1.8 : 1)
        c.fillRect(f.x + Math.cos(j * 2.4) * d, f.y + Math.sin(j * 2.4) * d, 5, 4)
      }
    }
    c.restore()
  }
}
