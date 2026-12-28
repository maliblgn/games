import { type KeyboardEvent, type PointerEvent, useState } from 'react'
import type { Day, Overview } from './api'
import { longDay, number, shortDay } from './words'

const series = [['visitors', 'ziyaretçi'], ['signups', 'yeni hesap'], ['runs', 'tur'], ['matches', 'maç']] as const

// Four measures of very different size: each has its own scale, and one chosen day runs through all of them.
export function Days({ days, today }: { days: Day[], today: Overview['today'] }) {
  const [picked, setPicked] = useState<number | null>(null)
  const last = days.length - 1
  const at = picked === null ? null : Math.min(picked, last)
  const shown = at === null || at === last ? { ...days[last], ...today } : days[at]
  function point(event: PointerEvent<HTMLElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    setPicked(Math.max(0, Math.min(last, Math.floor((event.clientX - box.left) / box.width * days.length))))
  }
  function key(event: KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!step) return
    event.preventDefault()
    setPicked(Math.max(0, Math.min(last, (at ?? last) + step)))
  }
  return <section>
    <div className="admin-head"><h2>{at === null || at === last ? 'Bugün' : longDay(days[at].day)}</h2><p>Son 30 gün. Bir güne bakmak için sütununa gel ya da dokun.</p></div>
    <div className="days" onPointerLeave={event => { if (event.pointerType === 'mouse') setPicked(null) }}>{series.map(([id, label]) => {
      const most = Math.max(1, ...days.map((day, i) => i === last ? today[id] : day[id]))
      return <div key={id}>
        <p><b>{number(shown?.[id] ?? 0)}</b> {label}</p>
        <div className="days-bars" tabIndex={0} role="slider" aria-label={'Gün, ' + label} aria-valuemin={0} aria-valuemax={Math.max(0, last)} aria-valuenow={at ?? last}
          aria-valuetext={shown ? `${longDay(days[at ?? last]?.day ?? new Date().toISOString())}: ${number(shown[id])} ${label}` : undefined}
          onPointerMove={point} onPointerDown={point} onKeyDown={key} onBlur={() => setPicked(null)}>
          <span className="days-most">{number(most)}</span>
          {days.map((day, i) => <i key={day.day} data-on={i === (at ?? last)} style={{ '--part': (i === last ? today[id] : day[id]) / most } as React.CSSProperties}/>)}
        </div>
        {days.length > 1 && <small><span>{shortDay(days[0].day)}</span><span>bugün</span></small>}
      </div>
    })}</div>
    <details className="admin-table"><summary>Tablo olarak göster</summary><div className="admin-scroll"><table>
      <thead><tr><th>Gün</th>{series.map(([id, label]) => <th key={id}>{label}</th>)}</tr></thead>
      <tbody>{[...days].reverse().map(day => <tr key={day.day}><td>{shortDay(day.day)}</td>{series.map(([id]) => <td key={id}>{number(day[id])}</td>)}</tr>)}</tbody>
    </table></div></details>
  </section>
}

const week = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar']
const hour = (h: number) => String(h).padStart(2, '0') + '.00'

export function Hours({ hours }: { hours: Overview['hours'] }) {
  const [cell, setCell] = useState<{ dow: number, hour: number } | null>(null)
  const counts = new Map(hours.map(h => [h.dow * 24 + h.hour, h.count]))
  const busiest = hours.reduce<Overview['hours'][number] | null>((top, h) => h.count > (top?.count ?? 0) ? h : top, null)
  const most = busiest?.count ?? 1
  function point(event: PointerEvent) {
    const at = (event.target as Element).closest<HTMLElement>('[data-hour]')?.dataset
    if (at) setCell({ dow: Number(at.dow), hour: Number(at.hour) })
  }
  const spot = cell ?? busiest
  return <section>
    <div className="admin-head"><h2>Günün hangi saatleri dolu</h2>
      <p aria-live="off">{!spot || !busiest ? 'Son 30 günde hareket yok.' : <>{!cell && 'En dolu an: '}{week[spot.dow - 1]} {hour(spot.hour)}, <b>{number(counts.get(spot.dow * 24 + spot.hour) ?? 0)} hareket</b></>}</p></div>
    <table className="hours" onPointerOver={point} onPointerDown={point} onPointerLeave={event => { if (event.pointerType === 'mouse') setCell(null) }}>
      <caption className="sr-only">Son 30 günde gün ve saate göre hareket sayısı</caption>
      <thead><tr><td/>{Array.from({ length: 24 }, (_, h) => <th key={h} scope="col"><span data-shown={h % 3 === 0}>{String(h).padStart(2, '0')}</span></th>)}</tr></thead>
      <tbody>{week.map((day, i) => <tr key={day}><th scope="row"><abbr title={day}>{day === 'Cumartesi' ? 'Cmt' : day === 'Pazartesi' ? 'Pzt' : day.slice(0, 3)}</abbr></th>
        {Array.from({ length: 24 }, (_, h) => {
          const count = counts.get((i + 1) * 24 + h) ?? 0
          return <td key={h} data-dow={i + 1} data-hour={h} data-level={count ? Math.ceil(count / most * 5) : 0} data-on={cell?.dow === i + 1 && cell.hour === h}><span className="sr-only">{count}</span></td>
        })}</tr>)}</tbody>
    </table>
    <p className="hours-key" aria-hidden="true">Az {[0, 1, 2, 3, 4, 5].map(level => <i key={level} data-level={level}/>)} Çok</p>
  </section>
}
