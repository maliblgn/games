import { useEffect, useState } from 'react'
import { ArrowLeft, Check, Share2 } from 'lucide-react'
import { info, theme, type GameId } from '../games/catalog'
import { useAccount } from '../online/AuthGate'
import { db } from '../online/client'
import { leave } from '../shared/back'
import { copyText, isTouch } from '../shared/device'
import { type Row, Rows } from '../online/Leaderboard'
import { Miniature } from '../stage/Miniature'
import { programme, shareText, today } from './program'
import { localDaily } from './salon'
import './salon.css'

export default function Program() {
  const day = today(), games = programme(day)
  const { status } = useAccount()
  const [scores, setScores] = useState(localDaily)
  const [board, setBoard] = useState<GameId>(games[0].game)
  const [rows, setRows] = useState<Row[] | null>(null)
  const [notice, setNotice] = useState('')
  const done = games.filter(g => (scores[g.game] ?? 0) >= g.goal).length

  useEffect(() => {
    if (status !== 'member') return
    db(supabase => supabase.rpc('daily_mine')).then(({ data }) => {
      if (data) setScores(now => {
        const next = { ...now }
        for (const row of data as { game: GameId, score: number }[]) next[row.game] = Math.max(next[row.game] ?? 0, row.score)
        return next
      })
    })
  }, [status])
  useEffect(() => {
    if (status !== 'member') return
    let current = true
    setRows(null)
    db(supabase => supabase.rpc('daily_board', { p_game: board })).then(({ data }) => { if (current) setRows((data ?? []) as Row[]) })
    return () => { current = false }
  }, [board, status])
  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') leave('#/') }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [])

  async function share() {
    const text = shareText(day, scores, id => info(id).name)
    try {
      if (navigator.share && isTouch()) await navigator.share({ text })
      else setNotice(await copyText(text) ? 'Sonuç kopyalandı.' : 'Kopyalanamadı.')
    } catch (error) { if ((error as Error).name !== 'AbortError') setNotice('Paylaşılamadı.') }
  }

  return <main className="playbill">
    <header>
      <a href="#/"><ArrowLeft size={18}/> Ana ekran</a>
      <h1 className="title">Günün Programı</h1>
      <p><b>{new Date(day).toLocaleDateString('tr', { day: 'numeric', month: 'long', weekday: 'long' })}.</b> Bugün herkes aynı üç oyunu, aynı dizilişle oynuyor. {done === 3 ? 'Üçünü de tamamladın.' : `${done} / 3 hedef tamam.`}</p>
    </header>
    <ol className="programme">
      {games.map(({ game, goal }, i) => {
        const score = scores[game] ?? 0
        return <li key={game} style={theme(game)}>
          <a href={'#/gunun/' + game}>
            <span className="box"><Miniature game={game}/></span>
            <span className="programme-text">
              <small>{i + 1}. oyun</small>
              <b className="title">{info(game).name}</b>
              <span>Hedef {goal.toLocaleString('tr')} puan</span>
              <i style={{ '--part': Math.min(1, score / goal) } as React.CSSProperties}/>
              <span>{score >= goal ? <><Check size={18}/> {score.toLocaleString('tr')}</> : score ? 'En iyin ' + score.toLocaleString('tr') : 'Henüz oynamadın'}</span>
            </span>
          </a>
        </li>
      })}
    </ol>
    <div className="playbill-actions">
      <button className="btn btn-main" disabled={!Object.keys(scores).length} onClick={share}><Share2 size={18}/> Sonucu paylaş</button>
      <p role="status">{notice}</p>
    </div>
    <section className="page-block">
      <h2>Bugünün tablosu</h2>
      {status === 'member' ? <>
        <nav>{games.map(({ game }) => <button key={game} className="btn" aria-pressed={game === board} onClick={() => setBoard(game)}>{info(game).name}</button>)}</nav>
        {rows ? <Rows rows={rows} unit="Puan" empty="Bugün henüz kimse oynamadı."/> : <p role="status">Yükleniyor…</p>}
      </> : <p role="status">{status === 'failed' ? 'Tablo için bağlantı gerekiyor.' : 'Yükleniyor…'}</p>}
    </section>
  </main>
}
