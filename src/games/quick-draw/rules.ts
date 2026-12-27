export type Player = 0 | 1
export type Shots = [number | null, number | null]
export type Match = { scores: [number, number], times: [number[], number[]] }

export function plan(random: () => number) {
  const delay = 2000 + random() * 4000
  const warnings = []
  const words = ['BEKLE…', 'SAKİN OL', 'SİSTEM HATASI', 'ATEŞ ETME!']
  for (let at = 480 + random() * 400; at < delay - 620; at += 850 + random() * 700) {
    warnings.push({ at, text: words[Math.floor(random() * words.length)] })
  }
  return { delay, warnings }
}

export function resolve(match: Match, shots: Shots, signal: number | null) {
  if (shots[0] === null && shots[1] === null) return null
  const early = signal === null
  // Shots landing in one frame still carry their own times, so compare what the players will read.
  const reaction = (shot: number | null) => shot === null ? Infinity : Math.round(shot - (signal ?? 0))
  const gap = reaction(shots[0]) - reaction(shots[1])
  const pressed: Player = gap <= 0 ? 0 : 1
  const winner: Player | null = gap === 0 ? null : early ? (pressed === 0 ? 1 : 0) : pressed
  const scores: Match['scores'] = [...match.scores]
  const times: Match['times'] = [...match.times]
  if (winner !== null) scores[winner]++
  if (signal !== null) {
    shots.forEach((shot, i) => {
      if (shot !== null) times[i] = [...times[i], Math.max(0, Math.round(shot - signal))]
    })
  }
  return { scores, times, winner, early, pressed }
}

export function summary(times: number[]) {
  if (!times.length) return '—'
  return Math.round(times.reduce((a, b) => a + b, 0) / times.length) + ' / ' + Math.min(...times)
}
