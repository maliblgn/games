import { GameMenu } from '../../shared/GameMenu'

export default function Game({ onExit }: { onExit: () => void }) {
  return <GameMenu game="kivrim" onStart={() => {}} onExit={onExit}/>
}
