import { flushSync } from 'react-dom'
import { Component, type ComponentType, lazy, type ReactNode, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { info, isGame, theme, type GameId } from './games/catalog'
import { Hub } from './hub/Hub'
import { AuthGate, Members, useAccount } from './online/AuthGate'
import { isOnline } from './online/rooms'
import { useSeen } from './online/seen'
import { GainNote } from './salon/GainNote'
import { listenRuns, openDaily, setOwner } from './salon/salon'
import { loadScene } from './stage/scenes'
import { tellSpeed } from './shared/perf'
import { getQuality } from './shared/quality'
import { watchAudio } from './shared/audio'
import { leave } from './shared/back'
import { watchInstall } from './shared/device'
import { getSettings } from './shared/settings'
import { watchKeyboard } from './shared/typing'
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
  'pastane': () => import('./games/pastane'),
  'gardirop': () => import('./games/gardirop'),
  'buket': () => import('./games/buket'),
  'es-kart': () => import('./games/es-kart'),
  'ayni-kafa': () => import('./games/ayni-kafa'),
}
// A game's screen and its set are asked for together, so the stage is there on the first paint.
const screens = Object.fromEntries(Object.entries(loaders).map(([id, load]) => [id,
  lazy(() => Promise.all([load(), loadScene(id as GameId).catch(() => {})]).then(([module]) => module))])) as Record<string, Screen>
const Lobby = lazy(() => import('./online/Lobby'))
const Ranking = lazy(() => import('./online/RankingPage'))
const Program = lazy(() => import('./salon/ProgramPage'))
const ProfilePage = lazy(() => import('./salon/ProfilePage'))
const Admin = lazy(() => import('./admin/AdminPage'))
const exit = () => leave(location.hash.startsWith('#/gunun/') ? '#/program' : '#/')

// A tab left open across a release asks for files that no longer exist. Reload once for the new ones.
window.addEventListener('vite:preloadError', event => {
  // Without a connection a new page would not help.
  if (!navigator.onLine) return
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

// An address with nothing of its own left to show.
function Move({ to }: { to: string }) {
  useEffect(() => leave(to), [to])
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
  const [, ranked] = route.match(/^#\/siralama(?:\/([a-z-]+))?$/) ?? []
  const ranking = /^#\/siralama(\/|$)/.test(route)
  const admin = /^#\/yonetim(\/|$)/.test(route)
  const { username } = useAccount()
  setOwner(username)
  useEffect(() => listenRuns(), [])
  const path = daily ?? route.slice(2)
  const id = game && isOnline(game) ? game : isGame(path) ? path : null
  // Set while rendering: the game reads its seed as soon as it starts.
  const onProgramme = openDaily(daily && isGame(daily) ? daily : null)
  const place = id ?? (path === '' ? 'ana' : null)
  useEffect(() => place ? tellSpeed(place, getQuality) : undefined, [place])
  useSeen(id ?? (ranking ? 'siralama' : admin ? 'yonetim' : member ? 'profil' : path === 'program' || daily ? 'program' : 'ana'))
  const name = id ? info(id).name : member ?? { siralama: 'Sıralama', yonetim: 'Yönetim', program: 'Günün Programı', giris: 'Giriş' }[path.split('/')[0]] ?? ''
  useEffect(() => { document.title = name ? name + ' · ' + brand : brand }, [name])

  const loading = <main className="notice" style={id ? { ...theme(id), background: 'var(--field)', color: 'var(--on)' } : undefined}>
    <p role="status">Yükleniyor…</p></main>
  if (game && isOnline(game)) return <Suspense fallback={loading}><Members><Lobby key={game} game={game} code={code}/></Members></Suspense>
  if (path === 'skorlar') return <Move to="#/siralama"/>
  if (ranking) return <Suspense fallback={loading}><Members><Ranking game={ranked}/></Members></Suspense>
  if (admin) return <Suspense fallback={loading}><Members><Admin path={path.split('/').slice(1)}/></Members></Suspense>
  if (path === 'program' || (daily && !onProgramme)) return <Suspense fallback={loading}><Program key={username}/></Suspense>
  if (member) return <Suspense fallback={loading}><Members><ProfilePage key={member} username={member}/></Members></Suspense>
  if (path === 'gorusler') return <Move to="#/yonetim/gorusler"/>
  if (path === 'giris') return <Move to="#/"/>
  if (id) {
    const Game = screens[id]
    return <Suspense fallback={loading}><Game key={route} onExit={exit}/></Suspense>
  }
  return <Hub/>
}

// Offline play. Skipped in development, where a cached page would hide changes.
// The download of every game waits until the page has loaded and has nothing else to do.
if (import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load', () => {
  navigator.serviceWorker.register('/sw.js').catch(() => {})
  const quiet = window.requestIdleCallback ?? ((run: () => void) => setTimeout(run))
  void navigator.serviceWorker.ready.then(({ active }) => setTimeout(() => quiet(() => active?.postMessage({
    type: 'refresh', seen: performance.getEntriesByType('resource').map(entry => new URL(entry.name).pathname),
  })), 3000))
})
watchAudio()
watchInstall()
watchKeyboard()
createRoot(document.getElementById('root')!).render(<Boundary><AuthGate><App/><GainNote/></AuthGate></Boundary>)
