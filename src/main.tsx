import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { GravityType } from './games/gravity-type/GravityType'
import { Hub } from './hub/Hub'
import './style.css'

const GlitchMatrix = lazy(() => import('./games/glitch-matrix/GlitchMatrix'))
const OrbitPulse = lazy(() => import('./games/orbit-pulse'))
const Atilim = lazy(() => import('./games/atilim'))
const Yanki = lazy(() => import('./games/yanki'))
const Balyoz = lazy(() => import('./games/balyoz'))
const Ayna = lazy(() => import('./games/ayna'))
const Kutup = lazy(() => import('./games/kutup'))
const exit = () => { location.hash = '/' }

function App() {
  const [route, setRoute] = useState(location.hash)
  useEffect(() => {
    const navigate = () => setRoute(location.hash)
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  if (route === '#/gravity-type') return <GravityType/>
  if (route === '#/glitch-matrix') return <Suspense fallback={null}><GlitchMatrix/></Suspense>
  if (route === '#/orbit-pulse') return <Suspense fallback={null}><OrbitPulse onExit={exit}/></Suspense>
  if (route === '#/atilim') return <Suspense fallback={null}><Atilim onExit={exit}/></Suspense>
  if (route === '#/yanki') return <Suspense fallback={null}><Yanki onExit={exit}/></Suspense>
  if (route === '#/balyoz') return <Suspense fallback={null}><Balyoz onExit={exit}/></Suspense>
  if (route === '#/ayna') return <Suspense fallback={null}><Ayna onExit={exit}/></Suspense>
  if (route === '#/kutup') return <Suspense fallback={null}><Kutup onExit={exit}/></Suspense>
  return <Hub/>
}

if (!location.hash) history.replaceState(null, '', '#/')
createRoot(document.getElementById('root')!).render(<App/>)
