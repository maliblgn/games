import { flushSync } from 'react-dom'
import { Component, type ComponentType, lazy, type ReactNode, Suspense, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { info, isGame, theme, type GameId } from './games/catalog'
import { Hub } from './hub/Hub'
import { AuthGate, Members, useAccount } from './online/AuthGate'
import { isOnline } from './online/rooms'
import { GainNote } from './salon/GainNote'
import { listenRuns, openDaily, setOwner } from './salon/salon'
import { watchAudio } from './shared/audio'
import { leave } from './shared/back'
import { watchInstall } from './shared/device'
import { getSettings } from './shared/settings'
import { watchKeyboard } from './shared/typing'
import { brand } from './shared/Brand'
import './style.css'

type Screen = ComponentType<{ onExit: () => void }>
const screens: Record<GameId, Screen> = {
  'gravity-type': lazy(() => import('./games/gravity-type/GravityType')),
  'glitch-matrix': lazy(() => import('./games/glitch-matrix/GlitchMatrix')),
  'orbit-pulse': lazy(() => import('./games/orbit-pulse')),
  'atilim': lazy(() => import('./games/atilim')),
  'yanki': lazy(() => import('./games/yanki')),
  'balyoz': lazy(() => import('./games/balyoz')),
  'ayna': lazy(() => import('./games/ayna')),
  'kutup': lazy(() => import('./games/kutup')),
  'tug-of-type': lazy(() => import('./games/tug-of-type')),
  'neon-sumo': lazy(() => import('./games/neon-sumo')),
  'lazer-hokeyi': lazy(() => import('./games/lazer-hokeyi')),
  'quick-draw': lazy(() => import('./games/quick-draw')),
  'duvar-duellosu': lazy(() => import('./games/duvar-duellosu')),
  'kule': lazy(() => import('./games/kule')),
  'topak': lazy(() => import('./games/topak')),
  'seksek': lazy(() => import('./games/seksek')),
  'tugla': lazy(() => import('./games/tugla')),
  'kivrim': lazy(() => import('./games/kivrim')),
  'yerlestir': lazy(() => import('./games/yerlestir')),
  'katla': lazy(() => import('./games/katla')),
  'mayin': lazy(() => import('./games/mayin')),
  'sise': lazy(() => import('./games/sise')),
  'bes-harf': lazy(() => import('./games/bes-harf')),
  'dort-tas': lazy(() => import('./games/dort-tas')),
  'kutu-kapmaca': lazy(() => import('./games/kutu-kapmaca')),
  'cevir': lazy(() => import('./games/cevir')),
}
const Lobby = lazy(() => import('./online/Lobby'))
const Leaderboard = lazy(() => import('./online/Leaderboard'))
const Program = lazy(() => import('./salon/ProgramPage'))
const ProfilePage = lazy(() => import('./salon/ProfilePage'))
const NotesPage = lazy(() => import('./salon/NotesPage'))
const exit = () => leave(location.hash.startsWith('#/gunun/') ? '#/program' : '#/')

// A tab left open across a release asks for files that no longer exist. Reload once for the new ones.
window.addEventListener('vite:preloadError', event => {
  const last = Number(sessionStorage.getItem('salon:reload'))
  if (Date.now() - last < 30000) return
  sessionStorage.setItem('salon:reload', String(Date.now()))
  event.preventDefault()
  location.reload()
})

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return <main className="notice" role="alert">
      <h1>Sayfa açılamadı</h1>
      <p>Bağlantını kontrol edip yeniden dene.</p>
      <button className="btn btn-main" onClick={() => location.reload()}>Yeniden yükle</button>
      <a className="btn" href="/">Ana ekran</a>
    </main>
  }
}

// Signed in: nothing left to do on the sign-in page.
function Home() {
  useEffect(() => leave('#/'), [])
  return null
}

function App() {
  const [route, setRoute] = useState(location.hash)
  useEffect(() => {
    // The stage is one element on both sides of a move, so the browser carries the set across.
    let swiped = false
    const watch = (event: PopStateEvent) => { swiped = event.hasUAVisualTransition }
    const navigate = () => {
      const still = getSettings().reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches
      // A swipe back has already slid the page away; a second move would look like a stutter.
      if (still || swiped || !document.startViewTransition) return setRoute(location.hash)
      document.startViewTransition(() => flushSync(() => setRoute(location.hash))).ready.catch(() => {})
    }
    window.addEventListener('popstate', watch)
    window.addEventListener('hashchange', navigate)
    return () => {
      window.removeEventListener('popstate', watch)
      window.removeEventListener('hashchange', navigate)
    }
  }, [])

  const [, game, code] = route.match(/^#\/oda\/([a-z-]+)(?:\/([A-Z0-9]{5}))?$/) ?? []
  const [, daily] = route.match(/^#\/gunun\/([a-z-]+)$/) ?? []
  const [, member] = route.match(/^#\/profil\/([a-z0-9_]+)$/) ?? []
  const { status, profile } = useAccount()
  setOwner(profile?.username ?? '')
  const signedIn = useRef(false)
  signedIn.current = status === 'member'
  useEffect(() => listenRuns(() => signedIn.current), [])
  const path = daily ?? route.slice(2)
  const id = game && isOnline(game) ? game : isGame(path) ? path : null
  // Set while rendering: the game reads its seed as soon as it starts.
  const onProgramme = openDaily(daily && isGame(daily) ? daily : null)
  const name = id ? info(id).name : member ?? { skorlar: 'Skor tabloları', program: 'Günün Programı', giris: 'Giriş', gorusler: 'Oyuncu görüşleri' }[path] ?? ''
  useEffect(() => { document.title = name ? name + ' · ' + brand : brand }, [name])

  const loading = <main className="notice" style={id ? { ...theme(id), background: 'var(--field)', color: 'var(--on)' } : undefined}>
    <p role="status">Yükleniyor…</p></main>
  if (game && isOnline(game)) return <Suspense fallback={loading}><Members><Lobby key={game} game={game} code={code}/></Members></Suspense>
  if (path === 'skorlar') return <Suspense fallback={loading}><Members><Leaderboard/></Members></Suspense>
  if (path === 'program' || (daily && !onProgramme)) return <Suspense fallback={loading}><Program key={profile?.username ?? ''}/></Suspense>
  if (member) return <Suspense fallback={loading}><Members><ProfilePage key={member} username={member}/></Members></Suspense>
  if (path === 'gorusler') return <Suspense fallback={loading}><Members><NotesPage/></Members></Suspense>
  if (path === 'giris') return <Members><Home/></Members>
  if (id) {
    const Game = screens[id]
    return <Suspense fallback={loading}><Game key={route} onExit={exit}/></Suspense>
  }
  return <Hub/>
}

// Offline play. Skipped in development, where a cached page would hide changes.
if (import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) })
watchAudio()
watchInstall()
watchKeyboard()
createRoot(document.getElementById('root')!).render(<Boundary><AuthGate><App/><GainNote/></AuthGate></Boundary>)
