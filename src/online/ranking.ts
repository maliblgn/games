import { withSuffix } from '../shared/turkish'

export type Row = { place: number, username: string, avatar: string, value: number, is_me: boolean, badges?: string[], games?: number }
export type Ranking = { total: number, rows: Row[], me: Row | null }
export type Next = { username: string, score: number } | null | undefined

export const unitOf = (game: string) => game.startsWith('glitch-matrix') ? 'seviye' : 'puan'

// The line under a finished run. Without a place from the server there is nothing to say.
export function standing(game: string, place: number | undefined, next: Next, best: number) {
  if (!place || place < 1) return ''
  if (place === 1) return 'Bu oyunda birincisin.'
  const left = next ? next.score - best : 0
  if (!next || left <= 0) return `Bu oyunda ${place}. sıradasın.`
  return `Bu oyunda ${place}. sıradasın, ${withSuffix(next.username, 'object')} geçmene ${left.toLocaleString('tr')} ${unitOf(game)} kaldı.`
}

// Standings move between two requests, so a page can repeat people from the one before.
export function join<T>(rows: T[], more: T[], id: (row: T) => string | number) {
  const known = new Set(rows.map(id))
  return [...rows, ...more.filter(row => !known.has(id(row)))]
}

type Old = { place: number, username: string, avatar: string, score: number, is_me: boolean }
// The tables of the server before game_ranking: at most fifty rows and the caller's own at the end.
export function fromOld(old: Old[]): Ranking {
  const rows = old.map(({ score, ...row }) => ({ ...row, value: score }))
  const shown = rows.slice(0, 50)
  return { total: shown.length, rows: shown, me: rows.find(row => row.is_me) ?? null }
}
