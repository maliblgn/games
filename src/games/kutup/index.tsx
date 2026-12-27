import { Solo } from '../../shared/Solo'
import { play } from './game'

import './style.css'

export default function Game({ onExit }: { onExit: () => void }) {
  return <Solo game="kutup" engine={play} className="kutup" onExit={onExit} />
}
