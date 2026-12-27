import { GameMenu } from '../../shared/GameMenu'
import { theme } from '../catalog'
import { sound } from '../../shared/feedback'
import { readRecord, saveRecord } from '../../shared/records'
import { PauseControl, ResultScreen } from '../../shared/screens'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { play, type Result } from './game'
import './style.css'

const recordKey = 'balyoz:record'

export default function Game({ onExit }: { onExit: () => void }) {
  const [round, setRound] = useState(0)
  const [result, setResult] = useState<(Result & { record: number, isNew: boolean }) | null>(null)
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
      const best = saveRecord(recordKey, next.score)
      sound(best.isNew ? 'record' : 'end')
      setResult({ ...next, ...best })
    })
    engine.current = game
    return () => {
      game.stop()
      engine.current = null
    }
  }, [playing, round])

  if (!round) return <GameMenu game="balyoz" record={readRecord(recordKey)} onStart={start} onExit={onExit}/>
  return <div className="by-arena" lang="tr" style={theme('balyoz')}>
    {!result ? <>
      <canvas className="by-canvas" ref={canvas} aria-label="Balyoz arenası"/>
      <PauseControl key={round} onPause={pause} onRestart={start} onExit={onExit}/>
    </> : <ResultScreen score={result.score} record={result.record} isNew={result.isNew}
      stats={{ 'En uzun zincir': '×' + result.best, 'Devrilen düşman': result.kills }} onRestart={start} onExit={onExit}/>}
  </div>
}
