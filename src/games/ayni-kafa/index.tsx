import type { Link } from '../../online/rooms'
import { GameMenu } from '../../shared/GameMenu'

export function Online(_: { link: Link, onExit: () => void }) {
  return null
}

export default function Game({ onExit }: { onExit: () => void }) {
  return <GameMenu game="ayni-kafa" onStart={() => {}} onExit={onExit}/>
}
