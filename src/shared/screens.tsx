import { useEffect, useRef, useState } from 'react'
import { Music, Music2, Pause, Volume2, VolumeX } from 'lucide-react'
import { useBack } from './back'
import { isTouch } from './device'
import { HowWasIt } from './HowWasIt'
import { InstallNote } from './InstallNote'
import { updateSettings, useSettings } from './settings'
import { useAwake } from './wake'
import './screens.css'

type Actions = { onRestart: () => void, onExit: () => void }
type Lang = 'tr' | 'en'

const text = {
  tr: { pause: 'Duraklat', paused: 'Duraklatıldı', resume: 'Devam', restart: 'Yeniden başla', exit: 'Çık',
    over: 'Oyun bitti', best: 'Yeni rekor!', score: 'Puan', record: 'Rekor', again: 'Tekrar oyna', home: 'Ana ekran', sound: 'Ses', on: 'açık', off: 'kapalı' },
  en: { pause: 'Pause', paused: 'Paused', resume: 'Resume', restart: 'Restart', exit: 'Quit',
    over: 'Game over', best: 'New record!', score: 'Score', record: 'Best', again: 'Play again', home: 'Home', sound: 'Sound', on: 'on', off: 'off' },
}

// Typing games pass letterKey={false}: there P is a letter, and a typo must not pause.
export function PauseControl({ onPause, onRestart, onExit, letterKey = true, startPaused = false, lang = 'tr' }: Actions & {
  onPause: (paused: boolean) => void, startPaused?: boolean, letterKey?: boolean, lang?: Lang
}) {
  const t = text[lang]
  const { sound, music } = useSettings()
  // null = playing, 0 = menu, positive = countdown
  const [count, setCount] = useState<number | null>(startPaused ? 3 : null)

  function pause() {
    onPause(true)
    setCount(0)
  }
  // Going back pauses first; from the pause sheet it leaves the game.
  useBack(() => count === 0 ? onExit() : pause(), count !== 0)
  useAwake(count !== 0)

  useEffect(() => {
    function visibility() {
      if (document.hidden) pause()
    }
    function key(e: KeyboardEvent) {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key !== 'Escape' && !(letterKey && e.key.toLowerCase() === 'p')) return
      e.preventDefault()
      if (count === 0 && !document.hidden) setCount(3)
      else pause()
    }
    // A call banner, the notification shade or a turn of the phone takes the game out of hand
    // without hiding the page.
    const lost = () => { if (isTouch() && count !== 0) pause() }
    visibility()
    window.addEventListener('blur', lost)
    window.addEventListener('orientationchange', lost)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('blur', lost)
      window.removeEventListener('orientationchange', lost)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('keydown', key)
    }
  }, [count, onPause, letterKey])

  useEffect(() => {
    if (!count) return
    const timer = window.setTimeout(() => {
      if (document.hidden) setCount(0)
      else if (count > 1) setCount(count - 1)
      else {
        onPause(false)
        setCount(null)
      }
    }, 1000)
    return () => clearTimeout(timer)
  }, [count, onPause])

  if (count === null) return <button className="salon-pause" aria-label={t.pause} title={t.pause + (letterKey ? ' (Esc / P)' : ' (Esc)')}
    onClick={pause}><Pause size={21}/></button>

  return <div className="salon-overlay">
    {count ? <strong role="status">{count}</strong> :
      <section className="salon-panel" role="dialog" aria-label={t.paused}>
        <h2>{t.paused}</h2>
        <button className="btn btn-main" autoFocus onClick={() => setCount(3)}>{t.resume}</button>
        <button className="btn" onClick={onRestart}>{t.restart}</button>
        <button className="btn" onClick={() => updateSettings({ sound: !sound })}>
          {sound ? <Volume2 size={20}/> : <VolumeX size={20}/>} {t.sound} {sound ? t.on : t.off}</button>
        {lang === 'tr' && <button className="btn" onClick={() => updateSettings({ music: !music })}>
          {music ? <Music size={20}/> : <Music2 size={20}/>} Müzik {music ? t.on : t.off}</button>}
        <button className="btn" onClick={onExit}>{t.exit}</button>
      </section>}
  </div>
}

// Enter plays again and Esc leaves. The short wait keeps a late game key from skipping the result.
function useResultKeys({ onRestart, onExit }: Actions) {
  const actions = useRef({ onRestart, onExit })
  actions.current = { onRestart, onExit }
  useEffect(() => {
    const shown = performance.now()
    function key(e: KeyboardEvent) {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Escape') actions.current.onExit()
      else if (e.key === 'Enter' && performance.now() - shown > 700 && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        actions.current.onRestart()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
}

export function ResultScreen({ score, record, isNew, stats, onRestart, onExit, recordLabel, goal, act, lang = 'tr' }: Actions & {
  recordLabel?: string, goal?: string, act?: number, lang?: Lang, score: number, record: number, isNew: boolean, stats: Record<string, string | number>
}) {
  const t = text[lang]
  useResultKeys({ onRestart, onExit })
  return <div className="salon-overlay">
    <section className="salon-panel">
      <h2>{isNew ? t.best : t.over}</h2>
      <p className="salon-score"><b>{score}</b> {t.score.toLocaleLowerCase(lang)}</p>
      <dl>
        {Object.entries({ [recordLabel ?? t.record]: record, ...stats }).map(([label, value]) =>
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      {goal && <p className="salon-goal" role="status">{goal}</p>}
      <button className="btn btn-main" onClick={onRestart}>{t.again}</button>
      <button className="btn" onClick={onExit}>{t.home}</button>
      <HowWasIt act={act}/>
      <InstallNote/>
    </section>
  </div>
}

// Once per run: carry on from the same place with the same score.
export function SecondChance({ score, left, hasRecord, onContinue, onFinish }: {
  score: number, left: number, hasRecord: boolean, onContinue: () => void, onFinish: () => void
}) {
  useResultKeys({ onRestart: onContinue, onExit: onFinish })
  useBack(onFinish)
  return <div className="salon-overlay">
    <section className="salon-panel" role="dialog" aria-label="İkinci şans">
      <h2>İkinci şans</h2>
      <p className="salon-score"><b>{score.toLocaleString('tr')}</b> puan</p>
      <p>{hasRecord && left > 0 ? `Rekora ${left.toLocaleString('tr')} kaldı. ` : ''}Puanın duruyor, kaldığın yerden sürdürebilirsin. Turda bir kez.</p>
      <button className="btn btn-main" onClick={onContinue}>Devam et</button>
      <button className="btn" onClick={onFinish}>Turu bitir</button>
    </section>
  </div>
}

export function VersusResult({ winner, stats, onRestart, onExit }: Actions & {
  winner: string, stats: Record<string, string | number>
}) {
  useResultKeys({ onRestart, onExit })
  return <div className="salon-overlay">
    <section className="salon-panel">
      <h2>{winner}</h2>
      <dl>
        {Object.entries(stats).map(([label, value]) =>
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <button className="btn btn-main" onClick={onRestart}>Rövanş</button>
      <button className="btn" onClick={onExit}>Ana ekran</button>
      <HowWasIt/>
      <InstallNote/>
    </section>
  </div>
}
