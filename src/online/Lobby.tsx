import { type ComponentType, type FormEvent, lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Copy, Share2 } from 'lucide-react'
import { useMember } from './AuthGate'
import { info, theme } from '../games/catalog'
import { Stage } from '../stage/Stage'
import { db } from './client'
import { isOnline, type Link, type OnlineGame, type Room, roomError } from './rooms'
import { connect, relayPace } from './transport'
import { leave, useBack } from '../shared/back'
import { copyText, isTouch } from '../shared/device'
import { useAwake } from '../shared/wake'
import { TopThree } from '../shared/TopThree'
import { refreshTop } from './top'

const games: Record<OnlineGame, { Game: ComponentType<{ link: Link, onExit: () => void }> }> = {
  'tug-of-type': {
    Game: lazy(() => import('../games/tug-of-type').then(m => ({ default: m.Online }))),
  },
  'quick-draw': {
    Game: lazy(() => import('../games/quick-draw').then(m => ({ default: m.Online }))),
  },
  'lazer-hokeyi': {
    Game: lazy(() => import('../games/lazer-hokeyi').then(m => ({ default: m.Online }))),
  },
  'neon-sumo': {
    Game: lazy(() => import('../games/neon-sumo').then(m => ({ default: m.Online }))),
  },
  'duvar-duellosu': {
    Game: lazy(() => import('../games/duvar-duellosu').then(m => ({ default: m.Online }))),
  },
  'dort-tas': {
    Game: lazy(() => import('../games/dort-tas').then(m => ({ default: m.Online }))),
  },
  'kutu-kapmaca': {
    Game: lazy(() => import('../games/kutu-kapmaca').then(m => ({ default: m.Online }))),
  },
  'cevir': {
    Game: lazy(() => import('../games/cevir').then(m => ({ default: m.Online }))),
  },
  'es-kart': {
    Game: lazy(() => import('../games/es-kart').then(m => ({ default: m.Online }))),
  },
  'ayni-kafa': {
    Game: lazy(() => import('../games/ayni-kafa').then(m => ({ default: m.Online }))),
  },
}

const directNote = 'Kodla kurulan odada iki cihaz doğrudan bağlanır. IP adresleriniz birbirinize ve bağlantıyı kurmaya yardım eden Cloudflare sunucusuna (stun.cloudflare.com) görünebilir. Hızlı eşleşmede bu yapılmaz.'

// Set when a quick match fell through, so the lobby goes straight back to looking.
let again = ''
// The room this tab chose to enter. Someone who only followed a link is told about the direct
// connection and asked first; a reload of the same tab is not asked again.
const chosen = (code: string) => { try { return sessionStorage.getItem('salon:room') === code } catch { return false } }
const choose = (code: string) => { try { sessionStorage.setItem('salon:room', code) } catch { /* Asked again after a reload. */ } }

// In a game played together the other person is not a rival.
const other = (game: OnlineGame) => info(game).together ? 'Arkadaşın' : 'Rakip'

export default function Lobby({ game, code }: { game: OnlineGame, code?: string }) {
  const [room, setRoom] = useState<Room | null>(null)
  const [error, setError] = useState('')
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [asking, setAsking] = useState(false)
  const [seeking, setSeeking] = useState(() => again === game ? 1 : 0)

  // Each call both looks for a rival and tells the server this tab is still waiting.
  useEffect(() => {
    again = ''
    if (!seeking) return
    let current = true, timer = 0
    const began = Date.now()
    async function seek() {
      const { data, error } = await db(supabase => supabase.rpc('quick_match', { p_game: game }))
      if (!current) return
      if (error) { setSeeking(0); return setError(roomError(error.message)) }
      const found = data as Room
      if (found.guest_id) { choose(found.code); location.hash = `/oda/${game}/${found.code}`; return setSeeking(0) }
      setWaited(Math.round((Date.now() - began) / 1000))
      waiting.current = found.id
      timer = window.setTimeout(seek, 3500)
    }
    void seek()
    return () => {
      current = false
      clearTimeout(timer)
      if (waiting.current && !location.hash.includes('/oda/' + game + '/')) void db(supabase => supabase.rpc('leave_room', { p_room: waiting.current })).then()
      waiting.current = ''
    }
  }, [seeking, game])
  const waiting = useRef('')
  const [waited, setWaited] = useState(0)

  useEffect(() => {
    setRoom(null)
    setError('')
    setAsking(!!code && !chosen(code))
    // Back from a quick match that never started: look again.
    if (!code && again === game) { setWaited(0); setSeeking(n => n + 1) }
    if (!code || !chosen(code)) return
    let current = true
    // join_room also returns the room to its own host, so reloading the page rejoins it.
    db(supabase => supabase.rpc('join_room', { p_code: code })).then(({ data, error }) => {
      if (!current) return
      if (error) return setError(roomError(error.message))
      const joined = data as Room
      // The room is for a game newer than this open tab. The new page knows it.
      if (!isOnline(joined.game)) {
        location.replace(`#/oda/${joined.game as string}/${code}`)
        location.reload()
      } else if (joined.game !== game) location.replace(`#/oda/${joined.game}/${joined.code}`)
      else setRoom(joined)
    })
    return () => { current = false }
  }, [code, game, attempt])

  async function create() {
    setBusy(true)
    setError('')
    const { data, error } = await db(supabase => supabase.rpc('create_room', { p_game: game }))
    setBusy(false)
    if (error) return setError(roomError(error.message))
    choose((data as Room).code)
    location.hash = `/oda/${game}/${(data as Room).code}`
  }

  function join(event: FormEvent) {
    event.preventDefault()
    if (typed.length !== 5) return
    choose(typed)
    // The same hash fires no event, so ask again directly.
    if (typed === code) setAttempt(n => n + 1)
    else location.hash = `/oda/${game}/${typed}`
  }

  useEffect(() => {
    if (room) return
    function escape(event: KeyboardEvent) { if (event.key === 'Escape') leave('#/') }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [room])

  if (room) return <Table key={room.id} room={room} onExit={() => leave('#/')}/>

  return <div className="lobby" style={theme(game)}><Stage game={game} curtain/><main className="page" data-curtain>
    <a href="#/"><ArrowLeft size={18}/> Ana ekran</a>
    <h1 className="title">{info(game).name}</h1>
    {code && asking ? <>
      <p>Arkadaşın seni bu odaya çağırıyor.</p>
      <button className="btn btn-main" onClick={() => { choose(code); setAttempt(n => n + 1) }}>Odaya katıl</button>
      <p className="hint">{directNote}</p>
    </> : code && !error ? <p role="status">Odaya giriliyor…</p> : seeking ? <>
      <p role="status" className="seeking">{info(game).together ? 'Eş' : 'Rakip'} aranıyor… <b>{waited} sn</b></p>
      {waited >= 20 && <>
        <p>Şu an bekleyen kimse yok. Aramayı açık bırakabilir ya da bu arada {info(game).modes?.includes('bot') ? 'bota karşı' : 'aynı cihazda'} oynayabilirsin.</p>
        <a className="btn btn-main" href={'#/' + game}>{info(game).modes?.includes('bot') ? 'Bota karşı oyna' : 'Aynı cihazda oyna'}</a>
      </>}
      <button className="btn" onClick={() => setSeeking(0)}>Aramayı bırak</button>
    </> : <>
      <button className="btn btn-main" onClick={() => { setError(''); setWaited(0); setSeeking(n => n + 1) }}>Hızlı eşleş</button>
      <button className="btn" disabled={busy} onClick={create}>Arkadaşın için oda kur</button>
      <form onSubmit={join}>
        <input aria-label="Oda kodu" placeholder="Oda kodu" value={typed} maxLength={5} spellCheck={false}
          autoCapitalize="characters" autoCorrect="off" autoComplete="off" inputMode="text" enterKeyHint="go"
          onChange={e => setTyped(e.target.value.toUpperCase().replace(/İ/g, 'I').replace(/[^A-Z0-9]/g, ''))}/>
        <button className="btn" disabled={typed.length !== 5}>Katıl</button>
      </form>
      <p className="hint">{directNote}</p>
      <a className="btn" href={'#/' + game}>{info(game).modes?.includes('karşı') ? 'Aynı cihazda ya da tek başına oyna' : 'Aynı cihazda oyna'}</a>
    </>}
    <p className="error" role="alert">{error}</p>
    {!code && !seeking && !info(game).together && <TopThree game={game}/>}
  </main></div>
}

function Table({ room, onExit }: { room: Room, onExit: () => void }) {
  const { profile } = useMember()
  const side = profile.id === room.host_id ? 0 : 1
  const [rival, setRival] = useState<{ id: string, name: string } | null>(null)
  const [here, setHere] = useState(false)
  const [weak, setWeak] = useState(false)
  const [copied, setCopied] = useState<boolean | null>(null)
  const handlers = useRef(new Set<(message: unknown) => void>())
  const channel = useRef<ReturnType<typeof connect> | null>(null)
  const [link] = useState(() => ({
    send: (message: unknown) => channel.current?.send(message),
    pace: () => channel.current?.pace?.() ?? relayPace,
    listen(handler: (message: unknown) => void) {
      handlers.current.add(handler)
      return () => { handlers.current.delete(handler) }
    },
  }))

  useEffect(() => {
    let current = true
    let asked = ''
    let retry = 0
    async function meet(id: string) {
      const { data: row, error } = await db(supabase => supabase.from('rooms').select('host_id, guest_id').eq('id', room.id).maybeSingle())
      if (!current || asked !== id) return
      if (error || !row) {
        retry = window.setTimeout(meet, 1500, id)
        return
      }
      if (id !== (side ? row.host_id : row.guest_id)) {
        asked = ''
        return
      }
      const { data } = await db(supabase => supabase.from('profiles').select('username').eq('id', id).maybeSingle())
      if (current) setRival({ id, name: data?.username ?? other(room.game) })
    }
    channel.current = connect(room.id, profile.id, {
      onMessage: message => handlers.current.forEach(handler => handler(message)),
      onPeer(id) {
        setHere(!!id)
        if (!id || id === asked) return
        asked = id
        // Presence keys are chosen by the client, so only the other member of the room row counts.
        void meet(id)
      },
      onWeak: setWeak,
    }, {
      fast: room.game === 'neon-sumo' || room.game === 'lazer-hokeyi',
      // Strangers never see each other's address. Anything but a clear "not public" counts as public.
      direct: room.public === false ? { host: !side } : undefined,
    })
    return () => {
      current = false
      clearTimeout(retry)
      channel.current?.close()
    }
  }, [room, profile.id, side])

  // A quick match can pair us with a tab that closed a moment ago. Give it a while, then look again.
  useEffect(() => {
    if (!room.public || rival) return
    const timer = setTimeout(() => {
      again = room.game
      leave('#/oda/' + room.game)
    }, 12000)
    return () => clearTimeout(timer)
  }, [room, rival])

  // Going back must not throw a running match away: the first press only asks.
  const [asking, setAsking] = useState(false)
  useBack(() => !rival || asking ? onExit() : setAsking(true), !asking)
  useAwake(!!rival)
  // The table closes on every way out, the browser's own back included.
  useEffect(() => () => void db(supabase => supabase.rpc('leave_room', { p_room: room.id })).then(), [room.id])

  const invite = `${location.origin}/#/oda/${room.game}/${room.code}`
  const { Game } = games[room.game]
  const canShare = isTouch() && 'share' in navigator

  if (!rival && room.public) return <div className="lobby" style={theme(room.game)}><Stage game={room.game} curtain/><main className="page" data-curtain>
    <h1 className="title">{info(room.game).name}</h1>
    <p role="status" className="seeking">{info(room.game).together ? 'Eş' : 'Rakip'} bulundu, bağlanıyor…</p>
    <button className="btn" onClick={onExit}>Vazgeç</button>
  </main></div>

  if (!rival) return <div className="lobby" style={theme(room.game)}><Stage game={room.game} curtain/><main className="page" data-curtain>
    <h1 className="title">{info(room.game).name}</h1>
    <p>Oda kodu</p>
    <strong className="room-code">{room.code}</strong>
    {canShare && <button className="btn btn-main" onClick={() => {
      // Closing the share sheet rejects too; nothing went wrong then.
      navigator.share({ text: `${info(room.game).name} oynayalım mı? Oda kodu: ${room.code}`, url: invite }).catch(() => {})
    }}><Share2 size={18}/> Daveti paylaş</button>}
    <button className={canShare ? 'btn' : 'btn btn-main'} onClick={() => copyText(invite).then(setCopied)}>
      <Copy size={16}/> {copied ? 'Kopyalandı' : 'Davet linkini kopyala'}
    </button>
    <p className="hint">{invite}</p>
    {copied === false && <p role="alert">Kopyalanamadı. Linki elle seçip kopyala.</p>}
    <p className="hint">{directNote}</p>
    <p role="status">{side ? 'Oda sahibi bekleniyor…' : other(room.game) + ' bekleniyor…'}</p>
    <button className="btn" onClick={onExit}>Odadan çık</button>
  </main></div>

  const names: [string, string] = side ? [rival.name, profile.username] : [profile.username, rival.name]
  // The database records a match only when both players name the same winner.
  const report = async (round: number, winner: 0 | 1) => {
    const { data } = await db(supabase => supabase.from('rooms').select('host_id, guest_id').eq('id', room.id).maybeSingle())
    const id = winner ? data?.guest_id : data?.host_id
    if (!id) return
    await db(supabase => supabase.rpc('report_match', { p_room: room.id, p_round: round, p_winner: id }))
    refreshTop(room.game)
  }
  return <>
    <Suspense fallback={null}><Game key={rival.id} link={{ ...link, roomId: room.id, side, names, report }} onExit={onExit}/></Suspense>
    {asking && <div className="salon-overlay"><section className="salon-panel" role="dialog" aria-label="Odadan çık">
      <h2>Odadan çıkılsın mı?</h2>
      <p>Maç sürüyor. Çıkarsan yarıda kalır.</p>
      <button className="btn btn-main" onClick={() => setAsking(false)}>Maça dön</button>
      <button className="btn" onClick={onExit}>Odadan çık</button>
    </section></div>}
    {!here ? <p className="room-lost" role="status">{other(room.game)} ayrıldı ya da bağlantısı koptu.</p>
      : weak && <p className="room-lost" role="status">Bağlantı zayıf</p>}
  </>
}
