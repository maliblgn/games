import { Component, type ComponentType, lazy, type ReactNode, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { info, isGame, theme, type GameId } from './games/catalog'
import { Hub } from './hub/Hub'
import { AuthGate } from './online/AuthGate'
import { isOnline } from './online/rooms'
import { reportScores } from './online/scores'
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
}
const Lobby = lazy(() => import('./online/Lobby'))
const Leaderboard = lazy(() => import('./online/Leaderboard'))
const exit = () => { location.hash = '/' }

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

function App() {
  const [route, setRoute] = useState(location.hash)
  useEffect(() => {
    const navigate = () => setRoute(location.hash)
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  const [, game, code] = route.match(/^#\/oda\/([a-z-]+)(?:\/([A-Z0-9]{5}))?$/) ?? []
  const path = route.slice(2)
  const id = game && isOnline(game) ? game : isGame(path) ? path : null
  const name = id ? info(id).name : path === 'skorlar' ? 'Skor tabloları' : ''
  useEffect(() => { document.title = name ? name + ' · Neon Salon' : 'Neon Salon' }, [name])

  const loading = <main className="notice" style={id ? { ...theme(id), background: 'var(--field)', color: 'var(--on)' } : undefined}>
    <p role="status">Yükleniyor…</p></main>
  if (game && isOnline(game)) return <Suspense fallback={loading}><Lobby key={game} game={game} code={code}/></Suspense>
  if (path === 'skorlar') return <Suspense fallback={loading}><Leaderboard/></Suspense>
  if (id) {
    const Game = screens[id]
    return <Suspense fallback={loading}><Game onExit={exit}/></Suspense>
  }
  return <Hub/>
}

reportScores()
if (!location.hash) history.replaceState(null, '', '#/')
createRoot(document.getElementById('root')!).render(<Boundary><AuthGate><App/></AuthGate></Boundary>)
