import { isTouch } from '../../shared/device'
import { turnGame } from '../../shared/TurnMatch'
import { rules } from './rules'
import { board } from './render'

const Game = turnGame({
  game: 'dort-tas', rules, board, hint: isTouch() ? 'Taş bırakmak için sütuna dokun.' : 'Sütuna dokun veya 1–7 ile taş bırak.',
  worker: () => new Worker(new URL('./bot.ts', import.meta.url), { type: 'module' }),
})

export { Game as default, Game as Online }
