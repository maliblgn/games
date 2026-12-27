import { memo } from 'react'
import pictures from 'virtual:miniatures'
import type { GameId } from '../games/catalog'
import './stage.css'

// The same set as one flat picture, for the row of boxes and small placements.
export const Miniature = memo(function Miniature({ game }: { game: GameId }) {
  return <img className="miniature" src={pictures[game]} loading="lazy" decoding="async" alt=""/>
})
