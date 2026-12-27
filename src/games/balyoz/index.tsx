import { Solo } from '../../shared/Solo'
import { play } from './game'

import './style.css'

export default function Game({ onExit }: { onExit: () => void }) {
  return <Solo game="balyoz" engine={play} className="balyoz" onExit={onExit} />
}
