import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { ids, info } from '../games/catalog'
import { Avatar } from './Avatar'
import { supabase } from './client'

const games = ids.filter(id => info(id).players === 1).flatMap(id => id === 'glitch-matrix'
  ? [['glitch-matrix-classic', 'Glitch Matrix (klasik)'], ['glitch-matrix-ordered', 'Glitch Matrix (sıralı)']]
  : [[id, info(id).name]])
const periods = [['day', 'Bugün'], ['week', 'Bu hafta'], ['all', 'Tüm zamanlar']]

type Row = { place: number, username: string, avatar: string, score: number, is_me: boolean }

export default function Leaderboard() {
  const [game, setGame] = useState(games[0][0])
  const [period, setPeriod] = useState('all')
  const [rows, setRows] = useState<Row[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let current = true
    setRows(null)
    setFailed(false)
    supabase.rpc('leaderboard', { p_game: game, p_period: period }).then(({ data, error }) => {
      if (!current) return
      if (error) setFailed(true)
      else setRows(data as Row[])
    })
    return () => { current = false }
  }, [game, period])

  useEffect(() => {
    function escape(event: KeyboardEvent) { if (event.key === 'Escape') location.hash = '/' }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [])

  return <main className="page">
    <a href="#/"><ArrowLeft size={18}/> Ana ekran</a>
    <h1 className="title">Skor tabloları</h1>
    <select aria-label="Oyun" value={game} onChange={e => setGame(e.target.value)}>
      {games.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
    </select>
    <nav>
      {periods.map(([id, name]) => <button className="btn" key={id} aria-pressed={period === id} onClick={() => setPeriod(id)}>{name}</button>)}
    </nav>
    {failed ? <p role="alert">Tablo yüklenemedi.</p>
      : !rows ? <p role="status">Yükleniyor…</p>
      : !rows.length ? <p>Henüz skor yok. İlk sen ol.</p>
      : <table>
        <thead><tr><th>Sıra</th><th>Oyuncu</th><th>{game.startsWith('glitch-matrix') ? 'Seviye' : 'Puan'}</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.username} className={row.is_me ? 'me' : ''}>
          <td>{row.place}</td><td><Avatar value={row.avatar} size={18}/> {row.username}</td><td>{row.score}</td>
        </tr>)}</tbody>
      </table>}
  </main>
}
