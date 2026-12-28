import { type ComponentType, type ReactNode, useCallback, useLayoutEffect, useRef, useState } from 'react'
import { Heart } from 'lucide-react'
import { info, theme, type GameId } from '../games/catalog'
import { scoreGames } from '../online/scores'
import { useStanding } from '../salon/salon'
import { musicAct, playMusic, stopMusic } from '../stage/music'
import { Stage } from '../stage/Stage'
import { sound } from './feedback'
import { GameMenu } from './GameMenu'
import { readRecord, saveRecord, type RecordKey } from './records'
import { dailySeed, reportRun } from './runs'
import { PauseControl, ResultScreen, SecondChance } from './screens'
import { seeded, type Random } from './seed'
import './solo.css'

export type Hud = { score: number, lives?: number, note?: string }
export type Stats = Record<string, string | number>
export type Host = {
  random: Random
  // Cheap to call every frame: the page only updates when a value changes.
  hud: (hud: Hud) => void
  // A new act: the set changes colour and the banner names what is new.
  act: (act: number, news?: string) => void
  // The run is lost. The shell may still offer the second chance and call revive().
  over: (stats?: Stats, final?: boolean) => void
}
export type Engine = { setPaused: (paused: boolean) => void, stop: () => void, revive: () => void }
export type ViewProps = { host: Host, paused: boolean, revived: number }

type Props = {
  game: GameId, onExit: () => void, recordKey?: RecordKey, options?: ReactNode, typing?: boolean, className?: string
  // Sheets behind the play area get their act names from here; the default is the time of day.
  acts?: readonly string[], unit?: string
  // Canvas games give an engine, page games give a view.
  engine?: (canvas: HTMLCanvasElement, host: Host) => Engine
  view?: ComponentType<ViewProps>
}

const fresh = () => ({ score: 0, act: 1, used: false, stats: {} as Stats, played: 0, since: 0, hud: { score: 0 } as Hud })

export const actNames = ['Şafak', 'Gün', 'Akşam', 'Gece', 'Fırtına'] as const

export function Solo({ game, onExit, recordKey = (game + ':record') as RecordKey, options, typing, className = '', acts = actNames, unit = 'puan', engine, view: View }: Props) {
  const [round, setRound] = useState(0)
  const [phase, setPhase] = useState<'play' | 'chance' | 'result'>('play')
  const [hud, setHud] = useState<Hud>({ score: 0 })
  const [act, setAct] = useState(1)
  const [news, setNews] = useState<{ act: number, text?: string } | null>(null)
  const [paused, setPaused] = useState(false)
  const [revived, setRevived] = useState(0)
  const [result, setResult] = useState<{ record: number, isNew: boolean, stats: Stats } | null>(null)
  const standing = useStanding()
  const canvas = useRef<HTMLCanvasElement>(null)
  const running = useRef<Engine | null>(null)
  const live = useRef(fresh())
  const host = useRef<Host>(null!)
  const best = useRef(0)

  const pause = useCallback((value: boolean) => {
    const now = performance.now(), l = live.current
    if (value && l.since) l.played += now - l.since
    l.since = value ? 0 : now
    setPaused(value)
    running.current?.setPaused(value)
  }, [])

  function finish() {
    const l = live.current
    const saved = saveRecord(recordKey, l.score)
    sound(saved.isNew ? 'record' : 'end')
    stopMusic()
    setResult({ ...saved, stats: l.stats })
    setPhase('result')
    reportRun({ game, key: recordKey, score: l.score, act: l.act, seconds: Math.round(l.played / 1000), daily: dailySeed(game) !== null })
  }
  const end = useRef(finish)
  end.current = finish

  function start() {
    sound('start')
    playMusic(game)
    const seed = dailySeed(game)
    const l = live.current = fresh()
    l.since = performance.now()
    best.current = readRecord(recordKey)
    let over = false
    host.current = {
      random: seed === null ? Math.random : seeded(seed),
      hud(next) {
        const old = l.hud
        l.score = next.score
        if (old.score === next.score && old.lives === next.lives && old.note === next.note) return
        l.hud = next
        setHud(next)
      },
      act(next, text) {
        l.act = next
        setAct(next)
        setNews({ act: next, text })
        musicAct(next)
        sound('score')
      },
      over(stats = {}, final = false) {
        if (over || live.current !== l) return
        l.stats = stats
        pause(true)
        // Too early a loss is just a restart; the chance is for a run worth keeping.
        if (!final && !l.used && l.score > 0) {
          l.used = true
          setPhase('chance')
          sound('error')
        } else {
          over = true
          end.current()
        }
      },
    }
    setHud({ score: 0 })
    setAct(1)
    setNews(null)
    setRevived(0)
    setPaused(false)
    setResult(null)
    setPhase('play')
    setRound(n => n + 1)
  }

  useLayoutEffect(() => {
    if (!round) return
    if (engine) running.current = engine(canvas.current!, host.current)
    return () => {
      running.current?.stop()
      running.current = null
    }
  // The engine is made once per round.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round])
  useLayoutEffect(() => stopMusic, [])

  if (!round) return <GameMenu game={game} board={scoreGames[recordKey]} record={readRecord(recordKey)} onStart={start} onExit={onExit}>{options}</GameMenu>

  const left = best.current - hud.score
  const name = acts[(act - 1) % acts.length]
  return <div lang="tr" className={'solo ' + className} style={theme(game)}>
    <Stage game={game} act={act} playing/>
    <div className="solo-area" key={round}>
      {View ? <View host={host.current} paused={paused || phase !== 'play'} revived={revived}/> :
        <canvas ref={canvas} aria-label={info(game).name + ' oyun alanı'}/>}
    </div>
    <div className="solo-hud">
      <p className="hud-lives">{hud.lives !== undefined && <span role="img" aria-label={hud.lives + ' can'}>
        {Array.from({ length: Math.max(3, hud.lives) }, (_, i) => <Heart key={i} size={18} fill={i < hud.lives! ? 'currentColor' : 'none'}/>)}</span>}
        {hud.note && <b>{hud.note}</b>}</p>
      <p className="hud-score"><b>{hud.score.toLocaleString('tr')}</b>
        <small>{best.current > 0 ? left > 0 ? 'Rekora ' + left.toLocaleString('tr') : 'Yeni rekor' : unit}</small></p>
      <p className="hud-act"><b>{act}. perde</b><small>{name}</small></p>
    </div>
    {news && phase === 'play' && <div className="act-banner" key={news.act} role="status" onAnimationEnd={e => e.target === e.currentTarget && setNews(null)}>
      <p><b className="title">{news.act}. perde</b><span>{news.text ?? name}</span></p></div>}
    {phase === 'play' && <PauseControl key={round + ':' + revived} startPaused={revived > 0} letterKey={!typing}
      onPause={pause} onRestart={start} onExit={onExit}/>}
    {phase === 'chance' && <SecondChance score={hud.score} left={left} hasRecord={best.current > 0} onFinish={() => end.current()} onContinue={() => {
      running.current?.revive()
      setRevived(n => n + 1)
      setPhase('play')
    }}/>}
    {phase === 'result' && result && <ResultScreen score={hud.score} record={result.record} isNew={result.isNew}
      stats={{ 'Ulaşılan perde': act + '. ' + name, ...result.stats }} act={act} goal={standing || goal(hud.score, result.record, act)} onRestart={start} onExit={onExit}/>}
  </div>
}

function goal(score: number, record: number, act: number) {
  if (score < record) return `Rekora ${(record - score).toLocaleString('tr')} puan kaldı.`
  return `Sıradaki hedef: ${act + 1}. perde.`
}
