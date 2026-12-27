import type { Random } from '../../shared/seed'

export const radii = [16, 23, 31, 40, 50, 61, 74, 88, 103, 120]
export const jar = { width: 400, height: 540, line: 74 }
export const biggest = radii.length - 1

// Merging pays by the size it makes, so one large merge is worth many small ones.
export const worth = (size: number) => (size + 1) * (size + 2) / 2 * 5
// Two of the largest leave the jar altogether.
export const leaving = 600

// Small ones come most often. Larger drops join in once the jar already holds larger ones.
export function draw(random: Random, reached: number) {
  const top = Math.min(4, Math.max(2, Math.floor(reached / 2) + 1))
  const roll = random()
  return Math.min(top, Math.floor(roll * roll * (top + 1)))
}

// A new act for each new largest size, from the sixth on.
export const actFor = (reached: number) => Math.max(1, reached - 3)
export const clampDrop = (x: number, size: number) => Math.max(radii[size] + 2, Math.min(jar.width - radii[size] - 2, x))
