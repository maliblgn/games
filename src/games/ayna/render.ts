import { ARC, COOLDOWN, ORBIT, SHIELD, WARNING, distance, ready, type Burst, type State } from './rules'

const cyan = '#55f5ed'
const rose = '#ff577f'
const gold = '#ffcb71'
const white = '#edffff'
export type Effect = Burst & { age: number }

export function draw(c: CanvasRenderingContext2D, w: number, h: number, s: State, effects: Effect[], reduce: boolean, mobile: boolean) {
  c.clearRect(0, 0, w, h)
  const scale = Math.min(w / 655, h / 810)
  const margin = Math.min(32, w * .05, h * .055)
  const font = Math.min(18, w / 23, h / 18)
  function label(text: string, x: number, y: number, color = white, size = font) {
    c.font = 'bold ' + size + 'px monospace'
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
  const left = mobile ? 56 : margin
  const center = w / 2 + (left - margin) / 2
  label('CAN', left, margin, rose)
  for (let i = 0; i < 3; i++) {
    c.fillStyle = i < s.lives ? rose : '#383450'
    c.fillRect(left + (2.4 + i) * font, margin - font * .4, font * .7, font * .8)
  }
  c.textAlign = 'right'
  label(s.score + ' PUAN', w - margin, margin)
  c.textAlign = 'center'
  label('DALGA ' + s.wave, center, margin, cyan)
  const hint = s.pause ? 'Dalga tamamlandı' : effects.some(e => e.kind === 'reflect') ? 'Tam sektirme ×' + s.combo :
    s.target !== null ? 'Kalkanı sabit tut' :
    s.cooldown ? 'Bekle…' : s.turrets.some(t => ready(s, t)) ? 'Şimdi sektir!' :
    s.time < 840 && mobile ? 'Mermi turkuaz olunca SEKTİR’e dokun.' :
    s.time < 840 ? 'Mermi turkuaz olunca tıkla veya Boşluk’a bas.' :
    'KOMBO ×' + Math.max(1, s.combo)
  label(hint, w / 2, h - margin, s.cooldown ? gold : cyan, font * .88)

  c.save()
  c.translate(w / 2, h / 2)
  c.scale(scale, scale)
  for (const e of effects) {
    if (!reduce && (e.kind === 'hit' || e.kind === 'break')) {
      c.translate(Math.sin(e.age) * (e.kind === 'hit' ? 8 : 3) * (1 - e.age / 36), 0)
    }
  }
  for (const r of [128, 195, ORBIT, 302]) arc(r, '#798cff27')
  c.save()
  for (let i = 0; i < 96; i++) {
    c.fillStyle = i % 8 ? '#818bbe55' : '#99aaffaa'
    c.fillRect(302, -1, i % 8 ? 4 : 12, 2)
    c.rotate(Math.PI / 48)
  }
  c.restore()

  for (const t of s.turrets) {
    c.save()
    c.rotate(t.angle)
    const warning = t.ticks > t.flight && t.ticks <= t.flight + WARNING
    const color = t.flight < 100 ? gold : rose
    if (warning) {
      c.fillStyle = color + '55'
      c.fillRect(SHIELD, -1, ORBIT - SHIELD, 2)
    }
    if (t.ticks <= t.flight) {
      const returning = t.ticks <= 0 && !t.missed
      const light = returning || ready(s, t) ? cyan : color
      const x = distance(t)
      const tail = c.createLinearGradient(x, 0, x + (returning ? -65 : 38), 0)
      tail.addColorStop(0, light)
      tail.addColorStop(1, light + '00')
      c.fillStyle = tail
      c.fillRect(x, -3, returning ? -65 : 38, 6)
      c.shadowColor = light
      c.shadowBlur = 14
      dot(x, 0, returning ? 13 : 7, light)
      dot(x, 0, returning ? 7 : 3, white)
      c.shadowBlur = 0
    }
    c.translate(ORBIT, 0)
    if (warning) arc(31, color, 3, 0, 2 * Math.PI * (1 - (t.ticks - t.flight) / WARNING))
    c.rotate(Math.PI / 4)
    c.fillStyle = '#211a37'
    c.fillRect(-14, -14, 28, 28)
    c.strokeStyle = color
    c.lineWidth = 3
    c.strokeRect(-14, -14, 28, 28)
    if (t.hp > 1) {
      c.strokeStyle = white
      c.strokeRect(-19, -19, 38, 38)
    }
    dot(0, 0, warning ? 9 : 5, warning ? white : color)
    c.restore()
  }

  arc(SHIELD, '#75efed38')
  c.save()
  c.rotate(s.angle)
  c.lineCap = 'round'
  c.shadowColor = cyan
  c.shadowBlur = 15
  arc(SHIELD, cyan, 8, -ARC, ARC)
  arc(SHIELD, white, 2, -ARC, ARC)
  dot(0, 0, 14, cyan)
  dot(0, 0, 7, white)
  c.restore()
  if (s.cooldown) arc(24, gold, 3, 0, 2 * Math.PI * s.cooldown / COOLDOWN)
  for (const e of effects) {
    c.save()
    c.rotate(e.angle)
    c.translate(e.radius, 0)
    c.globalAlpha = 1 - e.age / 36
    const color = e.kind === 'hit' ? rose : e.kind === 'block' ? white : cyan
    for (let i = 0; i < 12; i++) {
      c.rotate(Math.PI / 6)
      dot(5 + e.age * (1 + (i % 3) / 2), 0, 2.5, color)
    }
    c.restore()
  }
  c.restore()
}
