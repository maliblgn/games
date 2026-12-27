// A run is a play in acts. Pressure follows time and acts, never the score: a long
// chain must not punish the player who earned it.
export const actSeconds = 60
export const easeSeconds = 8

const reached = (act: number) => 1 - .8 ** act

// 0 is the opening, 1 is never quite reached. Every act opens calmer than the last one
// closed, then climbs past it.
export function pressure(act: number, progress: number, hurtAgo = Infinity) {
  const floor = reached(act - 1)
  const height = reached(act) - floor
  const level = Math.max(0, floor + height * (1.45 * Math.max(0, Math.min(1, progress)) - .25))
  const ease = hurtAgo < easeSeconds ? .55 + .45 * hurtAgo / easeSeconds : 1
  return level * ease
}

export type Acts = ReturnType<typeof createActs>

export function createActs(length = actSeconds) {
  let act = 1, inAct = 0, total = 0, hurtAt = -Infinity
  return {
    get act() { return act },
    get time() { return total },
    get progress() { return Math.min(1, inAct / length) },
    get level() { return pressure(act, inAct / length, total - hurtAt) },
    // True on the step that opens a new act. Games with stages of their own call next() instead.
    tick(dt: number) {
      total += dt
      inAct += dt
      if (inAct < length) return false
      this.next()
      return true
    },
    next() {
      act++
      inAct = 0
    },
    hurt() { hurtAt = total },
  }
}
