import { Solo } from '../../shared/Solo'

export default function Game({ onExit }: { onExit: () => void }) {
  return <Solo game="buket" view={() => null} onExit={onExit}/>
}
