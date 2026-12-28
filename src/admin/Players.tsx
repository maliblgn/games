import { useEffect, useState } from 'react'
import { Avatar } from '../online/Avatar'
import { Badges } from '../online/Badges'
import { useList } from '../online/useList'
import { rpc, type Player } from './api'
import { Problem } from './Problem'
import { ago, number, shortDay } from './words'

const sorts = [['son', 'Son görülen'], ['yeni', 'Yeni üyeler'], ['tur', 'Tur'], ['puan', 'Puan'], ['ad', 'Ad']] as const
// Coming back from a player's page finds the list as it was left.
let kept = { search: '', sort: 'son' }

export function Players() {
  const [typed, setTyped] = useState(kept.search)
  const [search, setSearch] = useState(kept.search)
  const [sort, setSort] = useState(kept.sort)
  kept = { search, sort }
  useEffect(() => {
    const timer = setTimeout(setSearch, 300, typed)
    return () => clearTimeout(timer)
  }, [typed])
  const { rows, first, more, error, busy, next, again } = useList<Player, { rows: Player[], total: number }>(search + '|' + sort, row => row.username,
    offset => rpc('admin_players', { p_search: search || null, p_sort: sort, p_offset: offset }))

  return <>
    <div className="admin-head"><h2>Oyuncular</h2><p>{first && `${number(first.total)} ${search ? 'sonuç' : 'hesap'}`}</p></div>
    <div className="admin-filters">
      <label>Ara<input type="search" value={typed} maxLength={16} placeholder="Kullanıcı adı" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false}
        onChange={e => setTyped(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}/></label>
      <div role="group" aria-label="Sıralama" className="admin-sorts">{sorts.map(([id, label]) => <button key={id} className="btn" aria-pressed={sort === id} onClick={() => setSort(id)}>{label}</button>)}</div>
    </div>
    {!rows ? error ? <Problem why={error} onRetry={() => again()}/> : <div className="admin-wait" role="status">Yükleniyor…</div>
      : !rows.length ? <p>{search ? `Adında “${search}” geçen oyuncu yok.` : 'Henüz oyuncu yok.'}</p> : <>
        <div className="players-head" aria-hidden="true"><span>Oyuncu</span><span>Son görülme</span><span>Tur</span><span>Puan</span><span>Maç</span><span>Üyelik</span></div>
        <ul className="players">{rows.map(row => <li key={row.username} data-suspended={!!row.suspended_at}><a href={'#/yonetim/oyuncu/' + row.username}>
          <span className="players-name"><Avatar value={row.avatar} size={22}/><b>{row.username}</b><Badges list={row.badges}/>{row.suspended_at && <em>askıda</em>}</span>
          <span data-label="Son görülme" data-online={row.online}>{row.online ? 'sitede' : ago(row.seen_at)}</span>
          <span data-label="Tur">{number(row.runs)}</span><span data-label="Puan">{number(row.points)}</span>
          <span data-label="Maç">{row.wins + row.losses ? `${row.wins} G, ${row.losses} Y` : '-'}</span><span data-label="Üyelik">{shortDay(row.created_at)}</span>
        </a></li>)}</ul></>}
    {rows && error && <Problem why={error} onRetry={() => again()}/>}
    {more && !error && <button className="btn admin-more" disabled={busy} onClick={next}>{busy ? 'Yükleniyor…' : 'Daha fazla yükle'}</button>}
  </>
}
