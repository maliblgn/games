import { useLayoutEffect, useRef, useState, createContext, useContext } from 'react'
import { Solo, type ViewProps } from '../../shared/Solo'
import { ScreenKeyboard } from '../../shared/ScreenKeyboard'
import { Choice } from '../../shared/GameMenu'
import { play } from './game'
import type { Language } from './rules'
import './style.css'

const LanguageContext = createContext<Language>('tr')
function Board({ host, paused, revived }: ViewProps) {
  const lang = useContext(LanguageContext)
  const [keys, setKeys] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null),
    engine = useRef<ReturnType<typeof play> | null>(null)
  useLayoutEffect(() => {
    const game = play(canvas.current!, host, lang)
    engine.current = game
    return () => game.stop()
  }, [host, lang])
  useLayoutEffect(() => engine.current?.setPaused(paused), [paused])
  useLayoutEffect(() => {
    if (revived) engine.current?.revive()
  }, [revived])
  return (
    <div className="gravity-board" data-keys={keys} inert={paused}>
      <canvas ref={canvas} aria-label="Uçan kelimeler" />
      <button className="gravity-toggle" aria-pressed={keys} onClick={() => setKeys(!keys)}>
        {keys ? 'Klavyeyi gizle' : 'Ekran klavyesi'}
      </button>
      <ScreenKeyboard lang={lang} press={key => engine.current?.press(key)} extra={['Backspace', 'Kilidi bırak']} />
    </div>
  )
}
export default function GravityType({ onExit }: { onExit: () => void }) {
  const [lang, setLang] = useState<Language>('tr')
  return (
    <LanguageContext.Provider value={lang}>
      <Solo
        game="gravity-type"
        view={Board}
        typing
        onExit={onExit}
        options={
          <Choice<Language>
            label="Dil"
            value={lang}
            options={[
              ['tr', 'Türkçe'],
              ['en', 'İngilizce'],
            ]}
            onChange={setLang}
          />
        }
      />
    </LanguageContext.Provider>
  )
}
