import { Solo, type ViewProps } from '../../shared/Solo'
import { sound } from '../../shared/feedback'
import './style.css'
import { useRef, useState, type CSSProperties } from 'react'
import { Table, Scraps, stock, useKeys, useRevive } from '../puzzle'
import { slide, spawn, stuck, rescue, curtain, type Direction } from './rules'
import { catalog } from '../catalog'
import { shade } from '../../stage/color'

const keys: Record<string, Direction> = {
  arrowup: 'up',
  arrowdown: 'down',
  arrowleft: 'left',
  arrowright: 'right',
  w: 'up',
  a: 'left',
  s: 'down',
  d: 'right',
}
const { field, main, counter } = catalog.katla
const colors = ['#fffdf6', main, counter, shade(field, -0.16), shade(counter, -0.37), shade(main, -0.39)]
type Frame = { cells: number[]; score: number }
function position(i: number) {
  return { left: (i % 4) * 25 + '%', top: Math.floor(i / 4) * 25 + '%' }
}
function tile(v: number, i: number, extra: CSSProperties = {}) {
  const n = (Math.log2(v) - 1) % colors.length
  return (
    <b
      style={{
        ...position(i),
        backgroundImage: stock(colors[n]),
        color: n < 3 ? 'var(--ink)' : 'var(--sheet)',
        fontSize: Math.min(12, 33 / String(v).length) + 'cqw',
        ...extra,
      }}
    >
      {v}
    </b>
  )
}
function Board({ host, paused, revived }: ViewProps) {
  const initial = () => spawn(spawn(Array(16).fill(0), host.random), host.random)
  const [frame, setFrame] = useState<Frame>(() => ({ cells: initial(), score: 0 }))
  const [undo, setUndo] = useState(3)
  const history = useRef<Frame[]>([]),
    act = useRef(1)
  const [motion, animate] = useState<ReturnType<typeof slide>>()
  const [turn, setTurn] = useState(0)
  const start = useRef<{ x: number; y: number; id: number } | null>(null)
  function restore(next: Frame) {
    animate(undefined)
    setFrame(next)
    host.hud({ score: next.score, note: 'En iyi ' + Math.max(...next.cells) })
  }
  useRevive(revived, () => {
    history.current = []
    const cells = rescue(frame.cells)
    restore({ ...frame, cells: cells.some(Boolean) ? cells : initial() })
  })
  function back() {
    if (!undo || paused || !history.current.length) return
    setUndo(undo - 1)
    restore(history.current.pop()!)
  }
  function move(dir: Direction) {
    if (paused) return
    const result = slide(frame.cells, dir)
    if (!result.changed) return
    history.current = [...history.current, frame].slice(-3)
    const cells = spawn(result.cells, host.random),
      score = frame.score + result.points
    setFrame({ cells, score })
    animate(result)
    setTurn(turn + 1)
    sound(result.points ? 'score' : 'hit')
    const high = Math.max(...cells)
    host.hud({ score, note: 'En iyi ' + high })
    if (curtain(cells) > act.current) host.act((act.current = curtain(cells)), high + ' karosu')
    if (stuck(cells)) host.over({ 'En büyük karo': high })
  }
  useKeys(paused, (key) => {
    const dir = keys[key.toLowerCase()]
    if (dir) move(dir)
    if (key.toLowerCase() === 'z') back()
  })
  return (
    <Table paused={paused}>
      <div
        className="fold-tray"
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button) return
          e.currentTarget.setPointerCapture(e.pointerId)
          start.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
        }}
        onLostPointerCapture={() => (start.current = null)}
        onPointerUp={(e) => {
          const p = start.current
          if (!p || e.pointerId !== p.id) return
          const x = e.clientX - p.x,
            y = e.clientY - p.y
          if (Math.max(Math.abs(x), Math.abs(y)) >= 16)
            move(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up')
        }}
      >
        <div key={turn}>
          {frame.cells.map((v, i) => (
            <div key={i}>
              <i style={position(i)} />
              {v > 0 && (
                <div
                  className={
                    motion?.merged.includes(i)
                      ? 'fold-join'
                      : motion && !motion.cells[i]
                        ? 'fold-new'
                        : motion?.paths.some((p) => p.to === i && p.from !== i)
                          ? 'fold-arrive'
                          : ''
                  }
                >
                  {tile(v, i)}
                  {motion?.merged.includes(i) && (
                    <div className="fold-burst" style={position(i)}>
                      <Scraps />
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
          {motion?.paths.map(({ from, to }) =>
            motion.merged.includes(to) || from !== to ? (
              <div key={from} className="fold-slide">
                {tile(motion.cells[to] / (motion.merged.includes(to) ? 2 : 1), to, {
                  transform:
                    'translate(' +
                    ((from % 4) - (to % 4)) * 100 +
                    '%,' +
                    (Math.floor(from / 4) - Math.floor(to / 4)) * 100 +
                    '%)',
                })}
              </div>
            ) : null
          )}
        </div>
      </div>
      <button className="btn" disabled={!undo || !history.current.length} onClick={back}>
        Geri al ({undo})
      </button>
    </Table>
  )
}
export default function Game({ onExit }: { onExit: () => void }) {
  return <Solo game="katla" className="puzzle katla" view={Board} onExit={onExit} />
}
