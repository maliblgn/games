import { type FormEvent, useEffect, useState } from 'react'
import { Strip } from '../hub/Notices'
import { reason, type Reason } from '../online/client'
import { act, rpc } from './api'
import { Confirm } from './Ask'
import { Problem } from './Problem'
import { clock, longDay } from './words'

const spans = [[1, '1 gün'], [3, '3 gün'], [7, '1 hafta'], [30, '1 ay']] as const
const limit = 200

export function Announce() {
  const [now, setNow] = useState<{ text: string } | null | undefined>()
  const [error, setError] = useState<Reason | null>(null)
  const [text, setText] = useState('')
  const [days, setDays] = useState(3)
  const [busy, setBusy] = useState(false)
  const [state, setState] = useState<{ text: string, bad?: boolean }>({ text: '' })
  const [removing, setRemoving] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let current = true
    void rpc('announcement').then(({ data, error }) => {
      if (!current) return
      setError(reason(error))
      if (!error) setNow((data as { text: string } | null)?.text ? data as { text: string } : null)
    })
    return () => { current = false }
  }, [attempt])
  if (error) return <><h2>Duyuru</h2><Problem why={error} onRetry={() => setAttempt(n => n + 1)}/></>

  const until = new Date(Date.now() + days * 864e5)
  const clean = text.trim()
  async function publish(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    const failed = await act('admin_announce', { p_text: clean, p_until: until.toISOString() })
    setBusy(false)
    setState(failed ? { text: failed, bad: true } : { text: 'Duyuru yayında.' })
    if (failed) return
    setNow({ text: clean })
    setText('')
  }
  return <>
    <h2>Duyuru</h2>
    <div className="admin-pair">
      <form className="announce" onSubmit={publish}>
        <label htmlFor="announce-text">Oyunculara ne söylemek istiyorsun?</label>
        <textarea id="announce-text" rows={4} maxLength={limit} value={text} aria-describedby="announce-left" onChange={e => { setText(e.target.value); setState({ text: '' }) }}/>
        <small id="announce-left">{limit - text.length} karakter kaldı</small>
        <div role="group" aria-label="Ne kadar dursun?"><span>Ne kadar dursun?</span>{spans.map(([value, label]) => <button key={value} type="button" className="btn" aria-pressed={days === value} onClick={() => setDays(value)}>{label}</button>)}</div>
        <p>{longDay(until.toISOString())} günü saat {clock(until.toISOString())} sonrasında kendiliğinden kalkar.{now && ' Yayındaki duyurunun yerine geçer.'}</p>
        <button className="btn btn-main" disabled={busy || !clean}>{busy ? 'Bekle…' : 'Yayınla'}</button>
        <p role={state.bad ? 'alert' : 'status'} className={state.bad ? 'admin-bad' : ''}>{state.text}</p>
      </form>
      <section>
        <h3>{clean ? 'Böyle görünecek' : 'Yayındaki duyuru'}</h3>
        {clean || now ? <div className="announce-view"><Strip><p>{clean || now!.text}</p></Strip></div> : <p>{now === undefined ? 'Yükleniyor…' : 'Şu an yayında duyuru yok.'}</p>}
        {!clean && now && <button className="btn danger" onClick={() => setRemoving(true)}>Duyuruyu kaldır</button>}
      </section>
    </div>
    {removing && <Confirm title="Duyuru kaldırılsın mı?" yes="Duyuruyu kaldır" onClose={() => setRemoving(false)} run={async () => {
      const failed = await act('admin_announce', { p_text: '', p_until: new Date().toISOString() })
      if (!failed) { setNow(null); setState({ text: 'Duyuru kaldırıldı.' }) }
      return failed
    }}><p>Ana ekranda artık kimse görmez.</p></Confirm>}
  </>
}
