import { useEffect, useRef, useState } from 'react'
import { play } from './game'
import { bonus, score, type Run } from './rules'
import './style.css'

const recordKey = 'kutup:record'

function readRecord() {
  try { return Number(localStorage.getItem(recordKey)) || 0 }
  catch { return 0 }
}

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
  const canvas = useRef<HTMLCanvasElement>(null)
  const [record, setRecord] = useState(readRecord)
  const [playing, setPlaying] = useState(false)
  const [result, setResult] = useState<Run | null>(null)

  function start() {
    setResult(null)
    setPlaying(true)
  }

  useEffect(() => {
    if (!playing) return
    return play(canvas.current!, run => {
      setPlaying(false)
      setResult(run)
      const points = score(run)
      if (points > record) {
        setRecord(points)
        try { localStorage.setItem(recordKey, String(points)) }
        catch { /* Keep the session record in memory. */ }
      }
    })
  }, [playing, record])

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.repeat) return
      if (event.key === 'Escape') {
        if (playing) setPlaying(false)
        else onExit()
      } else if (!playing && event.key === 'Enter' && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault()
        start()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onExit, playing])

  return <div className="kt-arena" lang="tr">
    {playing ? <>
      <button className="kt-exit" onClick={() => setPlaying(false)}>Çık</button>
      <canvas className="kt-canvas" ref={canvas} aria-label="Kutup oyun alanı"/>
    </> : <>
      <header className="kt-bar">
        <button className="kt-back" onClick={onExit}>← Ana ekran</button>
        <span className="kt-record">REKOR <b className="kt-number">{record}</b></span>
      </header>
      <div className="kt-menu">
        <Field/>
        {result ? <>
          <h1 className="kt-end">Oyun bitti</h1>
          <p className="kt-copy"><strong className="kt-cyan">{score(result)} puan</strong><br/>
            {Math.floor(result.distance / 10)} m + {result.orbs} küre × {bonus}</p>
        </> : <>
          <h1 className="kt-title">KUTUP</h1>
          <p className="kt-copy">Kutbunu değiştir, <strong className="kt-cyan">rengindeki duvara</strong> çekil.<br/>
            <strong className="kt-danger">Kırmızı engellerden</strong> kaç, <strong className="kt-gold">enerji kürelerini</strong> topla.</p>
        </>}
        <button className="kt-start" onClick={start}>
          {result ? 'Tekrar oyna' : 'Başla'} <kbd className="kt-key">ENTER ↵</kbd>
        </button>
        <span className="kt-hint"><span className="kt-mouse">Boşluk tuşuna bas, tıkla veya dokun</span><span className="kt-touch">Kutbunu değiştirmek için dokun</span></span>
      </div>
    </>}
  </div>
}
