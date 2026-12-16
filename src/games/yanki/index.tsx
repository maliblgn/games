import { useEffect, useRef, useState } from 'react'
import { play, type Result } from './game'
import './style.css'

const recordKey = 'yanki:record'

function readRecord() {
  try { return Number(localStorage.getItem(recordKey)) || 0 }
  catch { return 0 }
}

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
  const [record, setRecord] = useState(readRecord)
  const [playing, setPlaying] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  function start() {
    setResult(null)
    setPlaying(true)
  }

  useEffect(() => {
    if (!playing) return
    return play(canvas.current!, next => {
      setResult(next)
      setPlaying(false)
      if (next.score > record) {
        setRecord(next.score)
        try { localStorage.setItem(recordKey, String(next.score)) }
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
  }, [playing, onExit])

  return <div className="yk-root" lang="tr">
    {playing ? <div className="yk-play">
      <canvas className="yk-canvas" ref={canvas} aria-label="Yankı arenası"/>
      <button className="yk-exit" aria-label="Oyun menüsüne dön" onClick={() => setPlaying(false)}>←</button>
    </div> : <>
      <div className="yk-bar">
        <button className="yk-back" onClick={onExit}>← Ana ekran</button>
        <span className="yk-record">REKOR <b className="yk-number">{record}</b></span>
      </div>
      <div className="yk-menu">
        <Echo/>
        {result ? <>
          <h1 className="yk-title yk-over">OYUN BİTTİ</h1>
          <p className="yk-copy">{result.round}. turda hayaletine yakalandın.<br/>
            <strong className="yk-score">{result.score} puan</strong></p>
        </> : <>
          <h1 className="yk-title">YANKI</h1>
          <p className="yk-copy">Her turda beş <strong className="yk-core">enerji çekirdeği</strong> topla.<br/>
            Sonraki turlarda izini tekrarlayan <strong className="yk-danger">hayaletlerden</strong> kaç.</p>
        </>}
        <button className="yk-start" onClick={start}>
          {result ? 'Tekrar oyna' : 'Başla'} <kbd className="yk-key">ENTER ↵</kbd>
        </button>
        <div className="yk-hint">
          <span className="yk-desktop">İmleç, dokunma, WASD veya ok tuşlarıyla hareket et</span>
          <span className="yk-touch">Hareket etmek için ekranın herhangi bir yerinde sürükle.</span>
        </div>
      </div>
    </>}
  </div>
}
