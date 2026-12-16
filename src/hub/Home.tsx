import { useEffect } from 'react'
import { ArrowLeft } from 'lucide-react'

export function Home() {
  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') location.hash = '/'
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [])
  return <a href="#/" className="home"><ArrowLeft size={17}/> Ana ekran</a>
}
