import { Solo } from '../../shared/Solo'

export default function Game({ onExit }: { onExit: () => void }) {
  return <Solo game="gardirop" view={() => null} onExit={onExit}/>
}
