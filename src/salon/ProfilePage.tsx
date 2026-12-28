import { useEffect, useState } from 'react'
import { ArrowLeft, Lock } from 'lucide-react'
import { gameName } from '../games/catalog'
import { Avatar } from '../online/Avatar'
import { Badges } from '../online/Badges'
import { db } from '../online/client'
import { useStaff } from '../online/staff'
import { leave } from '../shared/back'
import { all, describe } from './achievements'
import { frames, ticketsFor } from './salon'
import './salon.css'

type Data = {
  username: string, avatar: string, is_me: boolean, tickets: number, level: number, frame: string, streak: number, best_streak: number, following: boolean,
  badges?: string[], points?: number, place?: number | null,
  achievements: string[], records: { game: string, runs: number, act: number, score: number | null }[], wins: number, losses: number,
  matches: { game: string, created_at: string, won: boolean, rival: string | null }[], follows: { username: string, avatar: string }[],
}

export default function ProfilePage({ username }: { username: string }) {
  const [data, setData] = useState<Data | null | undefined>(undefined)
  const [failed, setFailed] = useState(false)
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const staff = useStaff()

  useEffect(() => {
    let current = true
    db(supabase => supabase.rpc('salon_profile', { p_username: username })).then(({ data, error }) => {
      if (!current) return
      if (error) setFailed(true)
      else setData(data as Data | null)
    })
    return () => { current = false }
  }, [username])
  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') leave('#/') }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [])

  const back = <a href="#/"><ArrowLeft size={18}/> Ana ekran</a>
  if (failed) return <main className="notice"><p role="alert">Profil yüklenemedi.</p><a className="btn" href="#/">Ana ekran</a></main>
  if (data === undefined) return <main className="notice"><p role="status">Yükleniyor…</p></main>
  if (!data) return <main className="notice"><h1>Oyuncu bulunamadı</h1><p>{username} adında bir oyuncu yok.</p><a className="btn" href="#/">Ana ekran</a></main>

  async function follow() {
    const { error } = await db(supabase => supabase.rpc('set_follow', { p_username: username, p_on: !data!.following }))
    if (error) setNotice('Kaydedilemedi. Tekrar dene.')
    else setData({ ...data!, following: !data!.following })
  }
  async function wear(frame: string) {
    const { error } = await db(supabase => supabase.rpc('set_frame', { p_frame: frame }))
    if (error) setNotice('Çerçeve değiştirilemedi.')
    else setData({ ...data!, frame })
  }
  const from = ticketsFor(data.level), to = ticketsFor(data.level + 1)
  const won = new Set(data.achievements)

  return <main className="playbill">
    <header>{back}</header>
    <section className="pass" data-frame={data.frame}>
      <span className="pass-face"><Avatar value={data.avatar} size={64}/></span>
      <div>
        <h1 className="title">{data.username}</h1>
        {!!data.badges?.length && <div className="pass-badges"><Badges list={data.badges} named/></div>}
        <p>Seviye <b>{data.level}</b>, {data.tickets.toLocaleString('tr')} bilet</p>
        <i className="bar" style={{ '--part': (data.tickets - from) / (to - from) } as React.CSSProperties}/>
        <small>Sonraki seviyeye {(to - data.tickets).toLocaleString('tr')} bilet</small>
      </div>
      <dl>
        {typeof data.points === 'number' && <div><dt>Genel puan</dt><dd>{data.points.toLocaleString('tr')}{data.place ? `, ${data.place}. sıra` : ''}</dd></div>}
        <div><dt>Seri</dt><dd>{data.streak} gün</dd></div>
        <div><dt>En uzun seri</dt><dd>{data.best_streak} gün</dd></div>
        <div><dt>Maçlar</dt><dd>{data.wins} galibiyet, {data.losses} yenilgi</dd></div>
      </dl>
      {!data.is_me && <button className="btn" aria-pressed={data.following} onClick={follow}>{data.following ? 'Takip ediliyor' : 'Takip et'}</button>}
    </section>
    <p role="status">{notice}</p>
    {data.is_me && staff && <a className="btn" href="#/yonetim">Yönetim</a>}
    {data.is_me && <section className="page-block">
      <h2>Çerçeve</h2>
      <div className="frames">{frames.map(([id, label, level]) => <button key={id} aria-pressed={data.frame === id} disabled={data.level < level} onClick={() => wear(id)}>
        <span className="pass-chip" data-frame={id}/> {label}{data.level < level && <small><Lock size={13}/> {level}. seviye</small>}</button>)}</div>
    </section>}
    <section className="page-block">
      <h2>Başarımlar <small>{won.size} / {all.length}</small></h2>
      <ul className="medals">{all.filter(id => won.has(id)).concat(data.is_me ? all.filter(id => !won.has(id)).slice(0, 12) : []).map(id => {
        const [title, how] = describe(id)
        return <li key={id} data-won={won.has(id)}><b>{title}</b><span>{how}</span></li>
      })}</ul>
      {!won.size && !data.is_me && <p>Henüz başarım yok.</p>}
    </section>
    <section className="page-block">
      <h2>Oyunlar</h2>
      {data.records.length ? <table><thead><tr><th>Oyun</th><th>Tur</th><th>Perde</th><th>En iyi</th></tr></thead>
        <tbody>{data.records.map(r => <tr key={r.game}><td>{gameName(r.game)}</td><td>{r.runs}</td><td>{r.act}</td><td>{r.score?.toLocaleString('tr') ?? '-'}</td></tr>)}</tbody></table>
        : <p>Henüz tur yok.</p>}
    </section>
    {data.is_me && <>
      <section className="page-block">
        <h2>Son maçlar</h2>
        {data.matches.length ? <table><tbody>{data.matches.map((m, i) => <tr key={i}><td>{gameName(m.game)}</td>
          <td>{m.rival ? <a href={'#/profil/' + m.rival}>{m.rival}</a> : 'Silinmiş hesap'}</td><td>{m.won ? 'Kazandın' : 'Kaybettin'}</td></tr>)}</tbody></table>
          : <p>Henüz iki cihazlı maç oynamadın.</p>}
      </section>
      <section className="page-block">
        <h2>Takip ettiklerin</h2>
        <form onSubmit={event => { event.preventDefault(); if (search) location.hash = '/profil/' + search }}>
          <input aria-label="Kullanıcı adı" placeholder="Kullanıcı adı" value={search} maxLength={16} autoCapitalize="none" autoCorrect="off" autoComplete="off" enterKeyHint="search" spellCheck={false}
            onChange={e => setSearch(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}/>
          <button className="btn" disabled={search.length < 3}>Oyuncu bul</button>
        </form>
        <p className="people">{data.follows.map(f => <a key={f.username} className="btn" href={'#/profil/' + f.username}><Avatar value={f.avatar} size={18}/> {f.username}</a>)}</p>
      </section>
    </>}
  </main>
}
