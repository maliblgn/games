import type { Random } from '../../shared/seed'
export type Field = { size: number; around: number[][]; values: number[] }
export type Mark = 'hidden' | 'flag' | 'hit' | 'open'
export const width = (level: number) => Math.min(16, 7 + level)
export function neighbours(size: number) {
  return Array.from({ length: size * size }, (_, i) => {
    const list: number[] = []
    for (let y = -1; y <= 1; y++)
      for (let x = -1; x <= 1; x++) {
        const j = i + y * size + x
        if (j >= 0 && j < size * size && j !== i && (i % size) + x >= 0 && (i % size) + x < size) list.push(j)
      }
    return list
  })
}

// Only inspect clues already exposed by a forced move.
export function solvable({ around, values }: Field, first: number) {
  const seen = new Int8Array(values.length)
  seen[first] = 1
  let progress = true
  while (progress) {
    progress = false
    for (let i = 0; i < values.length; i++) {
      if (seen[i] !== 1) continue
      let missing = values[i],
        unknown = 0
      for (const j of around[i]) {
        if (!seen[j]) unknown++
        else if (seen[j] === -1) missing--
      }
      if (!unknown || !missing || missing === unknown) {
        seen[i] = 2
        for (const j of around[i])
          if (!seen[j]) {
            seen[j] = missing ? -1 : 1
            progress = true
          }
      }
    }
  }
  return values.every((v, i) => v < 0 || seen[i] > 0)
}
export function generate(size: number, first: number, random: Random): Field {
  const around = neighbours(size)
  const pool = around.map((_, i) => i).filter((i) => i !== first && !around[first].includes(i))
  function build(mines: number[]) {
    const values = around.map(() => 0)
    for (const i of mines) for (const j of around[i]) values[j]++
    for (const i of mines) values[i] = -1
    return { size, around, values }
  }
  const count = Math.floor(size * size * 0.15)
  for (let attempt = 0; attempt < 60; attempt++) {
    const n = count - Math.floor(attempt / 15) * Math.ceil(count * 0.1)
    for (let i = 0; i < n; i++) {
      const j = i + Math.floor(random() * (pool.length - i))
      ;[pool[i], pool[j]] = [pool[j], pool[i]]
    }
    const field = build(pool.slice(0, n))
    if (solvable(field, first)) return field
  }
  // A strip on the far edge leaves a connected zero region even with a constant RNG.
  const base = first < (size * size) / 2 ? size * (size - 1) : 0
  const fallback = build(Array.from({ length: size - 2 }, (_, i) => base + i + 1))
  if (!solvable(fallback, first)) throw Error('Invalid fallback')
  return fallback
}

export function reveal(field: Field, marks: Mark[], index: number, lives: number) {
  const { values, around } = field
  const next = marks.slice(),
    queue = [index]
  if (next[index] === 'open' && around[index].filter((i) => next[i] === 'flag' || next[i] === 'hit').length === values[index])
    queue.push(...around[index])
  let points = 0
  while (queue.length && lives) {
    const i = queue.pop()!
    if (next[i] !== 'hidden') continue
    if (values[i] < 0) {
      next[i] = 'hit'
      lives--
      continue
    }
    next[i] = 'open'
    points += 5
    if (!values[i]) queue.push(...around[i])
  }
  const cleared = values.every((v, i) => v < 0 || next[i] === 'open')
  return { marks: next, lives, points: points + (cleared ? 100 : 0), cleared }
}
