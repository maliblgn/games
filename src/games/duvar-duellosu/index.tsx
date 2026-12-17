import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Bot, ChessPawn, Clock, User, Users } from 'lucide-react'
import { motion } from 'framer-motion'
import { sound, vibrate } from '../../shared/feedback'
import { PauseControl, VersusResult } from '../../shared/screens'
import { useSettings } from '../../shared/settings'
import { bot, col, initial, legalWall, moves, play, row, type Action, type Level, type Player, type Wall } from './rules'
import type { Link } from '../../online/rooms'
import { isStale, merge, type Turns } from '../../online/turns'
import './style.css'

const cells = Array.from({ length: 81 }, (_, i) => i)
const anchors = cells.filter(i => row(i) < 8 && col(i) < 8)
const levels: Level[] = ['Kolay', 'Orta', 'Zor']
const position = (at: number) => ({ left: col(at) * 100 / 9 + '%', top: row(at) * 100 / 9 + '%' })
type Props = { onExit: () => void }

function anchorAt(e: React.MouseEvent<HTMLButtonElement>) {
  const bounds = e.currentTarget.getBoundingClientRect()
  const index = (offset: number) => Math.max(0, Math.min(7, Math.floor(offset * 8 / bounds.width)))
  return index(e.clientY - bounds.top) * 9 + index(e.clientX - bounds.left)
}

export default function Game({ onExit }: Props) {
  const [round, setRound] = useState(0)
  const [level, setLevel] = useState<Level | null>(null)
  const [timed, setTimed] = useState(true)
  function start() {
    sound('start')
    setRound(n => n + 1)
  }
  useEffect(() => {
    if (round) return
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') onExit()
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement) && !e.repeat) start()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [round, onExit])

  return <div className="dd-game" lang="tr">
    {round ? <Match key={round} level={level} timed={timed} onExit={onExit} restart={start}/> :
      <section className="dd-menu">
        <button className="dd-back" onClick={onExit}><ArrowLeft size={18}/> Ana ekran</button>
        <svg className="dd-mark" viewBox="0 0 320 106" aria-hidden="true">
          <g transform="skewX(-14) translate(15 0)">
            {Array.from({ length: 21 }, (_, i) => <rect key={i} x={34 + i % 7 * 37}
              y={7 + Math.floor(i / 7) * 33} width="30" height="26" rx="5" fill="#334155"/>)}
            <path d="M104 9v58M175 37h70" stroke="#e9fbff" strokeWidth="5" strokeLinecap="round"/>
            {[['#38bdf8', 160, 86], ['#fb923c', 197, 20]].map(([color, x, y]) =>
              <circle key={color} cx={x} cy={y} r="12" fill={String(color)} stroke="white" strokeWidth="2"/>)}
          </g>
        </svg>
        <h1>DUVAR <em>DÜELLOSU</em></h1>
        <p>Karşı kenara ilk ulaşan kazanır. Noktaya dokunup ilerle veya duvar yönünü seçip tahtada yerini onayla. Her iki tarafa da yol bırak.</p>
        <p>Rakibin üzerinden atla. Arkası kapalıysa yanına geç.</p>
        <div className="dd-row">
          <button aria-pressed={!level} onClick={() => setLevel(null)}><Users size={19}/> İki kişi</button>
          <button aria-pressed={!!level} onClick={() => setLevel(level ?? 'Orta')}><Bot size={20}/> Bota karşı</button>
        </div>
        {level && <div className="dd-row">{levels.map(l =>
          <button key={l} aria-pressed={l === level} onClick={() => setLevel(l)}>{l}</button>)}</div>}
        <button className="dd-clock" role="switch" aria-checked={timed} onClick={() => setTimed(!timed)}>
          <Clock size={18}/> Hamle süresi <b>{timed ? '30 sn' : 'Kapalı'}</b><i/>
        </button>
        <small>{timed ? 'Süre dolunca sıra rakibe geçer.' : 'Süre sınırı yok.'}</small>
        <button className="dd-primary" onClick={start}>Başla</button>
      </section>}
  </div>
}

export function Online({ link, onExit }: Props & { link: Link }) {
  return <div className="dd-game" lang="tr">
    <Match link={link} level={null} timed onExit={onExit} restart={() => {}}/>
  </div>
}

const replay = (actions: Action[]) => actions.reduce(play, initial())
// Every action must be legal; play() returns the same state for one that is not.
const legal = (actions: Action[]) => {
  let state = initial()
  return actions.every(action => state !== (state = play(state, action)))
}
const rules = {
  legal,
  turn: (actions: Action[]) => {
    const state = replay(actions)
    return state.winner === null ? state.turn : null
  },
}

function Match({ level, timed, onExit, restart, link }: Props & {
  level: Level | null, timed: boolean, restart: () => void, link?: Link
}) {
  const [game, setGame] = useState<Turns<Action>>({ round: 1, actions: [] })
  const latest = useRef(game)
  const state = useMemo(() => replay(game.actions), [game])
  const [paused, pause] = useState(false)
  const [axis, setAxis] = useState<Wall['axis'] | null>(null)
  const [selected, select] = useState<number | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const [errors, setErrors] = useState(0)
  const [seconds, setSeconds] = useState(30)
  const remaining = useRef({ game, ms: 30000 })
  const { reducedMotion } = useSettings()
  const { turn, winner } = state
  const thinking = turn === 1 && level !== null
  const waiting = !!link && turn !== link.side
  const names = link ? link.names : ['Oyuncu 1', level ? 'Bot · ' + level : 'Oyuncu 2']
  const preview = hover ?? selected
  const ghost = axis && preview !== null ? { at: preview, axis } : null
  const valid = ghost && legalWall(state, ghost)
  const duration = reducedMotion ? 0 : .22

  const commit = useCallback((next: Turns<Action>) => {
    latest.current = next
    remaining.current = { game: next, ms: 30000 }
    const after = replay(next.actions)
    const action = next.actions.at(-1)
    if (action !== undefined) {
      sound(after.winner !== null ? 'record' : action === 'pass' ? 'error' : typeof action === 'number' ? 'hit' : 'score')
      vibrate(action === 'pass' ? 'error' : 'hit')
    }
    setSeconds(30)
    setGame(next)
    setAxis(null)
    select(null)
    setHover(null)
    setErrors(0)
  }, [])

  const act = useCallback((action: Action) => {
    if (paused || waiting) return
    if (play(state, action) === state) {
      setErrors(n => n + 1)
      sound('error')
      vibrate('error')
      return
    }
    const next = { round: game.round, actions: [...game.actions, action] }
    commit(next)
    link?.send(next)
  }, [state, game, paused, waiting, commit, link])

  const send = link?.send
  const listen = link?.listen
  const side = link?.side
  useEffect(() => {
    if (!send || !listen) return
    const stop = listen(message => {
      const incoming = message as Turns<Action>
      if (!Array.isArray(incoming?.actions)) return
      const next = merge(latest.current, incoming, side ? 0 : 1, rules)
      if (next !== latest.current) commit(next)
      else if (isStale(latest.current, incoming)) send(latest.current)
    })
    send(latest.current)
    return stop
  }, [send, listen, side, commit])

  const report = useRef(link?.report)
  report.current = link?.report
  useEffect(() => {
    if (winner !== null) report.current?.(game.round, winner)
  }, [winner, game.round])

  function rematch() {
    if (!link) return restart()
    const next = { round: game.round + 1, actions: [] }
    commit(next)
    link.send(next)
  }

  useEffect(() => {
    if (winner !== null) {
      function key(e: KeyboardEvent) { if (e.key === 'Escape') onExit() }
      window.addEventListener('keydown', key)
      return () => window.removeEventListener('keydown', key)
    }
    if (paused) return
    const start = performance.now()
    const budget = remaining.current.ms
    const clock = timed ? window.setInterval(() => {
      const left = budget - (performance.now() - start)
      if (left <= 0) act('pass')
      else setSeconds(Math.ceil(left / 1000))
    }, 100) : undefined
    const timer = thinking ? window.setTimeout(() => act(bot(state, level, Math.random())), 650) : undefined
    return () => {
      clearInterval(clock)
      clearTimeout(timer)
      if (remaining.current.game === game) remaining.current.ms = Math.max(0, budget - (performance.now() - start))
    }
  }, [paused, game, state, winner, timed, thinking, level, act, onExit])

  function card(p: Player) {
    const active = turn === p
    const Avatar = p && level ? Bot : User
    return <div className={'dd-card dd-p' + p} data-active={active}>
      <Avatar className="dd-avatar"/>
      <div><strong>{names[p]}</strong>
        <div className="dd-stock" aria-label={state.stock[p] + ' duvar'}>
          {Array.from({ length: 10 }, (_, i) => <i key={i} data-used={i >= state.stock[p]}/>)}{state.stock[p]}
        </div>
      </div>
      <ChessPawn size={19}/>
      <span>{active ? thinking ? 'Düşünüyor…' : waiting ? 'Oynuyor…' : 'Sıra sende' : 'Bekliyor'}</span>
      {timed && <b data-low={active && seconds <= 5}>0:{String(active ? seconds : 30).padStart(2, '0')}</b>}
    </div>
  }

  function wall({ at, axis }: Wall, pending = false) {
    return <motion.i key={pending ? 'ghost' : 'wall' + at} className={'dd-wall dd-' + axis}
      data-preview={pending ? valid ? 'ok' : 'bad' : undefined}
      style={{ left: (col(at) + 1) * 100 / 9 + '%', top: (row(at) + 1) * 100 / 9 + '%' }}
      initial={pending ? false : { scale: .4 }} animate={{ scale: 1 }} transition={{ duration }}/>
  }

  return <>
    {winner !== null ?
      <VersusResult winner={names[winner] + ' kazandı'} stats={{ 'Tur sayısı': state.turns, 'Duvar sayısı': state.walls.length }}
        onRestart={rematch} onExit={onExit}/> :
      link ? <button className="salon-pause" aria-label="Odadan çık" onClick={() => {
        if (window.confirm('Odadan çıkılsın mı?')) onExit()
      }}><ArrowLeft size={21}/></button> :
      <PauseControl onPause={pause} onRestart={restart} onExit={onExit}/>}
    <main className={'dd-match dd-p' + turn} inert={paused || winner !== null}>
      <header>DUVAR DÜELLOSU</header>
      {card(1)}
      <div className="dd-board" onPointerLeave={() => setHover(null)}>
        {cells.map(at => <i className="dd-tile" key={at}/>)}
        {state.walls.map(w => wall(w))}
        {state.pawns.map((at, p) => <motion.div key={'pawn' + p} className={'dd-pawn dd-p' + p}
          initial={false} animate={position(at)} transition={{ duration }}><ChessPawn/></motion.div>)}
        {!thinking && !waiting && !axis && moves(state).map(at =>
          <button key={'move' + at} className="dd-move" style={position(at)} onClick={() => act(at)}
            aria-label={`${row(at)+1}. satır ${col(at)+1}. sütuna git`}/>)}
        {axis && <button className="dd-anchors" aria-label="Duvar konumu seç"
          onPointerLeave={() => setHover(null)}
          onPointerMove={e => {
            if (e.pointerType === 'mouse') setHover(anchorAt(e))
          }}
          onClick={e => {
            const at = e.detail ? anchorAt(e) : 30
            setHover(null)
            select(at)
            if (!legalWall(state, { axis, at })) act({ axis, at })
          }}>
          {anchors.map(at => <i key={at}/>)}
        </button>}
        {ghost && wall(ghost, true)}
      </div>
      {card(0)}
      <div className="dd-row">
        {([null, 'h', 'v'] as const).map((mode, i) => <button key={i} aria-pressed={axis === mode}
          disabled={thinking || waiting || (!!mode && !state.stock[turn])}
          onClick={() => { setAxis(mode); select(null); setHover(null) }}>
          {['Piyon', '━ Yatay', '┃ Dikey'][i]}</button>)}
      </div>
      <motion.div key={errors} className="dd-help" aria-live="polite" data-error={ghost && !valid}
        animate={{ x: errors && !reducedMotion ? [0, -6, 6, -3, 0] : 0 }} transition={{ duration }}>
        {thinking ? 'Bot hamlesini seçiyor…' : waiting ? 'Rakibin hamlesi bekleniyor…' : !axis ? (turn ? '↓ Alt kenara ilerle' : '↑ Üst kenara ilerle') :
          ghost && !valid ? 'Duvar çakışıyor veya yolu kapatıyor.' : selected === null ? 'Duvarın merkezini seç.' : 'Konumu ayarla veya onayla.'}
      </motion.div>
      {axis && selected !== null && <div className="dd-row dd-adjust">
        {[-1, -9, 9, 1].map((d, i) => <button key={d} disabled={!anchors.includes(selected + d)}
          onClick={() => select(selected + d)}>{'←↑↓→'[i]}</button>)}
        <button className="dd-primary" onClick={() => act({ at: selected, axis })}>Onayla</button>
      </div>}
    </main>
  </>
}
