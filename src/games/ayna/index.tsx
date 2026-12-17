import { sound } from '../../shared/feedback'
import { readRecord, saveRecord } from '../../shared/records'
import { PauseControl, ResultScreen } from '../../shared/screens'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { play, type Result } from './game'
import './style.css'

const recordKey = 'ayna:record'

export default function Game({ onExit }: { onExit: () => void }) {
  const [round, setRound] = useState(0)
  const [result, setResult] = useState<(Result & { record: number, isNew: boolean }) | null>(null)
  const playing = round > 0 && !result
  const reflect = useRef<HTMLButtonElement>(null)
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
    const game = play(canvas.current!, reflect.current!, next => {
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

  return <div className="ay-arena" lang="tr">
    {playing ? <div className="ay-play">
      <canvas ref={canvas} className="ay-canvas" aria-label="Ayna oyun alanı"/>
      <PauseControl key={round} onPause={pause} onRestart={start} onExit={onExit}/>
      <button className="ay-reflect" ref={reflect}>SEKTİR</button>
    </div> : result ? <ResultScreen score={result.score} record={result.record} isNew={result.isNew}
      stats={{ Dalga: result.wave, 'En uzun kombo': '×' + result.best }}
      onRestart={start} onExit={onExit}/> : <>
      <div className="ay-bar">
        <button className="ay-back" onClick={onExit}>← Ana ekran</button>
        <span className="ay-record">REKOR {readRecord(recordKey)}</span>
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
        <h1 className="ay-title">AYNA</h1>
        <p className="ay-copy"><span className="ay-desktop">Kalkanı imleçle veya yön tuşlarıyla mermiye çevir.<br/>
          Çarpmadan hemen önce <strong className="ay-accent">tıkla veya Boşluk’a bas</strong>, mermiyi geri gönder.</span>
          <span className="ay-touch">Kalkanı çevirmek için sürükle.<br/>
            Mermi turkuaz olunca <strong className="ay-accent">SEKTİR</strong> düğmesine dokun.</span>
        </p>
        <button className="ay-start" onClick={start}>
          Başla <kbd className="ay-key">ENTER ↵</kbd>
        </button>
      </div>
    </>}
  </div>
}
