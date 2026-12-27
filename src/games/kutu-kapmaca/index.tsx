import { turnGame } from '../../shared/TurnMatch'
import { rules } from './rules'
import { board } from './render'

const Game = turnGame({
  game: 'kutu-kapmaca', rules, board, hint: 'İki nokta arasına dokun veya oklarla seç.',
  worker: () => new Worker(new URL('./bot.ts', import.meta.url), { type: 'module' }),
})

export { Game as default, Game as Online }
