import { type FormEvent, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { changePassword } from './account'

export function PasswordForm({ username }: { username: string }) {
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [shown, setShown] = useState(false)
  const [state, setState] = useState<{ text: string, bad?: boolean }>({ text: '' })
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setShown(false)
    const problem = await changePassword(username, current, password)
    setBusy(false)
    if (!problem) {
      setCurrent('')
      setPassword('')
    }
    setState(problem ? { text: problem, bad: true } : { text: 'Şifren değişti.' })
  }

  return <details className="password-form">
    <summary>Şifre değiştir</summary>
    <form onSubmit={submit}>
      {/* Password managers need to know whose password this is. */}
      <input className="sr-only" name="username" autoComplete="username" value={username} readOnly tabIndex={-1} aria-hidden="true"/>
      <label htmlFor="old-password">Şu anki şifren</label>
      <span><input id="old-password" type={shown ? 'text' : 'password'} value={current} maxLength={72} required
        autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={e => { setCurrent(e.target.value); setState({ text: '' }) }}/></span>
      <label htmlFor="new-password">Yeni şifre</label>
      <span><input id="new-password" name="password" type={shown ? 'text' : 'password'} value={password} minLength={8} maxLength={72} required
        autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={e => { setPassword(e.target.value); setState({ text: '' }) }}/>
        <button type="button" aria-label="Şifreyi göster" aria-pressed={shown} onMouseDown={e => e.preventDefault()} onClick={() => setShown(!shown)}>
          {shown ? <EyeOff size={20}/> : <Eye size={20}/>}</button></span>
      <small>En az 8 karakter. E-posta olmadığı için unutursan kendin sıfırlayamazsın.</small>
      <button className="btn" disabled={busy || !current || password.length < 8}>{busy ? 'Bekle…' : 'Yeni şifreyi kaydet'}</button>
    </form>
    <p role={state.bad ? 'alert' : 'status'} data-bad={state.bad}>{state.text}</p>
  </details>
}
