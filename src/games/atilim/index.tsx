import { Solo } from '../../shared/Solo'
import { play } from './game'
import './style.css'

export default function Game({ onExit }: { onExit: () => void }) {
  return <Solo game="atilim" engine={play} className="atilim" onExit={onExit}/>
}
