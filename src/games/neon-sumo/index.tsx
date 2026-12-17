import { ArenaGame, type Props } from '../../online/ArenaGame'
import { sumo } from './online'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { sound } from '../../shared/feedback'
import { PauseControl, VersusResult } from '../../shared/screens'
import { updateSettings, useSettings } from '../../shared/settings'
import { play, type Score } from './game'
import './style.css'

const empty = { points: [0, 0], hits: 0 }

export default function Game({ onExit }: { onExit: () => void }) {
  const [goal, setGoal] = useState(5)
  const [round, setRound] = useState(0)
  const [score, setScore] = useState<Score>(empty)
  const [result, setResult] = useState<Score | null>(null)
  const settings = useSettings()
  const system = useReducedMotion()
  const reduced = settings.reducedMotion || system
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<ReturnType<typeof play> | null>(null)
  const pause = useCallback((paused: boolean) => engine.current?.setPaused(paused), [])
  const playing = round > 0 && !result

  const start = useCallback(() => {
    sound('start')
    setResult(null)
    setScore(empty)
    setRound(n => n + 1)
  }, [])

  useLayoutEffect(() => {
    if (!playing) return
    const game = play(canvas.current!, goal, setScore, setResult)
    engine.current = game
    return () => {
      game.stop()
      engine.current = null
    }
  }, [playing, goal, round])

  useEffect(() => {
    if (playing) return
    function key(e: KeyboardEvent) {
      if (e.repeat) return
      if (e.key === 'Escape') onExit()
      if (e.key === ' ' && result && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        start()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [playing, result, onExit, start])

  return <div className="ns-root" lang="tr">
    {playing ? <>
      <canvas className="ns-canvas" ref={canvas} aria-label="Neon Sumo arenası"/>
      <div className="ns-hud">
        {score.points.map((value, i) => <span key={i}>{i ? '↑' : 'W'}
          <motion.b key={value} initial={value && !reduced ? { scale: 1.6 } : false} animate={{ scale: 1 }}>{value}</motion.b>
        </span>)}
      </div>
      <button className="ns-sound" aria-label={settings.sound ? 'Sesi kapat' : 'Sesi aç'}
        onClick={() => updateSettings({ sound: !settings.sound })}>
        {settings.sound ? <Volume2/> : <VolumeX/>}
      </button>
      <PauseControl key={round} onPause={pause} onRestart={start} onExit={onExit}/>
    </> : result ? <VersusResult winner={(result.points.indexOf(goal) + 1) + '. oyuncu şampiyon'}
      stats={{ Skor: result.points.join(' – '), Çarpışma: result.hits }}
      onRestart={start} onExit={onExit}/> :
      <section className="ns-menu">
        <div className="ns-mark" aria-hidden="true"><span>W</span><span>↑</span></div>
        <h1>NEON <em>SUMO</em></h1>
        <p>Ok rakibini gösterirken atıl ve onu dışarı it. Her atılışta dönüş yönün değişir. Arena 10 saniye sonra daralır.</p>
        <div className="ns-controls">
          <span>1 · W <b>Sol</b><i>Alt</i></span>
          <span>2 · ↑ <b>Sağ</b><i>Üst</i></span>
        </div>
        <p>Tuşuna bas veya kendi yarına dokun.</p>
        <div>{[3, 5, 7].map(n => <button key={n} aria-pressed={goal === n} onClick={() => setGoal(n)}>{n} puan</button>)}</div>
        <button className="ns-start" onClick={start}>Arenaya Gir</button>
        <button onClick={onExit}>Ana ekran</button>
      </section>}
  </div>
}

export function Online(props: Props) {
  return <ArenaGame {...props} create={sumo}/>
}
