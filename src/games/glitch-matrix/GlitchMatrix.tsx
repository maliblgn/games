import { sound, vibrate } from '../../shared/feedback'
import { readRecord, saveRecord } from '../../shared/records'
import { PauseControl, ResultScreen } from '../../shared/screens'
import { updateSettings, useSettings } from '../../shared/settings'
import { read, write } from '../../shared/storage'
import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { gsap } from 'gsap'
import { Check, Heart, Play, RotateCw, Volume2, VolumeX, X } from 'lucide-react'
import { Home } from '../../hub/Home'
import { useRoundPause } from './effects'
import { initial, multiplier, pattern, select, settings, type Mode } from './rules'
import './matrix.css'

const exit = () => { location.hash = '/' }
const recordKey = (mode: Mode) => `glitch-matrix:${mode}` as const

const labels = {
  watch: 'DESENİ İZLE', glitch: 'SİSTEM BOZULUYOR...', recall: 'VERİYİ GERİ YÜKLE',
  won: 'SEVİYE TAMAM',
}

function draw(level: number) {
  const { count, traps } = settings(level)
  return pattern(level, Array.from({ length: count + traps }, () => Math.random()))
}

export default function GlitchMatrix() {
  const [mode, setMode] = useState<Mode>('classic')
  const [level, setLevel] = useState(1)
  const [board, setBoard] = useState(() => draw(1))
  const [stats, setStats] = useState(initial)
  const [phase, setPhase] = useState<keyof typeof labels | 'intro' | 'over'>('intro')
  const [step, setStep] = useState(0)
  const grid = useRef<HTMLDivElement>(null)
  const { sound: enabled, reducedMotion } = useSettings()
  const reduced = useReducedMotion() || reducedMotion
  const [round, setRound] = useState(0)
  const [hint, setHint] = useState(false)
  const [result, setResult] = useState({ record: 0, isNew: false })
  const { timer, shake, stopped, paused, pause } = useRoundPause()
  const ordered = mode === 'ordered'
  const { lives, score, combo, hits, found, mistakes } = stats

  function begin(n: number) {
    setLevel(n)
    setStats(n === 1 ? initial : { ...stats, found: [], mistakes: [] })
    setBoard(draw(n))
    setStep(0)
    setPhase('watch')
  }

  function start() {
    sound('start')
    setHint(!read('glitch-matrix:hint'))
    write('glitch-matrix:hint', '1')
    pause(false)
    setRound(n => n + 1)
    begin(1)
  }

  const advance = useEffectEvent(() => begin(level + 1))
  useLayoutEffect(() => {
    if (phase !== 'watch' && phase !== 'glitch' && phase !== 'won') return
    const el = grid.current!
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: stopped.current })
      timer.current = tl
      if (phase === 'watch') {
        tl.to({}, { duration: board.duration / 1000, onComplete: () => {
          if (ordered && step + 1 < board.count) setStep(step + 1)
          else setPhase('glitch')
        } })
        return
      }
      if (phase === 'won') {
        tl.to({}, { duration: 1.35, onComplete: () => advance() })
        return
      }
      tl.eventCallback('onComplete', () => setPhase('recall'))
      if (!reduced) {
        tl.to(el, { clipPath: 'inset(14% 0 19%)', skewX: -7,
          filter: 'drop-shadow(7px 0 #06b6d4) drop-shadow(-7px 0 #d946ef)', duration: 0.14 })
          .to(el, { clipPath: 'inset(0%)', skewX: 0, filter: 'none', duration: 0.14 })
      } else tl.to(el, { opacity: 0.8, duration: 0.2 })
      if (board.rotate && !reduced) tl.to(el, { rotation: 90, duration: 0.65, ease: 'power2.inOut' })
    })
    return () => {
      timer.current = null
      ctx.revert()
    }
  }, [phase, board, reduced, ordered, step, stopped, timer])

  useLayoutEffect(() => {
    if (!mistakes.length || reduced || !grid.current) return
    const el = grid.current.parentElement
    const ctx = gsap.context(() => {
      shake.current = gsap.timeline({ paused: stopped.current }).to(el, { x: -6, duration: 0.06 })
        .to(el, { x: 4, duration: 0.09 }).to(el, { x: 0, duration: 0.1 })
    })
    return () => {
      shake.current = null
      ctx.revert()
    }
  }, [mistakes, reduced, shake, stopped])

  function choose(i: number) {
    if (stopped.current || document.hidden || phase !== 'recall') return
    const next = select(stats, board.answers, mode, i)
    if (next === stats) return
    setStats(next)
    if (next.lives < lives) {
      vibrate('error')
      if (!next.lives) {
        const best = saveRecord(recordKey(mode), level)
        sound(best.isNew ? 'record' : 'end')
        setResult(best)
        setPhase('over')
      } else sound('error')
    } else {
      vibrate('hit')
      const won = next.found.length === board.count
      sound(won ? 'score' : 'hit')
      if (won) setPhase('won')
    }
  }

  return <main className="matrix" data-paused={paused} data-reduced={!!reduced}>
    <button className="sound" disabled={paused || phase === 'over'}
      onClick={() => updateSettings({ sound: !enabled })} aria-label={enabled ? 'Sesi kapat' : 'Sesi aç'}>
      {enabled ? <Volume2/> : <VolumeX/>}
    </button>
    {phase === 'intro' ? <section>
      <Home/>
      <div className="matrix-mark" aria-hidden="true">{Array.from({length: 9}, (_, i) => <i key={i}/>)}</div>
      <h1 lang="en">Glitch <em>Matrix</em></h1>
      <p>Yanan kareleri ezberle. Izgara kapandığında aynı kareleri seç.</p>
      <div className="modes">
        {(['classic','ordered'] as const).map(m => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>
          {m === 'classic' ? 'Klasik' : 'Sıralı'}
          <small>Rekor · {readRecord(recordKey(m)) || '—'}</small>
        </button>)}
      </div>
      <p>{ordered ? 'Kareleri yandıkları sırayla seç.' : 'Kareleri istediğin sırayla seç.'}</p>
      <button className="launch" onClick={start}><Play fill="currentColor"/>Sisteme Bağlan</button>
    </section> : phase === 'over' ? <ResultScreen {...result} score={score} recordLabel="En iyi seviye"
      stats={{ Seviye: level, Doğruluk: '%' + Math.round(100 * hits / (hits + 3)) }}
      onRestart={start} onExit={exit}/> : <>
      <PauseControl key={round} onPause={pause} onRestart={start} onExit={exit}/>
      <section className="round" inert={paused}>
        <div className="meter">
          <span>Seviye <b>{level}</b></span><span>Skor <b>{score}</b></span>
          <span aria-label={lives + ' can'}>{[1,2,3].map(n => <Heart key={n} size={19} fill={n <= lives ? 'currentColor' : 'none'}/>)}</span>
        </div>
        <h2 aria-live="polite">{labels[phase]}</h2>
        <div className="board-wrap">
          <div ref={grid} className="board" style={{ gridTemplateColumns: 'repeat(' + board.size + ',1fr)' }}>
            {Array.from({length: board.size ** 2}, (_, i) => {
              const lit = phase === 'watch' && (ordered ? board.targets[step] === i : board.targets.includes(i))
              const trap = phase === 'watch' && board.hazards.includes(i)
              const hit = found.includes(i)
              const miss = mistakes.includes(i) && !hit
              return <button key={i} aria-label={'Kare ' + (i + 1)} disabled={phase !== 'recall'}
                data-flip={hit || miss} className={lit || hit ? 'lit' : trap || miss ? 'danger' : ''}
                onPointerDown={e => {
                  if (e.isPrimary && e.button === 0 && matchMedia('(pointer: coarse)').matches) choose(i)
                }}
                onClick={e => {
                  if (!e.detail || !matchMedia('(pointer: coarse)').matches) choose(i)
                }}>
                {hit ? <Check style={{transform: reduced ? undefined : 'scaleX(-1)'}}/> : (trap || miss) && <X/>}
              </button>
            })}
          </div>
          {phase === 'won' && !reduced && <div className="matrix-sparks" aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => <i key={i} style={{ rotate: i * 15 + 'deg' }}/>)}
          </div>}
          {!reduced && mistakes.length > 0 && <div key={mistakes.length} className="noise"/>}
        </div>
        <div className="meter">
          <span>{ordered ? 'Sıralı' : 'Klasik'} · {phase === 'watch' && ordered ? step + 1 : found.length}/{board.count}</span>
          <span>Kombo {combo} ×{multiplier(combo)}</span>
        </div>
        <div className="hints">{hint && level === 1 && (ordered ? 'Yanma sırasını takip et.' : 'Mavi kareleri hatırla.')}{board.traps > 0 && 'Kırmızıdan kaçın'} {board.rotate && <><RotateCw size={16}/> 90° sağa</>}</div>
      </section>
    </>}
  </main>
}
