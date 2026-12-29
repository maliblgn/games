import { type ReactNode, useEffect, useRef } from 'react'
import { ArrowLeft, Play } from 'lucide-react'
import { info, markPlayed, theme, type GameId } from '../games/catalog'
import { Stage } from '../stage/Stage'
import { TopThree } from './TopThree'
import './menu.css'

// The opening screen of every game. Options go in as children; Enter starts, Esc leaves.
export function GameMenu({ game, board = game, record, children, startLabel = 'Başla', onStart, onExit }: {
  // The table on the server, when the game keeps more than one.
  game: GameId, board?: string, record?: ReactNode, children?: ReactNode, startLabel?: string, onStart: () => void, onExit: () => void
}) {
  const { name, how, controls, together } = info(game)
  const start = useRef(onStart)
  start.current = () => {
    markPlayed(game)
    onStart()
  }

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key === 'Escape') onExit()
      // A choice made with the mouse keeps focus, and Enter should still start the game.
      else if (event.key === 'Enter' && !(event.target instanceof Element && event.target.closest('button:focus-visible, a'))) {
        event.preventDefault()
        start.current()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onExit])

  return <main className="menu" style={theme(game)} lang="tr">
    <Stage game={game} curtain/>
    <header>
      <button className="menu-back" onClick={onExit}><ArrowLeft size={20}/> Ana ekran</button>
      {record !== undefined && <p>Rekor <b>{record}</b></p>}
    </header>
    <section data-curtain>
      <h1 className="title">{name}</h1>
      <p>{how}</p>
      <dl className="menu-controls">
        {controls.map(({ keys, touch, does }) => <div key={does}>
          <dt><span className="for-mouse">{keys}</span><span className="for-touch">{touch}</span></dt><dd>{does}</dd>
        </div>)}
      </dl>
      {children && <div className="menu-options">{children}</div>}
      <button className="btn btn-main menu-start" onClick={() => start.current()}><Play size={20} fill="currentColor"/> {startLabel}</button>
      {!together && <TopThree game={board}/>}
    </section>
  </main>
}

// One row of mutually exclusive choices inside a GameMenu.
export function Choice<T extends string | number>({ label, value, options, onChange }: {
  label: string, value: T, options: readonly (readonly [T, ReactNode])[], onChange: (value: T) => void
}) {
  return <div className="choice" role="group" aria-label={label}>
    <span>{label}</span>
    <div>{options.map(([id, text]) => <button type="button" className="btn" key={id} aria-pressed={id === value}
      onClick={() => onChange(id)}>{text}</button>)}</div>
  </div>
}
