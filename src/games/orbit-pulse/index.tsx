import { sound } from '../../shared/feedback'
import { readRecord, saveRecord } from '../../shared/records'
import { PauseControl, ResultScreen } from '../../shared/screens'
import { read, write } from '../../shared/storage'
import { updateSettings, useSettings } from '../../shared/settings'
import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Trophy, Volume2, VolumeX } from 'lucide-react'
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
  const { sound: enabled, reducedMotion } = useSettings()
  const [paused, setPaused] = useState(false)
  const pause = useCallback((value: boolean) => {
    engine.current?.setPaused(value)
    setPaused(value)
  }, [])
  const start = useCallback(() => {
    setHint(!read('orbit-pulse:hint'))
    write('orbit-pulse:hint', '1')
    setRound(n => n + 1)
    setPaused(false)
    engine.current?.restart()
  }, [])

  useEffect(() => {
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
    return () => {
      game.stop()
      engine.current = null
    }
  }, [])

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (screen !== 'playing' && e.key === 'Escape' && !e.repeat) onExit()
      if ((e.code !== 'Space' && (e.key !== 'Enter' || screen === 'playing')) || e.altKey || e.metaKey || e.ctrlKey) return
      if (e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')) return
      e.preventDefault()
      if (e.repeat || document.hidden) return
      if (screen === 'playing') engine.current?.act()
      // A late jump must not skip the result.
      else if (performance.now() - ended.current > 700) start()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onExit, screen, start])

  return <div className="op-game" lang="tr" data-playing={screen === 'playing'}
    onPointerDown={e => {
      if (screen !== 'playing' || !e.isPrimary || e.button !== 0 || !matchMedia('(pointer: coarse)').matches) return
      if (!(e.target as Element).closest('button, .salon-overlay')) engine.current?.act()
    }}
    onClick={e => {
      if ((e.target as Element).closest('.salon-overlay, .salon-pause')) return
      if (screen === 'intro') return start()
      if (screen === 'playing' && matchMedia('(pointer: coarse)').matches) return
      engine.current?.act()
    }}>
    <canvas ref={canvas} className="op-canvas" aria-label="Yörünge oyun alanı" />
    {screen === 'intro' && <button className="op-back" onClick={e => {
      e.stopPropagation()
      onExit()
    }}><ArrowLeft size={18}/> Ana ekran</button>}
    {screen === 'playing' && <>
      <PauseControl key={round} onPause={pause} onRestart={start} onExit={onExit}/>
      {hint && !stats.score && <div className="op-hint">Renkli yaya doğru atla.</div>}
    </>}
    {screen === 'over' && <ResultScreen {...best} score={stats.score}
      stats={{ 'En yüksek kombo': stats.combo, Mükemmel: stats.perfect }} onRestart={start} onExit={onExit}/>}
    <button className="op-sound" disabled={paused || screen === 'over'} aria-label={!enabled ? 'Sesi aç' : 'Sesi kapat'}
      onClick={e => {
        e.stopPropagation()
        e.currentTarget.blur()
        updateSettings({ sound: !enabled })
      }}>{!enabled ? <VolumeX size={21}/> : <Volume2 size={21}/>}</button>
    {screen === 'intro' && <motion.div className="op-panel"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reducedMotion ? 0 : 0.28 }}>
        <div className="op-title" role="heading" aria-level={1}>ORBIT<span className="op-pulse">PULSE</span></div>
        <button className="op-play"><span className="op-mouse">Oynamak için tıkla veya <kbd className="op-key">SPACE</kbd>'e bas</span><span className="op-touch">Başlamak ve atlamak için dokun</span></button>
      <p>Renkli yayı hedefle, dikenlerden kaç.</p>
      <div className="op-record"><Trophy size={16}/> En yüksek skor <b className="op-number">{best.record}</b></div>
    </motion.div>}
  </div>
}
