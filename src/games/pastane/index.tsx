import { useEffect, useRef, useState } from 'react'
import { Check, Frown, Timer, Trash2, Undo2 } from 'lucide-react'
import { Solo, type ViewProps } from '../../shared/Solo'
import { sound, vibrate } from '../../shared/feedback'
import { Table, useKeys, useRevive } from '../puzzle'
import { Face, Icon, Picture } from './cake'
import { createShop, goods, guestsOn, most, news, refusal, shelf, type Good, type Seat } from './rules'
import './style.css'

const days = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'] as const
const moods = ['sabırlı', 'sıkılıyor', 'gitmek üzere'] as const
const moodOf = (share: number) => share > .55 ? 0 : share > .25 ? 1 : 2

function Guest({ seat, i, chosen, onChoose }: { seat: Seat, i: number, chosen: boolean, onChoose: () => void }) {
  if (!seat) return <div className="ps-seat" aria-hidden/>
  const { guest, state } = seat, share = guest.left / guest.patience
  const mood = state === 'happy' ? 0 : state === 'cross' ? 2 : moodOf(share)
  return <button className="ps-guest" key={guest.id} data-state={state} data-mood={mood} aria-pressed={chosen} disabled={state !== 'waits'}
    aria-label={`${i + 1}. müşteri, ${moods[mood]}${guest.hurry ? ', acelesi var' : ''}. Sipariş: ${guest.order.map(id => goods[id].name).join(', ')}`}
    onClick={e => { if (e.detail) e.currentTarget.blur(); onChoose() }}>
    <Face look={guest.look} mood={mood}/>
    {state === 'waits' ? <Picture className="ps-slip" cake={guest.order}/> :
      <b className="ps-outcome">{state === 'happy' ? <><Check size={26} strokeWidth={3}/>+{seat.points}</> : <><Frown size={26}/>Küstü</>}</b>}
    {guest.hurry && state === 'waits' && <span className="ps-hurry"><Timer size={15} strokeWidth={2.8}/>Acele</span>}
    <span className="ps-patience"><i style={{ transform: `scaleX(${state === 'waits' ? Math.max(0, share) : 0})` }}/></span>
  </button>
}

function Counter({ host, paused, revived }: ViewProps) {
  const [shop] = useState(() => createShop(host.random))
  const [, draw] = useState(0)
  const [say, setSay] = useState<{ text: string, n: number } | null>(null)
  const lives = useRef(shop.lives)
  const tell = (text: string) => setSay(old => ({ text, n: (old?.n ?? 0) + 1 }))

  function after() {
    host.hud({ score: shop.score, lives: shop.lives, note: Math.min(shop.seen, guestsOn(shop.day)) + '/' + guestsOn(shop.day) })
    if (shop.lives < lives.current) {
      sound('error')
      vibrate('error')
    }
    const full = shop.score >= most
    if (full || !shop.lives && lives.current) host.over({ 'Mutlu müşteri': shop.served, 'En uzun seri': shop.best }, full)
    lives.current = shop.lives
    draw(n => n + 1)
  }
  useEffect(() => {
    if (paused) return
    let last = performance.now()
    const timer = setInterval(() => {
      const now = performance.now(), opened = shop.step(Math.min(.25, (now - last) / 1000))
      last = now
      if (opened) host.act(shop.day, news(shop.day))
      after()
    }, 80)
    return () => clearInterval(timer)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, shop, host])
  useRevive(revived, () => { shop.revive(); after() })

  function put(id: Good) {
    const why = shop.put(id)
    if (why) { sound('error'); tell(why) } else sound('hit')
    after()
  }
  function serve() {
    const { chosen } = shop, seat = shop.seats[chosen]
    if (!shop.benches[shop.bench].length) return tell('Tezgâh boş, önce pastayı kur')
    const result = shop.serve()
    if (!result) return tell('Teslim edecek müşteri yok')
    if (result === 'right') { sound('score'); vibrate('hit') } else tell('Sipariş böyle değildi: ' + seat!.guest.order.map(id => goods[id].name).join(', '))
    after()
  }
  const act = (what: () => void) => () => { what(); after() }
  function look(step: number) {
    const n = shop.seats.length
    for (let k = 1; k <= n; k++) {
      const i = (shop.chosen + step * k + n * k) % n
      if (shop.seats[i]?.state === 'waits') return shop.choose(i)
    }
  }
  const stock = shelf(shop.day), bench = shop.benches[shop.bench]
  useKeys(paused, (key, e) => {
    if (/^\d$/.test(key) && !e.repeat) { const id = stock[(Number(key) + 9) % 10]; if (id) put(id) }
    else if (key === 'Enter' && !e.repeat) serve()
    else if (key === 'Backspace') act(shop.undo)()
    else if (key === 'Delete' || key.toLowerCase() === 'x') act(shop.bin)()
    else if (key === 'ArrowLeft' || key === 'ArrowRight') act(() => look(key === 'ArrowLeft' ? -1 : 1))()
    else if ((key === 'ArrowUp' || key === 'ArrowDown' || key === ' ' && !(e.target instanceof HTMLButtonElement)) && !e.repeat) act(() => shop.turn((shop.bench + 1) % shop.benches.length))()
  })
  const guest = shop.seats[shop.chosen]?.state === 'waits' ? shop.seats[shop.chosen]!.guest : null
  // A mouse click must not leave the focus behind, or Enter would press the same piece again.
  const tap = (what: () => void) => (e: React.MouseEvent<HTMLButtonElement>) => { if (e.detail) e.currentTarget.blur(); what() }

  return <Table paused={paused}>
    <div className="ps-front">
      <div className="ps-guests" data-seats={shop.seats.length} role="group" aria-label="Müşteriler">
        {shop.seats.map((seat, i) => <Guest key={seat?.guest.id ?? 'boş' + i} seat={seat} i={i} chosen={i === shop.chosen && !!guest} onChoose={act(() => shop.choose(i))}/>)}
      </div>
      <p className="ps-line" data-empty={!guest} style={{ '--at': (shop.chosen + .5) / shop.seats.length } as React.CSSProperties}>{guest?.line ?? ' '}</p>
    </div>
    <div className="ps-benches" data-benches={shop.benches.length}>
      {shop.benches.map((cake, i) => {
        const name = (cake.length ? cake.map(id => goods[id].name).join(', ') : 'boş')
        return shop.benches.length > 1 ? <button key={i} className="ps-bench" aria-pressed={i === shop.bench} aria-label={`${i + 1}. tezgâh: ${name}`} onClick={tap(act(() => shop.turn(i)))}><Picture cake={cake}/></button>
          : <div key={i} className="ps-bench" role="img" aria-label={'Tezgâh: ' + name}><Picture cake={cake}/></div>
      })}
      <div className="ps-actions">
        <button className="btn" disabled={!bench.length} onClick={tap(act(shop.undo))}><Undo2 size={20}/>Geri al</button>
        <button className="btn" disabled={!bench.length} onClick={tap(act(shop.bin))}><Trash2 size={20}/>Çöpe at</button>
        <button className="btn ps-serve" onClick={tap(serve)}>Teslim et</button>
      </div>
      {say && <p className="ps-say" key={say.n} role="status" onAnimationEnd={() => setSay(null)}>{say.text}</p>}
    </div>
    <div className="ps-shelf" role="group" aria-label="Malzemeler">
      {stock.map((id, i) => <button key={id} data-part={goods[id].part} data-shut={!!refusal(bench, id)} onClick={tap(() => put(id))} aria-label={goods[id].name + ' ' + goods[id].part}>
        <Icon id={id}/><span><kbd>{(i + 1) % 10}</kbd>{goods[id].name}</span></button>)}
    </div>
  </Table>
}

export default function Game({ onExit }: { onExit: () => void }) {
  return <Solo game="pastane" className="puzzle pastane" acts={days} view={Counter} onExit={onExit}/>
}
