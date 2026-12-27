import { sound, vibrate } from '../../shared/feedback'
import { readRecord, saveRecord } from '../../shared/records'
import { PauseControl, ResultScreen } from '../../shared/screens'
import { useSettings } from '../../shared/settings'
import { read, write } from '../../shared/storage'
import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { gsap } from 'gsap'
import { Check, Heart, RotateCw, X } from 'lucide-react'
import { Choice, GameMenu } from '../../shared/GameMenu'
import { theme } from '../catalog'
import { useRoundPause } from './effects'
import { initial, multiplier, pattern, select, settings, type Mode } from './rules'
import './matrix.css'

const recordKey = (mode: Mode) => `glitch-matrix:${mode}` as const

const labels = {
  watch: 'Kareleri izle', glitch: 'Hazırlan', recall: 'Kareleri seç',
  won: 'Seviye tamam',
}

function draw(level: number) {
  const { count, traps } = settings(level)
  return pattern(level, Array.from({ length: count + traps }, () => Math.random()))
}

export default function GlitchMatrix({ onExit }: { onExit: () => void }) {
  const [mode, setMode] = useState<Mode>('classic')
  const [level, setLevel] = useState(1)
  const [board, setBoard] = useState(() => draw(1))
  const [stats, setStats] = useState(initial)
  const [phase, setPhase] = useState<keyof typeof labels | 'intro' | 'over'>('intro')
  const [step, setStep] = useState(0)
  const grid = useRef<HTMLDivElement>(null)
  const { reducedMotion } = useSettings()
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
        tl.to(el, { scale: 0.95, duration: 0.14 }).to(el, { scale: 1, duration: 0.14 })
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

  if (phase === 'intro') return <GameMenu game="glitch-matrix" record={readRecord(recordKey(mode))}
    onStart={start} onExit={onExit}>
    <Choice<Mode> label="Mod ve seviye rekoru" value={mode} onChange={setMode} options={[
      ['classic', 'Klasik (' + readRecord(recordKey('classic')) + ')'],
      ['ordered', 'Sıralı (' + readRecord(recordKey('ordered')) + ')'],
    ]}/>
    <p>{ordered ? 'Kareleri gösterildikleri sırayla seç.' : 'Kareleri istediğin sırayla seç.'}</p>
  </GameMenu>

  return <main className="matrix" lang="tr" style={theme('glitch-matrix')} data-paused={paused} data-reduced={!!reduced}>
    {phase === 'over' ? <ResultScreen {...result} score={score} recordLabel="En iyi seviye"
      stats={{ Seviye: level, Doğruluk: '%' + Math.round(100 * hits / (hits + 3)) }}
      onRestart={start} onExit={onExit}/> : <>
      <PauseControl key={round} onPause={pause} onRestart={start} onExit={onExit}/>
      <section className="round" inert={paused}>
        <div className="meter">
          <span>Seviye <b>{level}</b></span><span>Puan <b>{score}</b></span>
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
                data-picked={hit || miss} className={lit || hit ? 'lit' : trap || miss ? 'danger' : ''}
                onPointerDown={e => {
                  if (e.isPrimary && e.button === 0 && matchMedia('(pointer: coarse)').matches) choose(i)
                }}
                onClick={e => {
                  if (!e.detail || !matchMedia('(pointer: coarse)').matches) choose(i)
                }}>
                {hit ? <Check/> : (trap || miss) && <X/>}
              </button>
            })}
          </div>
          {phase === 'won' && !reduced && <div className="matrix-sparks" aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => <i key={i} style={{ rotate: i * 15 + 'deg' }}/>)}
          </div>}
        </div>
        <div className="meter">
          <span>{ordered ? 'Sıralı' : 'Klasik'} · {phase === 'watch' && ordered ? step + 1 : found.length}/{board.count}</span>
          <span>Kombo {combo} ×{multiplier(combo)}</span>
        </div>
        <div className="hints">{hint && level === 1 && (ordered ? 'Karelerin sırasını hatırla.' : 'Beyaz kareleri hatırla.')}{board.traps > 0 && 'Çarpılı karelerden kaç.'} {board.rotate && <><RotateCw size={16}/> 90° sağa</>}</div>
      </section>
    </>}
  </main>
}
