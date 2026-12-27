import { catalog } from '../catalog'
import { face, hearts } from '../../shared/canvas'
import { ARC, COOLDOWN, ORBIT, SHIELD, WARNING, distance, ready, type Burst, type State } from './rules'

const { main, counter, field } = catalog.ayna
export type Effect = Burst & { age: number }

export function draw(c: CanvasRenderingContext2D, w: number, h: number, s: State, effects: Effect[], reduce: boolean, mobile: boolean) {
  c.clearRect(0, 0, w, h)
  const scale = Math.min(w / 655, h / 810)
  const margin = Math.min(32, w * .05, h * .055)
  const font = Math.min(18, w / 23, h / 18)
  function label(text: string, x: number, y: number, color = main, size = font) {
    c.font = face(size)
    c.fillStyle = color
    c.fillText(text, x, y, w - 2 * margin)
  }
  function arc(r: number, color: string, width = 1, from = 0, to = Math.PI * 2) {
    c.beginPath()
    c.arc(0, 0, r, from, to)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  function dot(x: number, y: number, r: number, color: string) {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }

  c.textBaseline = 'middle'
  c.textAlign = 'left'
  const left = 64
  const center = w / 2 + (left - margin) / 2
  hearts(c, left, margin - font * .6, s.lives, main, font / 14)
  c.textAlign = 'right'
  label(s.score + ' PUAN', w - margin, margin)
  c.textAlign = 'center'
  label('DALGA ' + s.wave, center, margin, main)
  const hint = s.pause ? 'Dalga tamamlandı' : effects.some(e => e.kind === 'reflect') ? 'Tam sektirme ×' + s.combo :
    s.target !== null ? 'Kalkanı sabit tut' :
    s.cooldown ? 'Bekle…' : s.turrets.some(t => ready(s, t)) ? 'Şimdi sektir!' :
    s.time < 840 && mobile ? 'Halka çıkınca SEKTİR’e dokun.' :
    s.time < 840 ? 'Halka çıkınca tıkla veya Boşluk’a bas.' :
    'KOMBO ×' + Math.max(1, s.combo)
  label(hint, w / 2, h - margin, s.cooldown ? counter : main, font * .88)

  c.save()
  c.translate(w / 2, h / 2)
  c.scale(scale, scale)
  for (const e of effects) {
    if (!reduce && (e.kind === 'hit' || e.kind === 'break')) {
      c.translate(Math.sin(e.age) * (e.kind === 'hit' ? 8 : 3) * (1 - e.age / 36), 0)
    }
  }
  arc(ORBIT, main + '50', 2)
  for (const t of s.turrets) {
    c.save()
    c.rotate(t.angle)
    const warning = t.ticks > t.flight && t.ticks <= t.flight + WARNING
    const color = t.flight < 100 ? main : counter
    if (warning) {
      c.fillStyle = color + '55'
      c.fillRect(SHIELD, -1, ORBIT - SHIELD, 2)
    }
    if (t.ticks <= t.flight) {
      const returning = t.ticks <= 0 && !t.missed
      const x = distance(t)
      if (!reduce) {
        c.fillStyle = color
        c.fillRect(x, -2, returning ? -65 : 38, 4)
      }
      dot(x, 0, returning ? 13 : 8, color)
      if (ready(s, t)) {
        c.save()
        c.translate(x, 0)
        arc(17, main, 4)
        c.restore()
      }
      if (returning) dot(x, 0, 7, field)
    }
    c.translate(ORBIT, 0)
    if (warning) arc(31, color, 3, 0, 2 * Math.PI * (1 - (t.ticks - t.flight) / WARNING))
    c.rotate(Math.PI / 4)
    c.fillStyle = color
    c.fillRect(-14, -14, 28, 28)
    if (t.hp > 1) {
      c.strokeStyle = main
      c.lineWidth = 4
      c.strokeRect(-21, -21, 42, 42)
    }
    dot(0, 0, warning ? 9 : 5, field)
    c.restore()
  }

  arc(SHIELD, main + '55')
  c.save()
  c.rotate(s.angle)
  c.lineCap = 'round'
  arc(SHIELD, main, 10, -ARC, ARC)
  dot(0, 0, 14, main)
  dot(0, 0, 7, field)
  c.restore()
  if (s.cooldown) arc(24, counter, 3, 0, 2 * Math.PI * s.cooldown / COOLDOWN)
  if (!reduce) for (const e of effects) {
    c.save()
    c.rotate(e.angle)
    c.translate(e.radius, 0)
    c.globalAlpha = 1 - e.age / 36
    const color = e.kind === 'hit' ? counter : main
    for (let i = 0; i < 12; i++) {
      c.rotate(Math.PI / 6)
      dot(5 + e.age * (1 + (i % 3) / 2), 0, 2.5, color)
    }
    c.restore()
  }
  c.restore()
}
