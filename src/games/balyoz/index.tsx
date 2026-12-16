import { useEffect, useRef, useState } from 'react'
import { play } from './game'
import type { Stats } from './rules'
import './style.css'

const recordKey = 'balyoz:record'
function readRecord() {
  try { return Number(localStorage.getItem(recordKey)) || 0 }
  catch { return 0 }
}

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
  const [record, setRecord] = useState(readRecord)
  const [playing, setPlaying] = useState(false)
  const [result, setResult] = useState<Stats | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  function start() {
    setResult(null)
    setPlaying(true)
  }

  useEffect(() => {
    if (!playing) return
    return play(canvas.current!, stats => {
      setResult(stats)
      setPlaying(false)
      if (stats.score > record) {
        setRecord(stats.score)
        try { localStorage.setItem(recordKey, String(stats.score)) }
        catch { /* Keep the in-memory record. */ }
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
  }, [playing, onExit])

  return <div className="by-arena" lang="tr">
    {playing ? <div className="by-play">
      <canvas className="by-canvas" ref={canvas} aria-label="Balyoz arenası"/>
      <button className="by-exit" aria-label="Oyun menüsüne dön" onClick={() => setPlaying(false)}>←</button>
    </div> : <>
      <div className="by-bar">
        <button className="by-back" onClick={onExit}>← Ana ekran</button>
        <div className="by-record">REKOR <b className="by-value">{record}</b></div>
      </div>
      <div className="by-menu">
        <Emblem/>
        {result ? <>
          <h1 className="by-title by-over">OYUN BİTTİ</h1>
          <div className="by-copy by-results">
            <div>Puan<b className="by-stat">{result.score}</b></div>
            <div>En uzun zincir<b className="by-stat">×{result.best}</b></div>
          </div>
        </> : <>
          <h1 className="by-title">BALYOZ</h1>
          <p className="by-copy">Daire çizerek topu hızlandır.<br/>
            <strong className="by-accent">Top parladığında</strong> düşmanları tek savuruşta devir.</p>
        </>}
        <button className="by-start" onClick={start}>
          {result ? 'Tekrar oyna' : 'Başla'} <kbd className="by-key">ENTER ↵</kbd>
        </button>
        <div className="by-hint">
          <span className="by-desktop">Fare, dokunmatik ekran, WASD veya ok tuşlarıyla hareket et</span>
          <span className="by-touch">Hareket etmek için ekranın herhangi bir yerinde sürükle.</span>
        </div>
      </div>
    </>}
  </div>
}
