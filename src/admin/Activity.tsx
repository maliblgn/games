import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Monitor, Smartphone } from 'lucide-react'
import { gameName, ids } from '../games/catalog'
import { Avatar } from '../online/Avatar'
import { useList } from '../online/useList'
import { today } from '../salon/program'
import { createPulse } from '../shared/pulse'
import { rpc, type Kind, type Move } from './api'
import { Problem } from './Problem'
import { clock, dayOf, dayTitle, kinds, tell, groupBy } from './words'

const games = ids.flatMap(id => id === 'glitch-matrix' ? ['glitch-matrix-classic', 'glitch-matrix-ordered'] : [id])

// The newest first. With `only` it is one player's timeline.
export function Activity({ only }: { only?: string }) {
  const [typed, setTyped] = useState('')
  const [player, setPlayer] = useState('')
  const [game, setGame] = useState('')
  const [kind, setKind] = useState<Kind | ''>('')
  const [day, setDay] = useState('')
  const [fresh, setFresh] = useState<{ rows: Move[], more: boolean } | null>(null)
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const timer = setTimeout(setPlayer, 350, typed)
    return () => clearTimeout(timer)
  }, [typed])

  const key = [only ?? player, game, kind, day].join('|')
  const ask = (before: number | null) => rpc('admin_activity', {
    p_username: only ?? (player || null), p_game: game || null, p_kind: kind || null, p_day: day || null, p_before: before,
  })
  const { rows, error, busy, more, next, again, edit } = useList<Move, { rows: Move[], more: boolean }>(key, row => row.id, (_, last) => ask(last?.id ?? null))

  // New moves are only announced: the list stays where it is being read.
  const newest = useRef<number | undefined>(undefined)
  newest.current = rows ? rows[0]?.id ?? 0 : undefined
  const look = useRef(ask)
  look.current = ask
  useEffect(() => {
    setFresh(null)
    let current = true, first = true
    const pulse = createPulse(() => {
      // The list has just asked for itself.
      if (first) { first = false; return }
      if (newest.current === undefined) return
      void look.current(null).then(({ data, error }) => {
        if (!current || error || !data || newest.current === undefined) return
        const page = data as { rows: Move[], more: boolean }
        const found = page.rows.filter(row => row.id > newest.current!)
        if (found.length) setFresh({ rows: found, more: found.length === page.rows.length && page.more })
      })
    }, 30_000)
    pulse.beat()
    return () => {
      current = false
      pulse.stop()
    }
  }, [key])
  function show() {
    if (fresh!.more) again(true)
    else edit(old => [...fresh!.rows, ...old])
    setFresh(null)
    top.current?.scrollIntoView({ block: 'start' })
  }

  const filtered = !!(player || game || kind || day)
  return <div className="flow" ref={top}>
    <form className="admin-filters" onSubmit={event => { event.preventDefault(); setPlayer(typed) }}>
      {!only && <label>Oyuncu<input type="search" value={typed} maxLength={16} placeholder="Herkes" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false}
        onChange={e => setTyped(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}/></label>}
      <label>Oyun<select value={game} onChange={e => setGame(e.target.value)}><option value="">Hepsi</option>{games.map(id => <option key={id} value={id}>{gameName(id)}</option>)}</select></label>
      <label>Tür<select value={kind} onChange={e => setKind(e.target.value as Kind | '')}><option value="">Hepsi</option>{Object.entries(kinds).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label>Gün<input type="date" value={day} max={today()} onChange={e => setDay(e.target.value)}/></label>
      {filtered && <button type="button" className="btn" onClick={() => { setTyped(''); setPlayer(''); setGame(''); setKind(''); setDay('') }}>Temizle</button>}
    </form>
    <div className="flow-news" role="status">{fresh && <button className="btn btn-main" onClick={show}><ArrowUp size={18}/> {fresh.rows.length}{fresh.more ? '+' : ''} yeni hareket</button>}</div>
    {!rows ? error ? <Problem why={error} onRetry={() => again()}/> : <div className="admin-wait" role="status">Yükleniyor…</div>
      : !rows.length ? <p>{filtered ? 'Bu süzgece uyan hareket yok.' : 'Henüz hareket yok. Hareketler 90 gün saklanır.'}</p>
      : [...groupBy(rows, row => dayOf(row.at))].map(([date, list]) => <section key={date}>
        <h3>{dayTitle(date)}</h3>
        <ul>{list.map(row => {
          const { text, more } = tell(row)
          const Device = row.touch ? Smartphone : Monitor
          return <li key={row.id}>
            <time dateTime={row.at}>{clock(row.at)}</time><Avatar value={row.avatar} size={20}/>
            <p>{only ? <b>{row.username}</b> : <a href={'#/yonetim/oyuncu/' + row.username}>{row.username}</a>}{text}{more && <small> {more}</small>}</p>
            {row.touch !== null && <Device size={16} aria-label={row.touch ? 'telefonda' : 'bilgisayarda'}/>}
          </li>
        })}</ul>
      </section>)}
    {rows && error && <Problem why={error} onRetry={() => again()}/>}
    {more && !error && <button className="btn admin-more" disabled={busy} onClick={next}>{busy ? 'Yükleniyor…' : 'Daha fazla yükle'}</button>}
  </div>
}
