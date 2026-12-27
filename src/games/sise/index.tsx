import { Solo, type ViewProps } from '../../shared/Solo'
import { sound } from '../../shared/feedback'
import './style.css'
import { useRef, useState, type CSSProperties } from 'react'
import { Table, Scraps, useKeys } from '../puzzle'
import { generate, complete, pour, points, solved, type Rack } from './rules'
import { catalog } from '../catalog'
import { shade } from '../../stage/color'

const { main, counter } = catalog.sise
const palette = [
  main,
  counter,
  '#ffd35c',
  '#6ea8ff',
  shade(main, 0.04, -55),
  shade(counter, 0.04, -65),
  shade(main, 0.05, -110),
  shade(counter, 0.05, 85),
  shade(main, 0.1, 30),
  shade(counter, -0.07, 40),
]
const motifs = [
  'M12 8h.1M28 8h.1',
  'M8 12l8-8m8 8 8-8',
  'M10 8h20',
  'M14 4v8m12-8v8',
  'M12 4l8 8 8-8',
  'M16 8h8m-4-4v8',
  'M13 12l7-8 7 8',
  'M9 4l8 8m6-8 8 8',
  'M9 8h5m12 0h5',
  'M16 4l8 8m0-8-8 8',
]
function Board({ host, paused }: ViewProps) {
  const [rack, setRack] = useState(() => generate(1, host.random))
  const [level, setLevel] = useState(1),
    [score, setScore] = useState(0)
  const [pick, select] = useState(-1),
    [extra, add] = useState(false)
  const history = useRef<Rack[]>([])
  const [last, setLast] = useState<{ from: number; to: number; style: CSSProperties } | null>(null)
  const shelf = useRef<HTMLDivElement>(null)
  const moves = history.current.length
  function undo() {
    if (!moves || paused) return
    const previous = history.current.pop()!
    setRack(extra && previous.length < rack.length ? [...previous, []] : previous)
    select(-1)
    setLast(null)
  }
  function choose(i: number) {
    if (paused) return
    setLast(null)
    if (i === pick) {
      select(-1)
      return
    }
    const next = pick < 0 ? null : pour(rack, pick, i)
    if (!next) {
      if (rack[i].length) select(i)
      sound(pick < 0 ? 'hit' : 'error')
      return
    }
    select(-1)
    if (solved(next)) {
      const total = score + points(level, moves + 1)
      setScore(total)
      host.hud({ score: total, note: level + ' bitti' })
      if (level % 5 === 0) host.act(level / 5 + 1, level + ' bölüm tamamlandı')
      sound('score')
      setLevel(level + 1)
      setRack(generate(level + 1, host.random))
      history.current = []
      add(false)
    } else {
      sound('hit')
      history.current.push(rack)
      const buttons = shelf.current!.querySelectorAll('button')
      const a = buttons[pick].getBoundingClientRect(),
        b = buttons[i].getBoundingClientRect()
      const sign = b.left >= a.left ? 1 : -1
      setLast({
        from: pick,
        to: i,
        style: {
          '--dx': b.left - a.left - sign * a.width * 0.55 + 'px',
          '--dy': b.top - a.top - a.height * 0.55 + 'px',
          '--tilt': sign * 110 + 'deg',
        } as CSSProperties,
      })
      setRack(next)
    }
  }
  useKeys(paused, (key) => {
    if (key === 'z' || key === 'Backspace') undo()
    if (key.startsWith('Arrow')) {
      const buttons = Array.from(shelf.current!.querySelectorAll('button'))
      const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
      const step = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1
      buttons[index < 0 ? 0 : (index + step + buttons.length) % buttons.length].focus()
    }
  })
  return (
    <Table paused={paused}>
      <p className="pour-count">
        {level}. bölüm · {moves} hamle
      </p>
      <div
        className="pour-shelf"
        data-small={rack.length <= 6}
        ref={shelf}
        style={{ maxWidth: rack.length <= 6 ? 'min(100%, 820px)' : 'min(100%, 920px)' }}
      >
        {rack.map((b, i) => (
          <button
            key={i}
            aria-label={i + 1 + '. şişe, ' + (b.length ? b.map((c) => c + 1).join(', ') : 'boş')}
            aria-pressed={pick === i}
            onClick={() => choose(i)}
          >
            <div
              key={last ? moves : 0}
              className={last?.from === i ? 'pour-tip' : last?.to === i ? 'pour-fill' : ''}
              style={last?.from === i ? last.style : undefined}
            >
              <div className="pour-glass">
                {b.map((c, j) => (
                  <div key={j} style={{ background: palette[c] }}>
                    <svg viewBox="0 0 40 16">
                      <path d={motifs[c]} stroke="var(--field)" strokeWidth="4" strokeLinecap="round" fill="none" />
                    </svg>
                  </div>
                ))}
              </div>
              {complete(b) && <i />}
              {last?.to === i && complete(b) && <Scraps />}
            </div>
          </button>
        ))}
      </div>
      <div className="pour-actions">
        <button className="btn" disabled={!moves} onClick={undo}>
          Geri al
        </button>
        <button
          className="btn"
          disabled={extra}
          onClick={() => {
            add(true)
            setRack([...rack, []])
            setLast(null)
          }}
        >
          + Şişe
        </button>
        <button className="btn" onClick={() => host.over({ 'Bitirilen bölüm': level - 1 }, true)}>
          Bugünlük bu kadar
        </button>
      </div>
    </Table>
  )
}
export default function Game({ onExit }: { onExit: () => void }) {
  return <Solo game="sise" className="puzzle sise" view={Board} onExit={onExit} />
}
