import { useEffect, useRef, useState } from 'react'
import { Settings, Trophy } from 'lucide-react'
import { ids, info, lastPlayed, theme, type GameId } from '../games/catalog'
import { Poster } from '../games/Poster'
import { readRecord, resetRecords } from '../shared/records'
import { updateSettings, useSettings } from '../shared/settings'
import { AccountMenu } from '../online/AccountMenu'
import { isOnline } from '../online/rooms'
import './hub.css'

function savedTab(): 1 | 2 {
  try { return sessionStorage.getItem('salon:tab') === 'versus' ? 2 : 1 }
  catch { return 1 }
}

function record(id: GameId) {
  if (id === 'glitch-matrix') {
    const level = Math.max(readRecord('glitch-matrix:classic'), readRecord('glitch-matrix:ordered'))
    return level ? 'En iyi seviye ' + level : ''
  }
  const score = readRecord((id + ':record') as Parameters<typeof readRecord>[0])
  return score ? 'Rekor ' + score : ''
}

export function Hub() {
  const [players, setPlayers] = useState(savedTab)
  function choose(next: 1 | 2) {
    setPlayers(next)
    try { sessionStorage.setItem('salon:tab', next === 2 ? 'versus' : 'solo') }
    catch { /* The tab just resets on return. */ }
  }
  const settings = useSettings()
  const dialog = useRef<HTMLDialogElement>(null)
  const [notice, setNotice] = useState('')
  const wall = useRef<HTMLElement>(null)
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (document.querySelector('dialog[open]')) return
      if (event.altKey || event.metaKey || event.ctrlKey || event.repeat) return
      const links = [...wall.current!.querySelectorAll('a')]
      const number = Number(event.key)
      if (number >= 1 && number <= links.length) return links[number - 1].click()
      if (!event.key.startsWith('Arrow')) return
      event.preventDefault()
      const from = links.indexOf(document.activeElement as HTMLAnchorElement)
      if (from < 0) return links[0].focus()
      // Posters differ in size, so move to the nearest one in the pressed direction.
      const centre = (link: Element) => {
        const box = link.getBoundingClientRect()
        return [box.left + box.width / 2, box.top + box.height / 2]
      }
      const [x, y] = centre(links[from])
      const across = event.key === 'ArrowLeft' || event.key === 'ArrowRight'
      const sign = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1
      const next = links.map(link => {
        const [a, b] = centre(link)
        const ahead = sign * (across ? a - x : b - y), aside = Math.abs(across ? b - y : a - x)
        return { link, cost: ahead > 8 ? ahead + aside * 2 : Infinity }
      }).sort((a, b) => a.cost - b.cost)[0]
      if (next.cost < Infinity) next.link.focus()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  // The last game played takes the large poster.
  const last = lastPlayed(players)
  const all = ids.filter(id => info(id).players === players)
  const shown = last ? [last, ...all.filter(id => id !== last)] : all

  return <main className="hub" data-reduced={settings.reducedMotion}>
    <header>
      <h1 className="title">Neon Salon</h1>
      <nav aria-label="Hesap">
        <AccountMenu/>
        <a className="btn" href="#/skorlar"><Trophy size={19}/> <span>Skorlar</span></a>
        <button className="btn" aria-label="Ayarlar" title="Ayarlar" onClick={() => dialog.current?.showModal()}><Settings size={20}/></button>
      </nav>
    </header>
    <div className="hub-tabs" role="group" aria-label="Oyuncu sayısı">
      <button aria-pressed={players === 1} onClick={() => choose(1)}>Tek kişilik</button>
      <button aria-pressed={players === 2} onClick={() => choose(2)}>İki kişilik</button>
    </div>
    <section ref={wall} className="wall" aria-label="Oyunlar">
      {shown.map(id => {
        const { name, line, modes } = info(id)
        return <a key={id} href={(isOnline(id) ? '#/oda/' : '#/') + id} style={theme(id)}>
          <Poster game={id}/>
          <div>
            <h2 className="title">{name}</h2>
            <p>{line}</p>
            <small>{modes ?? record(id)}</small>
          </div>
        </a>
      })}
    </section>
    <dialog ref={dialog} className="sheet" aria-labelledby="options-title" onClose={() => setNotice('')}>
      <h2 id="options-title">Ayarlar</h2>
      {([['sound', 'Ses'], ['vibration', 'Titreşim'], ['reducedMotion', 'Hareketi azalt']] as const).map(([name, label]) =>
        <label key={name}>{label}<input type="checkbox" role="switch" checked={settings[name]}
          onChange={e => updateSettings({ [name]: e.target.checked })}/></label>)}
      <button className="btn danger" onClick={() => {
        if (!window.confirm('Bu cihazdaki bütün rekorlar silinsin mi? Bu işlem geri alınamaz.')) return
        setNotice(resetRecords() ? 'Rekorlar sıfırlandı.' : 'Kalıcı kayıtlar silinemedi.')
      }}>Rekorları sıfırla</button>
      <p role="status">{notice}</p>
      <button className="btn btn-main" onClick={() => dialog.current?.close()}>Kapat</button>
    </dialog>
  </main>
}
