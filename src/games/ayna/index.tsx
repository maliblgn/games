import './style.css'
import { Solo } from '../../shared/Solo'
import { play } from './game'

export default function Game({ onExit }: { onExit: () => void }) {
  return <Solo game="ayna" engine={play} onExit={onExit} />
}
