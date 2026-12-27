export const HZ = 120
export const WINDOW = 18
export const COOLDOWN = 60
export const ARC = Math.PI / 5
export const SHIELD = 70
export const ORBIT = 278
export const RETURN = 42
export const WARNING = 90

export type Turret = {
  angle: number
  hp: number
  flight: number
  // Ticks to shield contact, or negative elapsed ticks on the return path.
  ticks: number
  missed: boolean
}

export type State = {
  time: number
  angle: number
  lives: number
  score: number
  combo: number
  wave: number
  period: number
  turrets: Turret[]
  cooldown: number
  target: number | null
  pause: number
}

export type Burst = { angle: number; radius: number; kind: 'block' | 'reflect' | 'hit' | 'break' }

export const actOf = (wave: number) => Math.ceil(wave / 3)
export function formation(wave: number) {
  const act = actOf(wave)
  const count = Math.min(6, 1 + Math.floor((wave + 1) / 3))
  const gap = Math.max(92, 206 - wave * 7)
  const flight = Math.max(126, 246 - wave * 6)
  const turrets = Array.from({ length: count }, (_, i) => ({
    angle: (wave - 1) * 2.4 + (i * Math.PI * 2) / count,
    hp: act >= 2 && i % 2 === 0 ? 2 : 1,
    flight: act >= 3 && i % 2 ? Math.max(88, 146 - wave * 3) : flight,
    ticks: WARNING + flight + i * gap,
    missed: false,
  }))
  return { wave, turrets, period: Math.max(count * gap, WARNING + flight + RETURN) }
}

export function initial(): State {
  return {
    ...formation(1),
    angle: 0,
    lives: 3,
    score: 0,
    combo: 0,
    time: 0,
    cooldown: 0,
    target: null,
    pause: 0,
  }
}

export function covered(angle: number, shield: number) {
  return Math.cos(angle - shield) >= Math.cos(ARC)
}

export function ready(s: State, t: Turret) {
  return !s.cooldown && t.ticks > 0 && t.ticks <= WINDOW && covered(t.angle, s.angle)
}

export function press(s: State): State {
  if (!s.lives || s.cooldown || s.pause || s.target !== null) return s
  const target = s.turrets.find(t => ready(s, t))
  return target ? { ...s, target: target.angle } : { ...s, cooldown: COOLDOWN }
}

export function step(state: State): { state: State; bursts: Burst[] } {
  const bursts: Burst[] = []
  if (!state.lives) return { state, bursts }
  const s = { ...state, time: state.time + 1, cooldown: Math.max(0, state.cooldown - 1) }
  if (s.pause) {
    if (--s.pause === 0) {
      if (s.wave % 3 === 0) s.lives = Math.min(3, s.lives + 1)
      Object.assign(s, formation(s.wave + 1))
    }
    return { state: s, bursts }
  }

  s.turrets = []
  for (const turret of state.turrets) {
    const t = { ...turret, ticks: turret.ticks - 1 }
    const angle = t.angle
    if (t.ticks === 0) {
      const blocked = covered(angle, s.angle)
      const perfect = blocked && s.target === angle
      s.target = null
      if (perfect) {
        s.score += 100 * ++s.combo
        bursts.push({ angle, radius: SHIELD, kind: 'reflect' })
      } else {
        s.combo = 0
        if (blocked) {
          t.ticks = s.period
          bursts.push({ angle, radius: SHIELD, kind: 'block' })
        } else t.missed = true
      }
    } else if (t.missed && distance(t) <= 20) {
      s.lives--
      t.ticks += s.period
      t.missed = false
      bursts.push({ angle, radius: 20, kind: 'hit' })
    } else if (!t.missed && t.ticks === -RETURN) {
      bursts.push({ angle, radius: ORBIT, kind: 'break' })
      if (--t.hp === 0) continue
      t.ticks += s.period
    }
    s.turrets.push(t)
  }
  if (!s.turrets.length) s.pause = 90
  return { state: s, bursts }
}

export function distance(t: Turret) {
  const progress = t.ticks > 0 || t.missed ? t.ticks / t.flight : -t.ticks / RETURN
  return SHIELD + (ORBIT - SHIELD) * progress
}

export function revive(s: State): State {
  return {
    ...s,
    lives: 1,
    target: null,
    cooldown: 0,
    turrets: s.turrets.map((t, i) => ({ ...t, missed: false, ticks: WARNING + t.flight + i * 160 })),
  }
}
