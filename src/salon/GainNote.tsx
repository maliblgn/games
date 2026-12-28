import { useEffect } from 'react'
import { Ticket } from 'lucide-react'
import { describe } from './achievements'
import { clearGain, useGain } from './salon'
import './salon.css'

// What the finished run earned, as a ticket sliding in beside the result.
export function GainNote() {
  const gain = useGain()
  useEffect(() => {
    if (!gain) return
    const timer = setTimeout(clearGain, 7000)
    return () => clearTimeout(timer)
  }, [gain])
  if (!gain || (!gain.gained && !gain.won.length)) return null
  return <aside className="gain" role="status">
    {gain.gained > 0 && <p><Ticket size={20}/> <b>+{gain.gained} bilet</b> <span>Seviye {gain.level}</span></p>}
    {gain.won.slice(0, 3).map(id => <p key={id}><b>{describe(id)[0]}</b> <span>{describe(id)[1]}</span></p>)}
    {gain.won.length > 3 && <p><span>ve {gain.won.length - 3} başarım daha</span></p>}
  </aside>
}
