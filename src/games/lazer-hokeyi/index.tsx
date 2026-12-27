import { ArenaGame, type Props } from '../../online/ArenaGame'
import { hockey } from './online'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { sound } from '../../shared/feedback'
import { PauseControl, VersusResult } from '../../shared/screens'
import { play, type Result } from './game'
import type { Mode } from './rules'
import './style.css'

export default function Game({ onExit }: { onExit: () => void }) {
  const [round, setRound] = useState(0)
  const [mode, setMode] = useState<Mode>('İki kişi')
  const [powers, setPowers] = useState(true)
  const [result, setResult] = useState<Result | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<ReturnType<typeof play> | null>(null)
  const pause = useCallback((value: boolean) => engine.current?.setPaused(value), [])
  const playing = round > 0 && !result
  const opponent = mode === 'İki kişi' ? '2. oyuncu' : 'Bilgisayar'

  function start() {
    sound('start')
    setResult(null)
    setRound(n => n + 1)
  }

  useLayoutEffect(() => {
    if (!playing) return
    const game = play(canvas.current!, { mode, powers }, setResult)
    engine.current = game
    return () => {
      game.stop()
      engine.current = null
    }
  }, [playing, round, mode, powers])

  useEffect(() => {
    if (playing) return
    function key(e: KeyboardEvent) {
      if (e.repeat) return
      if (e.key === 'Escape') onExit()
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) start()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [playing, onExit])

  return <div className="lh-root" lang="tr">
    {playing ? <>
      <PauseControl key={round} onPause={pause} onRestart={start} onExit={onExit}/>
      <div className="lh-bar"><b>1. oyuncu</b><b>{opponent}</b></div>
      <canvas className="lh-field" ref={canvas} aria-label="Lazer Hokeyi sahası"/>
      <p className="lh-turn">Daha büyük saha için telefonu yan çevir.</p>
    </> : result ? <VersusResult winner={(result.winner ? opponent : '1. oyuncu') + ' kazandı'}
      stats={{ Skor: result.score, 'En yüksek hız': result.peak + ' px/sn' }}
      onRestart={start} onExit={onExit}/> : <>
      <button className="lh-back" onClick={onExit}>← Ana ekran</button>
      <main className="lh-menu">
        <svg viewBox="0 0 400 90" className="lh-mark" aria-hidden="true">
          <path stroke="#10b981" strokeWidth="12" strokeLinecap="round" d="M44 34v46"/>
          <path stroke="#a855f7" strokeWidth="12" strokeLinecap="round" d="M356 10v46"/>
          <path fill="#facc15" d="M55 65Q150 79 261 20L268 39Q144 85 55 65"/>
          <path fill="#fff9c2" d="M125 66Q200 60 261 24L265 32Z"/>
          <circle cx="266" cy="29" r="17" fill="#facc15"/>
          <circle cx="266" cy="29" r="10" fill="white"/>
        </svg>
        <h1 className="lh-title">LAZER HOKEYİ</h1>
        <p>Hareket hâlindeyken vur, topa falso ver.<br/>7 gol atan kazanır.</p>
        <div className="lh-guide">{mode === 'İki kişi' ? <><b>Sol · W / S</b><b>Sağ · ↑ / ↓</b></> : <b>W / S veya ↑ / ↓</b>}</div>
        <p>Dokunmatik ekranda kendi yarında sürükle.</p>
        <div className="lh-options" role="group" aria-label="Rakip">
          <button aria-pressed={mode === 'İki kişi'} onClick={() => setMode('İki kişi')}>İki kişi</button>
          <button aria-pressed={mode !== 'İki kişi'} onClick={() => setMode('Orta')}>Bilgisayar</button>
        </div>
        {mode !== 'İki kişi' && <div className="lh-options" role="group" aria-label="Zorluk">
          {(['Kolay', 'Orta', 'Zor'] as const).map(level =>
            <button key={level} aria-pressed={mode === level} onClick={() => setMode(level)}>{level}</button>)}
        </div>}
        <button className="lh-toggle" role="switch" aria-checked={powers} onClick={() => setPowers(v => !v)}>
          Güçlendirmeler <b>{powers ? 'Açık' : 'Kapalı'}</b>
        </button>
        {powers && <small>↕ Uzun raket　 ×2 Çift top　 ◌ Gizli top</small>}
        <button className="lh-start" onClick={start}>Başla</button>
      </main>
    </>}
  </div>
}

export function Online(props: Props) {
  return <ArenaGame {...props} create={hockey} hockey/>
}
