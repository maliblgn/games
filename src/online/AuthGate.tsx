import { createContext, type FormEvent, type ReactNode, useContext, useEffect, useState } from 'react'
import { type Profile, login, logout, register, validate } from './account'
import { supabase } from './client'
import { read, write } from '../shared/storage'
import { Brand } from '../shared/Brand'
import './online.css'

const Account = createContext<{ profile: Profile, setProfile: (profile: Profile) => void } | null>(null)
export const useAccount = () => useContext(Account)!

export function Privacy() {
  return <details className="privacy">
    <summary>Hangi bilgiler saklanır?</summary>
    <p>Kullanıcı adın, avatarın, şifrenin geri çevrilemez özeti, skorların ve maç sonuçların Frankfurt'taki
      sunucuda saklanır. Kullanıcı adı, avatar ve skorlar diğer oyunculara görünür. E-posta istenmez.
      Kayıt sırasında kötüye kullanımı sınırlamak için IP adresinin özeti geçici olarak tutulur ve sonraki kayıtlarda silinir.
      Hesabını menüden sildiğinde profilin ve skorların da silinir.</p>
  </details>
}

function SignIn() {
  const [creating, setCreating] = useState(() => read('salon:member') === null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const invalid = creating ? validate(username, password) : ''
    if (invalid) return setError(invalid)
    setBusy(true)
    setError('')
    const problem = await (creating ? register : login)(username, password)
    // Someone who has signed in here before most likely wants to do it again.
    if (!problem) write('salon:member', '1')
    setError(problem)
    setBusy(false)
  }

  return <main className="gate">
    <form onSubmit={submit}>
      <Brand/>
      <nav>
        <button type="button" aria-pressed={creating} onClick={() => { setCreating(true); setError('') }}>Hesap oluştur</button>
        <button type="button" aria-pressed={!creating} onClick={() => { setCreating(false); setError('') }}>Giriş yap</button>
      </nav>
      <label>Kullanıcı adı<input value={username} onChange={e => setUsername(e.target.value)}
        autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={16} required/></label>
      <label>Şifre<input type="password" value={password} onChange={e => setPassword(e.target.value)}
        autoComplete={creating ? 'new-password' : 'current-password'} maxLength={72} required/></label>
      {creating && <p className="hint">E-posta istemiyoruz; şifreni unutursan hesap kurtarılamaz.</p>}
      <p className="error" role="alert">{error}</p>
      <button className="btn btn-main" disabled={busy}>{busy ? 'Bekle…' : creating ? 'Hesap oluştur' : 'Giriş yap'}</button>
      <Privacy/>
    </form>
  </main>
}

export function AuthGate({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null | undefined>(undefined)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_, session) => setUserId(session?.user.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    setProfile(null)
    setFailed(false)
    if (!userId) return
    let current = true
    supabase.from('profiles').select('id, username, avatar').eq('id', userId).maybeSingle()
      .then(({ data, error }) => {
        if (!current) return
        if (data) setProfile(data)
        else if (error) setFailed(true)
        // A session without a profile belongs to an account that no longer exists.
        else logout()
      })
    return () => { current = false }
  }, [userId, attempt])

  if (userId === null) return <SignIn/>
  if (profile && profile.id === userId) return <Account.Provider value={{ profile, setProfile }}>{children}</Account.Provider>
  return <main className="gate">
    {failed ? <div>
      <p>Sunucuya ulaşılamadı.</p>
      <button className="btn btn-main" onClick={() => setAttempt(n => n + 1)}>Tekrar dene</button>
      <button className="btn" onClick={logout}>Çıkış yap</button>
    </div> : <p role="status">Yükleniyor…</p>}
  </main>
}
