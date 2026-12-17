import { sound } from '../../shared/feedback'
import { readRecord, saveRecord } from '../../shared/records'
import { PauseControl, ResultScreen } from '../../shared/screens'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { play, type Result } from './game'
import './style.css'

const recordKey = 'atilim:record'

function Emblem() {
  return <svg className="at-emblem" viewBox="0 0 660 170" aria-hidden="true">
    <defs>
      <linearGradient id="at-trail">
        <stop stopColor="#9aff49" stopOpacity="0"/>
        <stop offset="1" stopColor="#c0ff49"/>
      </linearGradient>
    </defs>
    <g transform="rotate(-9 330 85)">
      <path fill="url(#at-trail)" d="M0 84 353 60 368 110Z M86 54 307 48 311 53Z M114 112 324 119 320 124Z"/>
      <path fill="#c0ff49" d="M299 31 451 85 299 139 335 85Z"/>
      <path fill="#fcffeb" d="M326 55 451 85 326 115 348 85Z"/>
      <path fill="#101525" d="M318 67 391 85 318 103 335 85Z"/>
      <g fill="#ff526d">
        <path d="M441 55 476 20 523 67 494 61 476 44 463 57Z M450 118 475 129 499 104 530 97 476 154Z"/>
        <path d="M412 36 438 9 430 37Z M540 52 570 42 552 61Z M526 133 558 145 541 122Z M393 130 423 121 431 148Z"/>
      </g>
      <path fill="#fff" d="M437 83 590 76 498 86 550 94Z M471 68 506 41 484 68Z M475 98 495 118 481 96Z"/>
      <path stroke="#c0ff49" strokeWidth="3" d="M228 31h52 M251 138h45 M180 64h-42 M587 60h32 M560 109h44"/>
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

  return <div lang="tr" className="at-arena">
    {playing ? <>
      <PauseControl key={round} onPause={pause} onRestart={start} onExit={onExit}/>
      <canvas className="at-canvas" ref={canvas} aria-label="Atılım arenası"/>
    </> : result ? <ResultScreen score={result.score} record={result.record} isNew={result.isNew}
      stats={{ 'En uzun zincir': '×' + result.best, 'Hayatta kalma': result.time.toFixed(1).replace('.', ',') + ' sn' }}
      onRestart={start} onExit={onExit}/> : <>
      <div className="at-bar">
        <button className="at-back" onClick={onExit}><span aria-hidden="true">←</span> Ana ekran</button>
        <div className="at-record">
          <svg width="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M6 3H18V9A6 6 0 0 1 6 9Z M6 5H2Q2 12 7 12 M18 5H22Q22 12 17 12 M12 15V21 M7 21H17"/>
          </svg>
          REKOR <b className="at-value">{readRecord(recordKey)}</b>
        </div>
      </div>
      <div className="at-menu">
        <Emblem/>
        <h1 className="at-title">ATILIM</h1>
        <p className="at-copy"><span className="at-mouse">İmleçle nişan al.</span><span className="at-touch">Basılı tut, sürükleyip nişan al, bırak.</span> Düşmanların içinden geç.<br/>
            <strong className="at-accent">İsabetle hemen tekrar atıl.</strong> Iskalarsan 0,8 sn beklersin.</p>
        <button className="at-start" onClick={start}>
          Başla <kbd className="at-key">ENTER ↵</kbd>
        </button>
        <div className="at-hint">Atılmak için tıkla veya Boşluk tuşuna bas</div>
      </div>
    </>}
  </div>
}
