import type { Random } from '../../shared/seed'

// 1 plain, 2 takes two hits, 3 always drops a power, 0 empty. Ten bricks to a row.
const drawn = [
  ['1111111111', '1111311111', '1111111111'],
  ['1010101010', '0101010101', '1310101013', '0101010101'],
  ['0000110000', '0001111000', '0011331100', '0111111110', '1111111111'],
  ['1100000011', '1111001111', '1131111311', '1111001111', '1100000011'],
  ['2222222222', '1111111111', '1131111311', '1111111111'],
  ['0110000110', '1111001111', '1111111111', '0113113110', '0011111100', '0000110000'],
  ['1001001001', '1001001001', '1231231231', '1001001001', '1001001001'],
  ['0011111100', '0110000110', '1103003011', '1100000011', '0110220110', '0011111100'],
  ['1112222111', '1000000001', '1011331101', '1000000001', '1112222111'],
  ['0001001000', '0000110000', '0011111100', '0110110110', '1111331111', '1010000101', '0001001000'],
  ['1200000021', '0120000210', '0012002100', '0001331000', '0012002100', '0120000210'],
  ['2121212121', '1212121212', '2131212131', '1212121212'],
]

export function pattern(stage: number, random: Random): number[][] {
  if (stage < drawn.length) return drawn[stage].map(row => [...row].map(Number))
  // Beyond the drawn ones: half a wall at random, mirrored so that it still looks designed.
  const hard = Math.min(.42, .12 + (stage - drawn.length) * .02)
  const rows = 5 + Math.floor(random() * 3)
  const wall = Array.from({ length: rows }, () => {
    const half = Array.from({ length: 5 }, () => {
      const roll = random()
      return roll < .2 ? 0 : roll < .2 + hard ? 2 : roll > .95 ? 3 : 1
    })
    return [...half, ...[...half].reverse()]
  })
  if (!wall.flat().some(Boolean)) wall[0].fill(1)
  return wall
}
export const stages = drawn.length
