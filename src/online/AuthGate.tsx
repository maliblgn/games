import { createContext, type FormEvent, type ReactNode, useContext, useEffect, useRef, useState } from 'react'
import { type Profile, login, logout, register, validate } from './account'
import { ArrowLeft, Eye, EyeOff } from 'lucide-react'
import { theme } from '../games/catalog'
import { Stage } from '../stage/Stage'
import { supabase } from './client'
import { read, write } from '../shared/storage'
import { Brand } from '../shared/Brand'
import './online.css'

type Status = 'loading' | 'guest' | 'member' | 'failed'
const Account = createContext<{ status: Status, profile: Profile | null, setProfile: (profile: Profile) => void, retry: () => void }>(null!)
export const useAccount = () => useContext(Account)
// For pages behind Members, where a profile is certain.
export function useMember() {
  const { profile, setProfile } = useAccount()
  return { profile: profile!, setProfile }
}

export function Privacy() {
  return <details className="privacy">
    <summary>Hangi bilgiler saklanır?</summary>
    <p>Kullanıcı adın, avatarın, şifrenin geri çevrilemez özeti, skorların ve maç sonuçların Frankfurt'taki
      sunucuda saklanır; biletlerin, başarımların, günlük sonuçların ve takip ettiklerin de öyle. Diğer oyuncular kullanıcı adını,
      avatarını, çerçeveni, skorlarını, bilet sayını, seviyeni, serini, başarımlarını, hangi oyunu kaç tur oynadığını, ulaştığın perdeyi ve toplam
      galibiyet ile yenilgini görebilir. Kimi takip ettiğini ve kiminle maç yaptığını yalnız sen görürsün. E-posta istenmez.
      Oyunları dengelemek için biten her turun yalnız oyunu, süresi ve ulaştığı perde sayılır; bu sayım kimseyle ilişkilendirilmez,
      hesapsız oynarken de yapılır.
      Kayıt sırasında kötüye kullanımı sınırlamak için IP adresinin özeti geçici olarak tutulur ve sonraki kayıtlarda silinir.
      Giriş yaptığında oturum altyapısı (Supabase) güvenlik için IP adresini ve tarayıcı bilgini oturum kaydında tutar. Skorlar, maçlar ve
      odalar tarihleriyle birlikte saklanır.
      Oyun sonunda bıraktığın görüş; gün, oyun, beğeni, perde, cihaz türü ve üye olup olmadığınla saklanır. Adın, hesabın ve saatin
      eklenmez; bu yüzden sonradan bulunup silinemez.
      Hesabını menüden sildiğinde bıraktığın görüşler dışında hepsi silinir; rakibinin maç geçmişinde yalnız adsız bir sonuç kalır. Hesapsız oynarsan rekorların yalnız bu cihazda kalır.</p>
  </details>
}

function SignIn() {
  const [creating, setCreating] = useState(() => read('salon:member') === null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [shown, setShown] = useState(false)
  const secret = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const invalid = creating ? validate(username, password) : ''
    if (invalid) return setError(invalid)
    setBusy(true)
    setError('')
    // Password managers only offer to save a masked field.
    setShown(false)
    const problem = await (creating ? register : login)(username, password)
    // Someone who has signed in here before most likely wants to do it again.
    if (!problem) write('salon:member', '1')
    setError(problem)
    setBusy(false)
  }

  return <main className="gate" style={theme('yanki')}>
    <Stage game="yanki" curtain/>
    <form onSubmit={submit} data-curtain>
      <a href="#/"><ArrowLeft size={18}/> Ana ekran</a>
      <Brand/>
      <p>Tek kişilik oyunlar hesapsız da açık. Hesap; skor tablosu, bilet, başarım ve çevrimiçi maç için.</p>
      <nav>
        <button type="button" aria-pressed={creating} onClick={() => { setCreating(true); setError('') }}>Hesap oluştur</button>
        <button type="button" aria-pressed={!creating} onClick={() => { setCreating(false); setError('') }}>Giriş yap</button>
      </nav>
      <label>Kullanıcı adı<input name="username" value={username} onChange={e => setUsername(e.target.value)}
        onKeyDown={e => {
          if (e.key !== 'Enter' || password) return
          e.preventDefault()
          secret.current?.focus()
        }}
        autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" maxLength={16} required/></label>
      <div className="field"><label htmlFor="password">Şifre</label><span>
        <input id="password" name="password" ref={secret} type={shown ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
          autoComplete={creating ? 'new-password' : 'current-password'} autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go" maxLength={72} required/>
        {/* Without this the field loses focus and the phone's keyboard closes. */}
        <button type="button" aria-label="Şifreyi göster" aria-pressed={shown} onMouseDown={e => e.preventDefault()} onClick={() => setShown(!shown)}>{shown ? <EyeOff size={20}/> : <Eye size={20}/>}</button>
      </span></div>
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

  const status: Status = profile && profile.id === userId ? 'member' : userId === null ? 'guest' : failed ? 'failed' : 'loading'
  return <Account.Provider value={{ status, profile: status === 'member' ? profile : null, setProfile, retry: () => setAttempt(n => n + 1) }}>
    {children}</Account.Provider>
}

// Pages that need an account show the sign-in form in place, then continue where they were.
export function Members({ children }: { children: ReactNode }) {
  const { status, retry } = useAccount()
  if (status === 'member') return children
  if (status === 'guest') return <SignIn/>
  return <main className="notice">
    {status === 'failed' ? <>
      <p>Sunucuya ulaşılamadı.</p>
      <button className="btn btn-main" onClick={retry}>Tekrar dene</button>
      <a className="btn" href="#/">Ana ekran</a>
    </> : <p role="status">Yükleniyor…</p>}
  </main>
}
