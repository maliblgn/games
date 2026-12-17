import { type Ctx, fade, glint, glow, lantern, oval, path } from './paint'
import type { Side } from '../rules'
export function treat(c: Ctx, side: Side, x: number, y: number, size: number, spin: number) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  glow(c, 0, 0, 34, side ? '#ffbc39da' : '#ff6485db')
  if (side) {
    lantern(c, 10, -5, 9)
    c.translate(-6, 3)
    c.rotate(spin)
    path(
      c,
      'M0 -9 C19 -16 10 16 0 10 C-11 15 -17 -16 0 -9Z',
      fade(c, -8, -8, 16, 16, '#fffdb1', '#ffb109', '#d03d27'),
      '#fff598',
    )
    path(c, 'M0 -8 Q1 -19 12 -15 Q11 -8 0 -8', '#23cd8e', '#bcffae', 1)
    oval(c, '#fffadc', -5, -4, 2, 3)
  } else {
    c.rotate(spin)
    path(c, 'M0 0 Q-22 0 -19 14 Q-4 16 0 0 M0 0 Q17 -3 19 -16 Q3 -18 0 0', '#06a373', '#78ffca')
    for (let i = 0; i < 9; i++) {
      c.rotate(2.4)
      path(
        c,
        'M-10 -5 C-10 -19 7 -18 12 -4 Q2 -10 -6 6Z',
        fade(c, 0, -15, 0, 15, '#ff91a0', '#bd1249'),
        '#ffdfc5',
        1.4,
      )
      c.scale(0.89, 0.89)
    }
    glint(c, 0, 0, 10, '#fffbb4')
  }
  c.restore()
}
