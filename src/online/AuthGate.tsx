import { createContext, type FormEvent, type ReactNode, useContext, useEffect, useRef, useState } from 'react'
import { type Profile, login, logout, register, validate } from './account'
import { Eye, EyeOff } from 'lucide-react'
import { theme } from '../games/catalog'
import { Stage } from '../stage/Stage'
import { anonKey, getSupabase, storedSession, url } from './client'
import { statusOf, type Status, visitor } from './session'
import { Brand } from '../shared/Brand'
import './online.css'

// username is known from the stored session before the profile arrives, and without a connection.
const Account = createContext<{ status: Status, username: string, profile: Profile | null, setProfile: (profile: Profile) => void, retry: () => void }>(null!)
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
      Oyunları dengelemek için biten her turun yalnız oyunu, süresi ve ulaştığı perde sayılır; bu sayım kimseyle ilişkilendirilmez.
      Siteyi hızlandırmak için açılış süresi, kare hızı ve görüntü kalitesi de gün ve oyun başına sayılır; hesabın, cihazın ve IP adresin yazılmaz.
      Kodla kurulan arkadaş odasında iki cihaz doğrudan bağlanır: IP adresleriniz birbirinize ve bağlantıyı kurmaya yardım eden
      Cloudflare sunucusuna (stun.cloudflare.com) görünebilir. Hızlı eşleşmede bu yapılmaz, oyun yalnız sunucudan geçer.
      Kayıt sırasında kötüye kullanımı sınırlamak için IP adresinin özeti geçici olarak tutulur ve sonraki kayıtlarda silinir.
      Giriş yaptığında oturum altyapısı (Supabase) güvenlik için IP adresini ve tarayıcı bilgini oturum kaydında tutar. Maçların ve en iyi
      skorların tarihleriyle birlikte saklanır; diğer skorların 35 gün, kapanan odalar 7 gün sonra silinir.
      Oyun sonunda bıraktığın görüş; gün, oyun, beğeni, perde, cihaz türü ve üye olup olmadığınla saklanır. Adın, hesabın ve saatin
      eklenmez; bu yüzden sonradan bulunup silinemez.
      Hesabını menüden sildiğinde bıraktığın görüşler dışında hepsi silinir; rakibinin maç geçmişinde yalnız adsız bir sonuç kalır.</p>
  </details>
}

type Reach = 'ok' | 'server' | 'library'
async function reach(): Promise<Reach> {
  try { await getSupabase() }
  catch { return 'library' }
  try {
    const answer = await fetch(url + '/auth/v1/health', { headers: { apikey: anonKey }, signal: AbortSignal.timeout(10000) })
    return answer.ok ? 'ok' : 'server'
  } catch { return 'server' }
}

export function SignIn() {
  const [creating, setCreating] = useState(true)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [shown, setShown] = useState(false)
  const secret = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [server, setServer] = useState<Reach>('ok')
  const [attempt, setAttempt] = useState(0)

  // The form does not wait for this; it only tells a visitor early that signing in cannot work.
  useEffect(() => {
    let current = true
    void reach().then(found => { if (current) setServer(found) })
    return () => { current = false }
  }, [attempt])

  // A browser may remember a failed import, so a missing library takes a new page.
  function retry() {
    if (server === 'library') return location.reload()
    setServer('ok')
    setAttempt(n => n + 1)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const invalid = creating ? validate(username, password) : ''
    if (invalid) return setError(invalid)
    setBusy(true)
    setError('')
    // Password managers only offer to save a masked field.
    setShown(false)
    setError(await (creating ? register : login)(username, password))
    setBusy(false)
  }

  return <main className="gate" style={theme('yanki')}>
    <Stage game="yanki" curtain/>
    <form onSubmit={submit} data-curtain>
      <Brand/>
      <p>Oynamak için bir hesap aç: kullanıcı adı ve şifre yeter.</p>
      {server !== 'ok' && <div role="alert">
        <p>Sunucuya ulaşılamadı. Bağlantını kontrol et.</p>
        <button type="button" className="btn" onClick={retry}>Tekrar dene</button>
      </div>}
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
  const [userId, setUserId] = useState(() => storedSession()?.id ?? null)
  const [live, setLive] = useState(false)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  // Subscribing again asks for the session again, which is what a retry needs.
  useEffect(() => {
    let current = true
    let stop = () => {}
    setFailed(false)
    getSupabase().then(supabase => {
      if (!current) return
      const { data } = supabase.auth.onAuthStateChange((_, session) => {
        const next = visitor(session, storedSession())
        setUserId(next.id)
        setLive(next.live)
        setFailed(!next.live && next.id !== null)
      })
      stop = () => data.subscription.unsubscribe()
    }, () => { if (current) setFailed(true) })
    return () => {
      current = false
      stop()
    }
  }, [attempt])

  useEffect(() => {
    if (!userId || !live) return
    let current = true
    setFailed(false)
    void getSupabase().then(async supabase => {
      const { data, error } = await supabase.from('profiles').select('id, username, avatar').eq('id', userId).maybeSingle()
      if (!current) return
      if (data) return setProfile(data)
      // Without a token the same question comes back empty, which proves nothing about the account.
      if (error || !(await supabase.auth.getSession()).data.session) setFailed(true)
      // A session without a profile belongs to an account that no longer exists.
      else await logout()
    }).catch(() => { if (current) setFailed(true) })
    return () => { current = false }
  }, [userId, live, attempt])

  useEffect(() => {
    if (!failed) return
    const again = () => setAttempt(n => n + 1)
    window.addEventListener('online', again)
    return () => window.removeEventListener('online', again)
  }, [failed])

  const status = statusOf(userId, profile?.id, failed)
  const member = status === 'member' ? profile : null
  const username = member?.username ?? (userId ? storedSession()?.username ?? '' : '')
  // A library that failed to load stays failed for this page, so only a new page can try again.
  const retry = () => { void getSupabase().then(() => setAttempt(n => n + 1), () => location.reload()) }
  return <Account.Provider value={{ status, username, profile: member, setProfile, retry }}>
    {status === 'guest' ? <SignIn/> : children}</Account.Provider>
}

// Pages that show server data wait for the profile.
export function Members({ children }: { children: ReactNode }) {
  const { status, retry } = useAccount()
  if (status === 'member') return children
  return <main className="notice">
    {status === 'failed' ? <>
      <p>Sunucuya ulaşılamadı.</p>
      <button className="btn btn-main" onClick={retry}>Tekrar dene</button>
      <a className="btn" href="#/">Ana ekran</a>
    </> : <p role="status">Yükleniyor…</p>}
  </main>
}
