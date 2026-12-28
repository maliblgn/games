import { useEffect, useRef } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useStaff } from '../online/staff'
import { Notes } from '../salon/NotesPage'
import { useEscape } from '../shared/back'
import { Activity } from './Activity'
import { Announce } from './Announce'
import { Log } from './Log'
import { Overview } from './Overview'
import { PlayerPage } from './PlayerPage'
import { Players } from './Players'
import { problems } from './api'
import '../salon/salon.css'
import './admin.css'

const tabs = [['', 'Özet'], ['akis', 'Akış'], ['oyuncular', 'Oyuncular'], ['gorusler', 'Görüşler'], ['duyuru', 'Duyuru'], ['islemler', 'İşlemler']] as const

export default function AdminPage({ path: [tab = '', name] }: { path: string[] }) {
  useEscape('#/')
  const staff = useStaff()
  const bar = useRef<HTMLElement>(null)
  // On a phone the row of sections is wider than the screen.
  useEffect(() => {
    const here = bar.current?.querySelector<HTMLElement>('[aria-current]')
    if (here) bar.current!.scrollLeft = here.offsetLeft - (bar.current!.clientWidth - here.offsetWidth) / 2
  }, [tab, staff])
  if (staff === undefined) return <main className="notice"><p role="status">Yükleniyor…</p></main>
  if (!staff) return <main className="notice">
    <p role="alert">{staff === null ? 'Sunucuya ulaşılamadı.' : problems.denied}</p>
    {staff === null && <button className="btn btn-main" onClick={() => location.reload()}>Tekrar dene</button>}
    <a className="btn" href="#/">Ana ekran</a>
  </main>

  const player = tab === 'oyuncu' && name
  const at = tab === 'oyuncu' ? 'oyuncular' : tab
  return <div className="admin">
    <header>
      <div><a href="#/"><ArrowLeft size={18}/> Ana ekran</a><h1>Yönetim</h1></div>
      <nav ref={bar} aria-label="Bölümler">{tabs.map(([id, label]) => <a key={id} href={'#/yonetim' + (id && '/' + id)} aria-current={id === at ? 'page' : undefined}>{label}</a>)}</nav>
    </header>
    <main>
      {player ? <PlayerPage key={name} username={name}/>
        : tab === '' ? <Overview/>
        : tab === 'akis' ? <><h2>Akış</h2><Activity/></>
        : at === 'oyuncular' ? <Players/>
        : tab === 'gorusler' ? <><h2>Oyuncu görüşleri</h2><Notes/></>
        : tab === 'duyuru' ? <Announce/>
        : tab === 'islemler' ? <Log/>
        : <p>Böyle bir bölüm yok. <a href="#/yonetim">Özete dön</a></p>}
    </main>
  </div>
}
