import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { gsap } from 'gsap'
import { sound, vibrate } from '../../shared/feedback'
import { PauseControl, VersusResult } from '../../shared/screens'
import { useSettings } from '../../shared/settings'
import { plan, resolve, summary, type Match, type Player, type Shots } from './rules'
import './style.css'

function Cowboy({ firing }: { firing: boolean }) {
  return <svg viewBox="0 0 180 210" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="3" fill="#080c1c" strokeLinejoin="round">
      <path d="M22 201 45 112 75 93 106 105 126 151 116 173 139 205H88L70 167 62 205Z"/>
      <path d="M61 98 55 55 115 50 109 91 91 111Z"/>
      <path d="M18 70 49 51 58 17 83 22 108 12 119 46 146 53 113 62Z"/>
      <path d="M47 89 90 99 112 84 101 117 80 134Z" fill="currentColor"/>
      <path d="M67 72 110 68M45 149 99 155M56 42 117 35" strokeWidth="6"/>
      <motion.g initial={false} animate={{ rotate: firing ? 0 : 33 }} style={{ transformOrigin: '69px 125px' }}>
        <path d="M117 126 126 101H174V115H143L135 137Z" fill="currentColor"/>
        <path d="M64 111 128 116 133 132 66 141 53 126Z"/>
        <path d="M95 115 92 137M103 115 100 137"/>
      </motion.g>
    </g>
  </svg>
}

type Outcome = NonNullable<ReturnType<typeof resolve>>
const empty: Match = { scores: [0, 0], times: [[], []] }

function Duel({ target, finish, restart, onExit }: {
  target: number, finish: (end: Outcome) => void, restart: () => void, onExit: () => void
}) {
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [cue, setCue] = useState('')
  const [scores, setScores] = useState(empty.scores)
  const [paused, setPaused] = useState(false)
  const pause = useRef<(value: boolean) => void>(() => {})
  const onPause = useCallback((value: boolean) => pause.current(value), [])
  const fire = useRef<(side: Player) => void>(() => {})
  const label = useRef<HTMLHeadingElement>(null)
  const system = useReducedMotion()
  const reduced = useSettings().reducedMotion || system

  useLayoutEffect(() => {
    let match = empty
    let round = plan(Math.random)
    let start = performance.now()
    let stopped: number | null = null
    let signal: number | null = null
    let end: Outcome | null = null
    let shots: Shots = [null, null]
    let frame = 0
    let previous = ''
    let beat = 0

    fire.current = side => {
      if (!end && stopped === null) shots[side] ??= performance.now()
    }
    function key(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (k === 'p') e.stopImmediatePropagation()
      if (stopped !== null) return
      if (![' ', 'q', 'p', 'enter'].includes(k)) return
      e.preventDefault()
      if (!e.repeat) fire.current(k === ' ' || k === 'q' ? 0 : 1)
    }

    function tick() {
      const now = performance.now()
      const elapsed = now - start
      if (end) {
        if (elapsed >= 1800) {
          if (match.scores.includes(target)) {
            sound('end')
            finish(end)
            return
          }
          end = null
          round = plan(Math.random)
          start = now
          signal = null
          previous = ''
          beat = 0
          setCue('')
          setOutcome(null)
        }
      } else {
        // Resolve the preceding frame before making a new signal visible.
        end = resolve(match, shots, signal)
        if (end) {
          match = end
          setScores(end.scores)
          shots = [null, null]
          start = now
          sound(end.early ? 'error' : 'score')
          vibrate(end.early ? 'error' : 'hit')
          setOutcome(end)
        } else if (signal === null && elapsed >= round.delay) {
          flushSync(() => setCue('ATEŞ!'))
          signal = performance.now()
          sound('hit')
        } else if (signal === null) {
          const next = round.warnings.find(w => elapsed >= w.at && elapsed < w.at + 410)?.text ?? ''
          if (next !== previous) {
            previous = next
            setCue(next)
            if (next) sound('hit')
          }
          if (elapsed >= beat) {
            beat += 950
            if (!next) sound('error')
          }
        }
      }
      frame = requestAnimationFrame(tick)
    }

    pause.current = value => {
      setPaused(value)
      if (value && stopped === null) {
        stopped = performance.now()
        cancelAnimationFrame(frame)
      } else if (!value && stopped !== null) {
        const gap = performance.now() - stopped
        start += gap
        if (signal !== null) signal += gap
        shots = shots.map(t => t === null ? null : t + gap) as Shots
        stopped = null
        frame = requestAnimationFrame(tick)
      }
    }
    frame = requestAnimationFrame(tick)
    window.addEventListener('keydown', key, true)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', key, true)
    }
  }, [target, finish])

  const live = cue === 'ATEŞ!'
  useLayoutEffect(() => {
    if (!cue || live || paused || reduced || outcome) return
    const tween = gsap.fromTo(label.current, { x: -5, skewX: 14 }, { x: 0, skewX: 0, duration: .27, ease: 'elastic.out(1,0.3)' })
    return () => { tween.revert() }
  }, [cue, live, paused, reduced, outcome])

  const shot = outcome && !outcome.early && outcome.winner !== null ? outcome.winner : null
  return <>
    <div className={'qd-field' + (!reduced && !paused ? ' qd-motion' : '')} data-phase={outcome ? 'end' : live ? 'fire' : 'wait'}>
      {([0, 1] as const).map(i => <div key={i} className="qd-side" onPointerDown={e => {
        if (e.button === 0) fire.current(i)
      }}>
        <div className="qd-ammo" aria-label={i + 1 + '. oyuncu ' + (scores[i]) + ' puan'}>
          {Array.from({ length: target }, (_, j) => <i key={j} data-full={j < (scores[i])}/>)}
        </div>
        <Cowboy firing={shot === i && !reduced}/>
        {outcome?.early && outcome.winner !== null && outcome.pressed === i &&
          <strong>SİLAH KİLİTLENDİ!<br/>Erken bastın</strong>}
        <b><span className="qd-key">{i ? 'P / Enter' : 'Q / Boşluk'}</span><span className="qd-tap">Dokun</span></b>
      </div>)}
      {shot !== null && <div className="qd-laser" data-side={shot}/>}
      <h2 ref={label}>{outcome ? outcome.winner === null ? 'Berabere' :
        <>{outcome.winner + 1}. oyuncu +1<small>{outcome.early ? 'Erken basış' : outcome.times[outcome.winner].at(-1) + ' ms'}</small></>
        : cue || '•••'}</h2>
    </div>
    <PauseControl onPause={onPause} onRestart={restart} onExit={onExit}/>
  </>
}

export default function Game({ onExit }: { onExit: () => void }) {
  const [target, setTarget] = useState(5)
  const [round, setRound] = useState(0)
  const [result, finish] = useState<Outcome | null>(null)
  function start() {
    sound('start')
    finish(null)
    setRound(n => n + 1)
  }
  useEffect(() => {
    if (round && !result) return
    function escape(e: KeyboardEvent) {
      if (!e.repeat && e.key === 'Escape') onExit()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [round, result, onExit])

  return <div className="qd-root" lang="tr">
    {result ? <VersusResult winner={(result.winner! + 1) + '. oyuncu kazandı'} stats={{
      'Skor': result.scores.join(' – '), 'Süreler (ms)': 'Ort. / En iyi',
      '1. oyuncu': summary(result.times[0]), '2. oyuncu': summary(result.times[1]),
    }} onRestart={start} onExit={onExit}/> :
      round ? <Duel key={round} target={target} finish={finish} restart={start} onExit={onExit}/> :
      <section className="qd-menu">
        <div className="qd-badge"><Cowboy firing={false}/>VS<Cowboy firing={false}/></div>
        <h1>CYBER <em>QUICK-DRAW</em></h1>
        <p>Yalnızca yeşil <b>ATEŞ!</b> sinyalinde bas. Erken basarsan rakibin puan alır.</p>
        <div className="qd-keys"><span>Sol · Q / Boşluk</span><span>Sağ · P / Enter</span></div>
        <p>Dokunmak için kendi ekran yarını kullan.</p>
        <div>{[3, 5].map(n => <button key={n} aria-pressed={target === n} onClick={() => setTarget(n)}>İlk {n} puan</button>)}</div>
        <button className="qd-start" onClick={start}>Düelloyu Başlat</button>
        <button onClick={onExit}>Ana ekran</button>
      </section>}
  </div>
}
