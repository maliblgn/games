import { useEffect, useState } from 'react'
import { Share, X } from 'lucide-react'
import { currentWay, installPrompt } from './device'
import { read, write } from './storage'

const key = 'salon:install'

// Offered under the first finished run on a phone and never again.
export function InstallNote() {
  const [way, setWay] = useState(() => read(key) ? null : currentWay())
  useEffect(() => { if (way) write(key, '1') }, [way])
  if (!way) return null
  return <aside className="install" aria-label="Ana ekrana ekle">
    <p>{way === 'ask' ? 'OynaMali telefonunda uygulama gibi açılsın mı?' :
      <>Uygulama gibi açmak için tarayıcıda <Share size={17} aria-label="Paylaş"/> düğmesine, sonra <b>Ana Ekrana Ekle</b>’ye dokun.</>}</p>
    {way === 'ask' && <button type="button" className="btn" onClick={() => {
      void installPrompt()?.prompt().catch(() => {})
      setWay(null)
    }}>Ekle</button>}
    <button type="button" className="install-close" aria-label="Kapat" onClick={() => setWay(null)}><X size={20}/></button>
  </aside>
}
