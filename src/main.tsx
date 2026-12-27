import { flushSync } from 'react-dom'
import { Component, type ComponentType, lazy, type ReactNode, Suspense, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { info, isGame, theme, type GameId } from './games/catalog'
import { Hub } from './hub/Hub'
import { AuthGate, Members, useAccount } from './online/AuthGate'
import { isOnline } from './online/rooms'
import { GainNote } from './salon/GainNote'
import { listenRuns, openDaily, setOwner } from './salon/salon'
import { loadScene } from './stage/scenes'
import { getSettings } from './shared/settings'
import { brand } from './shared/Brand'
import './style.css'

type Screen = ComponentType<{ onExit: () => void }>
const loaders: Record<GameId, () => Promise<{ default: Screen }>> = {
  'gravity-type': () => import('./games/gravity-type/GravityType'),
  'glitch-matrix': () => import('./games/glitch-matrix/GlitchMatrix'),
  'orbit-pulse': () => import('./games/orbit-pulse'),
  'atilim': () => import('./games/atilim'),
  'yanki': () => import('./games/yanki'),
  'balyoz': () => import('./games/balyoz'),
  'ayna': () => import('./games/ayna'),
  'kutup': () => import('./games/kutup'),
  'tug-of-type': () => import('./games/tug-of-type'),
  'neon-sumo': () => import('./games/neon-sumo'),
  'lazer-hokeyi': () => import('./games/lazer-hokeyi'),
  'quick-draw': () => import('./games/quick-draw'),
  'duvar-duellosu': () => import('./games/duvar-duellosu'),
  'kule': () => import('./games/kule'),
  'topak': () => import('./games/topak'),
  'seksek': () => import('./games/seksek'),
  'tugla': () => import('./games/tugla'),
  'kivrim': () => import('./games/kivrim'),
  'yerlestir': () => import('./games/yerlestir'),
  'katla': () => import('./games/katla'),
  'mayin': () => import('./games/mayin'),
  'sise': () => import('./games/sise'),
  'bes-harf': () => import('./games/bes-harf'),
  'dort-tas': () => import('./games/dort-tas'),
  'kutu-kapmaca': () => import('./games/kutu-kapmaca'),
  'cevir': () => import('./games/cevir'),
}
// A game's screen and its set are asked for together, so the stage is there on the first paint.
const screens = Object.fromEntries(Object.entries(loaders).map(([id, load]) => [id,
  lazy(() => Promise.all([load(), loadScene(id as GameId).catch(() => {})]).then(([module]) => module))])) as Record<string, Screen>
const Lobby = lazy(() => import('./online/Lobby'))
const Leaderboard = lazy(() => import('./online/Leaderboard'))
const Program = lazy(() => import('./salon/ProgramPage'))
const ProfilePage = lazy(() => import('./salon/ProfilePage'))
const NotesPage = lazy(() => import('./salon/NotesPage'))
const exit = () => { location.hash = location.hash.startsWith('#/gunun/') ? '/program' : '/' }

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
  useEffect(() => { location.replace('#/') }, [])
  return null
}

function App() {
  const [route, setRoute] = useState(location.hash)
  useEffect(() => {
    // The stage is one element on both sides of a move, so the browser carries the set across.
    const navigate = () => {
      const still = getSettings().reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches
      if (still || !document.startViewTransition) return setRoute(location.hash)
      document.startViewTransition(() => flushSync(() => setRoute(location.hash))).ready.catch(() => {})
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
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
if (!location.hash) history.replaceState(null, '', '#/')
createRoot(document.getElementById('root')!).render(<Boundary><AuthGate><App/><GainNote/></AuthGate></Boundary>)
