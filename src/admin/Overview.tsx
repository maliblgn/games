import { useEffect, useRef, useState } from 'react'
import { House, LayoutDashboard, Monitor, Smartphone, Trophy, User, CalendarDays } from 'lucide-react'
import { gameName, gameOf, isGame, theme } from '../games/catalog'
import { Avatar } from '../online/Avatar'
import { reason, type Reason } from '../online/client'
import { createPulse } from '../shared/pulse'
import { Miniature } from '../stage/Miniature'
import { rpc, type Online, type Overview as Data, type Speed } from './api'
import { Days, Hours } from './Charts'
import { Problem } from './Problem'
import { ago, clock, number, placeName, groupBy } from './words'

export function Overview() {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState<Reason | null>(null)
  const [at, setAt] = useState('')
  const pulse = useRef<ReturnType<typeof createPulse>>(undefined)
  useEffect(() => {
    let current = true
    const mine = pulse.current = createPulse(() => {
      void rpc('admin_overview').then(({ data, error }) => {
        if (!current) return
        setError(reason(error))
        if (error || !data) return
        setData(data as Data)
        setAt(new Date().toISOString())
      })
    }, 30_000)
    mine.beat()
    return () => {
      current = false
      mine.stop()
    }
  }, [])

  if (!data) return error ? <Problem why={error} onRetry={() => { setError(null); pulse.current?.beat() }}/> : <div className="admin-wait" role="status">Yükleniyor…</div>
  const most = data.games[0]?.runs || 1
  return <>
    <section>
      <div className="admin-head"><h2>{data.online.length ? `Şu an sitede ${data.online.length} kişi` : 'Şu an sitede kimse yok'}</h2>
        <p role={error ? 'alert' : undefined}>{error ? `Yenilenemedi, saat ${clock(at)} bilgisi` : `Saat ${clock(at)}, 30 saniyede bir yenilenir`}</p></div>
      <Stages online={data.online}/>
    </section>
    <Days days={data.days} today={data.today}/>
    <Hours hours={data.hours}/>
    <section>
      <div className="admin-head"><h2>En çok oynanan oyunlar</h2><p>Son 30 gün, tur sayısı</p></div>
      {!data.games.length && <p>Son 30 günde tur yok.</p>}
      <ol className="admin-games">{data.games.map(({ game, runs, players }) => {
        const id = gameOf(game)
        return <li key={game}>
          <a href={'#/siralama/' + game}>{isGame(id) && <span className="box"><Miniature game={id}/></span>}<b>{gameName(game)}</b></a>
          <i style={{ '--part': runs / most } as React.CSSProperties}/><span><b>{number(runs)}</b> <small>{number(players)} oyuncu</small></span>
        </li>
      })}</ol>
    </section>
    <Speeds perf={data.perf}/>
  </>
}

const icons = { ana: House, siralama: Trophy, program: CalendarDays, profil: User, yonetim: LayoutDashboard }

// Everyone stands on the stage they are at.
function Stages({ online }: { online: Online[] }) {
  const stages = [...groupBy(online, person => person.place)].sort((a, b) => b[1].length - a[1].length)
  return <ul className="house">{stages.map(([place, people]) => {
    const id = gameOf(place)
    const Icon = icons[place as keyof typeof icons] ?? House
    return <li key={place} style={isGame(id) ? theme(id) : undefined}>
      <div className="house-scene">{isGame(id) ? <Miniature game={id}/> : <Icon size={46} strokeWidth={1.6} aria-hidden="true"/>}<h3>{placeName(place)}</h3></div>
      <ul>{people.map(person => {
        const Device = person.touch ? Smartphone : Monitor
        return <li key={person.username}><a href={'#/yonetim/oyuncu/' + person.username} title={ago(person.seen_at)}>
          <Avatar value={person.avatar} size={20}/><b>{person.username}</b><Device size={15} aria-label={person.touch ? 'telefonda' : 'bilgisayarda'}/></a></li>
      })}</ul>
    </li>
  })}</ul>
}

const qualities = ['Tam', 'Orta', 'Hafif']
// The server may send one row for each place or one for each measured step; both come out as averages.
function Speeds({ perf }: { perf: Speed[] }) {
  const rows = [...groupBy(perf, row => row.place)].map(([place, list]) => {
    const runs = list.reduce((sum, row) => sum + row.runs, 0)
    const mean = (key: 'fps' | 'load' | 'quality') => list.reduce((sum, row) => sum + row[key] * row.runs, 0) / (runs || 1)
    return { place, runs, fps: mean('fps'), load: mean('load'), quality: mean('quality') }
  }).sort((a, b) => a.fps - b.fps)
  return <section>
    <div className="admin-head"><h2>Cihazlarda hız</h2><p>Oyuncuların cihazlarında ölçüldü, en yavaşı üstte</p></div>
    {rows.length ? <div className="admin-scroll"><table>
      <thead><tr><th>Yer</th><th>Kare hızı</th><th>Açılış</th><th>Görüntü</th><th>Ölçüm</th></tr></thead>
      <tbody>{rows.map(row => <tr key={row.place}><td>{placeName(row.place)}</td><td>{Math.round(row.fps)}{row.fps < 45 && <em>yavaş</em>}</td>
        <td>{(row.load / 1000).toLocaleString('tr', { maximumFractionDigits: 1 })} sn</td><td>{qualities[Math.min(2, Math.round(row.quality))]}</td><td>{number(row.runs)}</td></tr>)}</tbody>
    </table></div> : <p>Henüz ölçüm yok.</p>}
  </section>
}
