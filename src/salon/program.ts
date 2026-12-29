import type { GameId } from '../games/catalog'
import { hash } from '../shared/seed'

// The same three lists as daily_pool in the database; a test keeps them equal.
// A third value is the first day the game counts: adding one must not change a day already on.
const second = '2027-01-04'
export const pool: readonly (readonly (readonly [GameId, number, string?])[])[] = [
  [['atilim', 600], ['seksek', 400], ['tugla', 1500], ['kivrim', 400], ['yanki', 300], ['balyoz', 800], ['gardirop', 800, second]],
  [['kule', 400], ['kutup', 300], ['orbit-pulse', 150], ['ayna', 400], ['topak', 1500], ['pastane', 2600, second]],
  [['yerlestir', 600], ['katla', 2000], ['mayin', 300], ['sise', 300], ['bes-harf', 200], ['gravity-type', 400], ['buket', 8000, second]],
]
export const goalOf = (game: GameId) => pool.flat().find(([id]) => id === game)?.[1]

// The day turns at midnight in Istanbul for everyone, wherever they play.
export const today = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
const number = (day: string) => Math.round((Date.parse(day) - Date.parse('2026-12-28')) / 864e5) + 7000
export const programme = (day: string) => pool.map(slot => {
  const open = slot.filter(([, , since]) => !since || since <= day)
  const [game, goal] = open[number(day) % open.length]
  return { game, goal, seed: hash(day + game) }
})

export function shareText(day: string, scores: Partial<Record<GameId, number>>, names: (id: GameId) => string) {
  const lines = programme(day).map(({ game, goal }) => {
    const score = scores[game] ?? 0
    return `${score >= goal ? '■' : score ? '▪' : '□'} ${names(game)} ${score.toLocaleString('tr')}`
  })
  return [`OynaMali, ${new Date(day).toLocaleDateString('tr', { day: 'numeric', month: 'long' })}`, ...lines, location.origin].join('\n')
}
