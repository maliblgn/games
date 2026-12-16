import { Home } from '../../hub/Home'
import { useEffect, useRef, useState } from 'react'
import { initial, play } from './game'
import { keyboard, multiplier, type Language } from './rules'
import { Logo, Scenery } from './Scenery'
import './style.css'

const recordKey = 'gravity-type:record'
export function getRecord() {
  try { return Number(localStorage.getItem(recordKey)) || 0 }
  catch { return 0 }
}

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
  const [record, setRecord] = useState(getRecord)
  const [stats, setStats] = useState(initial)
  const [playing, setPlaying] = useState(false)
  const field = useRef<HTMLDivElement>(null)
  const input = useRef<((key: string) => void) | null>(null)
  const tr = lang === 'tr'
  const over = stats.lives === 0
  const start = () => {
    setStats(initial)
    setPlaying(true)
  }

  useEffect(() => {
    if (playing) return play(field.current!, lang, input, next => {
      setStats(next)
      if (!next.lives) {
        setPlaying(false)
        if (next.score > record) {
          setRecord(next.score)
          try { localStorage.setItem(recordKey, String(next.score)) }
          catch { /* Keep the record in memory when storage is unavailable. */ }
        }
      }
    })
    function enter(e: KeyboardEvent) {
      if (!(e.target instanceof HTMLAnchorElement) && e.key === 'Enter' && !e.repeat) {
        e.preventDefault()
        start()
      }
    }
    window.addEventListener('keydown', enter)
    return () => window.removeEventListener('keydown', enter)
  }, [playing, lang, record])

  return <main lang={lang} className={playing ? 'gravity playing' : 'gravity'}>
    <Scenery />
    {!playing && <Home/>}
    <header className="relative flex justify-between items-center">
      <div className="flex items-center gap-3">
        <svg viewBox="0 0 13 10" width="33" fill="#38fff2" aria-hidden="true">
          <path fillRule="evenodd" d="M2 0h1v1H2zm8 0h1v1h-1zM3 1h1v1H3zm6 0h1v1H9zM2 3h2V2h5v1h2v1h1v1h1v3h-1V6h-1v2H2V6H1v2H0V5h1V4h1zm1 1v2h2V4zm5 0v2h2V4zM2 8h2v1H2zm7 0h2v1H9zM1 9h2v1H1zm9 0h2v1h-2z"/>
        </svg>
        GRAVITY TYPE
      </div>
      {playing ? <>
        <button className="type-exit" onClick={() => { setStats(initial); setPlaying(false) }}>
          {tr ? 'Çık' : 'Exit'}
        </button>
        <span>{tr ? 'PUAN' : 'SCORE'} <strong>{stats.score}</strong></span>
        <span>{tr ? 'KOMBO' : 'COMBO'} {stats.combo} ×{multiplier(stats.combo)}</span>
        <span className="hearts" aria-label={String(stats.lives)}>{'♥'.repeat(stats.lives)}{'♡'.repeat(3 - stats.lives)}</span>
      </> : <div className="record flex items-center gap-3">
        <svg width="22" viewBox="0 0 16 15" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M3 0h10v1h3v5h-2v2h-3v1H9v3h3v2H4v-2h3V9H5V8H2V6H0V1h3zm0 3H1v2h2v1h1V5H3zm10 0v2h-1v1h1V5h2V3z"/>
        </svg>
        {tr ? 'REKOR' : 'BEST'} <strong>{String(record).padStart(6, '0')}</strong>
      </div>}
    </header>
    {playing ? <>
      <div ref={field} className="field absolute inset-x-0 bottom-0 overflow-hidden"/>
      <Keyboard lang={lang} press={key => input.current?.(key)}/>
    </> :
      <section className="absolute flex flex-col items-center text-center">
        {over ? <>
          <h2>{tr ? 'OYUN BİTTİ' : 'GAME OVER'}</h2>
          <div className="results flex gap-12">
            <div>{tr ? 'PUAN' : 'SCORE'}<strong>{stats.score}</strong></div>
            <div>{tr ? 'EN İYİ KOMBO' : 'BEST COMBO'}<strong>{stats.best}</strong></div>
            <div>WPM<strong>{stats.wpm}</strong></div>
          </div>
        </> : <>
          <Logo />
          <p>{tr ? 'Kelimeleri yere düşmeden yaz!' : 'Type the words before they fall!'}</p>
        </>}
        <div className="languages flex">
          {(['tr', 'en'] as const).map(l => <button key={l} lang={l}
            aria-pressed={lang === l} onClick={() => setLang(l)}>
            {l === 'tr' ? 'Türkçe' : 'English'}
          </button>)}
        </div>
        <button className="start flex items-center justify-center gap-4" onClick={start}>
          <span aria-hidden="true">▶</span>
          {over ? tr ? 'Tekrar oyna' : 'Play again' : tr ? 'Başla' : 'Start'}
          <kbd>ENTER</kbd>
        </button>
      </section>}
  </main>
}
