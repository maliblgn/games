import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Trash2 } from 'lucide-react'
import { gameName } from '../games/catalog'
import { Avatar } from '../online/Avatar'
import { Badges } from '../online/Badges'
import { reason, type Reason } from '../online/client'
import { unitOf } from '../online/ranking'
import { leave } from '../shared/back'
import { withSuffix } from '../shared/turkish'
import { Activity } from './Activity'
import { act, type Deed, type Person, rpc } from './api'
import { Confirm, DeedSheet } from './Ask'
import { Problem } from './Problem'
import { ago, clock, fullDate, number, shortDay } from './words'

type Asking = { deed: Deed } | { score: Person['records'][number] } | { room: Person['rooms'][number] }

export function PlayerPage({ username }: { username: string }) {
  const [person, setPerson] = useState<Person | null | undefined>()
  const [error, setError] = useState<Reason | null>(null)
  const [asking, setAsking] = useState<Asking | null>(null)
  const [notice, setNotice] = useState('')
  const alive = useRef(true)
  const load = useCallback(async () => {
    setError(null)
    const { data, error } = await rpc('admin_player', { p_username: username })
    if (!alive.current) return
    if (error) setError(reason(error))
    else setPerson(data as Person | null)
  }, [username])
  useEffect(() => {
    alive.current = true
    void load()
    return () => { alive.current = false }
  }, [load])

  const back = <a className="admin-back" href="#/yonetim/oyuncular"><ArrowLeft size={18}/> Oyuncular</a>
  if (error && !person) return <>{back}<Problem why={error} onRetry={load}/></>
  if (person === undefined) return <>{back}<div className="admin-wait" role="status">Yükleniyor…</div></>
  if (!person) return <>{back}<h2>{username}</h2><p>Bu adda bir oyuncu yok. Adı değişmiş ya da hesabını silmiş olabilir.</p></>

  const close = () => setAsking(null)
  function done(text: string) {
    setNotice(text)
    void load()
  }
  const wins = person.matches.filter(m => m.won).length
  return <>
    {back}
    <section className="person">
      <span className="person-face"><Avatar value={person.avatar} size={44}/></span>
      <div>
        <h2>{person.username}</h2>
        <p>{person.suspended_at ? <em>{fullDate(person.suspended_at)} gününden beri askıda</em> : person.online ? 'Şu an sitede' : person.seen_at ? 'Son görülme: ' + ago(person.seen_at) : 'Yenilikten beri hiç görülmedi'}</p>
        <Badges list={person.badges} named/>
      </div>
      <dl>
        <div><dt>Genel puan</dt><dd>{number(person.points)}{person.place ? `, ${person.place}. sıra` : ''}</dd></div>
        <div><dt>Tur</dt><dd>{number(person.runs)}</dd></div>
        <div><dt>Bilet</dt><dd>{number(person.tickets)}</dd></div>
        <div><dt>Üyelik</dt><dd>{fullDate(person.created_at)}</dd></div>
      </dl>
      {person.badges.includes('kurucu') ? <p className="person-deeds">Yönetici hesabında şifre, askı ve ad işlemleri kapalı.</p> : <div className="person-deeds">
        <button className="btn" onClick={() => setAsking({ deed: 'password' })}>Yeni şifre ver</button>
        <button className="btn" onClick={() => setAsking({ deed: 'rename' })}>Adını değiştir</button>
        <button className={person.suspended_at ? 'btn' : 'btn danger'} onClick={() => setAsking({ deed: person.suspended_at ? 'restore' : 'suspend' })}>{person.suspended_at ? 'Askıyı kaldır' : 'Askıya al'}</button>
        <a href={'#/profil/' + person.username}>Herkese açık profili</a>
      </div>}
    </section>
    <p role="status" className="admin-notice">{notice}</p>
    {error && <Problem why={error} onRetry={load}/>}

    {!!person.rooms.length && <section>
      <h2>Açık odalar</h2>
      <ul className="admin-lines">{person.rooms.map(room => <li key={room.id}>
        <span><b>{gameName(room.game)}</b> <small>{room.code}, {clock(room.created_at)}</small></span><span>{room.rival ? room.rival + ' ile' : 'rakip bekliyor'}</span>
        <button className="btn danger" onClick={() => setAsking({ room })}>Odayı kapat</button></li>)}</ul>
    </section>}
    <div className="admin-pair">
      <section>
        <h2>Rekorlar</h2>
        {person.records.length ? <ul className="admin-lines">{person.records.map(record => <li key={record.game}>
          <span><b>{gameName(record.game)}</b> <small>{number(record.runs)} tur, {shortDay(record.reached_at)}</small></span><strong>{number(record.score)}</strong>
          <button className="admin-icon" aria-label={gameName(record.game) + ' skorunu sil'} title="Skoru sil" onClick={() => setAsking({ score: record })}><Trash2 size={18}/></button></li>)}</ul> : <p>Henüz rekoru yok.</p>}
      </section>
      <section>
        <h2>Son maçlar</h2>
        {person.matches.length ? <><p>Son {person.matches.length} maçta {wins} galibiyet.</p><ul className="admin-lines">{person.matches.map((match, i) => <li key={i}>
          <span><b>{gameName(match.game)}</b> <small>{shortDay(match.created_at)} {clock(match.created_at)}</small></span>
          <span>{match.rival ? <a href={'#/yonetim/oyuncu/' + match.rival}>{match.rival}</a> : 'Silinmiş hesap'}</span><strong>{match.won ? 'Kazandı' : 'Kaybetti'}</strong></li>)}</ul></> : <p>Henüz iki cihazlı maç oynamadı.</p>}
      </section>
    </div>
    <section><h2>Zaman çizelgesi</h2><Activity only={person.username}/></section>

    {asking && 'deed' in asking && <DeedSheet deed={asking.deed} username={person.username} onClose={close} onDone={to => {
      const { deed } = asking
      close()
      if (to) return leave('#/yonetim/oyuncu/' + to)
      done({ password: 'Yeni şifre verildi.', suspend: 'Hesap askıya alındı.', restore: 'Askı kaldırıldı.', rename: '' }[deed])
    }}/>}
    {asking && 'score' in asking && <Confirm title="Skor silinsin mi?" yes="Skoru sil" onClose={close} run={async () => {
      const failed = await act('admin_remove_best', { p_username: person.username, p_game: asking.score.game })
      if (!failed) done('Skor silindi.')
      return failed
    }}><p><b>{person.username}</b>, {withSuffix(gameName(asking.score.game).replace(/ \(.*/, ''), 'in')} yaptığı {number(asking.score.score)} {unitOf(asking.score.game)} değerindeki en iyi skorunu kaybeder. Yerine kalan skorlarının en iyisi geçer. Bu işlem geri alınamaz.</p></Confirm>}
    {asking && 'room' in asking && <Confirm title="Oda kapatılsın mı?" yes="Odayı kapat" onClose={close} run={async () => {
      const failed = await act('admin_close_room', { p_room: asking.room.id })
      if (!failed) done('Oda kapatıldı.')
      return failed
    }}><p>{gameName(asking.room.game)} odası ({asking.room.code}) kapanır. {asking.room.rival ? 'İçerideki maç yarıda kalabilir.' : 'Koduyla artık girilemez.'}</p></Confirm>}
  </>
}
