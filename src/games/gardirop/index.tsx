import { useEffect, useRef, useState } from 'react'
import { Building2, Check, CloudRain, CloudSun, Dumbbell, ImageDown, Moon, Snowflake, Sun, Trees, Wind, Briefcase, X } from 'lucide-react'
import { Solo, type ViewProps } from '../../shared/Solo'
import { sound, vibrate } from '../../shared/feedback'
import { Table, useKeys, useRevive } from '../puzzle'
import { Doll, Hanger, readLook } from './doll'
import { LookPicker } from './LookPicker'
import { giveOutfit } from './picture'
import { actOf, capped, earned, hang, judge, lives as chances, most, passMark, shuffled, wear, type Outfit, type Verdict } from './rules'
import { airs, manners, scenes, slots, type Invite, type Item } from './wardrobe'
import './style.css'

const skies = [Sun, CloudSun, Wind, Snowflake], places = { spor: Dumbbell, doga: Trees, is: Briefcase, gece: Moon, sokak: Building2 }
const heads = [['fit', 'Davete uygunluk'], ['colour', 'Renk uyumu'], ['whole', 'Bütünlük']] as const
type Call = { n: number, invite: Invite, rack: Item[], mark: number }
type Best = { outfit: Outfit, total: number, title: string }

function Facts({ invite }: { invite: Invite }) {
  const Sky = invite.wet ? CloudRain : skies[invite.air], Place = places[invite.scene]
  return <ul className="gd-facts">
    <li><Sky size={18} aria-hidden/>{airs[invite.air]}{invite.wet && ', yağmurlu'}</li>
    <li><span className="gd-dots" aria-hidden>{manners.map((_, i) => <i key={i} data-on={i <= invite.formal}/>)}</span>{manners[invite.formal]}</li>
    <li><Place size={18} aria-hidden/>{scenes[invite.scene]}</li>
  </ul>
}

function Room({ host, paused, revived }: ViewProps) {
  const [look] = useState(readLook)
  const deck = useRef<Invite[]>([])
  function draw(n: number): Call {
    if (!deck.current.length) deck.current = shuffled(host.random)
    // The first evening out is a gentle one: no rain, no frost.
    const at = n > 1 ? 0 : Math.max(0, deck.current.findIndex(i => !i.wet && i.air < 3)), [invite] = deck.current.splice(at, 1)
    return { n, invite, ...hang(invite, actOf(n), host.random) }
  }
  const [call, setCall] = useState(() => draw(1))
  const [outfit, setOutfit] = useState<Outfit>([])
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const [lives, setLives] = useState(chances), [score, setScore] = useState(0), [won, setWon] = useState(0)
  const [best, setBest] = useState<Best | null>(null)
  const [last, setLast] = useState<Item | null>(null), [card, setCard] = useState('')
  const rail = useRef<HTMLDivElement>(null), model = useRef<HTMLDivElement>(null), next = useRef<HTMLButtonElement>(null), shownAt = useRef(0)
  const { n, invite, rack, mark } = call, passed = !!verdict && verdict.total >= mark

  useEffect(() => { host.hud({ score, lives, note: n + '. davet' }) }, [host, score, lives, n])
  // The hand goes where the next step is, without a mouse as well.
  useEffect(() => { if (verdict) next.current?.focus({ preventScroll: true }) }, [verdict])
  useRevive(revived, () => { setLives(1); go() })

  function pick(item: Item) {
    sound('hit')
    setLast(item)
    setOutfit(wear(outfit, item))
  }
  function show() {
    const v = judge(outfit, invite), ok = v.total >= mark
    setVerdict(v)
    shownAt.current = performance.now()
    setCard('')
    if (!best || v.total > best.total) setBest({ outfit, total: v.total, title: invite.title })
    if (ok) {
      sound('score')
      vibrate('hit')
      setScore(capped(score + earned(v.total, actOf(n))))
      setWon(won + 1)
    } else {
      sound('error')
      vibrate('error')
      setLives(lives - 1)
    }
  }
  function go() {
    const act = actOf(n + 1)
    setCall(draw(n + 1))
    setOutfit([])
    setVerdict(null)
    setLast(null)
    if (act > actOf(n)) host.act(act, passMark(act) > passMark(act - 1) ? `Jüri artık en az ${passMark(act)} istiyor` : 'Jüri aynı titizlikte, davetler sürüyor')
  }
  const full = score >= most
  const leave = () => lives && !full ? go() : host.over({ 'Geçilen davet': won, 'En iyi kombin': best?.total ?? 0 }, full)
  async function give() {
    const doll = model.current?.querySelector('svg')
    if (!doll || !best) return
    setCard('Hazırlanıyor')
    const end = await giveOutfit(doll, best.title, best.total).catch(() => 'failed' as const)
    setCard({ shared: 'Paylaşıldı', saved: 'Kart indirildi', closed: '', failed: 'Kart hazırlanamadı, yeniden dene' }[end])
  }
  useKeys(paused, (key, e) => {
    if (verdict) return
    if (key === 'Backspace') return setOutfit(outfit.slice(0, -1))
    // Without this the same press would go on to the button the jury puts under it.
    if (key === 'Enter' && !e.repeat && outfit.length) { e.preventDefault(); return show() }
    if (!key.startsWith('Arrow')) return
    const all = [...rail.current!.querySelectorAll('button')], now = all.indexOf(document.activeElement as HTMLButtonElement)
    if (now < 0) return all[0].focus()
    const side = key === 'ArrowRight' || key === 'ArrowLeft', sign = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1
    if (side) return all[now + sign]?.focus()
    const a = all[now].getBoundingClientRect()
    all.map(b => ({ b, r: b.getBoundingClientRect() })).filter(({ r }) => (r.top - a.top) * sign > 4)
      .sort((p, q) => Math.abs(p.r.top - a.top) - Math.abs(q.r.top - a.top) || Math.abs(p.r.left - a.left) - Math.abs(q.r.left - a.left))[0]?.b.focus()
  })
  // A double tap lands on the jury's buttons before anything could be read. Keys have no such second tap.
  const later = (what: () => void) => (e: React.MouseEvent) => { if (!e.detail || performance.now() - shownAt.current > 700) what() }
  const tap = (what: () => void) => (e: React.MouseEvent<HTMLButtonElement>) => { if (e.detail) e.currentTarget.blur(); what() }

  return <Table paused={paused}>
    <div className="gd-room" data-jury={!!verdict}>
      <section className="gd-invite" key={n} aria-label="Davet">
        <h2>{invite.title}</h2>
        <p>{invite.text}</p>
        <Facts invite={invite}/>
      </section>
      <div className="gd-mirror">
        <Doll look={look} outfit={outfit} label={outfit.length ? 'Bebeğin üstünde: ' + outfit.map(i => i.name).join(', ') : 'Bebek henüz giyinmedi'}/>
        {!verdict && <p className="gd-last" aria-live="polite">{last ? last.name + (outfit.includes(last) ? '' : ' çıktı') : ''}</p>}
        {verdict && <p className="gd-stamp" data-ok={passed}><b>{verdict.total}</b>{passed ? <Check size={20} strokeWidth={3.4}/> : <X size={20} strokeWidth={3.4}/>}</p>}
      </div>
      {!verdict ? <div className="gd-rail" ref={rail} role="group" aria-label="Askı" key={'r' + n}>
        {rack.map((item, i) => <button key={item.id} tabIndex={i ? -1 : 0} aria-pressed={outfit.includes(item)} title={item.name}
          aria-label={`${item.name}, ${slots[item.slot]}`} onClick={tap(() => pick(item))}><Hanger item={item}/>{outfit.includes(item) && <Check size={16} strokeWidth={4} aria-hidden/>}</button>)}
      </div> : <section className="gd-jury" role="status" aria-label="Jüri">
        <h2>{passed ? 'Jüri onayladı' : lives ? 'Jüri ikna olmadı' : 'Üçüncü ret, kapı kapandı'}</h2>
        <p className="gd-need">{verdict.total} aldın, geçer puan {mark}.</p>
        {heads.map(([key, title]) => <div key={key} className="gd-note"><h3>{title}<b>{verdict[key].points}</b></h3>
          <span className="gd-bar" aria-hidden><i style={{ transform: `scaleX(${verdict[key].points / 100})` }}/></span><p>{verdict[key].says}</p></div>)}
      </section>}
      <div className="gd-foot">
        {!verdict ? <>
          <p className="gd-mark">Geçer puan <b>{mark}</b></p>
          <button className="btn gd-main" disabled={!outfit.length} onClick={tap(show)}>Jüriye çık</button>
        </> : <>
          <button className="btn" disabled={card === 'Hazırlanıyor'} onClick={later(() => void give())}><ImageDown size={20} aria-hidden/>{card || 'En iyi kombini kaydet'}</button>
          <button className="btn gd-main" ref={next} onKeyDown={e => { if (e.repeat) e.preventDefault() }} onClick={later(leave)}>{full ? 'Turu bitir' : lives ? 'Sıradaki davet' : 'Devam'}</button>
        </>}
      </div>
    </div>
    {verdict && best && <div hidden ref={model}><Doll look={look} outfit={best.outfit}/></div>}
  </Table>
}

export default function Game({ onExit }: { onExit: () => void }) {
  return <Solo game="gardirop" className="puzzle gardirop" options={<LookPicker/>} view={Room} onExit={onExit}/>
}
