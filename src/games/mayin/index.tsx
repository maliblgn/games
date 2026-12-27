import { Solo, type ViewProps } from '../../shared/Solo'
import { sound, vibrate } from '../../shared/feedback'
import './style.css'
import { useLayoutEffect, useRef, useState } from 'react'
import { Flag, Bomb } from 'lucide-react'
import { Table, Scraps, stock, useKeys, useRevive } from '../puzzle'
import { generate, reveal, width, type Field, type Mark } from './rules'
import { catalog } from '../catalog'

const hidden = (level: number): Mark[] => Array(width(level) ** 2).fill('hidden')
function Board({ host, paused, revived }: ViewProps) {
  const [level, setLevel] = useState(1),
    [lives, setLives] = useState(3),
    [score, setScore] = useState(0)
  const [marks, setMarks] = useState(() => hidden(1)),
    [flag, setFlag] = useState(false)
  const [cursor, point] = useState(0)
  const field = useRef<Field | null>(null),
    grid = useRef<HTMLDivElement>(null)
  const size = width(level)
  const hold = useRef<number | undefined>(undefined)
  function cancel() {
    clearTimeout(hold.current)
    hold.current = undefined
  }
  useLayoutEffect(() => {
    cancel()
    return cancel
  }, [paused])
  useLayoutEffect(() => host.hud({ lives, score }), [host, lives, score])
  useRevive(revived, () => setLives(1))
  function play(i: number, mark: boolean) {
    if (paused || !lives) return
    point(i)
    if (mark) {
      if (marks[i] === 'hidden' || marks[i] === 'flag') {
        setMarks(marks.map((v, j) => (i !== j ? v : v === 'flag' ? 'hidden' : 'flag')))
        sound('hit')
        vibrate('hit')
      }
      return
    }
    if (marks[i] === 'flag' || marks[i] === 'hit') return
    field.current ??= generate(size, i, host.random)
    const r = reveal(field.current, marks, i, lives)
    const total = score + r.points
    setScore(total)
    setLives(r.lives)
    setMarks(r.marks)
    sound(r.lives < lives ? 'error' : r.cleared ? 'score' : 'hit')
    if (!r.lives) {
      host.hud({ score: total, lives: 0 })
      host.over({ 'Temizlenen tarla': level - 1 })
    } else if (r.cleared) {
      if (level % 2 === 0) {
        setLives(Math.min(3, r.lives + 1))
        host.act(level / 2 + 1, 'Yeni tarla')
      }
      field.current = null
      setLevel(level + 1)
      setMarks(hidden(level + 1))
      setFlag(false)
      point(0)
      grid.current?.parentElement?.scrollTo(0, 0)
    }
  }
  useKeys(paused, (key, e) => {
    const delta: Record<string, number> = { ArrowUp: -size, ArrowDown: size, ArrowRight: 1, ArrowLeft: -1 }
    if (delta[key]) {
      const i = Math.max(0, Math.min(marks.length - 1, cursor + delta[key]))
      point(i)
      grid.current?.querySelectorAll('button')[i]?.focus()
    } else if (!e.repeat && ['Enter', 'f', 'F'].includes(key)) play(cursor, key !== 'Enter')
  })
  const left =
    (field.current?.values.filter((v) => v < 0).length ?? Math.floor(size * size * 0.15)) -
    marks.filter((v) => v === 'flag' || v === 'hit').length
  return (
    <Table paused={paused}>
      <div className="mine-tools">
        <strong>{level}. tarla</strong>
        <span>
          <Flag size={17} fill="currentColor" />
          {left}
        </span>
        <button className="btn" aria-pressed={!flag} onClick={() => setFlag(false)}>
          Aç
        </button>
        <button className="btn" aria-pressed={flag} onClick={() => setFlag(true)}>
          Bayrak
        </button>
      </div>
      <div className="mine-scroll">
        <div
          className="mine-field"
          ref={grid}
          style={{
            gridTemplateColumns:
              'repeat(' + size + ',max(34px,min(58px, (100cqw - 36px) / ' + size + ', (100cqh - 110px) / ' + size + ')))',
          }}
        >
          {marks.map((v, i) => {
            const n = field.current?.values[i] ?? 0
            return (
              <button
                key={i}
                tabIndex={cursor === i ? 0 : -1}
                data-mark={v}
                style={{
                  backgroundImage: v === 'hidden' ? stock(catalog.mayin.main) : v === 'flag' ? stock('#fffdf6') : undefined,
                }}
                aria-label={
                  Math.floor(i / size) +
                  1 +
                  '. satır ' +
                  ((i % size) + 1) +
                  '. sütun ' +
                  (v === 'open' ? n : v === 'flag' ? 'bayrak' : v === 'hit' ? 'mayın' : 'kapalı')
                }
                onFocus={() => point(i)}
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  if (!e.isPrimary) return
                  cancel()
                  if (e.button === 2) {
                    if (e.pointerType === 'mouse') play(i, true)
                    return
                  }
                  if (e.button) return
                  hold.current = window.setTimeout(() => {
                    cancel()
                    play(i, true)
                  }, 420)
                }}
                onPointerLeave={cancel}
                onPointerCancel={cancel}
                onPointerUp={(e) => {
                  if (!e.isPrimary || hold.current === undefined) return
                  cancel()
                  play(i, flag)
                }}
                onClick={(e) => {
                  if (!e.detail) play(i, false)
                }}
              >
                {v === 'open' ? (
                  n || null
                ) : v === 'flag' ? (
                  <Flag size={22} fill="currentColor" />
                ) : v === 'hit' ? (
                  <>
                    <Bomb size={22} />
                    <Scraps />
                  </>
                ) : null}
              </button>
            )
          })}
        </div>
      </div>
    </Table>
  )
}
export default function Game({ onExit }: { onExit: () => void }) {
  return <Solo game="mayin" className="puzzle mayin" view={Board} onExit={onExit} />
}
