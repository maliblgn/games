import { useEffect, useRef } from 'react'
import { ArrowRight, Gamepad2, Keyboard, MousePointer2, Trophy } from 'lucide-react'
import { Scenery } from '../games/gravity-type/Scenery'
import { getRecord } from '../games/gravity-type/GravityType'
import { best } from '../games/glitch-matrix/effects'
import './hub.css'

function Preview({ gravity }: { gravity: boolean }) {
  return <div className="preview" aria-hidden="true">
    {gravity ? <>
      <Scenery/>
      <span>uzay</span><span><b>ne</b>on</span><span>ritim</span>
    </> : <div className="mini">
      {Array.from({length: 16}, (_, i) => <i key={i}/>)}
    </div>}
  </div>
}

export function Hub() {
  const cards = useRef<HTMLDivElement>(null)
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.altKey || event.metaKey || event.ctrlKey || event.repeat) return
      const links = cards.current!.querySelectorAll('a')
      const index = document.activeElement === links[1] ? 1 : 0
      if (event.key === '1' || event.key === '2') links[Number(event.key) - 1].click()
      else if (event.key.startsWith('Arrow')) {
        event.preventDefault()
        links[1 - index].focus()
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
      description: 'Kelimeleri yere düşmeden yaz.', record: getRecord() + ' puan' },
    { name: 'Glitch Matrix', path: 'glitch-matrix', input: 'Fare / Dokunma', Icon: MousePointer2,
      description: 'Yanıp sönen deseni hafızandan geri yükle.',
      record: 'Klasik ' + (best('classic') || '—') + ' · Sıralı ' + (best('ordered') || '—') },
  ]

  return <main className="salon">
    <header><Gamepad2 size={34}/><h1>Neon <em>Salon</em></h1></header>
    <div ref={cards} className="games">
      {games.map(({name, path, input, Icon, description, record}, i) =>
        <a href={'#/' + path} key={path}>
          <Preview gravity={!i}/>
          <kbd>{i + 1}</kbd>
          <div className="info">
            <small><Icon size={17}/>{input}</small>
            <h2>{name}<ArrowRight/></h2>
            <p>{description}</p>
            <footer><Trophy size={16}/> Rekor <b>{record}</b></footer>
          </div>
        </a>)}
    </div>
    <aside><kbd>1</kbd><kbd>2</kbd> Hızlı seçim <kbd>←</kbd><kbd>→</kbd> Seç <kbd>Enter</kbd> Oyna</aside>
  </main>
}
