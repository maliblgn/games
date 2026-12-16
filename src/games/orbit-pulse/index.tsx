import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react'
import { run, type Screen } from './engine'
import { initial } from './rules'
import './style.css'

function read(key: string) {
  try { return localStorage.getItem('orbit-pulse:' + key) }
  catch { return null }
}

function save(key: string, value: string) {
  try { localStorage.setItem('orbit-pulse:' + key, value) }
  catch { /* Keep session preferences when storage is disabled. */ }
}

export default function Game({ onExit }: { onExit: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<ReturnType<typeof run> | null>(null)
  const [screen, setScreen] = useState<Screen>('intro')
  const [stats, setStats] = useState(initial)
  const [record, setRecord] = useState(() => Number(read('record')) || 0)
  const [muted, setMuted] = useState(() => read('muted') === 'true')
  const soundOff = useRef(muted)

  useEffect(() => {
    const game = run(canvas.current!, !soundOff.current, (next, result) => {
      setScreen(next)
      setStats(result)
      if (next === 'over') {
        const best = Math.max(Number(read('record')) || 0, result.score)
        save('record', String(best))
        setRecord(previous => Math.max(previous, best))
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
      if (e.key === 'Escape' && !e.repeat) onExit()
      if (e.code !== 'Space' || e.altKey || e.metaKey || e.ctrlKey) return
      if (e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')) return
      e.preventDefault()
      if (!e.repeat) engine.current?.act()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onExit])

  return <div className="op-game" lang="tr" data-playing={screen === 'playing'}
    onPointerDown={e => {
      if (screen !== 'playing' || !e.isPrimary || e.button !== 0 || !matchMedia('(pointer: coarse)').matches) return
      if (!(e.target as Element).closest('button')) engine.current?.act()
    }}
    onClick={() => {
      if (screen === 'playing' && matchMedia('(pointer: coarse)').matches) return
      engine.current?.act()
    }}>
    <canvas ref={canvas} className="op-canvas" aria-label="Yörünge oyun alanı" />
    {screen !== 'playing' && <button className="op-back" onClick={e => {
      e.stopPropagation()
      onExit()
    }}><ArrowLeft size={18}/> Ana ekran</button>}
    {screen === 'playing' && <button className="op-back op-exit" onClick={e => {
      e.stopPropagation()
      engine.current?.back()
    }}>Çık</button>}
    <button className="op-sound" aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}
      onClick={e => {
        e.stopPropagation()
        e.currentTarget.blur()
        soundOff.current = !muted
        engine.current?.mute(!muted)
        setMuted(!muted)
        save('muted', String(!muted))
      }}>{muted ? <VolumeX size={21}/> : <Volume2 size={21}/>}</button>
    {screen !== 'playing' && <motion.div className={screen === 'intro' ? 'op-panel' : 'op-panel op-end'}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.28 }}>
      {screen === 'intro' ? <>
        <div className="op-title" role="heading" aria-level={1}>ORBIT<span className="op-pulse">PULSE</span></div>
        <button className="op-play"><span className="op-mouse">Oynamak için tıkla veya <kbd className="op-key">SPACE</kbd>'e bas</span><span className="op-touch">Başlamak ve atlamak için dokun</span></button>
      </> : <>
        <div className="op-label">OYUN BİTTİ</div>
        <div className="op-score">{stats.score}</div>
        <div className="op-stats">
          <div>En yüksek kombo<strong className="op-value">{stats.combo}</strong></div>
          <div>Mükemmel<strong className="op-value">{stats.perfect}</strong></div>
        </div>
        <button className="op-retry"><RotateCcw size={18}/>Tekrar oyna</button>
      </>}
      <div className="op-record"><Trophy size={16}/> En yüksek skor <b className="op-number">{record}</b></div>
    </motion.div>}
  </div>
}
