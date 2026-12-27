import { Solo } from '../../shared/Solo'
import { play } from './engine'

import './style.css'

export default function Game({ onExit }: { onExit: () => void }) {
  return <Solo game="orbit-pulse" engine={play} className="orbit-pulse" onExit={onExit} />
}
