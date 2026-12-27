import { useState } from 'react'
import { isGame, type GameId } from '../games/catalog'
import { db } from '../online/client'
import { read, write } from './storage'

export const moods = [[1, 'Sıkıldım'], [2, 'Fena değil'], [3, 'Sardı']] as const
const key = 'salon:feedback'
const day = () => new Date().toDateString()

function playing(): GameId | null {
  const [, first, second] = location.hash.split('/')
  const id = first === 'gunun' || first === 'oda' ? second : first
  return id && isGame(id) ? id : null
}
function told(): Record<string, string> {
  try { return JSON.parse(read(key) ?? '{}') ?? {} }
  catch { return {} }
}

// One touch is a full answer; the line of text is optional. Each game asks once a day at most,
// so the question never stands between the player and the next run.
export function HowWasIt({ act = 1 }: { act?: number }) {
  const [game] = useState(playing)
  const [asked] = useState(() => !!game && told()[game] !== day())
  const [mood, setMood] = useState(0)
  const [note, setNote] = useState('')
  const [state, setState] = useState<'open' | 'busy' | 'sent' | 'failed'>('open')
  if (!game || !asked) return null

  async function send() {
    setState('busy')
    const { error } = await db(supabase => supabase.rpc('send_feedback', {
      p_game: game, p_mood: mood, p_note: note.trim(), p_act: act, p_touch: matchMedia('(pointer:coarse)').matches,
    }))
    if (error) return setState('failed')
    write(key, JSON.stringify({ ...told(), [game!]: day() }))
    setState('sent')
  }

  if (state === 'sent') return <p className="feedback" role="status">Notun ulaştı, teşekkürler.</p>
  return <div className="feedback">
    <div role="group" aria-label="Oyun nasıldı?">
      <span>Nasıldı?</span>
      {moods.map(([id, label]) => <button key={id} type="button" aria-pressed={mood === id} onClick={() => setMood(id)}>{label}</button>)}
    </div>
    {mood > 0 && <>
      {/* The games listen for keys on the window; what is typed here must stay here. */}
      <textarea value={note} maxLength={300} rows={2} aria-label="Eksik gördüğün bir şey var mı?" placeholder="Eksik gördüğün bir şey var mı? (isteğe bağlı)"
        onChange={e => setNote(e.target.value)} onKeyDown={e => { e.stopPropagation(); if (e.key === 'Escape') e.currentTarget.blur() }} onKeyUp={e => e.stopPropagation()}/>
      <div><small>Adın gönderilmez. Kişisel bilgi yazma.</small>
        <button type="button" className="btn" disabled={state === 'busy'} onClick={send}>{state === 'busy' ? 'Gidiyor…' : 'Gönder'}</button></div>
      {state === 'failed' && <p role="alert">Gönderilemedi. Tekrar dene.</p>}
    </>}
  </div>
}
