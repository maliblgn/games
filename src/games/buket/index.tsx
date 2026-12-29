import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { Check } from 'lucide-react'
import { Solo, type ViewProps } from '../../shared/Solo'
import { sound, vibrate } from '../../shared/feedback'
import { Table, useKeys, useRevive } from '../puzzle'
import { Defs, names } from './flowers'
import { actOf, advance, again, begin, beside, bonus, capped, collect, filled, most, moves, play, rest, size, swap, touching, type Board as Bed, type Cell, type Run } from './rules'
import './style.css'

const occasions = ['Tez savunması', 'Ev arkadaşından özür', 'Yurt odasına renk', 'Mezuniyet töreni', 'Hocaya teşekkür', 'İlk maaş kutlaması',
  'Kütüphane nöbeti', 'Tiyatro kulübü galası', 'Yeni eve ilk çiçek', 'Finaller bitti', 'Erasmus vedası', 'Kedinin doğum günü',
  'Stajın son günü', 'Kantinciye sürpriz', 'Barışma teklifi', 'Kampüste konser'] as const

type Frame = { board: Bed, run: Run, ms: number, gone?: number[], chain?: number }
const news = (act: number) => act === 2 ? 'Kurdeleli çiçekler geldi: yanlarında eşleşme yap' : act === 5 ? 'Artık dört tür isteniyor' : 'Siparişler kalabalıklaşıyor'

function Flower({ cell, i, tied, gone, hint }: { cell: Cell, i: number, tied: boolean, gone: boolean, hint: boolean }) {
  return <div className="bk-flower" data-gone={gone} data-tied={tied} data-hint={hint}
    style={{ '--x': i % size, '--y': Math.floor(i / size) } as CSSProperties}>
    <svg viewBox="-22 -22 44 44" data-special={!!cell.power}>
      {(cell.power === 'row' || cell.power === 'col') && <path transform={cell.power === 'col' ? 'rotate(90)' : undefined}
        d="M-21 0L-14-8V-4H14V-8L21 0 14 8V4H-14V8Z" fill="#fffdf6"/>}
      <use href={'#bk' + (cell.kind < 0 ? 6 : cell.kind)} transform={cell.power && cell.kind >= 0 ? 'scale(.74)' : undefined}/>
      {tied && <g fill="#fffdf6" stroke="#2d1f4a" strokeWidth="1.2">
        <path d="M-21 7H21V13H-21Z"/>
        <path d="M0 10Q-6 1-13 3T-12 17Q-6 18 0 10ZM0 10Q6 1 13 3T12 17Q6 18 0 10Z"/><circle cy="10" r="3.4"/></g>}
    </svg>
  </div>
}

// The bunch in the wrapping grows with the order, so progress can be seen without reading.
const places = [[0, -26], [-17, -20], [17, -20], [-8, -40], [9, -41], [-26, -36], [26, -36], [-17, -53], [18, -54], [0, -58]]
function Bouquet({ run }: { run: Run }) {
  const { goals } = run.order
  const all = goals.reduce((sum, g) => sum + g.need, 0), got = goals.reduce((sum, g) => sum + Math.min(g.need, run.have[g.kind]), 0)
  const count = Math.floor(places.length * got / all)
  return <svg className="bk-bouquet" viewBox="-46 -76 92 124" aria-hidden>
    <path d="M-40-34L-4 42H4L40-34Q20-14 0-22-20-14-40-34Z" fill="#5b3a91"/>
    {places.slice(0, count).map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><use className="bk-bloomed" href={'#bk' + goals[i % goals.length].kind}/></g>).reverse()}
    <path d="M-40-34L-4 42H4L40-34Q26-6 0-4-26-6-40-34Z" fill="#fffdf6"/>
    <path d="M-15 18H15L13 25H-13Z" fill="#c4362f"/>
  </svg>
}

function Board({ host, paused, revived }: ViewProps) {
  const [first] = useState(() => begin(host.random))
  const [board, setBoard] = useState(first.board), [run, setRun] = useState(first.run)
  const [queue, setQueue] = useState<Frame[]>([])
  const [pick, setPick] = useState(-1), [at, setAt] = useState(24)
  const [hint, setHint] = useState<readonly number[]>([])
  const [say, setSay] = useState<{ text: string, n: number } | null>(null)
  const [done, setDone] = useState<{ left: number, extra: number } | null>(null)
  const grid = useRef<HTMLDivElement>(null)
  const press = useRef<{ x: number, y: number, i: number, id: number } | null>(null), swiped = useRef(false)
  const frame = queue[0], shown = frame?.board ?? board, tally = frame?.run ?? run
  const busy = !!frame || !!done || paused
  const tell = (text: string) => setSay(old => ({ text, n: (old?.n ?? 0) + 1 }))

  // The outcome is known at once; the frames only show how it came about.
  function settle(b: Bed, r: Run) {
    const full = filled(r), score = full ? capped(r.score + bonus(r)) : r.score
    if (score >= most) {
      // The shell keeps the last score it was told, so it hears this one before the end.
      host.hud({ score, note: r.n + '. sipariş' })
      setRun({ ...r, score })
      host.over({ 'Biten sipariş': full ? r.n : r.n - 1 }, true)
    } else if (full) {
      setDone({ left: r.moves, extra: score - r.score })
      setRun({ ...r, score })
      sound('score')
    } else if (!r.moves) host.over({ 'Biten sipariş': r.n - 1 })
    else {
      const calm = rest(b, host.random)
      if (calm === b) return
      setBoard(calm)
      tell('Eşleşme kalmadı, tezgâh karıldı')
    }
  }
  useEffect(() => {
    if (!frame || paused) return
    if (frame.gone) {
      sound(frame.chain! > 1 ? 'score' : 'hit')
      if (frame.chain! > 1) tell('Zincir ×' + frame.chain)
    }
    const timer = setTimeout(() => {
      setQueue(q => q.slice(1))
      if (queue.length === 1 && board !== frame.board) settle(board, run)
    }, frame.ms)
    return () => clearTimeout(timer)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frame, paused])
  useEffect(() => { host.hud({ score: tally.score, note: tally.n + '. sipariş' }) }, [host, tally.score, tally.n])
  useEffect(() => {
    if (!done || paused) return
    const timer = setTimeout(() => {
      const { run: next, board: bed } = advance({ board, run }, host.random)
      setRun(next)
      setBoard(bed)
      setDone(null)
      if (actOf(next.n) > actOf(run.n)) host.act(actOf(next.n), news(actOf(next.n)))
    }, 1700)
    return () => clearTimeout(timer)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, paused])
  useEffect(() => {
    setHint([])
    if (busy) return
    const timer = setTimeout(() => setHint(moves(board)[0] ?? []), 8000)
    return () => clearTimeout(timer)
  }, [board, busy, pick])
  useRevive(revived, () => {
    const next = again({ board, run }, host.random)
    setRun(next.run)
    setBoard(next.board)
    tell('Beş hamle daha')
  })

  function attempt(a: number, b: number) {
    setPick(-1)
    if (busy || b < 0) return
    if (board.tied[a] || board.tied[b]) return refuse()
    const crossed = swap(board, a, b), steps = play(board, a, b, host.random)
    if (!steps) {
      sound('error')
      setQueue([{ board: crossed, run, ms: 190 }, { board, run, ms: 60 }])
      return
    }
    let now = crossed, count: Run = { ...run, moves: run.moves - 1 }
    const frames: Frame[] = [{ board: now, run: count, ms: 170 }]
    for (const step of steps) {
      count = collect(count, step)
      frames.push({ board: now, run: count, ms: 210, gone: step.gone, chain: step.chain }, { board: step.after, run: count, ms: 230 })
      now = step.after
    }
    // One more beat keeps the last fall apart from what follows it.
    frames.push({ board: { ...now }, run: count, ms: 40 })
    vibrate('hit')
    setBoard(now)
    setRun(count)
    setQueue(frames)
  }
  function refuse() {
    sound('error')
    tell('Kurdeleyi çözmek için yanında eşleşme yap')
  }
  function choose(i: number) {
    if (busy) return
    setAt(i)
    if (i === pick) setPick(-1)
    else if (pick >= 0 && touching(pick, i)) attempt(pick, i)
    else if (board.tied[i]) { setPick(-1); refuse() }
    else { setPick(i); sound('hit') }
  }
  function focus(i: number) {
    setAt(i)
    grid.current!.querySelectorAll('button')[i].focus()
  }
  useKeys(paused, key => {
    const dx = Number(key === 'ArrowRight') - Number(key === 'ArrowLeft'), dy = Number(key === 'ArrowDown') - Number(key === 'ArrowUp')
    if (!dx && !dy) return
    // The first arrow only shows where the hand is.
    if (!grid.current!.contains(document.activeElement)) return focus(at)
    const to = beside(pick >= 0 ? pick : at, dx, dy)
    if (to < 0) return
    if (pick >= 0) attempt(pick, to)
    focus(to)
  })
  function move(e: PointerEvent) {
    const from = press.current
    if (!from || from.id !== e.pointerId) return
    const dx = e.clientX - from.x, dy = e.clientY - from.y, wide = Math.abs(dx) > Math.abs(dy)
    if (Math.max(Math.abs(dx), Math.abs(dy)) < grid.current!.clientWidth / size * .34) return
    press.current = null
    swiped.current = true
    attempt(from.i, beside(from.i, wide ? Math.sign(dx) : 0, wide ? 0 : Math.sign(dy)))
  }

  const { order } = tally, gone = new Set(frame?.gone)
  const flowers = shown.cells.map((cell, i) => ({ cell, i })).sort((a, b) => a.cell.id - b.cell.id)
  return <Table paused={paused}>
    <Defs/>
    <section className="bk-order" aria-label="Sipariş">
      <Bouquet run={tally}/>
      <div className="bk-list">
        <h2>{occasions[(tally.n * 7 - 7) % occasions.length]}</h2>
        <ul>
          {order.goals.map(({ kind, need }) => {
            const left = Math.max(0, need - tally.have[kind])
            return <li key={kind} data-done={!left} aria-label={names[kind] + (left ? ', ' + left + ' kaldı' : ', tamam')}>
              <svg viewBox="-20 -20 40 40" aria-hidden><use href={'#bk' + kind}/></svg>{left ? <b>{left}</b> : <Check size={22} strokeWidth={3.2}/>}</li>
          })}
          {order.ribbons > 0 && <li data-done={tally.untied >= order.ribbons} aria-label={'Kurdele, ' + Math.max(0, order.ribbons - tally.untied) + ' kaldı'}>
            <svg viewBox="-20 -20 40 40" aria-hidden><path d="M0 0Q-8-14-17-9T-16 9Q-8 12 0 0ZM0 0Q8-14 17-9T16 9Q8 12 0 0Z" fill="#fffdf6"/><circle r="4.6" fill="#c4362f"/></svg>
            {tally.untied < order.ribbons ? <b>{order.ribbons - tally.untied}</b> : <Check size={22} strokeWidth={3.2}/>}</li>}
        </ul>
      </div>
      <p className="bk-moves" data-low={tally.moves < 4}><b>{tally.moves}</b> hamle</p>
    </section>
    <div className="bk-board">
      <div className="bk-bed" aria-hidden>
        {flowers.map(({ cell, i }) => <Flower key={cell.id} cell={cell} i={i} tied={shown.tied[i]} gone={gone.has(i)} hint={hint.includes(i)}/>)}
      </div>
      <div className="bk-grid" ref={grid} role="group" aria-label="Çiçek tezgâhı" onPointerMove={move}
        onPointerUp={() => { press.current = null }} onPointerCancel={() => { press.current = null }}>
        {shown.cells.map((cell, i) => <button key={i} tabIndex={i === at ? 0 : -1} aria-pressed={i === pick}
          aria-label={`${Math.floor(i / size) + 1}. sıra ${i % size + 1}: ${cell.kind < 0 ? 'Karma çiçek' : names[cell.kind]}${cell.power === 'row' ? ', sırayı toplar' : cell.power === 'col' ? ', sütunu toplar' : ''}${shown.tied[i] ? ', kurdeleli' : ''}`}
          onPointerDown={e => {
            swiped.current = false
            if (busy || e.button) return
            press.current = { x: e.clientX, y: e.clientY, i, id: e.pointerId }
          }}
          onClick={() => { if (swiped.current) swiped.current = false; else choose(i) }}/>)}
      </div>
      {say && !done && <p className="bk-say" key={say.n} role="status" onAnimationEnd={() => setSay(null)}>{say.text}</p>}
      {done && <div className="bk-done" role="status"><p><b className="title">Buket hazır</b>
        <span>{done.left ? `${done.left} hamle arttı, ` : ''}+{done.extra} puan</span></p></div>}
    </div>
  </Table>
}

export default function Game({ onExit }: { onExit: () => void }) {
  return <Solo game="buket" className="puzzle buket" view={Board} onExit={onExit}/>
}
