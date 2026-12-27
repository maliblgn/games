import { Stage } from '../../stage/Stage'
import { Choice, GameMenu } from '../../shared/GameMenu'
import { theme } from '../catalog'
import { ArenaGame, type Props } from '../../online/ArenaGame'
import { hockey } from './online'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { sound } from '../../shared/feedback'
import { PauseControl, VersusResult } from '../../shared/screens'
import { play, type Result } from './game'
import type { Mode } from './rules'
import './style.css'

export default function Game({ onExit }: { onExit: () => void }) {
  const [points, setPoints] = useState([0, 0])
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
    setPoints([0, 0])
    setResult(null)
    setRound(n => n + 1)
  }

  useLayoutEffect(() => {
    if (!playing) return
    const game = play(canvas.current!, { mode, powers }, setResult, setPoints)
    engine.current = game
    return () => {
      game.stop()
      engine.current = null
    }
  }, [playing, round, mode, powers])

  if (!round) return <GameMenu game="lazer-hokeyi" onStart={start} onExit={onExit}>
    <Choice label="Rakip" value={mode === 'İki kişi' ? 'human' : 'bot'} options={[['human', 'İki kişi'], ['bot', 'Bilgisayar']]}
      onChange={v => setMode(v === 'human' ? 'İki kişi' : 'Orta')}/>
    {mode !== 'İki kişi' && <Choice<Mode> label="Zorluk" value={mode} onChange={setMode}
      options={[['Kolay', 'Kolay'], ['Orta', 'Orta'], ['Zor', 'Zor']]}/>}
    <Choice label="Güçlendirmeler" value={Number(powers)} onChange={v => setPowers(!!v)}
      options={[[1, 'Açık'], [0, 'Kapalı']]}/>
    {powers && <p>Uzun raket, çift top ve gizli top için ortadaki hedefe vur.</p>}
  </GameMenu>
  return <div className="lh-root" style={theme('lazer-hokeyi')} lang="tr">
    <Stage game="lazer-hokeyi" playing/>
    {playing ? <>
      <PauseControl key={round} onPause={pause} onRestart={start} onExit={onExit}/>
      <div className="lh-bar"><b>1. oyuncu · {points[0]}</b><b>{points[1]} · {opponent}</b></div>
      <canvas className="lh-field" ref={canvas} aria-label="Lazer Hokeyi sahası"/>
      <p className="lh-turn">Daha büyük saha için telefonu yan çevir.</p>
    </> : result ? <VersusResult winner={(result.winner ? opponent : '1. oyuncu') + ' kazandı'}
      stats={{ Sonuç: result.score, 'En yüksek hız': result.peak + ' px/sn' }}
      onRestart={start} onExit={onExit}/> : null}
  </div>
}

export function Online(props: Props) {
  return <div className="lh-stage"><Stage game="lazer-hokeyi" playing/><ArenaGame {...props} create={hockey} hockey/></div>
}
