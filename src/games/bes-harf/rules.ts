import { answers, guesses } from './words'
import type { Random } from '../../shared/seed'
export const lower = (text: string) => text.normalize('NFC').toLocaleLowerCase('tr')
export const letter = (text: string) => /^[a-zçğıöşü]$/.test(lower(text))
export function valid(word: string) {
  const text = lower(word)
  return guesses.has(text) || (text.length === 5 && [...text].every(letter))
}
export const states = ['absent', 'present', 'exact']
export function grade(answer: string, guess: string) {
  const remaining = [...lower(answer)],
    chars = [...lower(guess)]
  const marks: number[] = chars.map((c, i) => {
    if (c !== remaining[i]) return 0
    remaining[i] = ''
    return 2
  })
  chars.forEach((c, i) => {
    if (marks[i]) return
    const j = remaining.indexOf(c)
    if (j >= 0) {
      marks[i] = 1
      remaining[j] = ''
    }
  })
  return marks
}
export function keyboard(answer: string, rows: string[]) {
  const best: Record<string, number> = {}
  for (const row of rows) grade(answer, row).forEach((n, i) => (best[row[i]] = Math.max(best[row[i]] ?? 0, n)))
  return Object.fromEntries(Object.entries(best).map(([key, n]) => [key, states[n]]))
}
export function draw(random: Random, used: Set<string>) {
  const pool = answers.filter((w) => !used.has(w))
  const list = pool.length ? pool : answers
  return list[Math.floor(random() * list.length)]
}
export const points = (count: number, tries: number) => 100 + count * 10 + Math.max(0, 6 - tries) * 20
