import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { Copy } from 'lucide-react'
import { copyText } from '../shared/device'
import { openDialog } from '../shared/back'
import { withSuffix } from '../shared/turkish'
import { type Deed, manage } from './api'

// While something is under way, or shows what will not be shown again, Escape does not close the sheet.
function Sheet({ title, held, onClose, children }: { title: string, held: boolean, onClose: () => void, children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => openDialog(dialog.current), [])
  return <dialog ref={dialog} className="sheet-dialog admin-sheet" aria-labelledby="ask-title" onCancel={event => { if (held) event.preventDefault() }} onClose={onClose}>
    <h2 id="ask-title">{title}</h2>{children}
  </dialog>
}

export function Confirm({ title, children, yes, run, onClose }: { title: string, children: ReactNode, yes: string, run: () => Promise<string>, onClose: () => void }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  return <Sheet title={title} held={busy} onClose={onClose}>
    {children}
    <p role="alert" className="admin-bad">{problem}</p>
    <button className="btn danger" disabled={busy} onClick={async () => {
      setBusy(true)
      const failed = await run()
      setBusy(false)
      if (failed) setProblem(failed)
      else onClose()
    }}>{busy ? 'Bekle…' : yes}</button>
    <button className="btn" disabled={busy} autoFocus onClick={onClose}>Vazgeç</button>
  </Sheet>
}

const deeds = {
  password: { title: 'Yeni şifre ver', yes: 'Geçici şifre oluştur', about: 'Eski şifresi hemen geçersiz olur. Yerine bir geçici şifre oluşturulur; onu oyuncuya sen iletirsin.' },
  suspend: { title: 'Hesabı askıya al', yes: 'Askıya al', about: 'Giriş yapamaz ve sıralamalarda görünmez. Skorları silinmez, askıyı istediğinde kaldırabilirsin.' },
  restore: { title: 'Askıyı kaldır', yes: 'Askıyı kaldır', about: 'Yeniden giriş yapabilir ve skorlarıyla sıralamalara döner.' },
  rename: { title: 'Adını değiştir', yes: 'Adını değiştir', about: 'Bundan sonra yeni adıyla giriş yapar. Skorları ve şifresi aynı kalır; ona haber vermelisin.' },
} as const

export function DeedSheet({ deed, username, onClose, onDone }: { deed: Deed, username: string, onClose: () => void, onDone: (to?: string) => void }) {
  const { title, yes, about } = deeds[deed]
  const [to, setTo] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [temporary, setTemporary] = useState('')
  const [copied, setCopied] = useState<boolean | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setProblem('')
    const answer = await manage({ action: deed, username, password, ...(deed === 'rename' && { to }) })
    setBusy(false)
    setPassword('')
    if (answer.problem) return setProblem(answer.problem)
    if (answer.temporary) return setTemporary(answer.temporary)
    onDone(deed === 'rename' ? to : undefined)
  }

  if (temporary) return <Sheet key="done" title="Geçici şifre" held onClose={() => onDone()}>
    <p>Bu şifre bir daha gösterilmez. Kopyalayıp {withSuffix(username, 'to')} ilet; girince hesap menüsünden kendi şifresini seçsin.</p>
    <output className="admin-secret">{temporary}</output>
    <button className="btn btn-main" autoFocus onClick={() => void copyText(temporary).then(setCopied)}><Copy size={17}/> {copied ? 'Kopyalandı' : 'Kopyala'}</button>
    {copied === false && <p role="alert">Kopyalanamadı. Şifreyi elle seçip kopyala.</p>}
    <button className="btn" onClick={() => onDone()}>Kapat</button>
  </Sheet>

  return <Sheet key="ask" title={title} held={busy} onClose={onClose}>
    <p><b>{username}</b>: {about}</p>
    <form onSubmit={submit}>
      {deed === 'rename' && <label>Yeni kullanıcı adı<input name="new-name" value={to} minLength={3} maxLength={16} pattern="[a-z0-9_]{3,16}" required autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false}
        onChange={e => setTo(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}/></label>}
      <label>Senin şifren<input name="password" type="password" value={password} maxLength={72} required autoComplete="current-password" onChange={e => setPassword(e.target.value)}/></label>
      <p role="alert" className="admin-bad">{problem}</p>
      <button className={deed === 'suspend' ? 'btn danger' : 'btn btn-main'} disabled={busy || !password || (deed === 'rename' && (to.length < 3 || to === username))}>{busy ? 'Bekle…' : yes}</button>
      <button type="button" className="btn" disabled={busy} onClick={onClose}>Vazgeç</button>
    </form>
  </Sheet>
}
