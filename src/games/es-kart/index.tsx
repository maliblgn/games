import { useEffect, useRef, useState } from 'react'
import { useDuel } from '../../online/duel'
import type { Link } from '../../online/rooms'
import { Choice, GameMenu } from '../../shared/GameMenu'
import { useBack } from '../../shared/back'
import { useSettings } from '../../shared/settings'
import { Stage } from '../../stage/Stage'
import { theme } from '../catalog'
import { choose, deal, finished, open, play, remember, shuffle, valid, visible, type Action, type Board } from './rules'
import { faces } from './faces'
import './style.css'

const levels = [[0, 'İki kişi'], [3, 'Kolay'], [8, 'Orta'], [16, 'Zor']] as const
const fresh = () => shuffle(Math.random)
function move(b: Board, side: 0 | 1, action: Action) {
  return play(b, side, action, action === 'again' && finished(b) ? fresh() : undefined)
}

// The host's session snapshot retains the deck across reloads. Only public faces cross the wire.
function publicLink(link: Link): Link {
  if (link.side) return link
  return { ...link, send(message) {
    const packet = message as { type: string, state: { game: Board } }
    link.send({ ...packet, state: { ...packet.state, game: visible(packet.state.game) } })
  } }
}

export function Online({ link, onExit }: { link: Link, onExit: () => void }) {
  const [initial] = useState(() => deal(link.side ? [] : fresh()))
  const [game, act] = useDuel(publicLink(link), initial, move, undefined, valid)
  return <Table game={game} act={act} link={link} onExit={onExit}/>
}

export default function Game({ onExit }: { onExit: () => void }) {
  const [level, setLevel] = useState(0)
  const [game, setGame] = useState<Board>()
  if (!game) return <GameMenu game="es-kart" onStart={() => setGame(deal(fresh()))} onExit={onExit}>
    <div className="ek-options"><Choice label="İki kişi veya bota karşı" options={levels} value={level} onChange={setLevel}/></div>
  </GameMenu>
  return <Table key={game.round} level={level} game={game} onExit={onExit}
    act={a => setGame(move(game, a === 'close' ? 0 : game.turn, a))}/>
}

function Table({ game, act, link, level = 0, onExit }: {
  game: Board, act: (action: Action) => void, link?: Link, level?: number, onExit: () => void
}) {
  useBack(onExit)
  const { reducedMotion } = useSettings()
  const memory = useRef<ReturnType<typeof remember>>([])
  const { turn, scores, winner, taken } = game
  const names = link?.names ?? (level ? ['Sen', 'Bot'] : ['1. oyuncu', '2. oyuncu'])
  const up = open(game)
  const waiting = up.length === 2
  const mine = link ? link.side === turn : !level || !turn
  const done = finished(game)
  useEffect(() => {
    if (done || link?.side) return
    const board = visible(game)
    if (level) memory.current = remember(memory.current, board, level)
    if (!waiting && mine) return
    const timer = setTimeout(() => act(waiting ? 'close' : choose(memory.current, board, Math.random)), waiting ? 1050 : 730)
    return () => clearTimeout(timer)
  }, [game, done, mine, waiting, level, link, act])

  const cue = waiting ? game.faces[up[0]] === game.faces[up[1]] ? 'Çift! Bir daha oyna' : 'Sıra değişiyor'
    : mine ? up.length ? 'Eşini bul' : 'İki kart aç' : 'Kart seçiyor…'
  return <main className="ek" style={theme('es-kart')} lang="tr">
    <Stage game="es-kart" playing/>
    <section>
      <header>{names.map((name, i) => <b key={i} data-turn={!done && i === turn}>
        <span>{name}</span> {scores[i]}</b>)}
        <button className="btn" onClick={onExit}>Çık</button>
      </header>
      {done ? <article>
        <h2 className="title">{winner === null ? 'Berabere' : names[winner] + (level && !winner ? ' kazandın' : ' kazandı')}</h2>
        <p>{scores.join(' – ')} çift</p>
        <button autoFocus className="btn btn-main" onClick={() => act('again')}>Rövanş</button>
      </article> : <>
        <p role="status">{names[turn]} · {cue}</p>
        <div className="ek-grid" data-still={reducedMotion}>
          {game.faces.map((face, i) => {
            const gone = taken.includes(i)
            return <button key={i} aria-disabled={!mine || waiting || face >= 0} data-gone={gone} data-down={face < 0}
              aria-label={`${i + 1}. kart, ${gone ? 'alındı' : faces[face]?.[0] ?? 'kapalı'}`}
              tabIndex={gone ? -1 : 0} onKeyDown={e => {
                const cell = e.currentTarget
                const all = cell.parentElement!.children
                const cols = getComputedStyle(cell.parentElement!).gridTemplateColumns.split(' ').length
                const delta = new Map([['ArrowUp', -cols], ['ArrowDown', cols], ['ArrowLeft', -1], ['ArrowRight', 1]]).get(e.key)
                if (!delta) return
                e.preventDefault()
                for (let n = i + delta; n >= 0 && n < 24; n += delta) {
                  if (!taken.includes(n)) return (all[n] as HTMLElement).focus()
                }
              }} onClick={() => { if (mine && !waiting && face < 0) act(i) }}>
              {!gone && <svg key={face} viewBox="0 0 64 64" aria-hidden="true">
                {face < 0 ? <path fill="var(--field)" d="M32 5Q35 28 57 32Q35 36 32 59Q29 36 7 32Q29 28 32 5Z"/>
                  : <path fill={['var(--main)', 'var(--counter)', 'var(--on)'][face % 3]} fillRule="evenodd" d={faces[face][1]}/>}
              </svg>}
            </button>
          })}
        </div>
      </>}
    </section>
  </main>
}
