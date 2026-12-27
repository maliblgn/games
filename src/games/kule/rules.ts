export type Floor = { x: number, w: number }
export const startWidth = 200
export const minWidth = 26

export type Drop = { kind: 'miss' } | { kind: 'perfect' | 'cut', floor: Floor, cut: Floor | null, offset: number }

// A landing within the slack counts as exact. Slack shrinks slowly, so a wide tower stays kind.
export function land(moving: Floor, base: Floor, slack: number): Drop {
  const offset = moving.x - base.x
  if (Math.abs(offset) <= slack) return { kind: 'perfect', floor: { x: base.x, w: moving.w }, cut: null, offset }
  const left = Math.max(moving.x - moving.w / 2, base.x - base.w / 2)
  const right = Math.min(moving.x + moving.w / 2, base.x + base.w / 2)
  const w = right - left
  if (w < 6) return { kind: 'miss' }
  const lost = moving.w - w
  const cut = lost > .5 ? { w: lost, x: offset > 0 ? right + lost / 2 : left - lost / 2 } : null
  return { kind: 'cut', floor: { x: (left + right) / 2, w }, cut, offset }
}

// Every third exact landing in a row builds the tower back out.
export const regrow = (w: number, streak: number) => streak > 0 && streak % 3 === 0 ? Math.min(startWidth, w + 26) : w

export const points = (kind: 'perfect' | 'cut', streak: number) => kind === 'perfect' ? 20 + Math.min(streak, 10) * 5 : 10

export const swing = (level: number) => ({
  speed: 1.25 + level * 1.75,
  reach: 150 + level * 70,
  slack: 11 - level * 4,
})

// A lost floor gives back width: the next one must be possible to land.
export const recover = (w: number) => Math.max(w, 96)
export const floorsPerAct = 14
