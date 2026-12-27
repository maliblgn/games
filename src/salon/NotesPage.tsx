import { useEffect, useState } from 'react'
import { ArrowLeft, Check, Copy, Undo2 } from 'lucide-react'
import { info, isGame } from '../games/catalog'
import { supabase } from '../online/client'
import { moods } from '../shared/HowWasIt'
import './salon.css'

type Note = { id: number, day: string, game: string, mood: number, note: string, act: number, touch: boolean, member: boolean, done: boolean }
const name = (game: string) => isGame(game) ? info(game).name : game
const date = (day: string) => new Date(day).toLocaleDateString('tr', { day: 'numeric', month: 'short' })

// The owner's desk: what players wrote, one game at a time, ticked off as it is dealt with.
export default function NotesPage() {
  const [done, setDone] = useState(false)
  const [notes, setNotes] = useState<Note[] | null>(null)
  const [problem, setProblem] = useState('')
  const [game, setGame] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let current = true
    setNotes(null)
    supabase.rpc('read_feedback', { p_done: done }).then(({ data, error }) => {
      if (!current) return
      if (error) setProblem(error.message.includes('not allowed') ? 'Bu sayfa yalnız site sahibine açık.' : 'Notlar yüklenemedi.')
      else setNotes(data as Note[])
    })
    return () => { current = false }
  }, [done])

  if (problem) return <main className="notice"><p role="alert">{problem}</p><a className="btn" href="#/">Ana ekran</a></main>

  async function mark(id: number) {
    const { error } = await supabase.rpc('mark_feedback', { p_id: id, p_done: !done })
    if (!error) setNotes(list => list?.filter(n => n.id !== id) ?? null)
  }
  const all = notes ?? []
  const games = [...new Set(all.map(n => n.game))].map(id => ({ id, count: all.filter(n => n.game === id).length })).sort((a, b) => b.count - a.count)
  const shown = all.filter(n => !game || n.game === game)
  const written = shown.filter(n => n.note)
  const copy = () => navigator.clipboard.writeText(written.map(n => `${name(n.game)} | ${moods[n.mood - 1][1]} | ${n.act}. perde | ${n.touch ? 'telefon' : 'bilgisayar'} | ${n.note}`).join('\n'))
    .then(() => setCopied(true), () => setCopied(false))

  return <main className="playbill">
    <header>
      <a href="#/"><ArrowLeft size={18}/> Ana ekran</a>
      <h1 className="title">Oyuncu görüşleri</h1>
    </header>
    <section className="page-block">
      <nav>
        <button className="btn" aria-pressed={!done} onClick={() => setDone(false)}>Bekleyen</button>
        <button className="btn" aria-pressed={done} onClick={() => setDone(true)}>Yapılan</button>
        <button className="btn" disabled={!written.length} onClick={copy}><Copy size={17}/> {copied ? 'Kopyalandı' : 'Yazılanları kopyala'}</button>
      </nav>
      {!notes ? <p role="status">Yükleniyor…</p> : !all.length ? <p>{done ? 'Henüz işaretlenen görüş yok.' : 'Bekleyen görüş yok.'}</p> : <>
        <div className="tally">
          <button aria-pressed={!game} onClick={() => setGame('')}><b>Hepsi</b> <span>{all.length}</span></button>
          {games.map(g => {
            const mine = all.filter(n => n.game === g.id)
            return <button key={g.id} aria-pressed={game === g.id} onClick={() => setGame(g.id)}><b>{name(g.id)}</b>
              <span>{moods.map(([id, label]) => `${label} ${mine.filter(n => n.mood === id).length}`).reverse().join(' · ')}</span></button>
          })}
        </div>
        <ul className="notes">{shown.map(n => <li key={n.id} data-mood={n.mood}>
          <p>{n.note || 'Yazı bırakmadı.'}</p>
          <small>{name(n.game)} · {moods[n.mood - 1][1]} · {n.act}. perde · {n.touch ? 'telefon' : 'bilgisayar'} · {n.member ? 'üye' : 'misafir'} · {date(n.day)}</small>
          <button className="btn" onClick={() => mark(n.id)}>{done ? <><Undo2 size={17}/> Geri al</> : <><Check size={17}/> Yapıldı</>}</button>
        </li>)}</ul>
      </>}
    </section>
  </main>
}
