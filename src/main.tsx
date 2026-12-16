import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { GravityType } from './games/gravity-type/GravityType'
import { Hub } from './hub/Hub'
import './style.css'

const GlitchMatrix = lazy(() => import('./games/glitch-matrix/GlitchMatrix'))

function App() {
  const [route, setRoute] = useState(location.hash)
  useEffect(() => {
    const navigate = () => setRoute(location.hash)
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  if (route === '#/gravity-type') return <GravityType/>
  if (route === '#/glitch-matrix') return <Suspense fallback={null}><GlitchMatrix/></Suspense>
  return <Hub/>
}

if (!location.hash) history.replaceState(null, '', '#/')
createRoot(document.getElementById('root')!).render(<App/>)
