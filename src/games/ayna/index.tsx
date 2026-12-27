import { GameMenu } from '../../shared/GameMenu'
import { theme } from '../catalog'
import { sound } from '../../shared/feedback'
import { readRecord, saveRecord } from '../../shared/records'
import { PauseControl, ResultScreen } from '../../shared/screens'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { play, type Result } from './game'
import './style.css'

const recordKey = 'ayna:record'

export default function Game({ onExit }: { onExit: () => void }) {
  const [round, setRound] = useState(0)
  const [result, setResult] = useState<(Result & { record: number, isNew: boolean }) | null>(null)
  const playing = round > 0 && !result
  const reflect = useRef<HTMLButtonElement>(null)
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
    const game = play(canvas.current!, reflect.current!, next => {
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

  if (!round) return <GameMenu game="ayna" record={readRecord(recordKey)} onStart={start} onExit={onExit}/>
  return <div className="ay-arena" lang="tr" style={theme('ayna')}>
    {!result ? <>
      <canvas ref={canvas} className="ay-canvas" aria-label="Ayna oyun alanı"/>
      <PauseControl key={round} onPause={pause} onRestart={start} onExit={onExit}/>
      <button className="btn btn-main ay-reflect" ref={reflect}>SEKTİR</button>
    </> : <ResultScreen score={result.score} record={result.record} isNew={result.isNew}
      stats={{ Dalga: result.wave, 'En uzun kombo': '×' + result.best }}
      onRestart={start} onExit={onExit}/>}
  </div>
}
