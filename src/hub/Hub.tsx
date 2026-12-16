import { useEffect, useRef } from 'react'
import { ArrowRight, CircleDot, Gamepad2, Ghost, Keyboard, Magnet, MousePointer2, Orbit, Shield, Trophy, Zap } from 'lucide-react'
import { Scenery } from '../games/gravity-type/Scenery'
import { getRecord } from '../games/gravity-type/GravityType'
import { best } from '../games/glitch-matrix/effects'
import './hub.css'

function stored(key: string) {
  try { return Number(localStorage.getItem(key)) || 0 }
  catch { return 0 }
}

function Preview({ game }: { game: string }) {
  return <div className={'preview preview-' + game} aria-hidden="true">
    {game === 'gravity-type' ? <>
      <Scenery/>
      <span>uzay</span><span><b>ne</b>on</span><span>ritim</span>
    </> : game === 'glitch-matrix' ? <div className="mini">
      {Array.from({length: 16}, (_, i) => <i key={i}/>)}
    </div> : game === 'orbit-pulse' ? <div className="orbit"><i/><i/></div>
      : game === 'atilim' ? <div className="dash"><i/><b/><b/><b/></div>
      : <div className={'art art-' + game}><i/><b/><b/><b/></div>}
  </div>
}

export function Hub() {
  const cards = useRef<HTMLDivElement>(null)
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.altKey || event.metaKey || event.ctrlKey || event.repeat) return
      const links = cards.current!.querySelectorAll('a')
      const index = Math.max(0, [...links].indexOf(document.activeElement as HTMLAnchorElement))
      const number = Number(event.key)
      if (number >= 1 && number <= links.length) links[number - 1].click()
      else if (event.key.startsWith('Arrow')) {
        event.preventDefault()
        const columns = getComputedStyle(cards.current!).gridTemplateColumns.split(' ').length
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[event.key] ?? 0
        const focused = [...links].includes(document.activeElement as HTMLAnchorElement)
        links[focused ? (index + step + links.length) % links.length : 0].focus()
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
    { name: 'Orbit Pulse', path: 'orbit-pulse', input: 'Tek tuş', Icon: CircleDot,
      description: 'Doğru anda fırla, yörüngeden yörüngeye atla.', record: stored('orbit-pulse:record') + ' puan' },
    { name: 'Atılım', path: 'atilim', input: 'Fare / Boşluk', Icon: Zap,
      description: 'Tek silahın hızın: düşmanların içinden geç.', record: stored('atilim:record') + ' puan' },
    { name: 'Yankı', path: 'yanki', input: 'Fare / Klavye', Icon: Ghost,
      description: 'Kendi geçmişinden kaç: her turun sana geri döner.', record: stored('yanki:record') + ' puan' },
    { name: 'Balyoz', path: 'balyoz', input: 'Fare / Klavye', Icon: Orbit,
      description: 'Zincirli topu savur, hızıyla ez.', record: stored('balyoz:record') + ' puan' },
    { name: 'Ayna', path: 'ayna', input: 'Fare + Tık', Icon: Shield,
      description: 'Mermiyi tam anında sektir, sahibine yolla.', record: stored('ayna:record') + ' puan' },
    { name: 'Kutup', path: 'kutup', input: 'Tek tuş', Icon: Magnet,
      description: 'Kutbunu değiştir, dikenlerin arasından süzül.', record: stored('kutup:record') + ' puan' },
  ]

  return <main className="salon">
    <header><Gamepad2 size={34}/><h1>Neon <em>Salon</em></h1></header>
    <div ref={cards} className="games">
      {games.map(({name, path, input, Icon, description, record}, i) =>
        <a href={'#/' + path} key={path}>
          <Preview game={path}/>
          <kbd>{i + 1}</kbd>
          <div className="info">
            <small><Icon size={17}/>{input}</small>
            <h2>{name}<ArrowRight/></h2>
            <p>{description}</p>
            <footer><Trophy size={16}/> Rekor <b>{record}</b></footer>
          </div>
        </a>)}
    </div>
    <aside><kbd>1</kbd>–<kbd>8</kbd> Hızlı seçim <kbd>←</kbd><kbd>→</kbd> Seç <kbd>Enter</kbd> Oyna</aside>
  </main>
}
