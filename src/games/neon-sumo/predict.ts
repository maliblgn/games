import { cooldown, disc } from './rules'
import type { SumoState } from './snapshot'

// Matter moves a launched disc 21 units each 60th of a second and keeps 96% of that every 120th.
const speed = 21 * 60
const drag = -Math.log(.96) * 120
const turning = 2.55
const travel = (seconds: number) => speed / drag * (1 - Math.exp(-drag * Math.max(0, seconds)))

// Shows the guest's own disc as the host will have it once a press travels there and back. The
// host still decides everything: only the picture runs ahead, and it settles on the host's state.
export function createPredictor(side: 0 | 1) {
  let clock = 0, lag = .1
  let dash: { at: number, answered: number, angle: number, spin: number } | null = null

  function apply(state: SumoState, dt: number): SumoState {
    clock += dt
    const pilot = state.pilots[side]
    if (state.time < 0) dash = null
    if (dash && !dash.answered && state.end === null) {
      if (pilot.spin !== dash.spin) {
        // This first answered frame already contains one step of the launch.
        dash.answered = clock - dt
        lag += (Math.min(.4, dash.answered - dash.at) - lag) * .5
      // The host refused the press, or it was lost.
      } else if (clock - dash.at > .8) dash = null
    }
    let angle = pilot.angle + pilot.spin * turning * Math.min(lag, Math.max(0, state.time))
    const bodies = state.bodies.map(b => ({ ...b }))
    if (dash) {
      const age = clock - dash.at
      if (!dash.answered) angle = dash.angle - dash.spin * turning * age
      const length = travel(age) - (dash.answered ? travel(clock - dash.answered) : 0)
      const x = Math.cos(dash.angle), y = Math.sin(dash.angle)
      const own = bodies[side].position, rival = bodies[1 - side].position
      // A disc never slides through the other one: stop where they would touch.
      const dx = rival.x - own.x, dy = rival.y - own.y
      const along = dx * x + dy * y
      const inside = along * along - dx * dx - dy * dy + (2 * disc) ** 2
      const free = along > 0 && inside > 0 ? Math.max(0, along - Math.sqrt(inside)) : Infinity
      const shift = Math.min(length, free)
      bodies[side].position = { x: own.x + x * shift, y: own.y + y * shift }
      if (dash.answered && age > 1.2) dash = null
    }
    const pilots = state.pilots.slice()
    pilots[side] = { ...pilot, angle }
    return { ...state, bodies, pilots }
  }
  return {
    apply,
    // Returns whether the press counts, by the same conditions the host will check.
    press(state: SumoState) {
      const pilot = state.pilots[side]
      if (state.time < 0 || state.end !== null || pilot.wait > lag || dash && clock - dash.at < cooldown) return false
      dash = { at: clock, answered: 0, angle: apply(state, 0).pilots[side].angle, spin: pilot.spin }
      return true
    },
  }
}
