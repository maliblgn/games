import { useEffect, useState } from 'react'
import { Pause } from 'lucide-react'
import './screens.css'

type Actions = { onRestart: () => void, onExit: () => void }

export function PauseControl({ onPause, onRestart, onExit }: Actions & {
  onPause: (paused: boolean) => void
}) {
  // null = playing, 0 = menu, positive = countdown
  const [count, setCount] = useState<number | null>(null)

  useEffect(() => {
    function pause() {
      onPause(true)
      setCount(0)
    }
    function visibility() {
      if (document.hidden) pause()
    }
    function key(e: KeyboardEvent) {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key !== 'Escape' && e.key.toLowerCase() !== 'p') return
      e.preventDefault()
      if (count === 0 && !document.hidden) setCount(3)
      else pause()
    }
    visibility()
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('keydown', key)
    }
  }, [count, onPause])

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

  if (count === null) return <button className="salon-pause" aria-label="Duraklat" title="Duraklat (Esc / P)"
    onClick={() => { onPause(true); setCount(0) }}><Pause size={21}/></button>

  return <div className="salon-overlay">
    {count ? <strong role="status">{count}</strong> :
      <section className="salon-panel" role="dialog" aria-label="Oyun duraklatıldı">
        <h2>Duraklatıldı</h2>
        <button autoFocus onClick={() => setCount(3)}>Devam</button>
        <button onClick={onRestart}>Yeniden başla</button>
        <button onClick={onExit}>Çık</button>
      </section>}
  </div>
}

export function ResultScreen({ score, record, isNew, stats, onRestart, onExit }: Actions & {
  score: number, record: number, isNew: boolean, stats: Record<string, string | number>
}) {
  return <div className="salon-overlay">
    <section className="salon-panel">
      <h2>{isNew ? 'Yeni rekor!' : 'Oyun bitti'}</h2>
      <dl>
        {Object.entries({ Puan: score, Rekor: record, ...stats }).map(([label, value]) =>
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <button onClick={onRestart}>Tekrar oyna</button>
      <button onClick={onExit}>Ana ekran</button>
    </section>
  </div>
}

export function VersusResult({ winner, stats, onRestart, onExit }: Actions & {
  winner: string, stats: Record<string, string | number>
}) {
  return <div className="salon-overlay">
    <section className="salon-panel">
      <h2>{winner}</h2>
      <dl>
        {Object.entries(stats).map(([label, value]) =>
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <button onClick={onRestart}>Rövanş</button>
      <button onClick={onExit}>Ana ekran</button>
    </section>
  </div>
}
