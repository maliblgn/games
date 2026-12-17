import { sound } from '../../shared/feedback'
import { readRecord, saveRecord } from '../../shared/records'
import { PauseControl, ResultScreen } from '../../shared/screens'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { play } from './game'
import { bonus, score, type Run } from './rules'
import './style.css'

const recordKey = 'kutup:record'

function Field() {
  return <svg className="kt-field" viewBox="0 0 480 160" aria-hidden="true">
    <defs>
      <linearGradient id="kt-spectrum">
        <stop stopColor="#47f3ff"/>
        <stop offset=".5" stopColor="#baaaff"/>
        <stop offset="1" stopColor="#ff67cf"/>
      </linearGradient>
    </defs>
    <g fill="none" stroke="url(#kt-spectrum)" strokeWidth="1.5">
      {[16, 42, 74, 98].map(offset => <path key={offset} opacity={1 - offset / 160}
        d={`M92 80 C150 ${80-offset} 330 ${80-offset} 388 80 C330 ${80+offset} 150 ${80+offset} 92 80Z`}/>)}
    </g>
    <g strokeWidth="4" fill="#0a1026">
      <circle cx="92" cy="80" r="29" stroke="#47f3ff"/>
      <circle cx="388" cy="80" r="29" stroke="#ff67cf"/>
      <path d="M80 80h24M92 68v24M16 80h34" stroke="#47f3ff"/>
      <path d="M376 80h24M430 80h34" stroke="#ff67cf"/>
    </g>
    <path fill="#47f3ff" d="M263 144Q203 112 223 64L252 73Q228 109 263 144Z"/>
    <circle cx="240" cy="61" r="21" fill="#47f3ff" stroke="#e4ffff" strokeWidth="4"/>
    <path d="M230 61h20M240 51v20" stroke="#081026" strokeWidth="4"/>
  </svg>
}

export default function Game({ onExit }: { onExit: () => void }) {
  const [round, setRound] = useState(0)
  const [result, setResult] = useState<(Run & { record: number, isNew: boolean }) | null>(null)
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
      const best = saveRecord(recordKey, score(next))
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

  return <div className="kt-arena" lang="tr">
    {playing ? <>
      <PauseControl key={round} onPause={pause} onRestart={start} onExit={onExit}/>
      <canvas className="kt-canvas" ref={canvas} aria-label="Kutup oyun alanı"/>
    </> : result ? <ResultScreen score={score(result)} record={result.record} isNew={result.isNew}
      stats={{ Mesafe: Math.floor(result.distance / 10) + ' m', 'Enerji küresi': result.orbs + ' × ' + bonus }}
      onRestart={start} onExit={onExit}/> : <>
      <header className="kt-bar">
        <button className="kt-back" onClick={onExit}>← Ana ekran</button>
        <span className="kt-record">REKOR <b className="kt-number">{readRecord(recordKey)}</b></span>
      </header>
      <div className="kt-menu">
        <Field/>
        <h1 className="kt-title">KUTUP</h1>
        <p className="kt-copy">Kutbunu değiştir, <strong className="kt-cyan">rengindeki duvara</strong> çekil.<br/>
          <strong className="kt-danger">Kırmızı engellerden</strong> kaç, <strong className="kt-gold">enerji kürelerini</strong> topla.</p>
        <button className="kt-start" onClick={start}>
          Başla <kbd className="kt-key">ENTER ↵</kbd>
        </button>
        <span className="kt-hint"><span className="kt-mouse">Boşluk tuşuna bas, tıkla veya dokun</span><span className="kt-touch">Kutbunu değiştirmek için dokun</span></span>
      </div>
    </>}
  </div>
}
