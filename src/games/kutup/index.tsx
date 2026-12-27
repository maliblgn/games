import { GameMenu } from '../../shared/GameMenu'
import { theme } from '../catalog'
import { sound } from '../../shared/feedback'
import { readRecord, saveRecord } from '../../shared/records'
import { PauseControl, ResultScreen } from '../../shared/screens'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { play } from './game'
import { bonus, score, type Run } from './rules'
import './style.css'

const recordKey = 'kutup:record'

export default function Game({ onExit }: { onExit: () => void }) {
  const [round, setRound] = useState(0)
  const [result, setResult] = useState<(Run & { record: number, isNew: boolean }) | null>(null)
  const playing = round > 0 && !result
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<ReturnType<typeof play> | null>(null)
  const pause = useCallback((paused: boolean) => engine.current?.setPaused(paused), [])

  function start() {
    sound('start')
    setResult(null)
    setRound(n => n + 1)
  }

  useLayoutEffect(() => {
    if (!playing) return
    const game = play(canvas.current!, next => {
      const best = saveRecord(recordKey, score(next))
      sound(best.isNew ? 'record' : 'end')
      setResult({ ...next, ...best })
    })
    engine.current = game
    return () => {
      game.stop()
      engine.current = null
    }
  }, [playing, round])

  if (!round) return <GameMenu game="kutup" record={readRecord(recordKey)} onStart={start} onExit={onExit}/>
  return <div className="kt-arena" lang="tr" style={theme('kutup')}>
    {!result ? <>
      <PauseControl key={round} onPause={pause} onRestart={start} onExit={onExit}/>
      <canvas className="kt-canvas" ref={canvas} aria-label="Kutup oyun alanı"/>
    </> : <ResultScreen score={score(result)} record={result.record} isNew={result.isNew}
      stats={{ Mesafe: Math.floor(result.distance / 10) + ' m', 'Enerji küresi': result.orbs + ' × ' + bonus }}
      onRestart={start} onExit={onExit}/>}
  </div>
}
