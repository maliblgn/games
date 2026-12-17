import { expect, it } from 'vitest'
import { cooldown, dash, pilot, radius, result, rotate } from './rules'

it('atılma yönü korur, dönüşü tersine çevirir ve dolum bekler', () => {
  const p = rotate(pilot(0), .5)
  const next = dash(p)!
  expect(Math.atan2(next.velocity.y, next.velocity.x)).toBeCloseTo(p.angle)
  expect(dash(rotate(next.pilot, cooldown / 2))).toBeNull()
  const ready = rotate(next.pilot, cooldown)
  expect(ready.angle).toBeLessThan(p.angle)
  expect(dash(ready)!.pilot.spin).toBe(1)
  expect(dash(pilot(1))!.velocity.x).toBe(-21)
})

it('sınır 10 saniye sonra daralır ve merkezi geçen kaybeder', () => {
  expect(radius(0)).toBe(radius(10))
  expect(radius(11)).toBeLessThan(radius(10))
  expect(radius(40)).toBe(0)
  expect(result([260, 0], 260)).toBeNull()
  expect(result([260, 0], radius(11))).toBe(1)
  expect(result([0, 261], 260)).toBe(0)
  expect(result([261, 261], 260)).toBe('tie')
})
