import { useAccount } from '../online/AuthGate'
import { Avatar } from '../online/Avatar'
import { Badges } from '../online/Badges'
import { unitOf } from '../online/ranking'
import { isOnline } from '../online/rooms'
import { useTop } from '../online/top'
import './top-three.css'

// The first three of a game under its Start button. Its space is held from the first paint, so
// nothing moves when the answer comes; without a connection or an answer it is simply not seen.
export function TopThree({ game }: { game: string }) {
  const { status } = useAccount()
  const { top, lost } = useTop(game, status === 'member')
  const rows = top?.rows.slice(0, 3) ?? []
  const me = top?.me
  const unit = isOnline(game) ? 'galibiyet' : unitOf(game)
  return <aside className="top-three" aria-label="İlk üç" data-ready={!!top} data-lost={lost || (!top && navigator.onLine === false)}>
    <ol>{[0, 1, 2].map(i => {
      const row = rows[i]
      return <li key={i} data-me={row?.is_me}>{row ? <><b>{row.place}</b><Avatar value={row.avatar} size={18}/><span>{row.username}</span><Badges list={row.badges}/>
        <strong>{row.value.toLocaleString('tr')}</strong></> : top && <><b>{i + 1}</b><span>{!rows.length && !i ? 'Henüz kimse yok, ilk sen ol' : 'Boş'}</span></>}</li>
    })}</ol>
    <p><span>{!top ? '' : me ? `${me.place}. sıradasın, ${me.value.toLocaleString('tr')} ${unit}` : rows.length ? 'Henüz sıralamada değilsin' : ''}</span>
      <a href={'#/siralama/' + game}>Tüm sıralama</a></p>
  </aside>
}
