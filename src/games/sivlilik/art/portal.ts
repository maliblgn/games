import { ARCH, GROUND } from '../rules'
import { box, fade, glow, lantern, layer, oval, path, unit, type Ctx } from './paint'

function star(c: Ctx, x: number, y: number, r: number) {
  c.save()
  c.translate(x, y)
  c.scale(r / 10, r / 10)
  path(
    c,
    'M0 -10 L3 -7 H7 V-3 L10 0 L7 3 V7 H3 L0 10 L-3 7 H-7 V3 L-10 0 L-7 -3 V-7 H-3Z',
    '#194358',
    '#ffd58c',
    1.3,
  )
  path(c, 'M0 -6 L2 -2 L6 0 L2 2 L0 6 L-2 2 L-6 0 L-2 -2Z', '#61d9c1')
  c.restore()
}

export const ground = layer(-24, 480, 1048, 104, (c) => {
  box(c, fade(c, 0, 484, 0, 80, '#795269', '#3c304f', '#191839'), -24, 484, 1048, 100)
  for (let row = 0; row < 4; row++) {
    const y = 484 + row * row * 4 + row * 5,
      h = 9 + row * 8
    for (let i = -1; i < 21; i++) {
      const x = i * 66 + (row % 2) * 33
      box(c, unit(i, row) < 0.5 ? '#ffc59012' : '#130f302a', x, y, 65, h)
      box(c, '#ffcd9855', x, y, 65, 1)
      box(c, '#241835', x, y + h - 1, 66, 1)
    }
  }
  for (let i = 0; i < 135; i++)
    oval(c, i % 2 ? '#ff95738c' : '#ffdb878c', unit(i, 2) * 1000, 486 + unit(i, 1) * 72, unit(i, 3) * 4, 1)
  for (const x of [35, 228, 772, 965]) {
    glow(c, x, 485, 79, '#ffa53c80')
    lantern(c, x, 470, 16)
  }
})

export const arch = layer(423, 301, 154, 220, (c) => {
  c.translate(ARCH.left, ARCH.top)
  const w = ARCH.right - ARCH.left,
    h = GROUND - ARCH.top
  oval(c, '#140e2aaa', 42, h + 3, 65, 8)
  const sandstone = fade(c, 0, 0, w, 0, '#f8b978', '#965368', '#ecab79', '#ffe2a5', '#b97068')
  box(c, sandstone, 0, 0, w, h)
  for (let y = 4; y < h; y += 11) box(c, '#5c354d66', 0, y, w, 1)
  path(c, 'M11 182 V87 Q11 61 42 45 Q73 61 73 87 V182', '#271839', '#ffdf97', 3)
  path(
    c,
    'M17 182 V87 Q17 65 42 52 Q67 65 67 87 V182',
    fade(c, 0, 62, 0, 120, '#191432', '#422343', '#e37d48'),
    '#bd7969',
    3,
  )
  path(
    c,
    'M23 182 V89 Q23 69 42 61 Q61 69 61 89 V182',
    fade(c, 0, 85, 0, 95, '#180f2c', '#35204a', '#ffac58'),
    '#ffcb7d',
    1.5,
  )
  for (const x of [6, 78]) {
    for (let y = 42; y < 174; y += 11) star(c, x, y, 5)
    box(c, sandstone, x - 6, 166, 13, 16)
    box(c, '#64384e', x - 6, 169, 13, 3)
    star(c, x === 6 ? 20 : 64, 51, 7)
  }
  box(c, '#4a243d', 0, 5, w, 31)
  box(c, '#0f465a', 3, 10, w - 6, 20)
  for (let i = -2; i <= 2; i++) star(c, 42 + i * 16, 20, i === 0 ? 12 : 8)
  for (const y of [0, 6, 32, 37]) {
    box(c, sandstone, 0, y, w, 4)
    box(c, '#ffedb2', 0, y, w, 1)
    box(c, '#562c49', 0, y + 4, w, 1)
  }
  path(c, 'M42 62 V100', null, '#ffdb86', 1)
  glow(c, 42, 111, 48, '#ff782777')
  lantern(c, 42, 111, 16)
  for (let j = 0; j < 4; j++) box(c, j % 2 ? '#995067' : '#ffce8b', 19 - j * 2, 170 + j * 3, 46 + j * 4, 3)
})
