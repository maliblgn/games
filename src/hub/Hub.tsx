import { type MouseEvent, type PointerEvent, useEffect, useMemo, useRef, useState } from 'react'
import { CalendarDays, LayoutGrid, Play, Settings, Trophy, X } from 'lucide-react'
import { genres, ids, info, lastPlayed, theme, type GameId, type Genre } from '../games/catalog'
import { Miniature } from '../stage/Miniature'
import { loadScene } from '../stage/scenes'
import { Stage } from '../stage/Stage'
import { openDialog, useBack } from '../shared/back'
import { canVibrate } from '../shared/device'
import { readRecord, resetRecords, type RecordKey } from '../shared/records'
import { updateSettings, useSettings } from '../shared/settings'
import { Brand } from '../shared/Brand'
import { AccountMenu } from '../online/AccountMenu'
import { useAccount } from '../online/AuthGate'
import { isOnline } from '../online/rooms'
import { Notices } from './Notices'
import './hub.css'

type Filter = 'hepsi' | Genre | 'iki'
const filters: [Filter, string][] = [['hepsi', 'Hepsi'], ...Object.entries(genres) as [Genre, string][], ['iki', 'İki kişilik']]
const fits = (id: GameId, filter: Filter) => filter === 'hepsi' || (filter === 'iki' ? info(id).players === 2 : info(id).players === 1 && info(id).genre === filter)
const link = (id: GameId) => (isOnline(id) ? '#/oda/' : '#/') + id

function saved<T extends string>(key: string, valid: (value: string) => boolean, other: T): T {
  try {
    const value = sessionStorage.getItem(key)
    return value && valid(value) ? value as T : other
  } catch { return other }
}
function keep(key: string, value: string) {
  try { sessionStorage.setItem(key, value) }
  catch { /* The hub just opens at its default next time. */ }
}

function record(id: GameId) {
  if (info(id).players === 2) return 'İki kişilik'
  const score = id === 'glitch-matrix' ? Math.max(readRecord('glitch-matrix:classic'), readRecord('glitch-matrix:ordered'))
    : readRecord((id + ':record') as RecordKey)
  return score ? 'Rekor ' + score.toLocaleString('tr') : genres[info(id).genre]
}

export function Hub() {
  const settings = useSettings()
  const { username } = useAccount()
  const [filter, setFilter] = useState<Filter>(() => saved('salon:filter', v => filters.some(([id]) => id === v), 'hepsi'))
  const shown = useMemo(() => ids.filter(id => fits(id, filter)), [filter])
  const [picked, setPicked] = useState<GameId>(() => saved('salon:picked', v => ids.includes(v as GameId), lastPlayed(1) ?? 'kule'))
  const game = shown.includes(picked) ? picked : shown[0]
  const [wide, setWide] = useState(false)
  useBack(() => setWide(false), wide, wide)
  const rail = useRef<HTMLDivElement>(null)
  const hover = useRef(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const [notice, setNotice] = useState('')
  const { name, line, modes } = info(game)

  // The stage asks for the picked set itself; its neighbours follow when there is time.
  useEffect(() => {
    const at = shown.indexOf(game)
    const load = () => [-1, 1].forEach(step => loadScene(shown[(at + step + shown.length) % shown.length]).catch(() => {}))
    if (!window.requestIdleCallback) {
      const timer = setTimeout(load, 300)
      return () => clearTimeout(timer)
    }
    const task = requestIdleCallback(load)
    return () => cancelIdleCallback(task)
  }, [game, shown])

  function pick(id: GameId) {
    setPicked(id)
    keep('salon:picked', id)
  }

  // The tabs run past the edge of a phone, so the chosen one is brought into sight.
  const tabs = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const row = tabs.current!, tab = row.querySelector<HTMLElement>('[aria-pressed=true]')
    if (tab) row.scrollLeft = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2
  }, [filter])

  // Bring the selected box into the rail without moving the page.
  useEffect(() => {
    const row = rail.current!, box = row.querySelector<HTMLElement>('[aria-current]')
    if (!box || wide) return
    if (row.matches(':hover') && matchMedia('(hover:hover)').matches) return
    row.scrollTo({ left: box.offsetLeft - (row.clientWidth - box.offsetWidth) / 2, behavior: settings.reducedMotion ? 'auto' : 'smooth' })
  }, [game, wide, settings.reducedMotion])

  useEffect(() => {
    const row = rail.current!
    function wheel(event: WheelEvent) {
      if (row.scrollWidth <= row.clientWidth || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
      event.preventDefault()
      row.scrollLeft += event.deltaY
    }
    row.addEventListener('wheel', wheel, { passive: false })
    return () => row.removeEventListener('wheel', wheel)
  }, [])

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (document.querySelector('dialog[open]') || event.altKey || event.metaKey || event.ctrlKey) return
      if (event.key === 'Escape') return setWide(false)
      const target = event.target as Element
      if (event.key === 'Enter' && !target.closest('a,button')) return void (location.hash = link(game).slice(1))
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[event.key]
      if (!step) return
      event.preventDefault()
      const across = event.key === 'ArrowLeft' || event.key === 'ArrowRight'
      const columns = wide && !across ? getComputedStyle(rail.current!).gridTemplateColumns.split(' ').length : 1
      const to = shown[(shown.indexOf(game) + step * columns + shown.length * columns) % shown.length]
      pick(to)
      rail.current!.querySelector<HTMLElement>(`[data-game="${to}"]`)?.focus({ preventScroll: !wide })
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [game, shown, wide])

  // A mouse previews on hover and opens on click. A finger has no hover, so the first tap previews.
  function enter(event: PointerEvent, id: GameId) {
    if (event.pointerType !== 'mouse') return
    clearTimeout(hover.current)
    hover.current = window.setTimeout(pick, 110, id)
  }
  function tap(event: MouseEvent, id: GameId) {
    if (id === game || matchMedia('(hover:hover)').matches || event.detail === 0) return
    event.preventDefault()
    pick(id)
  }

  return <main className="hub" style={theme(game)} data-wide={wide}>
    <Stage game={game} curtain/>
    <header>
      <Brand/>
      <nav aria-label="Hesap">
        <a className="btn hub-daily" href="#/program"><CalendarDays size={19}/> <span>Günün Programı</span></a>
        <AccountMenu/>
        <a className="btn" href="#/siralama" aria-label="Sıralama"><Trophy size={19}/> <span>Sıralama</span></a>
        <button className="btn" aria-label="Ayarlar" title="Ayarlar" onClick={() => openDialog(dialog.current)}><Settings size={20}/></button>
      </nav>
    </header>
    <Notices key={username}/>
    <section className="bill" data-curtain aria-live="polite" key={game}>
      <h2 className="title">{name}</h2>
      <p>{line}</p>
      <a className="btn btn-main" href={link(game)}><Play size={20} fill="currentColor"/> Oyna</a>
      <small>{modes ?? record(game)}</small>
    </section>
    <div className="boxes">
      <div className="hub-tabs" ref={tabs} role="group" aria-label="Tür">
        {filters.map(([id, label]) => <button key={id} aria-pressed={id === filter} onClick={() => {
          setFilter(id)
          keep('salon:filter', id)
        }}>{label}</button>)}
        <button className="hub-all" aria-expanded={wide} aria-label={wide ? 'Kapat' : 'Tümünü gör'} onClick={() => setWide(!wide)}>
          {wide ? <X size={18}/> : <LayoutGrid size={18}/>} <span>{wide ? 'Kapat' : 'Tümünü gör'}</span></button>
      </div>
      <div className="rail" ref={rail} onPointerLeave={() => clearTimeout(hover.current)}>
        {shown.map(id => <a key={id} href={link(id)} data-game={id} aria-current={id === game || undefined}
          onPointerEnter={event => enter(event, id)} onFocus={event => event.currentTarget.matches(':focus-visible') && pick(id)}
          onClick={event => tap(event, id)}>
          <span className="box"><Miniature game={id}/></span>
          <b>{info(id).name}</b><small>{record(id)}</small>
        </a>)}
      </div>
    </div>
    <dialog ref={dialog} className="sheet-dialog" aria-labelledby="options-title" onClose={() => setNotice('')}>
      <h2 id="options-title">Ayarlar</h2>
      {([['sound', 'Ses'], ['music', 'Müzik'], ['vibration', 'Titreşim'], ['reducedMotion', 'Hareketi azalt']] as const).filter(([name]) => name !== 'vibration' || canVibrate()).map(([name, label]) =>
        <label key={name}>{label}<input type="checkbox" role="switch" checked={settings[name]}
          onChange={e => updateSettings({ [name]: e.target.checked })}/></label>)}
      <label>Görüntü<select value={settings.picture} onChange={e => updateSettings({ picture: e.target.value as typeof settings.picture })}>
        <option value="auto">Otomatik</option><option value="full">Tam</option><option value="light">Hafif</option></select></label>
      <button className="btn danger" onClick={() => {
        if (!window.confirm('Bu cihazdaki bütün rekorlar silinsin mi? Bu işlem geri alınamaz.')) return
        setNotice(resetRecords() ? 'Rekorlar sıfırlandı.' : 'Kalıcı kayıtlar silinemedi.')
      }}>Rekorları sıfırla</button>
      <p role="status">{notice}</p>
      <button className="btn btn-main" onClick={() => dialog.current?.close()}>Kapat</button>
    </dialog>
  </main>
}
