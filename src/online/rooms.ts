import { supabase } from './client'

export const onlineGames = ['duvar-duellosu', 'tug-of-type', 'quick-draw', 'lazer-hokeyi', 'neon-sumo', 'dort-tas', 'kutu-kapmaca', 'cevir'] as const
export type OnlineGame = typeof onlineGames[number]
export const isOnline = (game: string): game is OnlineGame => (onlineGames as readonly string[]).includes(game)
export type Room = { id: string, code: string, game: OnlineGame, host_id: string, guest_id: string | null, public?: boolean }

// What a game receives once both players are in the room. Side 0 is the host.
export type Link = {
  roomId?: string
  side: 0 | 1
  names: [string, string]
  send: (message: unknown) => void
  listen: (handler: (message: unknown) => void) => () => void
  // Milliseconds an action game should leave between messages on the path in use.
  pace?: () => number
  report: (round: number, winner: 0 | 1) => void
}

const messages: Record<string, string> = {
  'room not found': 'Oda bulunamadı ya da süresi dolmuş.',
  'room full': 'Oda dolu.',
  'too many rooms': 'Çok fazla oda açtın. Biraz bekle.',
}
export const roomError = (message: string) => messages[message] ?? 'Sunucuya ulaşılamadı. Tekrar dene.'
