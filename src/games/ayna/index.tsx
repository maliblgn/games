import { useEffect, useRef, useState } from 'react'
import { play, type Result } from './game'
import './style.css'

const key = 'ayna:record'

function readRecord() {
  try { return Number(localStorage.getItem(key)) || 0 }
  catch { return 0 }
}

export default function Game({ onExit }: { onExit: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [record, setRecord] = useState(readRecord)
  const [playing, setPlaying] = useState(false)
  const [result, setResult] = useState<Result | null>(null)

  const reflect = useRef<HTMLButtonElement>(null)

  function start() {
    setResult(null)
    setPlaying(true)
  }

  useEffect(() => {
    if (!playing) return
    return play(canvas.current!, reflect.current!, end => {
      setPlaying(false)
      setResult(end)
      if (end.score > record) {
        setRecord(end.score)
        try { localStorage.setItem(key, String(end.score)) }
        catch { /* Rekor oturum boyunca bellekte kalır. */ }
      }
    })
  }, [playing, record])

  useEffect(() => {
    function handle(event: KeyboardEvent) {
      if (event.repeat) return
      if (event.key === 'Escape') {
        if (playing) setPlaying(false)
        else onExit()
      } else if (!playing && event.key === 'Enter' && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault()
        start()
      }
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [playing, onExit])

  return <div className="ay-arena" lang="tr">
    {playing ? <div className="ay-play">
      <canvas ref={canvas} className="ay-canvas" aria-label="Ayna oyun alanı"/>
      <button className="ay-exit" aria-label="Oyun menüsüne dön" onClick={() => setPlaying(false)}>←</button>
      <button className="ay-reflect" ref={reflect}>SEKTİR</button>
    </div> : <>
      <div className="ay-bar">
        <button className="ay-back" onClick={onExit}>← Ana ekran</button>
        <span className="ay-record">REKOR {record}</span>
      </div>
      <div className="ay-menu">
        <svg className="ay-emblem" viewBox="0 0 400 156" fill="none" aria-hidden="true">
          <g stroke="#6880b3" opacity=".45">
            <circle cx="200" cy="78" r="68" strokeDasharray="2 7"/>
            <circle cx="200" cy="78" r="54"/>
            <path d="M12 78H388M200 0V156"/>
          </g>
          <path d="M86 40Q43 78 86 116 M314 40Q357 78 314 116" stroke="#ff577f" strokeWidth="6"/>
          <path d="M87 78L153 71V85Z M313 78L247 71V85Z" fill="#ff577f"/>
          <g stroke="#55f5ed" strokeWidth="7" strokeLinecap="round">
            <path d="M172 48A41 41 0 0 0 172 108 M228 48A41 41 0 0 1 228 108"/>
          </g>
          <path d="M200 54L217 78L200 102L183 78Z" fill="#edffff"/>
          <circle cx="147" cy="78" r="8" fill="#fff"/>
          <circle cx="253" cy="78" r="8" fill="#fff"/>
        </svg>
        <h1 className="ay-title">{result ? 'OYUN BİTTİ' : 'AYNA'}</h1>
        {result ? <p className="ay-copy">Dalga {result.wave} · <strong className="ay-accent">{result.score} puan</strong></p> :
          <p className="ay-copy"><span className="ay-desktop">Kalkanı imleçle veya yön tuşlarıyla mermiye çevir.<br/>
            Çarpmadan hemen önce <strong className="ay-accent">tıkla veya Boşluk’a bas</strong>, mermiyi geri gönder.</span>
            <span className="ay-touch">Kalkanı çevirmek için sürükle.<br/>
              Mermi turkuaz olunca <strong className="ay-accent">SEKTİR</strong> düğmesine dokun.</span>
          </p>}
        <button className="ay-start" onClick={start}>
          {result ? 'Tekrar oyna' : 'Başla'} <kbd className="ay-key">ENTER ↵</kbd>
        </button>
      </div>
    </>}
  </div>
}
