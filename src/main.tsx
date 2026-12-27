import { Component, lazy, type ReactNode, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { GravityType } from './games/gravity-type/GravityType'
import { Hub } from './hub/Hub'
import { AuthGate } from './online/AuthGate'
import { isOnline } from './online/rooms'
import { reportScores } from './online/scores'
import './style.css'

const GlitchMatrix = lazy(() => import('./games/glitch-matrix/GlitchMatrix'))
const OrbitPulse = lazy(() => import('./games/orbit-pulse'))
const Atilim = lazy(() => import('./games/atilim'))
const Yanki = lazy(() => import('./games/yanki'))
const Balyoz = lazy(() => import('./games/balyoz'))
const Ayna = lazy(() => import('./games/ayna'))
const Kutup = lazy(() => import('./games/kutup'))
const DuvarDuellosu = lazy(() => import('./games/duvar-duellosu'))
const LazerHokeyi = lazy(() => import('./games/lazer-hokeyi'))
const NeonSumo = lazy(() => import('./games/neon-sumo'))
const QuickDraw = lazy(() => import('./games/quick-draw'))
const TugOfType = lazy(() => import('./games/tug-of-type'))
const Lobby = lazy(() => import('./online/Lobby'))
const Leaderboard = lazy(() => import('./online/Leaderboard'))
const versus = {
  '#/tug-of-type': TugOfType, '#/neon-sumo': NeonSumo, '#/lazer-hokeyi': LazerHokeyi,
  '#/quick-draw': QuickDraw, '#/duvar-duellosu': DuvarDuellosu,
}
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
      <button onClick={() => location.reload()}>Yeniden yükle</button>
      <a href="/">Ana ekran</a>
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
  if (game && isOnline(game)) return <Suspense fallback={null}><Lobby key={game} game={game} code={code}/></Suspense>
  if (route === '#/skorlar') return <Suspense fallback={null}><Leaderboard/></Suspense>
  if (route === '#/gravity-type') return <GravityType/>
  if (route === '#/glitch-matrix') return <Suspense fallback={null}><GlitchMatrix/></Suspense>
  if (route === '#/orbit-pulse') return <Suspense fallback={null}><OrbitPulse onExit={exit}/></Suspense>
  if (route === '#/atilim') return <Suspense fallback={null}><Atilim onExit={exit}/></Suspense>
  if (route === '#/yanki') return <Suspense fallback={null}><Yanki onExit={exit}/></Suspense>
  if (route === '#/balyoz') return <Suspense fallback={null}><Balyoz onExit={exit}/></Suspense>
  if (route === '#/ayna') return <Suspense fallback={null}><Ayna onExit={exit}/></Suspense>
  if (route === '#/kutup') return <Suspense fallback={null}><Kutup onExit={exit}/></Suspense>
  const Versus = versus[route as keyof typeof versus]
  if (Versus) return <Suspense fallback={null}><Versus onExit={exit}/></Suspense>
  return <Hub/>
}

reportScores()
if (!location.hash) history.replaceState(null, '', '#/')
createRoot(document.getElementById('root')!).render(<Boundary><AuthGate><App/></AuthGate></Boundary>)
