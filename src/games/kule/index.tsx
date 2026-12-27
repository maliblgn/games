import { Solo } from '../../shared/Solo'
import { play } from './game'

export default function Game({ onExit }: { onExit: () => void }) {
  return <Solo game="kule" engine={play} unit="puan" onExit={onExit}/>
}
