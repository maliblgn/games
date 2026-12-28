import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUp } from 'lucide-react'
import { gameOf, ids, info, isGame, theme } from '../games/catalog'
import { Miniature } from '../stage/Miniature'
import { leave, useEscape } from '../shared/back'
import { Avatar } from './Avatar'
import { Badges } from './Badges'
import { db, reason, type Reason } from './client'
import { fromOld, type Ranking, type Row, unitOf } from './ranking'
import { isOnline } from './rooms'
import { scoreGames } from './scores'
import { useList } from './useList'
import '../salon/salon.css'
import './ranking.css'

// The server adds the points up; this sentence has to match its formula.
const howPoints = 'Her oyun en çok 1.000 puan verir; rekorun yükseldikçe buna yaklaşırsın. Genel puan bütün oyunların toplamıdır.'
const kinds = {
  puan: { tab: 'Genel puan', unit: 'puan', how: howPoints },
  hafta: { tab: 'Haftanın aktifleri', unit: 'bilet', how: 'Bu hafta en çok bilet kazananlar. Haftayı birinci bitiren, sonraki hafta Haftanın Yıldızı rozetini taşır.' },
  duello: { tab: 'Düello', unit: 'galibiyet', how: 'İki cihazlı maçlarda en çok kazananlar.' },
} as const
type Kind = keyof typeof kinds
const periods = [['day', 'Bugün'], ['week', 'Bu hafta'], ['all', 'Tüm zamanlar']] as const
type Period = typeof periods[number][0]

const boards = new Set<string>(Object.values(scoreGames))
const name = (row: Row) => row.username
const remembered = (): Kind => {
  try {
    const kind = sessionStorage.getItem('salon:ranking') ?? ''
    return Object.hasOwn(kinds, kind) ? kind as Kind : 'puan'
  } catch { return 'puan' }
}

export default function RankingPage({ game }: { game?: string }) {
  useEscape('#/')
  const board = game === 'glitch-matrix' ? 'glitch-matrix-classic' : game
  if (!board) return <General/>
  if (boards.has(board) || isOnline(board)) return <GameBoard key={gameOf(board)} game={board}/>
  return <main className="notice"><h1>Oyun bulunamadı</h1><a className="btn" href="#/siralama">Sıralama</a></main>
}

function General() {
  const [kind, setKind] = useState(remembered)
  const { unit, how } = kinds[kind]
  const list = useList<Row, Ranking>(kind, name, offset => db(supabase => supabase.rpc('ranking', { p_kind: kind, p_offset: offset })))
  return <main className="playbill ranks">
    <header>
      <a href="#/"><ArrowLeft size={18}/> Ana ekran</a>
      <h1 className="title">Sıralama</h1>
    </header>
    <nav aria-label="Sıralama türü">{(Object.keys(kinds) as Kind[]).map(id => <button key={id} className="btn" aria-pressed={id === kind} onClick={() => {
      setKind(id)
      try { sessionStorage.setItem('salon:ranking', id) } catch { /* Opens on the first tab next time. */ }
    }}>{kinds[id].tab}</button>)}</nav>
    <p className="ranks-how">{how}</p>
    <Standings key={kind} list={list} unit={unit} empty="Bu tablo henüz boş. İlk sen gir."/>
    <section className="page-block">
      <h2>Oyunların sıralaması</h2>
      <ul className="ranks-games">{ids.map(id => <li key={id}><a href={'#/siralama/' + id}>
        <span className="box"><Miniature game={id}/></span><b>{info(id).name}</b></a></li>)}</ul>
    </section>
  </main>
}

function GameBoard({ game }: { game: string }) {
  const [period, setPeriod] = useState<Period>('all')
  const [following, setFollowing] = useState(false)
  const id = gameOf(game)
  const duel = isOnline(game)
  const list = useList<Row, Ranking>([game, period, following].join(), name, async offset => {
    const answer = await db(supabase => supabase.rpc('game_ranking', { p_game: game, p_period: period, p_following: following, p_offset: offset }))
    if (reason(answer.error) !== 'missing' || duel) return answer
    const old = await db(supabase => supabase.rpc(following ? 'leaderboard_following' : 'leaderboard', { p_game: game, p_period: period }))
    return old.error ? old : { data: fromOld(old.data as Parameters<typeof fromOld>[0]), error: null }
  })
  if (!isGame(id)) return null
  return <main className="playbill ranks" style={{ '--stage': theme(id)['--field' as never] } as React.CSSProperties}>
    <header>
      <nav className="ranks-back"><a href="#/siralama"><ArrowLeft size={18}/> Sıralama</a>
        <a className="btn btn-main" href={(duel ? '#/oda/' : '#/') + id}>Oyna</a></nav>
      <h1 className="title">{info(id).name}</h1>
    </header>
    {id === 'glitch-matrix' && <nav aria-label="Kip">{['classic', 'ordered'].map(mode => <button key={mode} className="btn" aria-pressed={game.endsWith(mode)}
      onClick={() => leave('#/siralama/glitch-matrix-' + mode)}>{mode === 'classic' ? 'Klasik' : 'Sıralı'}</button>)}</nav>}
    <nav aria-label="Dönem">
      {periods.map(([key, label]) => <button className="btn" key={key} aria-pressed={period === key} onClick={() => setPeriod(key)}>{label}</button>)}
      <button className="btn" aria-pressed={following} onClick={() => setFollowing(!following)}>Takip ettiklerim</button>
    </nav>
    <Standings key={[game, period, following].join()} list={list} unit={duel ? 'galibiyet' : unitOf(game)} back={id}
      empty={following ? 'Takip ettiklerinin bu tabloda sonucu yok.' : period === 'all' ? 'Henüz sonuç yok. İlk sen ol.' : 'Bu dönemde henüz sonuç yok. İlk sen ol.'}/>
  </main>
}

const problems: Record<Reason, string> = {
  missing: 'Bu sıralama henüz açılmadı. Biraz sonra yeniden bak.', denied: 'Bu sıralamayı görmek için yeniden giriş yap.', failed: 'Sıralama yüklenemedi. Bağlantını kontrol et.',
}

function Standings({ list, unit, empty, back }: { list: ReturnType<typeof useList<Row, Ranking>>, unit: string, empty: string, back?: string }) {
  const { rows, first, more, error, busy, next, again } = list
  const me = first?.me
  const mine = useRef<HTMLLIElement>(null)
  const [inView, setInView] = useState(false)
  const listed = !!me && !!rows?.some(row => row.is_me)
  useEffect(() => {
    const row = mine.current
    if (!listed || !row) return setInView(false)
    const watch = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting))
    watch.observe(row)
    return () => watch.disconnect()
  }, [listed])

  const value = (row: Row) => <span className="rank-value"><b>{row.value.toLocaleString('tr')}</b>{unit && <small> {unit}</small>}</span>
  if (error && !rows) return <div className="ranks-problem" role="alert"><p>{problems[error]}</p>
    {error !== 'missing' && <button className="btn" onClick={() => again()}>Tekrar dene</button>}</div>
  if (rows && !rows.length) return <p className="ranks-empty">{empty}</p>
  const place = (row: Row | undefined, step: number) => <li key={step} data-step={step} ref={row?.is_me ? mine : undefined} data-me={row?.is_me}>
    {row ? <a href={'#/profil/' + row.username}>
      <span className="podium-face"><Avatar value={row.avatar} size={34}/></span>
      <span className="podium-name"><b data-long={row.username.length > 9}>{row.username}</b><Badges list={row.badges}/></span>
    </a> : <span className="podium-name">{rows ? 'Boş' : ''}</span>}
    <span className="podium-step"><strong>{row?.place ?? step}</strong>{row && value(row)}</span>
  </li>
  return <>
    <ol className="podium" data-loading={!rows} aria-label="İlk üç">
      {back && isGame(back) && <li className="podium-scene" aria-hidden="true"><Miniature game={back}/></li>}
      {[1, 2, 3].map(step => place(rows?.[step - 1], step))}
    </ol>
    {!rows ? <p role="status" className="ranks-empty">Yükleniyor…</p> : <>
      {rows.length > 3 && <ol className="rank-list" start={4}>{rows.slice(3).map(row => <li key={row.username} ref={row.is_me ? mine : undefined} data-me={row.is_me}>
        <span className="rank-place">{row.place}</span>
        <a href={'#/profil/' + row.username}><Avatar value={row.avatar} size={20}/> <b>{row.username}</b><Badges list={row.badges}/></a>
        {value(row)}
      </li>)}</ol>}
      {error && <p role="alert">Devamı yüklenemedi. Tekrar dene.</p>}
      {more && <button className="btn ranks-more" disabled={busy} onClick={next}>{busy ? 'Yükleniyor…' : 'Devamını göster'}</button>}
      {!me && <p className="ranks-out">Sen bu tabloda henüz yoksun.</p>}
      {me && <div className="rank-mine" data-away={!inView}>
        <span className="rank-place">{me.place}</span><b>Sen</b>
        {listed && <button aria-label="Listedeki yerime git" onClick={() => mine.current?.scrollIntoView({ block: 'center' })}><ArrowUp size={18}/></button>}
        {value(me)}
      </div>}
    </>}
  </>
}
