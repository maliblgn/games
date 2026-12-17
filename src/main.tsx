import { lazy, Suspense, useEffect, useState } from 'react'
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
const Sivlilik = lazy(() => import('./games/sivlilik'))
const AccountMenu = lazy(() => import('./online/AccountMenu').then(m => ({ default: m.AccountMenu })))
const versus = {
  '#/tug-of-type': TugOfType, '#/neon-sumo': NeonSumo, '#/lazer-hokeyi': LazerHokeyi,
  '#/quick-draw': QuickDraw, '#/duvar-duellosu': DuvarDuellosu,
}
const exit = () => { location.hash = '/' }

function useRoute() {
  const [route, setRoute] = useState(location.hash)
  useEffect(() => {
    const navigate = () => setRoute(location.hash)
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  const [, game, code] = route.match(/^#\/oda\/([a-z-]+)(?:\/([A-Z0-9]{5}))?$/) ?? []
  return { route, game, code }
}

// Sivlilik Sky is its own site on its subdomain. Only a two-device room needs an account there.
function SivlilikSite() {
  const { game, code } = useRoute()
  if (game !== 'sivlilik') return <Suspense fallback={null}><Sivlilik/></Suspense>
  return <AuthGate brand={['Şivlilik', 'Gökyüzü']}><Suspense fallback={null}>
    <Lobby game="sivlilik" code={code} account={<AccountMenu/>}/>
  </Suspense></AuthGate>
}

function App() {
  const { route, game, code } = useRoute()
  if (game && game !== 'sivlilik' && isOnline(game)) return <Suspense fallback={null}><Lobby key={game} game={game} code={code}/></Suspense>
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

const sivlilik = location.hostname.startsWith('sivlilik.')
if (sivlilik) document.title = 'Şivlilik Gökyüzü'
else reportScores()
if (!location.hash) history.replaceState(null, '', '#/')
createRoot(document.getElementById('root')!).render(sivlilik
  ? <SivlilikSite/>
  : <AuthGate brand={['Neon', 'Salon']}><App/></AuthGate>)
