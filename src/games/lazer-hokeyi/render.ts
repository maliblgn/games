import { face, half, height, hidden, maxSpeed, radius, width, type Event, type Match } from './rules'

const colors = ['#10b981', '#a855f7']
const gold = '#facc15'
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

  function glow(color: string, blur = 16) {
    c.shadowColor = color
    c.shadowBlur = blur
    c.fillStyle = color
  }

  return (state: Match, events: Event[], dt: number, reduced: boolean) => {
    flashes = reduced ? [] : flashes.filter(f => (f.age += dt) < .6)
    if (!reduced) for (const event of events) flashes.push({ ...event, age: 0 })
    const goal = flashes.find(f => f.kind === 'goal')
    const wave = goal ? (1 - goal.age / .6) ** 2 : 0
    c.save()
    c.fillStyle = '#09090b'
    c.fillRect(0, 0, width, height)
    if (goal) c.translate(Math.sin(goal.age * 90) * wave * 8, Math.cos(goal.age * 120) * wave * 5)
    const tint = c.createLinearGradient(0, 0, width, 0)
    tint.addColorStop(0, '#10b98126')
    tint.addColorStop(.5, '#09090b')
    tint.addColorStop(1, '#a855f726')
    c.fillStyle = tint
    c.fillRect(0, 0, width, height)
    c.fillStyle = '#ffffff18'
    for (let x = 0; x < width; x += 30)
      for (let y = 0; y < height; y += 30) c.fillRect(x, y, 2, 2)
    c.fillStyle = '#ffffff45'
    for (let y = 0; y < height; y += 20)
      c.fillRect(mid - 2 + wave * 22 * Math.sin(y / 28 - wave * 14), y, 4, 10)
    c.strokeStyle = '#ffffff20'
    c.lineWidth = 3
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
      c.globalAlpha = .32 + (goal?.side === i ? wave * .5 : 0)
      c.font = '900 ' + (196 + (goal?.side === i ? wave * 42 : 0)) + 'px monospace'
      c.fillText(String(p.score), center, height / 2)
      c.globalAlpha = 1
      glow(color)
      for (const y of [2, height - 6]) c.fillRect(i * mid, y, mid, 4)
      const size = half(p.grow)
      c.beginPath()
      c.roundRect(x, p.y - size, 16, size * 2, 8)
      c.fill()
      c.shadowBlur = 0
      c.fillStyle = '#f3ffff'
      c.fillRect(x + 6, p.y - size + 7, 4, size * 2 - 14)
      if (p.grow) {
        c.font = 'bold 21px monospace'
        c.fillText('UZUN RAKET', center, 33)
        c.fillStyle = color
        c.fillRect(center - 78, 50, 156 * p.grow / 6, 6)
      }
    })

    if (state.orb) {
      const { kind, y } = state.orb
      glow(gold)
      disc(mid, y, 25, gold)
      c.shadowBlur = 0
      disc(mid, y, 22, '#151322')
      c.font = 'bold 29px monospace'
      c.fillStyle = gold
      c.fillText({ grow: '↕', double: '×2', ghost: '◌' }[kind], mid, y)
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
      const color = heat > .9 ? '#ffffff' : heat > .35 || Math.abs(b.spin) > .35 ? '#ff7828' : gold
      if (!reduced && !state.wait && !cloaked) {
        trail.unshift({ x: b.x, y: b.y })
        trail.splice(7 + Math.floor(heat * 12))
        trail.forEach((point, j) => {
          const fade = 1 - j / trail.length
          c.globalAlpha = fade * .58
          disc(point.x, point.y, radius * fade, color)
        })
        c.globalAlpha = 1
      }
      glow(color, 22)
      disc(b.x, b.y, radius, color)
      disc(b.x, b.y, 7, '#fffde6')
      c.shadowBlur = 0
      c.globalAlpha = 1
    })

    for (const f of flashes) {
      const burst = f.kind === 'goal'
      const color = f.side === undefined ? gold : colors[f.side]
      c.globalAlpha = (1 - f.age / .6) ** 2
      glow(color)
      if (f.kind === 'wall') c.fillRect(f.x - 45, f.y - 6, 90, 12)
      c.strokeStyle = color
      c.beginPath()
      c.arc(f.x, f.y, 10 + f.age * (burst ? 430 : 125), 0, Math.PI * 2)
      c.stroke()
      c.shadowBlur = 0
      for (let j = 0; j < (burst ? 86 : 22); j++) {
        const d = f.age * (100 + j * 71 % 260) * (burst ? 1.8 : 1)
        c.fillRect(f.x + Math.cos(j * 2.4) * d, f.y + Math.sin(j * 2.4) * d, 5, 4)
      }
    }
    c.restore()
  }
}
