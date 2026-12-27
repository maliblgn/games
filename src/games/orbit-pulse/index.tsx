import { sound } from '../../shared/feedback'
import { readRecord, saveRecord } from '../../shared/records'
import { PauseControl, ResultScreen } from '../../shared/screens'
import { read, write } from '../../shared/storage'
import { GameMenu } from '../../shared/GameMenu'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { markPlayed, theme } from '../catalog'
import { run, type Screen } from './engine'
import { initial } from './rules'
import './style.css'

const recordKey = 'orbit-pulse:record'

export default function Game({ onExit }: { onExit: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<ReturnType<typeof run> | null>(null)
  const [screen, setScreen] = useState<Screen>('intro')
  const [stats, setStats] = useState(initial)
  const [best, setBest] = useState(() => ({ record: readRecord(recordKey), isNew: false }))
  const [round, setRound] = useState(0)
  const [hint, setHint] = useState(false)
  const ended = useRef(0)
  const pause = useCallback((value: boolean) => engine.current?.setPaused(value), [])
  const start = useCallback(() => {
    setHint(!read('orbit-pulse:hint'))
    write('orbit-pulse:hint', '1')
    setRound(n => n + 1)
    setScreen('playing')
  }, [])

  useLayoutEffect(() => {
    if (!round) return
    const game = run(canvas.current!, (next, result) => {
      setScreen(next)
      setStats(result)
      if (next === 'over') {
        ended.current = performance.now()
        const saved = saveRecord(recordKey, result.score)
        sound(saved.isNew ? 'record' : 'end')
        setBest(saved)
      }
    })
    engine.current = game
    game.restart()
    return () => {
      game.stop()
      engine.current = null
    }
  }, [round])

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.code !== 'Space' || e.altKey || e.metaKey || e.ctrlKey) return
      if (e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')) return
      e.preventDefault()
      if (e.repeat || document.hidden) return
      if (screen === 'playing') engine.current?.act()
      // A late jump must not skip the result.
      else if (screen === 'intro' || performance.now() - ended.current > 700) {
        if (screen === 'intro') markPlayed('orbit-pulse')
        start()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [screen, start])

  if (screen === 'intro') return <div onClick={event => {
    if ((event.target as Element).closest('button')) return
    markPlayed('orbit-pulse')
    start()
  }}>
    <GameMenu game="orbit-pulse" record={best.record} onStart={start} onExit={onExit}/>
  </div>

  return <div className="op-game" lang="tr" style={theme('orbit-pulse')}
    onPointerDown={e => {
      if (screen !== 'playing' || !e.isPrimary || e.button !== 0 || !matchMedia('(pointer: coarse)').matches) return
      if (!(e.target as Element).closest('button, .salon-overlay')) engine.current?.act()
    }}
    onClick={e => {
      if ((e.target as Element).closest('.salon-overlay, .salon-pause')) return
      if (screen !== 'playing' || matchMedia('(pointer: coarse)').matches) return
      engine.current?.act()
    }}>
    <canvas ref={canvas} className="op-canvas" aria-label="Yörünge oyun alanı" />
    {screen === 'playing' && <>
      <PauseControl key={round} onPause={pause} onRestart={start} onExit={onExit}/>
      {hint && !stats.score && <div className="op-hint">Renkli yaya doğru atla.</div>}
    </>}
    {screen === 'over' && <ResultScreen {...best} score={stats.score}
      stats={{ 'En yüksek kombo': stats.combo, Mükemmel: stats.perfect }} onRestart={start} onExit={onExit}/>}
  </div>
}
