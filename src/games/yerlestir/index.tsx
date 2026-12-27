import { Solo, type ViewProps } from '../../shared/Solo'
import { sound } from '../../shared/feedback'
import './style.css'
import { useRef, useState, useLayoutEffect, type PointerEvent } from 'react'
import { Table, Scraps, stock, useKeys, useRevive } from '../puzzle'
import { deal, fits, spot, place, rescue, width, height, type Piece } from './rules'
import { catalog } from '../catalog'
import { shade } from '../../stage/color'

const { main, counter } = catalog.yerlestir
const colors = ['', main, counter, shade(main, 0.23, -55)]
const empty = Array(64).fill(0)
function Shape({ p, color, unit }: { p: Piece; color: number; unit: number | string }) {
  return (
    <span style={{ width: 'calc(' + unit + ' * ' + width(p) + ')', height: 'calc(' + unit + ' * ' + height(p) + ')' }}>
      {p.map((x) => (
        <i
          key={x}
          style={{
            backgroundImage: stock(colors[color]),
            left: ((x % 8) * 100) / width(p) + '%',
            top: (Math.floor(x / 8) * 100) / height(p) + '%',
            width: unit,
            height: unit,
          }}
        />
      ))}
    </span>
  )
}
function Board({ host, paused, revived }: ViewProps) {
  const [board, setBoard] = useState<number[]>(empty),
    [hand, setHand] = useState(() => deal(empty, 1, host.random))
  const [selected, select] = useState(-1),
    [at, point] = useState(-1)
  const [score, setScore] = useState(0),
    [chain, setChain] = useState(0),
    [turn, setTurn] = useState(0)
  const [burst, setBurst] = useState(new Set<number>())
  const [drag, setDrag] = useState<{ left: number; top: number; unit: number } | null>(null)
  const grid = useRef<HTMLDivElement>(null),
    press = useRef<{ x: number; y: number; id: number } | null>(null)
  const current = hand[selected] ?? []
  function cancel() {
    press.current = null
    setDrag(null)
    point(-1)
  }
  useLayoutEffect(() => {
    if (paused) cancel()
    window.addEventListener('resize', cancel)
    return () => window.removeEventListener('resize', cancel)
  }, [paused])
  useRevive(revived, () => {
    const next = rescue(board)
    setBoard(next)
    if (!hand.some((p) => spot(next, p) >= 0)) setHand(deal(next, 1 + Math.floor(turn / 15), host.random))
  })
  function choose(i: number) {
    if (!hand[i].length) return
    select(i)
    point(Math.max(0, spot(board, hand[i])))
  }
  function drop(i: number) {
    const r = place(board, current, i, selected + 1, chain)
    if (!r) {
      sound('error')
      return
    }
    const total = score + r.points
    const remaining = hand.map((p, j) => (j === selected ? [] : p))
    const act = 1 + Math.floor((turn + 1) / 15)
    const next = remaining.some((p) => p.length) ? remaining : deal(r.cells, act, host.random)
    setBoard(r.cells)
    setScore(total)
    setHand(next)
    setChain(r.chain)
    setTurn(turn + 1)
    setBurst(r.cleared)
    select(-1)
    point(-1)
    sound(r.chain ? 'score' : 'hit')
    host.hud({ score: total, note: r.chain ? 'Zincir ×' + r.chain : turn + 1 + ' parça' })
    if ((turn + 1) % 15 === 0) host.act(act, turn + 1 + ' parça yerleşti')
    if (!next.some((p) => spot(r.cells, p) >= 0)) host.over({ Parça: turn + 1 })
  }
  useKeys(paused, (key, e) => {
    if (/^[123]$/.test(key)) {
      if (e.target instanceof HTMLButtonElement) e.target.blur()
      choose(Number(key) - 1)
    }
    if (selected < 0) return
    if (key === 'Enter' && !e.repeat) drop(at)
    const dx = Number(key === 'ArrowRight') - Number(key === 'ArrowLeft')
    const dy = Number(key === 'ArrowDown') - Number(key === 'ArrowUp')
    if (dx || dy) {
      if (e.target instanceof HTMLButtonElement) e.target.blur()
      const i = Math.max(at, 0)
      point(
        Math.max(0, Math.min(8 - width(current), (i % 8) + dx)) +
          8 * Math.max(0, Math.min(8 - height(current), Math.floor(i / 8) + dy))
      )
    }
  })
  function move(e: PointerEvent) {
    const start = press.current
    if (paused || !start || e.pointerId !== start.id || !current.length) return
    if (!drag && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 5) return
    const rect = grid.current!.getBoundingClientRect(),
      unit = rect.width / 8
    const left = e.clientX - (unit * width(current)) / 2
    const top = e.clientY - (e.pointerType === 'mouse' ? (unit * height(current)) / 2 : unit * height(current) + 16)
    const x = Math.round((left - rect.left) / unit),
      y = Math.round((top - rect.top) / unit)
    const i = x < 0 || x + width(current) > 8 || y < 0 || y + height(current) > 8 ? -1 : y * 8 + x
    setDrag({ left, top, unit })
    point(i)
    return i
  }
  const ok = fits(board, current, at)
  return (
    <Table paused={paused}>
      <div className="fit-frame">
        <div ref={grid} className="fit-board">
          {board.map((v, i) => {
            const preview = at >= 0 && current.includes(i - at)
            return (
              <button
                key={i}
                tabIndex={-1}
                aria-label={i + 1 + '. kare'}
                onClick={(e) => {
                  e.currentTarget.blur()
                  if (current.length) drop(i)
                }}
                data-preview={preview ? (ok ? 'valid' : 'invalid') : undefined}
                style={{ backgroundImage: v ? stock(colors[v]) : undefined }}
              >
                {burst.has(i) && <Scraps key={turn} />}
              </button>
            )
          })}
        </div>
      </div>
      <div className="fit-hand">
        {hand.map((p, j) => (
          <button
            key={j}
            aria-label={j + 1 + '. parça'}
            disabled={!p.length}
            aria-pressed={selected === j}
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button) return
              e.preventDefault()
              choose(j)
              e.currentTarget.setPointerCapture(e.pointerId)
              press.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
            }}
            onPointerMove={move}
            onPointerUp={(e) => {
              if (press.current?.id !== e.pointerId) return
              const target = move(e)
              press.current = null
              setDrag(null)
              if (target !== undefined && target >= 0) drop(target)
            }}
            onPointerCancel={cancel}
            onClick={(e) => {
              if (!e.detail) {
                choose(j)
                e.currentTarget.blur()
              }
            }}
          >
            {p.length > 0 && (
              <>
                <small>{j + 1}</small>
                <Shape p={p} color={j + 1} unit="min(5cqw, 3.5cqh, 28px)" />
              </>
            )}
          </button>
        ))}
      </div>
      {drag && (
        <div className="fit-drag" style={{ left: drag.left, top: drag.top }}>
          <Shape p={current} color={selected + 1} unit={drag.unit + 'px'} />
        </div>
      )}
    </Table>
  )
}
export default function Game({ onExit }: { onExit: () => void }) {
  return <Solo game="yerlestir" className="puzzle yerlestir" view={Board} onExit={onExit} />
}
