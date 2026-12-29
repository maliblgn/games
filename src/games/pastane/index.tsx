import { Solo } from '../../shared/Solo'

export default function Game({ onExit }: { onExit: () => void }) {
  return <Solo game="pastane" view={() => null} onExit={onExit}/>
}
