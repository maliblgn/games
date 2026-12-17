import { useEffect, useRef, useState } from 'react'
import { ArrowRight, CircleDot, Crosshair, Disc3, Flame, Gamepad2, Ghost, Keyboard, LayoutGrid, Magnet, MousePointer2, Orbit, Settings, Shield, Swords, Trophy, Users, Zap } from 'lucide-react'
import { Scenery } from '../games/gravity-type/Scenery'
import { readRecord, resetRecords } from '../shared/records'
import { updateSettings, useSettings } from '../shared/settings'
import { AccountMenu } from '../online/AccountMenu'
import { isOnline } from '../online/rooms'
import './hub.css'

function Preview({ game }: { game: string }) {
  return <div className={'preview preview-' + game} aria-hidden="true">
    {game === 'gravity-type' ? <>
      <Scenery/>
      <span>uzay</span><span><b>ne</b>on</span><span>ritim</span>
    </> : game === 'glitch-matrix' ? <div className="mini">
      {Array.from({length: 16}, (_, i) => <i key={i}/>)}
    </div> : game === 'orbit-pulse' ? <div className="orbit"><i/><i/></div>
      : game === 'atilim' ? <div className="dash"><i/><b/><b/><b/></div>
      : <div className={'art art-' + game}><i/><b/><b/><b/></div>}
  </div>
}

type Tab = 'solo' | 'versus'

function savedTab(): Tab {
  try { return sessionStorage.getItem('salon:tab') === 'versus' ? 'versus' : 'solo' }
  catch { return 'solo' }
}

export function Hub() {
  const [tab, setTab] = useState<Tab>(savedTab)
  function choose(next: Tab) {
    setTab(next)
    try { sessionStorage.setItem('salon:tab', next) }
    catch { /* The tab just resets on return. */ }
  }
  const settings = useSettings()
  const dialog = useRef<HTMLDialogElement>(null)
  const [notice, setNotice] = useState('')
  const cards = useRef<HTMLDivElement>(null)
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (document.querySelector('dialog[open]') || (event.key === 'Enter' && event.target instanceof HTMLButtonElement)) return
      if (event.altKey || event.metaKey || event.ctrlKey || event.repeat) return
      const links = cards.current!.querySelectorAll('a')
      const index = Math.max(0, [...links].indexOf(document.activeElement as HTMLAnchorElement))
      const number = Number(event.key)
      if (number >= 1 && number <= links.length) links[number - 1].click()
      else if (event.key.startsWith('Arrow')) {
        event.preventDefault()
        const columns = getComputedStyle(cards.current!).gridTemplateColumns.split(' ').length
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[event.key] ?? 0
        const focused = [...links].includes(document.activeElement as HTMLAnchorElement)
        links[focused ? (index + step + links.length) % links.length : 0].focus()
      } else if (event.key === 'Enter') {
        event.preventDefault()
        links[index].click()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  const games = [
    { name: 'Gravity Type', path: 'gravity-type', input: 'Klavye', Icon: Keyboard,
      description: 'Kelimeleri yere düşmeden yaz.', record: readRecord('gravity-type:record') + ' puan' },
    { name: 'Glitch Matrix', path: 'glitch-matrix', input: 'Fare / Dokunma', Icon: MousePointer2,
      description: 'Yanıp sönen deseni hafızandan geri yükle.',
      record: 'Klasik ' + (readRecord('glitch-matrix:classic') || '—') + ' · Sıralı ' + (readRecord('glitch-matrix:ordered') || '—') },
    { name: 'Orbit Pulse', path: 'orbit-pulse', input: 'Tek tuş', Icon: CircleDot,
      description: 'Doğru anda fırla, yörüngeden yörüngeye atla.', record: readRecord('orbit-pulse:record') + ' puan' },
    { name: 'Atılım', path: 'atilim', input: 'Fare / Boşluk', Icon: Zap,
      description: 'Tek silahın hızın: düşmanların içinden geç.', record: readRecord('atilim:record') + ' puan' },
    { name: 'Yankı', path: 'yanki', input: 'Fare / Klavye', Icon: Ghost,
      description: 'Kendi geçmişinden kaç: her turun sana geri döner.', record: readRecord('yanki:record') + ' puan' },
    { name: 'Balyoz', path: 'balyoz', input: 'Fare / Klavye', Icon: Orbit,
      description: 'Zincirli topu savur, hızıyla ez.', record: readRecord('balyoz:record') + ' puan' },
    { name: 'Ayna', path: 'ayna', input: 'Fare + Tık', Icon: Shield,
      description: 'Mermiyi tam anında sektir, sahibine yolla.', record: readRecord('ayna:record') + ' puan' },
    { name: 'Kutup', path: 'kutup', input: 'Tek tuş', Icon: Magnet,
      description: 'Kutbunu değiştir, dikenlerin arasından süzül.', record: readRecord('kutup:record') + ' puan' },
  ]

  const duels = [
    { name: 'Şivlilik Gökyüzü', path: 'sivlilik', input: 'Basılı tut', Icon: Flame,
      description: 'Rüzgârı hesapla, ikramını kemerin ötesine ulaştır.', record: '' },
    { name: 'Tug-of-Type', path: 'tug-of-type', input: 'Klavye', Icon: Keyboard,
      description: 'Kelime yaz, plazma küresini rakibe it.', record: '' },
    { name: 'Neon Sumo', path: 'neon-sumo', input: 'Tek tuş', Icon: Disc3,
      description: 'Atıl, çarp, rakibi arenadan dışarı it.', record: '' },
    { name: 'Lazer Hokeyi', path: 'lazer-hokeyi', input: 'Tuşlar / Dokunma', Icon: Swords,
      description: 'Falsolu vuruşlarla yedi gole ulaş.', record: '' },
    { name: 'Quick-Draw', path: 'quick-draw', input: 'Tek tuş', Icon: Crosshair,
      description: 'Sahte uyarıya kanma, ilk sen ateş et.', record: '' },
    { name: 'Duvar Düellosu', path: 'duvar-duellosu', input: 'Fare / Dokunma', Icon: LayoutGrid,
      description: 'Duvar ör, yolu uzat, karşıya ilk sen geç.', record: '' },
  ]
  const shown = tab === 'solo' ? games : duels

  return <main className="salon" data-reduced={settings.reducedMotion}>
    <header><Gamepad2 size={34}/><h1>Neon <em>Salon</em></h1>
      <button className="salon-settings" aria-label="Ayarlar" title="Ayarlar"
        onClick={() => dialog.current?.showModal()}><Settings size={22}/></button>
    </header>
    <div className="account-bar">
      <AccountMenu/>
      <a className="board-link" href="#/skorlar"><Trophy size={18}/> Skor tabloları</a>
    </div>
    <dialog ref={dialog} className="salon-options" aria-labelledby="options-title" onClose={() => setNotice('')}>
      <h2 id="options-title">Ayarlar</h2>
      <label>Ses<input type="checkbox" checked={settings.sound}
        onChange={e => updateSettings({ sound: e.target.checked })}/></label>
      <label>Titreşim<input type="checkbox" checked={settings.vibration}
        onChange={e => updateSettings({ vibration: e.target.checked })}/></label>
      <label>Hareketi azalt<input type="checkbox" checked={settings.reducedMotion}
        onChange={e => updateSettings({ reducedMotion: e.target.checked })}/></label>
      <button onClick={() => {
        if (!window.confirm('Tüm oyunların rekorları silinsin mi? Bu işlem geri alınamaz.')) return
        setNotice(resetRecords() ? 'Rekorlar sıfırlandı.' : 'Kalıcı kayıtlar silinemedi.')
      }}>Rekorları sıfırla</button>
      <p role="status">{notice}</p>
      <button onClick={() => dialog.current?.close()}>Kapat</button>
    </dialog>
    <nav className="salon-tabs">
      <button aria-pressed={tab === 'solo'} onClick={() => choose('solo')}><Gamepad2 size={17}/> Tek kişilik</button>
      <button aria-pressed={tab === 'versus'} onClick={() => choose('versus')}><Users size={17}/> İki kişilik</button>
    </nav>
    <div ref={cards} className={'games games-' + tab}>
      {shown.map(({name, path, input, Icon, description, record}, i) =>
        <a href={(isOnline(path) ? '#/oda/' : '#/') + path} key={path}>
          <Preview game={path}/>
          <kbd>{i + 1}</kbd>
          <div className="info">
            <small><Icon size={17}/>{input}</small>
            <h2>{name}<ArrowRight/></h2>
            <p>{description}</p>
            <footer>{tab === 'solo' ? <><Trophy size={16}/> Rekor <b>{record}</b></>
              : <><Users size={16}/> {isOnline(path) ? 'Oda kur · 2 cihaz' : '1-2 kişi · aynı cihaz'}</>}</footer>
          </div>
        </a>)}
    </div>
    <aside><kbd>1</kbd>–<kbd>{shown.length}</kbd> Hızlı seçim <kbd>←</kbd><kbd>→</kbd> Seç <kbd>Enter</kbd> Oyna</aside>
  </main>
}
