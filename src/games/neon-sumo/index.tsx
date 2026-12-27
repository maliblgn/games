import { Stage } from '../../stage/Stage'
import { Choice, GameMenu } from '../../shared/GameMenu'
import { theme } from '../catalog'
import { ArenaGame, type Props } from '../../online/ArenaGame'
import { sumo } from './online'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { sound } from '../../shared/feedback'
import { PauseControl, VersusResult } from '../../shared/screens'
import { useSettings } from '../../shared/settings'
import { play, type Score } from './game'
import './style.css'

const empty = { points: [0, 0], hits: 0 }

export default function Game({ onExit }: { onExit: () => void }) {
  const [goal, setGoal] = useState(5)
  const [round, setRound] = useState(0)
  const [score, setScore] = useState<Score>(empty)
  const [result, setResult] = useState<Score | null>(null)
  const settings = useSettings()
  const reduced = settings.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<ReturnType<typeof play> | null>(null)
  const pause = useCallback((paused: boolean) => engine.current?.setPaused(paused), [])
  const playing = round > 0 && !result

  const start = useCallback(() => {
    sound('start')
    setResult(null)
    setScore(empty)
    setRound(n => n + 1)
  }, [])

  useLayoutEffect(() => {
    if (!playing) return
    const game = play(canvas.current!, goal, setScore, setResult)
    engine.current = game
    return () => {
      game.stop()
      engine.current = null
    }
  }, [playing, goal, round])

  if (!round) return <GameMenu game="neon-sumo" onStart={start} onExit={onExit}>
    <Choice label="Hedef" value={goal} onChange={setGoal} options={[[3, '3 puan'], [5, '5 puan'], [7, '7 puan']]}/>
  </GameMenu>
  return <div className="ns-root" style={theme('neon-sumo')} lang="tr">
    <Stage game="neon-sumo" playing/>
    {playing ? <>
      <canvas className="ns-canvas" ref={canvas} aria-label="Neon Sumo arenası"/>
      <div className="ns-hud">
        {score.points.map((value, i) => <span key={i}><i className="for-mouse">{i ? '↑' : 'W'}</i><i className="for-touch">{i + 1}. oyuncu</i>
          <b key={value} data-pop={value > 0 && !reduced}>{value}</b>
        </span>)}
      </div>
      <PauseControl key={round} onPause={pause} onRestart={start} onExit={onExit}/>
    </> : result ? <VersusResult winner={(result.points.indexOf(goal) + 1) + '. oyuncu kazandı'}
      stats={{ Sonuç: result.points.join(' – '), Çarpışma: result.hits }}
      onRestart={start} onExit={onExit}/> : null}
  </div>
}

export function Online(props: Props) {
  return <div className="ns-stage"><Stage game="neon-sumo" playing/><ArenaGame {...props} create={sumo}/></div>
}
