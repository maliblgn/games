import { sound } from '../../shared/feedback'
import { readRecord, saveRecord } from '../../shared/records'
import { PauseControl, ResultScreen } from '../../shared/screens'
import { ScreenKeyboard } from '../../shared/ScreenKeyboard'
import { useSettings } from '../../shared/settings'
import { read, write } from '../../shared/storage'
import { Choice, GameMenu } from '../../shared/GameMenu'
import { Heart } from 'lucide-react'
import { theme } from '../catalog'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { initial, play } from './game'
import { multiplier, type Language } from './rules'
import './style.css'

const recordKey = 'gravity-type:record'

export default function GravityType({ onExit }: { onExit: () => void }) {
  const [lang, setLang] = useState<Language>('tr')
  const [round, setRound] = useState(0)
  const [stats, setStats] = useState(initial)
  const [result, setResult] = useState<ReturnType<typeof saveRecord> | null>(null)
  const [hint, setHint] = useState(false)
  const field = useRef<HTMLDivElement>(null)
  const engine = useRef<ReturnType<typeof play> | null>(null)
  const pause = useCallback((value: boolean) => engine.current?.setPaused(value), [])
  const { reducedMotion } = useSettings()
  const tr = lang === 'tr'
  const playing = round > 0 && !result
  function start() {
    sound('start')
    setHint(!read('gravity-type:hint'))
    write('gravity-type:hint', '1')
    setStats(initial)
    setResult(null)
    setRound(n => n + 1)
  }

  useLayoutEffect(() => {
    if (!playing) return
    const game = play(field.current!, lang, next => {
      setStats(next)
      if (!next.lives) {
        const best = saveRecord(recordKey, next.score)
        sound(best.isNew ? 'record' : 'end')
        setResult(best)
      }
    })
    engine.current = game
    return () => {
      game.stop()
      engine.current = null
    }
  }, [playing, round, lang])

  if (!round) return <GameMenu game="gravity-type" record={readRecord(recordKey)} onStart={start} onExit={onExit}
    startLabel={tr ? 'Başla' : 'Start'}>
    <Choice<Language> label="Dil" value={lang} options={[['tr', 'Türkçe'], ['en', 'English']]} onChange={setLang}/>
  </GameMenu>

  return <main className="gravity" style={theme('gravity-type')} data-reduced={reducedMotion} lang={lang}>
    {!result ? <>
      <header>
        <PauseControl key={round} lang={lang} letterKey={false} onPause={pause} onRestart={start} onExit={onExit}/>
        <span>{tr ? 'Puan' : 'Score'} <strong>{stats.score}</strong></span>
        <span>{tr ? 'Kombo' : 'Combo'} {stats.combo} ×{multiplier(stats.combo)}</span>
        <span className="hearts" aria-label={stats.lives + (tr ? ' can' : ' lives')}>
          {[1, 2, 3].map(n => <Heart key={n} fill={n <= stats.lives ? 'currentColor' : 'none'}/>)}
        </span>
      </header>
      <div ref={field} className="field"/>
      {hint && !stats.score && stats.lives === 3 && <div className="type-hint">
        {tr ? 'İlk harfle kilitlen, Backspace ile bırak.' : 'Type to lock on, Backspace to release.'}
      </div>}
      <ScreenKeyboard lang={lang} press={key => engine.current?.press(key)} extra={['Backspace', tr ? 'Kilidi bırak' : 'Release lock']}/>
    </> : <ResultScreen {...result} lang={lang} score={stats.score}
      stats={tr ? { 'En iyi kombo': stats.best, 'Kelime/dk': stats.wpm } : { 'Best combo': stats.best, WPM: stats.wpm }} onRestart={start} onExit={onExit}/>}
  </main>
}
