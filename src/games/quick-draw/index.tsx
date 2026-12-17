import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { gsap } from 'gsap'
import { sound, vibrate } from '../../shared/feedback'
import { PauseControl, VersusResult } from '../../shared/screens'
import { useSettings } from '../../shared/settings'
import { plan, resolve, summary, type Match, type Player, type Shots } from './rules'
import './style.css'
import type { Link } from '../../online/rooms'
import { useDuel } from '../../online/duel'
import { limit, lobby, playDraw, reaction, type Draw } from './online'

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

function OnlineField({ link, game, fire }: {
  link: Link, game: Draw, fire: (shot: { ms: number }) => void
}) {
  // Freeze the announced plan for this step. Receiving the rival's shot
  // must never restart the clock or disclose their time before we fire.
  const [schedule] = useState(game.schedule!)
  const [cue, setCue] = useState('')
  const [sent, setSent] = useState(game.shots[link.side] !== null)
  const shoot = useRef(() => {})
  const { reducedMotion } = useSettings()
  useLayoutEffect(() => {
    if (sent) return
    let signal: number | null = null
    let fired = false
    let frame = 0
    const start = performance.now()
    shoot.current = () => {
      if (fired) return
      fired = true
      const ms = reaction(signal, performance.now())
      setSent(true)
      fire({ ms })
    }
    function tick() {
      const now = performance.now()
      const elapsed = now - start
      if (signal !== null) {
        if (now - signal >= limit) return shoot.current()
      } else if (elapsed >= schedule.delay) {
        flushSync(() => setCue('ATEŞ!'))
        signal = performance.now()
        sound('hit')
      } else {
        setCue(schedule.warnings.find(w => elapsed >= w.at && elapsed < w.at + 410)?.text ?? '')
      }
      frame = requestAnimationFrame(tick)
    }
    function key(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLButtonElement) return
      if (![' ', 'enter', 'q', 'p'].includes(e.key.toLowerCase())) return
      e.preventDefault()
      if (!e.repeat) shoot.current()
    }
    window.addEventListener('keydown', key)
    frame = requestAnimationFrame(tick)
    return () => {
      window.removeEventListener('keydown', key)
      cancelAnimationFrame(frame)
      shoot.current = () => {}
    }
  }, [schedule, sent, fire])
  return <div className={'qd-field qd-online' + (reducedMotion ? '' : ' qd-motion')}
    data-phase={sent ? 'end' : cue === 'ATEŞ!' ? 'fire' : 'wait'}
    onPointerDown={e => { if (e.button === 0) shoot.current() }}>
    {link.names.map((name, i) => <div className="qd-side" key={i}>
      <div className="qd-ammo">{Array.from({ length: game.target }, (_, j) =>
        <i key={j} data-full={j < game.scores[i]}/>)}</div>
      <Cowboy firing={sent && i === link.side && !reducedMotion}/>
      <b>{i === link.side ? 'Sen' : name}</b>
    </div>)}
    <h2>{sent ? 'Rakip bekleniyor…' : cue || '•••'}</h2>
  </div>
}

export function Online({ link, onExit }: { link: Link, onExit: () => void }) {
  const [game, act] = useDuel(link, lobby, playDraw)
  const [target, setTarget] = useState(5)
  const { winner, scores, point, shots } = game
  return <div className="qd-root" lang="tr">
    {!game.schedule ? <section className="qd-menu">
      <div className="qd-badge"><Cowboy firing={false}/>VS<Cowboy firing={false}/></div>
      <h1>CYBER <em>QUICK-DRAW</em></h1>
      <div className="qd-keys"><span>{link.names[0]}</span><span>{link.names[1]}</span></div>
      <p>Yeşil <b>ATEŞ!</b> sinyalinde ekrana dokun veya boşluğa bas. Erken basarsan rakibin puan alır. Atış için 5 saniyen var.</p>
      {link.side ? game.ready ? <p>Oda sahibi bekleniyor…</p> :
        <button className="qd-start" onClick={() => act('ready')}>Hazırım</button> : <>
        <div>{[3, 5].map(n => <button key={n} aria-pressed={target === n} onClick={() => setTarget(n)}>İlk {n} puan</button>)}</div>
        <button className="qd-start" disabled={!game.ready} onClick={() => act({ target })}>
          {game.ready ? 'Düelloyu Başlat' : 'Rakip bekleniyor…'}</button>
      </>}
      <button onClick={onExit}>Odadan çık</button>
    </section> : game.done ? <div className="salon-overlay"><section className="salon-panel">
      <h2>{point === null ? 'Berabere' : link.names[point] + (winner === null ? ' +1' : ' kazandı')}</h2>
      <p>{scores.join(' – ')}</p>
      <dl>{shots.map((ms, i) => <div key={i}><dt>{link.names[i]}</dt>
        <dd>{ms === null ? '—' : ms < 0 ? 'Erken basış' : ms === limit ? 'Süre doldu' : ms + ' ms'}</dd></div>)}</dl>
      <button onClick={() => act('next')}>{winner === null ? 'Sonraki tur' : 'Rövanş'}</button>
      <button onClick={onExit}>Odadan çık</button>
    </section></div> : <>
      <OnlineField key={game.step} link={link} game={game} fire={act}/>
      <button className="qd-leave" onClick={onExit}>Odadan çık</button>
    </>}
  </div>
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
