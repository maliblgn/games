import { Solo } from '../../shared/Solo'
import { play } from './game'

export default function Game({ onExit }: { onExit: () => void }) {
  return <Solo game="topak" engine={play} onExit={onExit}/>
}
