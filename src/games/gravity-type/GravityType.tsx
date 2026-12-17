import { sound } from '../../shared/feedback'
import { readRecord, saveRecord } from '../../shared/records'
import { PauseControl, ResultScreen } from '../../shared/screens'
import { useSettings } from '../../shared/settings'
import { read, write } from '../../shared/storage'
import { Home } from '../../hub/Home'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { initial, play } from './game'
import { keyboard, multiplier, type Language } from './rules'
import { Logo, Scenery } from './Scenery'
import './style.css'

const recordKey = 'gravity-type:record'
const exit = () => { location.hash = '/' }

function Keyboard({ lang, press }: { lang: Language; press: (key: string) => void }) {
  function key(value: string, label: string) {
    return <button key={value} onPointerDown={event => {
      if (event.isPrimary && event.button === 0) press(value)
    }} onClick={event => {
      if (event.detail === 0) press(value)
    }}>{label}</button>
  }
  return <div className="type-keys">
    <div>
      {keyboard[lang].map(row => <div key={row}>
        {[...row].map(char => key(char, char.toLocaleUpperCase(lang)))}
      </div>)}
      {key('Backspace', lang === 'tr' ? 'Kilidi bırak' : 'Release lock')}
    </div>
  </div>
}

export function GravityType() {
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

  useEffect(() => {
    if (playing) return
    function enter(e: KeyboardEvent) {
      if (result && e.key === 'Escape') exit()
      if (!(e.target instanceof HTMLAnchorElement || e.target instanceof HTMLButtonElement) && e.key === 'Enter' && !e.repeat) {
        e.preventDefault()
        start()
      }
    }
    window.addEventListener('keydown', enter)
    return () => window.removeEventListener('keydown', enter)
  }, [playing, result])

  return <main data-reduced={reducedMotion} lang={lang} className={playing ? 'gravity playing' : 'gravity'}>
    <Scenery />
    {!playing && !result && <Home/>}
    <header className="relative flex justify-between items-center">
      <div className="flex items-center gap-3">
        <svg viewBox="0 0 13 10" width="33" fill="#38fff2" aria-hidden="true">
          <path fillRule="evenodd" d="M2 0h1v1H2zm8 0h1v1h-1zM3 1h1v1H3zm6 0h1v1H9zM2 3h2V2h5v1h2v1h1v1h1v3h-1V6h-1v2H2V6H1v2H0V5h1V4h1zm1 1v2h2V4zm5 0v2h2V4zM2 8h2v1H2zm7 0h2v1H9zM1 9h2v1H1zm9 0h2v1h-2z"/>
        </svg>
        GRAVITY TYPE
      </div>
      {playing ? <>
        <PauseControl key={round} onPause={pause} onRestart={start} onExit={exit}/>
        <span>{tr ? 'PUAN' : 'SCORE'} <strong>{stats.score}</strong></span>
        <span>{tr ? 'KOMBO' : 'COMBO'} {stats.combo} ×{multiplier(stats.combo)}</span>
        <span className="hearts" aria-label={String(stats.lives)}>{'♥'.repeat(stats.lives)}{'♡'.repeat(3 - stats.lives)}</span>
      </> : <div className="record flex items-center gap-3">
        <svg width="22" viewBox="0 0 16 15" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M3 0h10v1h3v5h-2v2h-3v1H9v3h3v2H4v-2h3V9H5V8H2V6H0V1h3zm0 3H1v2h2v1h1V5H3zm10 0v2h-1v1h1V5h2V3z"/>
        </svg>
        {tr ? 'REKOR' : 'BEST'} <strong>{String(readRecord(recordKey)).padStart(6, '0')}</strong>
      </div>}
    </header>
    {playing ? <>
      <div ref={field} className="field absolute inset-x-0 bottom-0 overflow-hidden"/>
      {hint && !stats.score && stats.lives === 3 && <div className="type-hint">
        {tr ? 'İlk harfle kilitlen, Backspace ile bırak.' : 'Type to lock on, Backspace to release.'}
      </div>}
      <Keyboard lang={lang} press={key => engine.current?.press(key)}/>
    </> : result ? <ResultScreen {...result} score={stats.score}
      stats={{ 'En iyi kombo': stats.best, WPM: stats.wpm }} onRestart={start} onExit={exit}/> :
      <section className="absolute flex flex-col items-center text-center">
        <Logo />
        <p>{tr ? 'Kelimeleri yere düşmeden yaz!' : 'Type the words before they fall!'}</p>
        <div className="languages flex">
          {(['tr', 'en'] as const).map(l => <button key={l} lang={l}
            aria-pressed={lang === l} onClick={() => setLang(l)}>
            {l === 'tr' ? 'Türkçe' : 'English'}
          </button>)}
        </div>
        <button className="start flex items-center justify-center gap-4" onClick={start}>
          <span aria-hidden="true">▶</span>
          {tr ? 'Başla' : 'Start'}
          <kbd>ENTER</kbd>
        </button>
      </section>}
  </main>
}
