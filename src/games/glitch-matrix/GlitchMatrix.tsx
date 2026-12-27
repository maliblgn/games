import { sound, vibrate } from '../../shared/feedback'
import { readRecord } from '../../shared/records'
import { Solo, type ViewProps } from '../../shared/Solo'
import { useSettings } from '../../shared/settings'
import { useEffectEvent, useLayoutEffect, useRef, useState, createContext, useContext } from 'react'
import { gsap } from 'gsap'
import { Check, RotateCw, X } from 'lucide-react'
import { Choice } from '../../shared/GameMenu'
import { useRoundPause } from './effects'
import { initial, pattern, select, settings, nextLevel, actOf, reminder, type Mode } from './rules'
import './matrix.css'

const ModeContext = createContext<Mode>('classic')
const recordKey = (mode: Mode) => `glitch-matrix:${mode}` as const
const labels = {
  watch: 'Kareleri izle',
  glitch: 'Hazırlan',
  recall: 'Kareleri seç',
  won: 'Seviye tamam',
  review: 'Bir daha bak',
  curtain: 'Yeni perde',
}
const news = ['', 'Dört sıra kare', 'Çarpılı karelere dikkat', 'Altı sıra kare', 'Izgara sağa dönüyor']

export default function GlitchMatrix({ onExit }: { onExit: () => void }) {
  const [mode, setMode] = useState<Mode>('classic')
  return (
    <ModeContext.Provider value={mode}>
      <Solo
        game="glitch-matrix"
        view={Board}
        unit="seviye"
        onExit={onExit}
        recordKey={recordKey(mode)}
        options={
          <>
            <Choice<Mode>
              label="Mod ve seviye rekoru"
              value={mode}
              onChange={setMode}
              options={[
                ['classic', 'Klasik (' + readRecord(recordKey('classic')) + ')'],
                ['ordered', 'Sıralı (' + readRecord(recordKey('ordered')) + ')'],
              ]}
            />
            <p>{mode === 'ordered' ? 'Kareleri gösterildikleri sırayla seç.' : 'Kareleri istediğin sırayla seç.'}</p>
          </>
        }
      />
    </ModeContext.Provider>
  )
}
function Board({ host, paused, revived }: ViewProps) {
  const mode = useContext(ModeContext)
  const ordered = mode === 'ordered'
  function draw(n: number) {
    const { count, traps } = settings(n)
    return pattern(n, Array.from({ length: count + traps }, host.random))
  }
  const [level, setLevel] = useState(1)
  const [board, setBoard] = useState(() => draw(1))
  const [stats, setStats] = useState(initial)
  const [phase, setPhase] = useState<keyof typeof labels>('watch')
  const [step, setStep] = useState(0)
  const grid = useRef<HTMLDivElement>(null)
  const errors = useRef(0)
  const reduced = useSettings().reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches
  const { timer, shake, stopped, pause } = useRoundPause()
  const { lives, score, hits, found, mistakes } = stats
  useLayoutEffect(() => pause(paused), [paused, pause])
  useLayoutEffect(() => host.hud({ score: level, lives }), [host, lives, level])
  useLayoutEffect(() => {
    if (revived) {
      setStats(s => ({ ...s, lives: 1, mistakes: s.mistakes.slice(0, -1) }))
      setPhase('review')
    }
  }, [revived])
  const advance = useEffectEvent(() => {
    const n = level + 1,
      act = actOf(n),
      curtain = act !== actOf(level)
    if (curtain) host.act(act, news[act - 1] ?? 'Daha kısa gösterim')
    setLevel(n)
    setStep(0)
    setBoard(draw(n))
    setStats(nextLevel(stats, level))
    setPhase(curtain ? 'curtain' : 'watch')
  })
  useLayoutEffect(() => {
    if (phase === 'recall') return
    const el = grid.current!
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: stopped.current })
      timer.current = tl
      if (phase === 'curtain' || phase === 'review') {
        tl.to(
          {},
          {
            duration: phase === 'curtain' ? 2.1 : reminder,
            onComplete: () => setPhase(phase === 'curtain' ? 'watch' : 'recall'),
          },
        )
        return
      }
      if (phase === 'watch') {
        tl.to(
          {},
          {
            duration: board.duration / 1000,
            onComplete: () => {
              if (ordered && step + 1 < board.count) setStep(step + 1)
              else setPhase('glitch')
            },
          },
        )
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
      shake.current = gsap
        .timeline({ paused: stopped.current })
        .to(el, { x: -6, duration: 0.06 })
        .to(el, { x: 4, duration: 0.09 })
        .to(el, { x: 0, duration: 0.1 })
    })
    return () => {
      shake.current = null
      ctx.revert()
    }
  }, [mistakes, reduced, shake, stopped])

  function choose(i: number) {
    if (paused || stopped.current || document.hidden || phase !== 'recall') return
    const next = select(stats, board.answers, mode, i)
    if (next === stats) return
    setStats(next)
    if (next.lives < lives) {
      errors.current++
      vibrate('error')
      sound('error')
      if (!next.lives) {
        host.hud({ score: level, lives: 0 })
        host.over({ Puan: score, Doğruluk: '%' + Math.round((100 * hits) / (hits + errors.current)) })
      } else setPhase('review')
    } else {
      vibrate('hit')
      const won = next.found.length === board.count
      sound(won ? 'score' : 'hit')
      if (won) setPhase('won')
    }
  }
  return (
    <div className="matrix" data-reduced={reduced} data-paused={paused}>
      <section className="round" inert={paused}>
        <h2 aria-live="polite">{labels[phase]}</h2>
        <div className="board-wrap">
          <div ref={grid} className="board" style={{ gridTemplateColumns: 'repeat(' + board.size + ',1fr)' }}>
            {Array.from({ length: board.size ** 2 }, (_, i) => {
              const review = phase === 'review' ? board.answers.indexOf(i) : -1
              const lit =
                review >= 0 || (phase === 'watch' && (ordered ? board.targets[step] === i : board.targets.includes(i)))
              const trap = phase === 'watch' && board.hazards.includes(i)
              const hit = found.includes(i)
              const miss = mistakes.includes(i) && !hit
              return (
                <button
                  key={i}
                  aria-label={'Kare ' + (i + 1)}
                  disabled={phase !== 'recall'}
                  data-picked={hit || miss}
                  className={lit || hit ? 'lit' : trap || miss ? 'danger' : ''}
                  onPointerDown={e => {
                    if (e.isPrimary && e.button === 0 && matchMedia('(pointer: coarse)').matches) choose(i)
                  }}
                  onClick={e => {
                    if (!e.detail || !matchMedia('(pointer: coarse)').matches) choose(i)
                  }}
                >
                  {hit ? <Check /> : review >= 0 ? ordered ? review + 1 : null : (trap || miss) && <X />}
                </button>
              )
            })}
          </div>
          {phase === 'won' && !reduced && (
            <div className="matrix-sparks" aria-hidden="true">
              {Array.from({ length: 24 }, (_, i) => (
                <i key={i} style={{ rotate: i * 15 + 'deg' }} />
              ))}
            </div>
          )}
        </div>

        <p>
          {ordered ? 'Sıralı' : 'Klasik'} · {phase === 'watch' && ordered ? step + 1 : found.length}/{board.count}{' '}
          {board.rotate && (
            <>
              <RotateCw size={16} /> 90° sağa
            </>
          )}
        </p>
      </section>
    </div>
  )
}
