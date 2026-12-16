export type Mode = 'classic' | 'ordered'

export function settings(level: number) {
  const size = level < 3 ? 3 : level < 5 ? 4 : level < 8 ? 5 : 6
  return {
    size,
    count: Math.min(level + 2, Math.floor(size * size / 2)),
    traps: level >= 5 ? 2 : 0,
    rotate: level >= 8,
    duration: Math.max(700, 1600 - (level - 1) * 100),
  }
}

export function rotate(cell: number, size: number) {
  return (cell % size) * size + size - 1 - Math.floor(cell / size)
}

// Draw without replacement from random samples in [0, 1).
export function pattern(level: number, samples: number[]) {
  const config = settings(level)
  const { size, count, traps } = config
  const pool = Array.from({ length: size * size }, (_, i) => i)
  const cells = samples.slice(0, count + traps).map(n =>
    pool.splice(Math.floor(n * pool.length), 1)[0])
  const targets = cells.slice(0, count)
  return {
    ...config, targets, hazards: cells.slice(count),
    answers: config.rotate ? targets.map(i => rotate(i, size)) : targets,
  }
}

export const initial = {
  lives: 3, score: 0, combo: 0, hits: 0,
  found: [] as number[], mistakes: [] as number[],
}

export function multiplier(combo: number) {
  return Math.min(5, 1 + Math.floor(combo / 3))
}

export function select(state: typeof initial, answers: number[], mode: Mode, cell: number) {
  const { lives, found, mistakes, combo, score, hits } = state
  if (!lives || found.includes(cell) || found.length === answers.length) return state
  const correct = mode === 'ordered' ? cell === answers[found.length] : answers.includes(cell)
  if (!correct) {
    if (mistakes.includes(cell)) return state
    return { ...state, lives: lives - 1, combo: 0, mistakes: [...mistakes, cell] }
  }
  const bonus = found.length + 1 === answers.length && !mistakes.length ? 500 : 0
  return {
    ...state, hits: hits + 1, found: [...found, cell], combo: combo + 1,
    score: score + 100 * multiplier(combo) + bonus,
  }
}
