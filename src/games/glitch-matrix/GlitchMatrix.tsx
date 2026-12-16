import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { gsap } from 'gsap'
import confetti from 'canvas-confetti'
import { Check, Heart, Play, RotateCw, Volume2, VolumeX, X } from 'lucide-react'
import { Home } from '../../hub/Home'
import { best, record, useSound, visibleDelay } from './effects'
import { initial, multiplier, pattern, select, settings, type Mode } from './rules'
import './matrix.css'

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
  const reduced = useReducedMotion()
  const sound = useSound()
  const ordered = mode === 'ordered'
  const { lives, score, combo, hits, found, mistakes } = stats

  function begin(n: number) {
    setLevel(n)
    record(mode, n)
    setStats(n === 1 ? initial : { ...stats, found: [], mistakes: [] })
    setBoard(draw(n))
    setStep(0)
    setPhase('watch')
    sound.tone(440)
  }

  useEffect(() => {
    if (phase !== 'watch') return
    return visibleDelay(board.duration, () => {
      if (ordered && step + 1 < board.count) setStep(step + 1)
      else setPhase('glitch')
    })
  }, [phase, board, ordered, step])

  useLayoutEffect(() => {
    if (phase !== 'glitch') return
    const el = grid.current!
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: () => setPhase('recall') })
      if (!reduced) {
        tl.to(el, { clipPath: 'inset(14% 0 19%)', skewX: -7,
          filter: 'drop-shadow(7px 0 #06b6d4) drop-shadow(-7px 0 #d946ef)', duration: 0.14 })
          .to(el, { clipPath: 'inset(0%)', skewX: 0, filter: 'none', duration: 0.14 })
      } else tl.to(el, { opacity: 0.8, duration: 0.2 })
      if (board.rotate) tl.to(el, { rotation: 90, duration: 0.65, ease: 'power2.inOut' })
    })
    return () => ctx.revert()
  }, [phase, board, reduced])

  useLayoutEffect(() => {
    if (!mistakes.length || reduced || !grid.current) return
    const el = grid.current.parentElement
    const ctx = gsap.context(() => {
      gsap.timeline().to(el, { x: -6, duration: 0.06 })
        .to(el, { x: 4, duration: 0.09 }).to(el, { x: 0, duration: 0.1 })
    })
    return () => ctx.revert()
  }, [mistakes, reduced])

  const advance = useEffectEvent(() => begin(level + 1))
  useEffect(() => {
    if (phase !== 'won') return
    void confetti({ particleCount: 65, colors: ['#06b6d4', '#d946ef', '#ffffff'], disableForReducedMotion: true })
    const timer = setTimeout(() => advance(), 1350)
    return () => { clearTimeout(timer); confetti.reset() }
  }, [phase])

  function choose(i: number) {
    if (phase !== 'recall') return
    const next = select(stats, board.answers, mode, i)
    if (next === stats) return
    setStats(next)
    if (next.lives < lives) {
      sound.tone(105)
      if (!next.lives) setPhase('over')
    } else if (next.found.length === board.count) {
      sound.tone(880)
      setPhase('won')
    } else sound.tone(490 + found.length * 25)
  }

  return <main className="matrix">
    <button className="sound" onClick={sound.toggle} aria-label={sound.enabled ? 'Sesi kapat' : 'Sesi aç'}>
      {sound.enabled ? <Volume2/> : <VolumeX/>}
    </button>
    {phase === 'intro' || phase === 'over' ? <section>
      <Home/>
      <div className="matrix-mark" aria-hidden="true">{Array.from({length: 9}, (_, i) => <i key={i}/>)}</div>
      {phase === 'intro' ? <>
        <h1 lang="en">Glitch <em>Matrix</em></h1>
        <p>Yanan kareleri ezberle. Izgara kapandığında aynı kareleri seç.</p>
        <div className="modes">
          {(['classic','ordered'] as const).map(m => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>
            {m === 'classic' ? 'Klasik' : 'Sıralı'}
            <small>Rekor · {best(m) || '—'}</small>
          </button>)}
        </div>
        <p>{ordered ? 'Kareleri yandıkları sırayla seç.' : 'Kareleri istediğin sırayla seç.'}</p>
      </> : <>
        <h1>Oyun <em>bitti</em></h1>
        <div className="matrix-results">
          <span>En yüksek seviye<b>{level}</b></span>
          <span>Doğruluk<b>%{Math.round(100 * hits / (hits + 3))}</b></span>
          <span>Skor<b>{score}</b></span>
        </div>
      </>}
      <button className="launch" onClick={() => begin(1)}><Play fill="currentColor"/>{phase === 'intro' ? 'Sisteme Bağlan' : 'Tekrar oyna'}</button>
    </section> : <section className="round">
      <button className="matrix-exit" onClick={() => setPhase('intro')}>Çık</button>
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
            return <motion.button key={i} aria-label={'Kare ' + (i + 1)} disabled={phase !== 'recall'}
              className={lit || hit ? 'lit' : trap || miss ? 'danger' : ''}
              animate={{ rotateY: !reduced && (hit || miss) ? 180 : 0 }}
              transition={{ type: 'spring', stiffness: 310, damping: 21 }}
              onPointerDown={e => {
                if (e.isPrimary && e.button === 0 && matchMedia('(pointer: coarse)').matches) choose(i)
              }}
              onClick={e => {
                if (!e.detail || !matchMedia('(pointer: coarse)').matches) choose(i)
              }}>
              {hit ? <Check style={{transform: reduced ? undefined : 'scaleX(-1)'}}/> : (trap || miss) && <X/>}
            </motion.button>
          })}
        </div>
        {mistakes.length > 0 && <div key={mistakes.length} className="noise"/>}
      </div>
      <div className="meter">
        <span>{ordered ? 'Sıralı' : 'Klasik'} · {phase === 'watch' && ordered ? step + 1 : found.length}/{board.count}</span>
        <span>Kombo {combo} ×{multiplier(combo)}</span>
      </div>
      <div className="hints">{board.traps > 0 && 'Kırmızıdan kaçın'} {board.rotate && <><RotateCw size={16}/> 90° sağa</>}</div>
    </section>}
  </main>
}
