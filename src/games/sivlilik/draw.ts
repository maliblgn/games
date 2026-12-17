import { ARCH, GROUND, HEIGHT, HOMES, LAUNCH_Y, WIDTH, type Point, type Side } from './rules'

type Ctx = CanvasRenderingContext2D
type Fill = string | CanvasGradient
export type Action = 'idle' | 'aim' | 'charge' | 'throw' | 'happy' | 'win' | 'lose'
// age is the number of seconds since the action began.
export type Pose = { action: Action, age: number, charge: number }

const unit = (i: number, k: number) => Math.abs((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1)

function shape(ctx: Ctx, color: Fill, points: number[]) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
  ctx.closePath()
  ctx.fill()
}

function oval(ctx: Ctx, color: Fill, x: number, y: number, rx: number, ry: number) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
}

export function lantern(ctx: Ctx, x: number, y: number, size: number, alpha = 1) {
  ctx.save()
  ctx.globalAlpha = alpha
  const glow = ctx.createRadialGradient(x, y, 0, x, y, size * 2.6)
  glow.addColorStop(0, '#fbbf2477')
  glow.addColorStop(1, '#f59e0b00')
  oval(ctx, glow, x, y, size * 2.6, size * 2.6)
  shape(ctx, '#f59e0b', [x - size * .55, y - size, x + size * .55, y - size, x + size * .75, y + size * .7, x - size * .75, y + size * .7])
  shape(ctx, '#fde68a', [x - size * .25, y - size * .5, x + size * .25, y - size * .5, x + size * .35, y + size * .6, x - size * .35, y + size * .6])
  shape(ctx, '#92400e', [x - size * .5, y + size * .7, x + size * .5, y + size * .7, x + size * .3, y + size, x - size * .3, y + size])
  ctx.restore()
}

export function sky(ctx: Ctx, time: number, wind: number, festive: boolean) {
  const night = ctx.createLinearGradient(0, 0, 0, HEIGHT)
  night.addColorStop(0, '#0b1120')
  night.addColorStop(.6, '#1e2348')
  night.addColorStop(1, '#7c3f1d')
  ctx.fillStyle = night
  ctx.fillRect(-20, -20, WIDTH + 40, HEIGHT + 40)
  for (let i = 0; i < 90; i++) {
    ctx.globalAlpha = .25 + .5 * Math.abs(Math.sin(time * .7 + i))
    oval(ctx, '#fef9c3', unit(i, 1) * WIDTH, unit(i, 2) * 300, 1.1, 1.1)
  }
  ctx.globalAlpha = 1
  oval(ctx, '#fef3c7', 812, 78, 30, 30)
  oval(ctx, '#151c38', 800, 70, 28, 28)
  const count = festive ? 90 : 34
  for (let i = 0; i < count; i++) {
    const depth = .3 + unit(i, 3) * .7
    const rise = (unit(i, 4) * 640 + time * (festive ? 55 : 16) * depth) % 640
    const x = ((unit(i, 5) * 1100 + time * wind * 24 * depth) % 1100 + 1100) % 1100 - 50
    lantern(ctx, x + Math.sin(time + i) * 6 * depth, 560 - rise, 3 + depth * 7, .25 + depth * .6)
  }
}

export function skyline(ctx: Ctx) {
  // Alaeddin Hill with its mosque.
  ctx.fillStyle = '#131a33'
  ctx.beginPath()
  ctx.moveTo(560, GROUND)
  ctx.quadraticCurveTo(780, 300, 1040, GROUND)
  ctx.fill()
  ctx.fillRect(700, 372, 150, 40)
  for (let i = 0; i < 4; i++) oval(ctx, '#131a33', 720 + i * 36, 372, 17, 13)
  ctx.fillRect(850, 320, 12, 90)
  shape(ctx, '#131a33', [848, 320, 856, 296, 864, 320])
  // The Green Dome: a fluted cone on a tiled drum, beside its minaret.
  ctx.fillStyle = '#18213f'
  ctx.fillRect(170, 420, 230, 80)
  for (let i = 0; i < 3; i++) oval(ctx, '#18213f', 320 + i * 30, 420, 15, 12)
  ctx.fillRect(232, 330, 66, 100)
  ctx.fillStyle = '#115e59'
  ctx.fillRect(232, 356, 66, 14)
  shape(ctx, '#0f766e', [224, 332, 265, 226, 306, 332])
  for (let i = -2; i <= 2; i++) shape(ctx, '#14b8a6', [265, 230, 265 + i * 15 - 3, 330, 265 + i * 15 + 3, 330])
  oval(ctx, '#eab308', 265, 222, 4, 6)
  ctx.fillStyle = '#eab308'
  ctx.fillRect(264, 202, 2, 16)
  ctx.fillStyle = '#18213f'
  ctx.fillRect(382, 282, 18, 140)
  ctx.fillRect(376, 318, 30, 7)
  shape(ctx, '#0f766e', [380, 282, 391, 244, 402, 282])
  ;[190, 212, 320, 348, 720, 756, 792, 824].forEach((x, i) => oval(ctx, '#fbbf24', x, i < 4 ? 452 : 394, 3, 7))
}

// The Seljuk stone arch between the two players.
export function arch(ctx: Ctx) {
  const { left, right, top } = ARCH
  ctx.fillStyle = '#8b6f52'
  ctx.fillRect(left, top, right - left, GROUND - top)
  ctx.strokeStyle = '#5b4633'
  ctx.lineWidth = 1.5
  for (let y = top + 18; y < GROUND; y += 18) {
    ctx.beginPath()
    ctx.moveTo(left, y)
    ctx.lineTo(right, y)
    for (let x = left + (y % 36 ? 14 : 28); x < right; x += 28) {
      ctx.moveTo(x, y)
      ctx.lineTo(x, y - 18)
    }
    ctx.stroke()
  }
  const middle = (left + right) / 2
  ctx.fillStyle = '#10162b'
  ctx.beginPath()
  ctx.moveTo(left + 14, GROUND)
  ctx.lineTo(left + 14, 430)
  ctx.quadraticCurveTo(left + 16, 394, middle, 374)
  ctx.quadraticCurveTo(right - 16, 394, right - 14, 430)
  ctx.lineTo(right - 14, GROUND)
  ctx.fill()
  ctx.fillStyle = '#b08d64'
  ctx.fillRect(left - 8, top - 10, right - left + 16, 14)
  shape(ctx, '#0f766e', [middle, top + 14, middle + 12, top + 30, middle, top + 46, middle - 12, top + 30])
}

export function ground(ctx: Ctx) {
  ctx.fillStyle = '#2a1a1f'
  ctx.fillRect(-20, GROUND, WIDTH + 40, HEIGHT - GROUND + 20)
  ctx.fillStyle = '#4a2f2a'
  ctx.fillRect(-20, GROUND, WIDTH + 40, 8)
  for (let x = 20; x < WIDTH; x += 64) oval(ctx, '#3b2628', x, GROUND + 32, 22, 7)
}

// Side 0 is Mevlana, side 1 is Sultan Alaeddin; the second is mirrored to face left.
export function character(ctx: Ctx, side: Side, time: number, pose: Pose) {
  const mood = {
    cheer: pose.action === 'happy' || pose.action === 'win' ? Math.max(.1, 1.5 - pose.age % 1.5) : 0,
    charge: pose.charge, active: pose.action === 'aim' || pose.action === 'charge',
  }
  const jump = mood.cheer > 0 ? Math.abs(Math.sin(mood.cheer * 9)) * 26 * Math.min(1, mood.cheer) : 0
  ctx.save()
  ctx.translate(HOMES[side], GROUND - jump + Math.sin(time * 2 + side * 2) * 1.5)
  oval(ctx, '#00000055', 0, jump + 2, 46, 8)
  if (side) ctx.scale(-1, 1)
  const robe = side ? '#b91c1c' : '#10b981'
  shape(ctx, robe, [-44, 0, -24, -88, 24, -88, 44, 0])
  shape(ctx, side ? '#1e3a8a' : '#047857', [-12, -88, 12, -88, 17, 0, -17, 0])
  ctx.fillStyle = side ? '#eab308' : '#0d9488'
  ctx.fillRect(-29, -50, 58, 9)
  ctx.fillRect(-44, -6, 88, 6)
  if (side) for (let i = 0; i < 4; i++) oval(ctx, '#fde047', 0, -80 + i * 19, 3, 3)
  oval(ctx, '#f1c9a5', 0, -106, 21, 22)
  const beard = side ? '#3b2314' : '#e7e5e4'
  shape(ctx, beard, [-19, -103, -11, -90, 0, side ? -74 : -62, 13, -90, 20, -103, 8, -95, -8, -95])
  oval(ctx, beard, 3, -97, 11, 4)
  ctx.strokeStyle = '#3b2314'
  ctx.lineWidth = 2.5
  for (const x of [-4, 12]) {
    ctx.beginPath()
    if (mood.cheer > 0) ctx.arc(x, -108, 4, Math.PI, 0)
    else ctx.arc(x, -109, 2, 0, Math.PI * 2)
    ctx.stroke()
  }
  if (side) {
    shape(ctx, '#eab308', [-24, -122, -28, -150, -12, -140, 0, -160, 12, -140, 28, -150, 24, -122])
    ctx.fillStyle = '#a16207'
    ctx.fillRect(-25, -128, 50, 9)
    oval(ctx, '#38bdf8', 0, -138, 5, 6)
    shape(ctx, '#3b2314', [-23, -120, -28, -96, -18, -104])
  } else {
    // Tall felt sikke wrapped with a turban.
    shape(ctx, '#b08150', [-17, -122, -12, -166, -4, -172, 6, -172, 14, -166, 19, -122])
    oval(ctx, '#065f46', 0, -124, 25, 9)
    oval(ctx, '#047857', 0, -131, 21, 6)
  }
  // The arm winds back while the throw is charging.
  ctx.save()
  ctx.translate(16, -76)
  ctx.rotate(mood.cheer > 0 ? -1.4 : mood.active ? -.25 - mood.charge * 1.5 : .7)
  shape(ctx, robe, [-6, -9, 26, -7, 28, 7, -6, 10])
  oval(ctx, '#f1c9a5', 33, 0, 8, 7)
  ctx.restore()
  ctx.restore()
}

export function gauge(ctx: Ctx, side: Side, power: number) {
  const x = HOMES[side], facing = side ? -1 : 1
  const from = side ? 0 : Math.PI
  const sweep = Math.PI * (side ? -1 : 1)
  ctx.lineCap = 'round'
  ctx.lineWidth = 10
  ctx.strokeStyle = '#ffffff30'
  ctx.beginPath()
  ctx.arc(x, GROUND - 96, 96, from, from + sweep, !!side)
  ctx.stroke()
  ctx.strokeStyle = power > .8 ? '#fb7185' : power > .5 ? '#f59e0b' : '#34d399'
  ctx.beginPath()
  ctx.arc(x, GROUND - 96, 96, from, from + sweep * Math.max(.02, power), !!side)
  ctx.stroke()
  // Short hint of the fixed throwing angle.
  ctx.setLineDash([2, 12])
  ctx.lineWidth = 5
  ctx.strokeStyle = '#fef3c7'
  ctx.beginPath()
  ctx.moveTo(x + facing * 44, LAUNCH_Y - 12)
  ctx.lineTo(x + facing * 96, LAUNCH_Y - 78)
  ctx.stroke()
  ctx.setLineDash([])
}

// Mevlana sends a rose with sugar, the Sultan a golden apple with a wish lantern.
export function treat(ctx: Ctx, side: Side, x: number, y: number, size: number, spin: number) {
  ctx.save()
  if (side) {
    lantern(ctx, x + 9 * size, y - 3 * size, 8 * size)
    ctx.translate(x - 8 * size, y + 4 * size)
    ctx.rotate(spin)
    oval(ctx, '#eab308', 0, 0, 10 * size, 10 * size)
    oval(ctx, '#fef08a', -3 * size, -3 * size, 3 * size, 3 * size)
    oval(ctx, '#15803d', 4 * size, -11 * size, 5 * size, 2.5 * size)
  } else {
    ctx.translate(x, y)
    ctx.rotate(spin)
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3)
      oval(ctx, '#fb7185', 9 * size, 0, 8 * size, 4.5 * size)
    }
    oval(ctx, '#fff7ed', 0, 0, 7 * size, 7 * size)
    oval(ctx, '#f9a8d4', 0, 0, 3 * size, 3 * size)
  }
  ctx.restore()
}

export function trail(ctx: Ctx, side: Side, points: Point[]) {
  points.forEach((p, i) => {
    const t = i / points.length
    ctx.globalAlpha = t * .7
    oval(ctx, side ? '#fde047' : '#5eead4', p.x, p.y, 1 + t * 6, 1 + t * 6)
  })
  ctx.globalAlpha = 1
}

export function petals(ctx: Ctx, time: number, wind: number) {
  for (let i = 0; i < 14; i++) {
    const x = ((unit(i, 8) * 1100 + time * (wind * 90 + 6)) % 1100 + 1100) % 1100 - 50
    const y = (unit(i, 9) * 500 + time * 28) % 500
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(time * 2 + i)
    ctx.globalAlpha = .75
    oval(ctx, '#f472b6', 0, 0, 6, 3)
    ctx.restore()
  }
}

export type Spark = Point & { vx: number, vy: number, life: number, color: string }

export function burst(sparks: Spark[], at: Point, amount: number) {
  const colors = ['#fde047', '#f59e0b', '#fb7185', '#fef3c7', '#34d399']
  for (let i = 0; i < amount; i++) {
    const angle = Math.random() * Math.PI * 2, speed = 40 + Math.random() * 230
    sparks.push({ x: at.x, y: at.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 80,
      life: .5 + Math.random() * .8, color: colors[i % colors.length] })
  }
}

export function sparkle(ctx: Ctx, sparks: Spark[], dt: number) {
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i]
    s.life -= dt
    if (s.life <= 0) {
      sparks.splice(i, 1)
      continue
    }
    s.vy += 260 * dt
    s.x += s.vx * dt
    s.y += s.vy * dt
    ctx.globalAlpha = Math.min(1, s.life * 2)
    oval(ctx, s.color, s.x, s.y, 3.5, 3.5)
  }
  ctx.globalAlpha = 1
}
