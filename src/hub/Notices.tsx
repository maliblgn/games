import { type ReactNode, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { knowsPrivacy, learnPrivacy } from '../online/account'
import { Privacy, useAccount } from '../online/AuthGate'
import { db } from '../online/client'
import { openDialog } from '../shared/back'
import { read, write } from '../shared/storage'
import './notices.css'

type News = { id: string | number, text: string }
const key = 'salon:announcement'
let last: { at: number, name: string, news: News | null } | null = null

export function Strip({ children, onClose, closeLabel = 'Kapat' }: { children: ReactNode, onClose?: () => void, closeLabel?: string }) {
  return <aside className="strip"><div>{children}</div>
    {onClose && <button aria-label={closeLabel} onClick={onClose}><X size={19}/></button>}</aside>
}

// One slip of paper on the hub at a time: first what changed about privacy, then the owner's news.
export function Notices() {
  const { status, username } = useAccount()
  const [known, setKnown] = useState(() => !username || knowsPrivacy(username))
  const [news, setNews] = useState(last?.name === username ? last.news : null)
  const [closed, setClosed] = useState(() => read(key))
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    // Coming back from a game asks again only after a while.
    if (status !== 'member' || (last?.name === username && Date.now() - last.at < 600_000)) return
    let current = true
    void db(supabase => supabase.rpc('announcement')).then(({ data, error }) => {
      if (error) return
      const found = data as News | null
      last = { at: Date.now(), name: username, news: found?.text ? found : null }
      if (current) setNews(last.news)
    }, () => {})
    return () => { current = false }
  }, [status, username])

  function learn() {
    learnPrivacy(username)
    setKnown(true)
  }
  if (!known) return <>
    <Strip onClose={learn} closeLabel="Bilgilendirmeyi kapat">
      <p>Gizlilik metni yenilendi: site yöneticisi, sitedeki hareketlerini 90 gün boyunca saatiyle görebilir.</p>
      <button onClick={() => openDialog(dialog.current)}>Ayrıntıyı oku</button>
    </Strip>
    <dialog ref={dialog} className="sheet-dialog" aria-labelledby="privacy-title" onClose={learn}>
      <h2 id="privacy-title">Neler değişti?</h2>
      <Privacy open/>
      <button className="btn btn-main" onClick={() => dialog.current?.close()}>Anladım</button>
    </dialog>
  </>
  if (!news || closed === String(news.id)) return null
  return <Strip closeLabel="Duyuruyu kapat" onClose={() => {
    write(key, String(news.id))
    setClosed(String(news.id))
  }}><p>{news.text}</p></Strip>
}
