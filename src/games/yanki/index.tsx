import { Solo } from '../../shared/Solo'
import { play } from './game'

import './style.css'

export default function Game({ onExit }: { onExit: () => void }) {
  return <Solo game="yanki" engine={play} className="yanki" onExit={onExit} />
}
