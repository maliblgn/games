import { sound } from '../../shared/feedback'
import { readRecord, saveRecord } from '../../shared/records'
import { PauseControl, ResultScreen } from '../../shared/screens'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { play, type Result } from './game'
import './style.css'

const recordKey = 'yanki:record'

function Echo() {
  return <svg className="yk-echo" viewBox="0 0 460 156" aria-hidden="true">
    <defs>
      <linearGradient id="yk-path">
        <stop stopColor="#ff507b" stopOpacity="0"/>
        <stop offset=".48" stopColor="#ff507b"/>
        <stop offset="1" stopColor="#55ffec"/>
      </linearGradient>
    </defs>
    <path d="M0 104 Q60 104 96 65 C175 -24 230 188 306 97 Q354 39 394 39"
      stroke="url(#yk-path)" strokeWidth="6" fill="none" strokeLinecap="round"/>
    {[ [96,65], [192,65], [278,117] ].map(([x,y]) =>
      <g key={x} transform={`translate(${x} ${y})`} stroke="#ff507b" strokeWidth="4">
        <circle r="16" fill="#29142e"/>
        <path d="M-5 -5L5 5M-5 5L5 -5"/>
      </g>)}
    <g transform="translate(394 39)" fill="#55ffec">
      <circle r="34" opacity=".1"/>
      <circle r="23"/>
      <circle r="13" fill="white"/>
    </g>
    <path fill="#ffe471" d="M245 18l9 9-9 9-9-9Z"/>
    <circle cx="245" cy="27" r="16" fill="none" stroke="#ffe471"/>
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

  return <div className="yk-root" lang="tr">
    {playing ? <div className="yk-play">
      <canvas className="yk-canvas" ref={canvas} aria-label="Yankı arenası"/>
      <PauseControl key={round} onPause={pause} onRestart={start} onExit={onExit}/>
    </div> : result ? <ResultScreen score={result.score} record={result.record} isNew={result.isNew}
      stats={{ 'Ulaşılan tur': result.round, 'Çekirdek': result.cores }} onRestart={start} onExit={onExit}/> : <>
      <div className="yk-bar">
        <button className="yk-back" onClick={onExit}>← Ana ekran</button>
        <span className="yk-record">REKOR <b className="yk-number">{readRecord(recordKey)}</b></span>
      </div>
      <div className="yk-menu">
        <Echo/>
        <h1 className="yk-title">YANKI</h1>
        <p className="yk-copy">Her turda beş <strong className="yk-core">enerji çekirdeği</strong> topla.<br/>
          Sonraki turlarda izini tekrarlayan <strong className="yk-danger">hayaletlerden</strong> kaç.</p>
        <button className="yk-start" onClick={start}>
          Başla <kbd className="yk-key">ENTER ↵</kbd>
        </button>
        <div className="yk-hint">
          <span className="yk-desktop">İmleç, dokunma, WASD veya ok tuşlarıyla hareket et</span>
          <span className="yk-touch">Hareket etmek için ekranın herhangi bir yerinde sürükle.</span>
        </div>
      </div>
    </>}
  </div>
}
