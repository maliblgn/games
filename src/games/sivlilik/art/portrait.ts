import { type Side } from '../rules'
import { type Ctx, fade, layer, oval, path } from './paint'

export const ink = '#25162e'
export const gold = '#ffcf6d'
export const skin = '#ffb47a'

function headdress(c: Ctx, royal: number) {
  if (royal) {
    path(
      c,
      'M-25 -12 Q-29 -47 -3 -49 Q23 -50 23 -15Z',
      fade(c, -21, 0, 43, 0, '#421c46', '#be3548', '#ff7361'),
      ink,
    )
    path(
      c,
      'M-25 -10 L-30 -42 L-17 -32 L-12 -49 L-3 -36 L6 -56 L15 -37 L25 -46 L23 -13 Q5 -21 -25 -10Z',
      fade(c, 0, -50, 0, 38, '#fff8ae', '#e68a29', '#ffdd72', '#9f4435'),
      ink,
    )
    path(c, 'M-24 -17 Q0 -29 23 -19 L23 -11 Q4 -17 -24 -9Z', '#a6472a', gold, 2)
    path(c, 'M6 -44 L16 -27 L7 -13 L-3 -27Z', '#145074', '#fff099', 2)
    path(c, 'M6 -40 L6 -26 L0 -27Z M6 -26 L13 -27 L7 -17Z', '#66fff2')
    for (const x of [-17, -9, 19]) oval(c, '#fff6b7', x, -17 - x * 0.09, 2)
  } else {
    path(
      c,
      'M-20 -25 L-15 -56 Q-14 -65 0 -65 Q13 -65 14 -56 L20 -23Z',
      fade(c, -19, 0, 38, 0, '#67313a', '#ac603a', '#df9655', '#ffd586'),
      ink,
    )
    path(c, 'M-10 -51 Q-3 -56 9 -56 L-10 -54Z', '#83403277')
    path(
      c,
      'M-24 -10 C-32 -17 -23 -36 -16 -34 Q1 -37 18 -31 Q32 -24 23 -11 Q9 -17 -24 -10Z',
      fade(c, -24, 0, 48, 0, '#053547', '#047865', '#38c89a'),
      ink,
    )
    path(c, 'M-25 -22 Q-1 -17 21 -29 M-21 -30 Q2 -22 22 -20', null, '#094355', 3)
    path(c, 'M-26 -17 Q-2 -13 23 -25 Q30 -20 23 -12 Q1 -9 -22 -8Z', '#0e8d72', ink, 1.6)
    path(c, 'M-18 -14 Q4 -15 23 -23 M-8 -33 Q18 -35 23 -25', null, '#8ff4bf', 1.6)
  }
}

const heads = [0, 1].map((side) =>
  layer(-34, -68, 68, 102, (c) => {
    path(c, 'M-20 15 C-32 11 -25 -12 -22 -16 H21 L20 17Z', side ? '#422032' : '#ddd1c9', ink)
    path(
      c,
      'M-19 -12 Q-2 -26 21 -14 Q29 17 8 23 C-12 27 -22 13 -19 -12Z',
      fade(c, -19, 0, 42, 0, '#ad4c47', '#f79565', '#ffcc91', '#ffe2ac'),
      ink,
    )
    oval(c, '#d76950', -19, 3, 6, 7)
    oval(c, skin, -20, 2, 4, 5)
    path(c, 'M-22 2 Q-19 -2 -17 4', null, '#bc5448', 1.6)
    path(c, 'M-16 -9 Q4 -8 22 -10 L22 -17 H-16Z', '#98344255')
    oval(c, '#ff745385', -7, 5, 6, 3)
    oval(c, '#ff745375', 19, 5, 4, 3)
    headdress(c, side)
  }),
)

const beards = [0, 1].map((side) =>
  layer(-24, -4, 50, 49, (c) => {
    const hair = fade(
      c,
      -20,
      0,
      43,
      0,
      ...(side ? ['#23132b', '#4b2535', '#7f4235'] : ['#8891b0', '#e8e0db', '#fff9dc']),
    )
    path(
      c,
      side
        ? 'M-17 0 Q-9 10 5 7 Q18 10 22 1 Q26 24 8 29 Q-13 27 -17 0Z'
        : 'M-17 0 Q-8 11 5 7 Q18 10 22 1 Q26 21 17 30 L18 25 Q16 36 2 42 L4 36 Q-8 33 -13 21 L-9 23 Q-18 17 -17 0Z',
      hair,
      ink,
      1.7,
    )
    path(
      c,
      'M-11 12 Q-7 23 1 25 Q-6 19 -11 12 M19 13 Q18 21 11 24 Q16 18 19 13',
      side ? '#b16445' : '#afb2c5',
    )
    path(
      c,
      'M7 6 C1 1 -3 9 -10 8 Q-4 15 7 10 Q16 15 21 8 Q17 9 12 5 Q10 4 7 6',
      hair,
      side ? '#251527' : '#976e69',
      1,
    )
  }),
)

export function portrait(c: Ctx, side: Side, time: number, joy: number, focus: number, bow: number) {
  heads[side](c)
  const blink = Math.max(0, 1 - Math.abs(((time + side * 1.7) % 3.85) - 2) * 12)
  for (const x of [-4, 15]) {
    c.save()
    c.translate(x, -2)
    c.rotate((x < 0 ? 1 : -1) * (0.1 + focus * 0.17 - bow * 0.15))
    path(c, 'M-5 -5 Q-2 -8 5 -6', null, side ? '#411e2a' : '#78413b', 3)
    if (joy > 0.54 || bow > 0.48 || blink > 0.74) {
      path(c, joy > 0.54 ? 'M-4 1 Q0 -4 4 1' : 'M-4 0 Q0 3 4 0', null, ink, 2)
    } else {
      c.scale(1, 1 - blink)
      oval(c, '#fff9dc', 0, 0, 4.7, 4.6)
      oval(c, '#52283a', 1.4, 0, 3.6, 4.6)
      oval(c, ink, 2, -0.5, 2.6, 3.4)
      oval(c, 'white', 2.7, -2, 1.25)
    }
    c.restore()
  }
  c.save()
  c.translate(0, 3)
  c.rotate(0.058 * Math.sin(time * 3 + side) + 0.09 * focus)
  beards[side](c)
  c.translate(7, 11)
  c.scale(1, 1 + joy)
  path(c, 'M-5 -1 Q0 2 5 -1 Q1 5 -5 -1', '#8b3440', ink, 1)
  c.restore()
  path(c, 'M7 0 Q15 6 8 7 Q5 7 4 5', '#ffa06a', '#bc5540', 1.3)
}
