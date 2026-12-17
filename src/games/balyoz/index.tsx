import { sound } from '../../shared/feedback'
import { readRecord, saveRecord } from '../../shared/records'
import { PauseControl, ResultScreen } from '../../shared/screens'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { play, type Result } from './game'
import './style.css'

const recordKey = 'balyoz:record'
function Emblem() {
  return <svg className="by-emblem" viewBox="0 0 480 180" aria-hidden="true">
    <defs>
      <linearGradient id="by-tail" x1="0" x2="1">
        <stop stopColor="#51ffea" stopOpacity="0"/>
        <stop offset="1" stopColor="#51ffea"/>
      </linearGradient>
    </defs>
    <g transform="rotate(-13 240 90)">
      <path fill="url(#by-tail)" d="M40 42Q285 -10 375 60L369 109Q309 30 40 42M69 19Q226 -5 309 20Q211 6 69 19"/>
      <path fill="none" stroke="#51ffea" strokeWidth="3" d="M400 85C396 182 48 165 57 85Q59 68 97 57"/>
      <g stroke="#d8ffff" fill="none" strokeWidth="4">
        {Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx={238 + 16 * i} cy="87" rx="10" ry={i % 2 ? 3 : 7}/>)}
      </g>
      <circle cx="219" cy="87" r="18" stroke="#51ffea" strokeWidth="4" fill="#10132b"/>
      <circle cx="219" cy="87" r="10" fill="white"/>
      <circle cx="375" cy="87" r="43" fill="#10132b" stroke="#51ffea" strokeWidth="4"/>
      <circle cx="375" cy="87" r="35" fill="#51ffea"/>
      <circle cx="375" cy="87" r="17" fill="#fff"/>
      <path fill="#ff547e" d="M420 62l27 -32 -10 28zM429 80l43 -6 -31 14zM421 107l24 4 7 22zM93 95l38 -9 -23 30 1 -15z"/>
    </g>
  </svg>
}

export default function Game({ onExit }: { onExit: () => void }) {
  const [round, setRound] = useState(0)
  const [result, setResult] = useState<(Result & { record: number, isNew: boolean }) | null>(null)
  const playing = round > 0 && !result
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
    const game = play(canvas.current!, next => {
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

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.repeat) return
      if (event.key === 'Escape') {
        if (!playing) onExit()
      } else if (!playing && event.key === 'Enter' && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault()
        start()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [playing, onExit])

  return <div className="by-arena" lang="tr">
    {playing ? <div className="by-play">
      <canvas className="by-canvas" ref={canvas} aria-label="Balyoz arenası"/>
      <PauseControl key={round} onPause={pause} onRestart={start} onExit={onExit}/>
    </div> : result ? <ResultScreen score={result.score} record={result.record} isNew={result.isNew}
      stats={{ 'En uzun zincir': '×' + result.best, 'Devrilen düşman': result.kills }} onRestart={start} onExit={onExit}/> : <>
      <div className="by-bar">
        <button className="by-back" onClick={onExit}>← Ana ekran</button>
        <div className="by-record">REKOR <b className="by-value">{readRecord(recordKey)}</b></div>
      </div>
      <div className="by-menu">
        <Emblem/>
        <h1 className="by-title">BALYOZ</h1>
        <p className="by-copy">Daire çizerek topu hızlandır.<br/>
          <strong className="by-accent">Top parladığında</strong> düşmanları tek savuruşta devir.</p>
        <button className="by-start" onClick={start}>
          Başla <kbd className="by-key">ENTER ↵</kbd>
        </button>
        <div className="by-hint">
          <span className="by-desktop">Fare, dokunmatik ekran, WASD veya ok tuşlarıyla hareket et</span>
          <span className="by-touch">Hareket etmek için ekranın herhangi bir yerinde sürükle.</span>
        </div>
      </div>
    </>}
  </div>
}
