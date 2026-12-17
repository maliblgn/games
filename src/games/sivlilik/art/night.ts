import { type Ctx, box, fade, glint, glow, lantern, layer, oval, path, unit } from './paint'

const heavens = layer(-24, -24, 1048, 540, (c) => {
  box(c, fade(c, 0, 0, 0, 460, '#0c1241', '#183575', '#3764a1', '#986ebb', '#ff9981'), -24, -24, 1048, 540)
  glow(c, 295, 138, 325, '#107fbc66')
  // Broken washes of stardust along the diagonal.
  for (let i = 0; i < 460; i++) {
    const x = unit(i, 7) * 1100 - 50
    const y = 220 - x * 0.32 + 105 * (unit(i, 3) + unit(i, 6) - 1)
    oval(c, i % 2 ? '#6afaff06' : '#ac99ff09', x, y, 10 + unit(i, 2) * 75, unit(i, 4) * 30)
  }
  for (let i = 0; i < 1500; i++) {
    const x = unit(i, 1) * 1000
    const y = i % 3 ? unit(i, 2) * 350 : 220 - x * 0.32 + 130 * (unit(i, 5) - 0.5)
    oval(c, i % 4 ? '#cbf8ff80' : '#ffeec1', x, y, 0.22 + unit(i, 8) ** 5 * 1.1)
  }
  glow(c, 755, 100, 195, '#8ef6ff80')
  glow(c, 755, 100, 88, '#fff5bfa0')
  c.translate(755, 100)
  path(
    c,
    'M16 -40 A43 43 0 1 0 42 9 A36 36 0 1 1 16 -40',
    fade(c, 0, -40, 0, 80, '#fffef2', '#fff6bb', '#ffc779'),
  )
  glint(c, 23, -15, 9, '#ffffcf')
  glint(c, 10, -2, 3, '#ffffcf')
})

const clouds = layer(-70, 0, 1140, 380, (c) => {
  for (let i = 0; i < 19; i++) {
    c.save()
    c.translate(unit(i, 1) * 1140 - 70, 145 + unit(i, 6) * 205)
    c.scale(0.4 + unit(i, 2), 0.35 + unit(i, 3))
    path(
      c,
      'M-174 0 Q-128 -6 -92 -5 Q-77 -19 -54 -15 C-35 -45 -4 -42 10 -21 Q36 -28 48 -11 Q67 -13 76 -6 L168 0 Q28 8 -174 0',
      fade(c, 0, -40, 0, 45, '#ffcfca3a', '#b997e119', '#febfcc42'),
    )
    path(c, 'M-96 7 L53 6 L-12 10Z M56 4 L197 7 L76 8Z', '#ffc8cd44')
    c.restore()
  }
})

const mountains = layer(-50, 235, 1100, 280, (c) => {
  for (let j = 0; j < 3; j++) {
    c.beginPath()
    c.moveTo(-50, 515)
    for (let x = -50; x <= 1050; x += 5) {
      c.lineTo(
        x,
        307 + j * 39 + 26 * Math.sin(x * 0.013 + j * 5) + 11 * Math.sin(x * 0.041 + j) + unit(x, j) * 9,
      )
    }
    c.lineTo(1050, 515)
    c.fillStyle = fade(c, 0, 280 + j * 39, 0, 100, ['#545393', '#414282', '#272e67'][j], '#b07697')
    c.fill()
  }
})

export function sky(c: Ctx, time: number, wind: number, festive: boolean) {
  heavens(c)
  for (let i = 0; i < 30; i++)
    glint(c, unit(i, 1) * 1000, unit(i, 2) * 270, 3 + 2 * Math.sin(i + time * 1.8), '#cbf6ff')
  clouds(c, 51 * Math.sin(time * 0.068))
  mountains(c, 9 * Math.sin(time * 0.11))
  for (let i = 0; i < (festive ? 76 : 36); i++) {
    const z = 0.25 + unit(i, 4) * 0.75
    const y = 500 - ((unit(i, 3) * 560 + time * z * (i < 36 ? 21 : 58)) % 560)
    const x = unit(i, 5) * 1000 + z * (Math.sin(time * 0.7 + i) * 10 + wind * 27)
    lantern(c, x, y, 2 + 9 * z * z, 0.35 + 0.62 * z)
  }
}

function needle(c: Ctx, x: number, y: number, s: number) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  const stone = fade(c, -9, 0, 18, 0, '#222452', '#585893', '#b792a5', '#ffd5a0')
  box(c, stone, -8, 65, 16, 212)
  path(c, 'M-10 66 L0 10 L10 66Z', '#203263', '#88aacd', 1)
  path(c, 'M0 10 L9 65 H4Z', '#5290a8')
  box(c, '#ffcf74', -0.8, 0, 1.6, 15)
  oval(c, '#ffdda5', 0, 6, 2.5)
  for (const h of [92, 153]) {
    box(c, '#27224c', -15, h, 30, 5)
    box(c, '#ecad74', -16, h, 32, 1.6)
    for (let j = -12; j <= 12; j += 4) box(c, '#ffe097', j, h - 8, 2, 7)
    for (let j = 0; j < 4; j++) box(c, stone, -14 + j * 2, h + 5 + j * 3, 28 - j * 4, 3)
    glow(c, 0, h - 5, 31, '#ff9b4959')
  }
  c.restore()
}

function shrine(c: Ctx) {
  c.save()
  c.translate(304, 267)
  const drum = fade(c, -44, 0, 88, 0, '#242453', '#535689', '#a0788c', '#efb486')
  box(c, drum, -44, 37, 88, 100)
  for (let i = -36; i <= 36; i += 12) {
    box(c, '#303360', i - 4, 54, 8, 25)
    oval(c, '#ffcf83', i, 58, 2, 4)
    box(c, '#ffcf83', i - 2, 58, 4, 14)
  }
  // Cylindrical tile ribs diminish at the edges.
  for (let i = 0; i < 16; i++) {
    const x = -41 * Math.cos((i * Math.PI) / 16)
    const w = -41 * Math.cos(((i + 1) * Math.PI) / 16) - x
    box(c, fade(c, x, 0, w, 0, '#0b3e64', '#108d97', '#51ead0', '#087081'), x, -21, w + 0.4, 60)
  }
  for (let y = -18; y < 39; y += 5) box(c, '#10234344', -41, y, 82, 0.7)
  box(c, fade(c, -41, 0, 82, 0, '#112050cf', '#06336355', '#ffffff00', '#f9ffd735'), -41, -21, 82, 60)
  path(
    c,
    'M-45 -20 L0 -97 L45 -20 Q0 -14 -45 -20',
    fade(c, -37, 0, 74, 0, '#103467', '#087388', '#13bfae', '#96f2c8'),
  )
  for (let i = -42; i <= 42; i += 6) {
    c.beginPath()
    c.moveTo(0, -95)
    c.lineTo(i, -19)
    c.strokeStyle = '#064a7055'
    c.lineWidth = 1
    c.stroke()
  }
  box(c, '#18426c', -44, 36, 88, 11)
  for (let x = -40; x <= 40; x += 5) glint(c, x, 41, 3, '#ffdc8b')
  path(c, 'M-45 36 H45 M-45 47 H45 M0 -93 V-116', null, '#f8c075', 1.6)
  for (const y of [-97, -103, -109]) oval(c, '#ffdb76', 0, y, 2.6)
  glint(c, 0, -116, 6, '#fff8c8')
  c.restore()
}

function roof(c: Ctx, x: number, y: number, w: number) {
  c.save()
  c.translate(x, y)
  c.scale(w / 80, w / 80)
  path(c, 'M-41 1 Q-34 -31 0 -33 Q34 -31 41 1Z', fade(c, -40, 0, 80, 0, '#23285c', '#48588a', '#9688b2'))
  box(c, '#272550', -44, 0, 88, 55)
  box(c, '#e6aa88', -44, 0, 88, 2)
  box(c, '#fcd383', -1, -43, 2, 11)
  oval(c, '#fcd383', 0, -40, 2)
  for (let i = -30; i <= 30; i += 15) {
    oval(c, '#ffb464', i, 14, 3, 6)
    box(c, '#ffb464', i - 3, 14, 6, 11)
  }
  c.restore()
}

export const skyline = layer(-24, 120, 1048, 390, (c) => {
  needle(c, 199, 192, 0.86)
  needle(c, 400, 222, 0.73)
  shrine(c)
  for (const x of [207, 257, 354, 402]) roof(c, x, 365, 54)
  roof(c, 304, 368, 82)
  needle(c, 670, 237, 0.58)
  path(c, 'M488 440 Q608 332 719 334 Q810 324 1012 441 V510 H488Z', '#292857')
  box(c, '#524169', 682, 312, 139, 32)
  path(c, 'M672 313 L705 299 H787 L832 313Z', '#292658')
  for (let x = 691; x < 820; x += 10) box(c, '#ffc986', x, 321, 4, 10)
  roof(c, 720, 307, 42)
  path(c, 'M755 340 V302 L771 277 L787 302 V340Z', '#53496f')
  path(c, 'M752 303 L771 274 L790 303Z', '#1d315b', '#92779a', 1)
  for (let i = 0; i < 104; i++) {
    const x = 555 + unit(i, 12) * 400
    const y = 359 + Math.pow((x - 750) / 24, 2) + unit(i, 9) * 25
    oval(c, '#222554', x, y, 7 + unit(i, 3) * 13, 12 + unit(i, 4) * 12)
    if (i % 4 === 0) oval(c, '#181e45', x, y, 6, 33)
  }
  for (let j = 0; j < 3; j++) {
    for (let i = 0, x = -50; x < 1050; i++) {
      const w = 26 + unit(i, j) * 42
      const y = 386 + 39 * j + unit(i, 8 + j) * 30
      const wall = ['#474271', '#37315b', '#1f2045'][j]
      box(c, wall, x, y, w, 120)
      box(c, '#1a1b42', x + w * 0.65, y, w * 0.35, 100)
      box(c, wall, x + w * 0.18, y - 21, 6, 18)
      c.save()
      c.translate(x, y)
      c.scale(w / 50, 1)
      path(c, 'M-5 1 L9 -12 H34 L55 1Z', j === 2 ? '#472546' : '#653959', '#251d42', 2)
      path(c, 'M-4 0 L9 -12 H34', null, '#db8372', 1.2)
      path(c, 'M34 -12 L55 1 H42Z', '#341e45')
      c.restore()
      for (let k = 6; k < w - 6; k += 10) {
        if (unit(i + k, j) < 0.35) continue
        box(c, '#181837', x + k - 2, y + 7, 8, 14)
        box(c, k % 3 ? '#ffb459' : '#ffe698', x + k, y + 9, 4, 9)
        box(c, '#773751', x + k, y + 12, 4, 1)
        glow(c, x + k + 2, y + 13, 14, '#ff8b374a')
      }
      x += w
    }
  }
  // Draped light strings frame the play field.
  for (const start of [-50, 225, 500, 775]) {
    for (let i = 0; i <= 50; i++) {
      const x = start + i * 5.5,
        y = 355 + 64 * Math.sin((i * Math.PI) / 50)
      oval(c, '#31203b', x, y, 3.6, 2)
      if (i % 2 === 0) oval(c, '#ffe89a', x, y, 1.7)
      if (i % 10 === 5) lantern(c, x, y + 13, 10)
    }
  }
})
