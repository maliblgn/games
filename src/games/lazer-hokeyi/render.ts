import { paper, drawScraps, moveScraps, tear, type Scrap } from '../../stage/paper'
import { shade } from '../../stage/color'
import { face as font } from '../../shared/canvas'
import { catalog } from '../catalog'
import { face, half, height, hidden, maxSpeed, radius, width, type Event, type Match } from './rules'

const { main, counter, field, on } = catalog['lazer-hokeyi']
const colors = [main, counter]
const white = '#fffdf6'
const marking = shade(field, -.13)
const top = shade(on, .16)
const mid = width / 2
type Flash = Event & { age: number }

export function renderer(c: CanvasRenderingContext2D, online = false) {
  const rink = new Path2D('M-464-270H464Q480-270 480-254V254Q480 270 464 270H-464Q-480 270-480 254V-254Q-480-270-464-270Z')
  const puck = new Path2D('M-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0Z')
  const paddle = new Path2D('M-8-46a8 8 0 0 1 16 0v92a8 8 0 0 1-16 0Z')
  let scraps: Scrap[] = []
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
    c.clearRect(0, 0, width, height)
    paper(c, rink, mid, height / 2, { fill: white, depth: 0, alpha: .78 })
    if (goal) c.translate(Math.sin(goal.age * 90) * wave * 8, Math.cos(goal.age * 120) * wave * 5)
    c.fillStyle = marking
    c.fillRect(mid - 3, 0, 6, height)
    c.strokeStyle = marking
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
      if (online) {
        c.fillStyle = color
        c.font = font(80 + (goal?.side === i ? wave * 32 : 0), 850)
        c.fillText(String(p.score), center, height / 2)
      }
      c.fillStyle = color
      for (const y of [0, height - 9]) c.fillRect(i * mid, y, mid, 9)
      const hit = flashes.find(f => f.kind === 'hit' && f.side === i)
      paper(c, paddle, x + 8, p.y, { fill: color, sx: 1 + Math.max(0, .45 - (hit?.age ?? 1) * 3), sy: half(p.grow) / 54 })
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
      paper(c, puck, mid, y, { fill: on, sx: 25 })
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
      paper(c, puck, b.x, b.y + 3, { fill: on, sx: radius, alpha: c.globalAlpha })
      paper(c, puck, b.x, b.y - 2, { fill: top, depth: 0, sx: radius, alpha: c.globalAlpha })
      if (heat > .35 || Math.abs(b.spin) > .35) disc(b.x, b.y, heat > .9 ? 7 : 4, white)
      c.globalAlpha = 1
    })

    if (!reduced) for (const e of events) {
      const burst = e.kind === 'goal'
      scraps.push(...tear(e.x, e.y, e.side === undefined ? on : colors[e.side], burst ? 32 : 7, burst ? 440 : 170))
    }
    scraps = reduced ? [] : moveScraps(scraps, dt)
    drawScraps(c, scraps)
    c.restore()
  }
}
