import type { Duel } from '../../online/duel'
import { questions } from './questions'

export type Pair = [number, number]
export type Quiz = Duel & {
  ids: number[], index: number, answers: Pair[], host: number | null, ready: boolean[]
}
export type Action = number | 'ready' | 'next' | 'again' | { recent: number[] }
export const lobby: Quiz = {
  round: 1, step: 1, winner: null, ids: [], index: 0, answers: [], host: null, ready: [false, false],
}

export const recentLimit = 70
const id = (n: number) => Number.isInteger(n) && n >= 0 && n < questions.length
export const choice = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 4
export const revealed = (q: Quiz) => q.answers.length > q.index
export const subject = (i: number) => i % 2 === 0 ? null : i % 4 === 1 ? 0 : 1
export const visible = (q: Quiz): Quiz => ({ ...q, host: null })

export function draw(recent: number[], random: () => number) {
  const pool = questions.map((_, i) => i).filter(i => !recent.includes(i))
  return Array.from({ length: 10 }, () => pool.splice(Math.floor(random() * pool.length), 1)[0])
}

export function play(q: Quiz, side: 0 | 1, a: Action, start?: (recent: number[]) => number[]): Quiz {
  const step = q.step + 1
  if (!q.ids.length) {
    if (!side || !start || !a || typeof a !== 'object' || !Array.isArray(a.recent) ||
      a.recent.length > recentLimit || !a.recent.every(id)) return q
    return { ...q, step, ids: start(a.recent) }
  }
  if (q.index === 10) return a === 'again' ? { ...lobby, round: q.round + 1, step } : q
  if (revealed(q)) return a === 'next' ? { ...q, step, index: q.index + 1, ready: [false, false] } : q
  // Both readiness messages share a step so simultaneous submissions survive reconciliation.
  if (!side && choice(a) && !q.ready[0]) return { ...q, host: a, ready: [true, q.ready[1]] }
  if (side && a === 'ready' && !q.ready[1]) return { ...q, ready: [q.ready[0], true] }
  if (side && choice(a) && q.ready[1] && q.host !== null) {
    return { ...q, step, host: null, answers: [...q.answers, [q.host, a]] }
  }
  return q
}

export function valid(q: Quiz) {
  if (q.winner !== null || q.host !== null || !Number.isSafeInteger(q.round) || q.round < 1 ||
    !Number.isSafeInteger(q.step) || q.step < q.round || !Number.isInteger(q.index) || q.index < 0 || q.index > 10 ||
    q.ready.length !== 2 || !q.ready.every(b => typeof b === 'boolean')) return false
  if (!q.ids.length) return !q.index && !q.answers.length && !q.ready.some(Boolean)
  return q.ids.length === 10 && q.ids.every(id) && new Set(q.ids).size === 10 &&
    q.answers.length <= 10 && [q.index, q.index + 1].includes(q.answers.length) &&
    q.answers.every(pair => Array.isArray(pair) && pair.length === 2 && pair.every(choice)) &&
    (!revealed(q) || q.ready.every(Boolean)) && (q.index < 10 || !q.ready.some(Boolean))
}

export function result(answers: Pair[]) {
  const percent = answers.filter(([a, b]) => a === b).length * 10
  const title = percent === 100 ? 'Tek beyin, iki sandalye' : percent >= 80 ? 'Aynı frekansın müdavimleri'
    : percent >= 60 ? 'Aynı şarkı, ayrı nakarat' : percent >= 40 ? 'Yarı yarıya telepati'
    : percent >= 20 ? 'Ara sıra kesişen yollar' : 'Paralel evren komşuları'
  return { percent, title }
}
