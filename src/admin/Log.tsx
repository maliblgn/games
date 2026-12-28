import { useList } from '../online/useList'
import { type Entry, rpc } from './api'
import { Problem } from './Problem'
import { actionName, clock, dayOf, dayTitle, detailText, groupBy } from './words'

export function Log() {
  const { rows, more, error, busy, next, again } = useList<Entry, { rows: Entry[], more: boolean }>('', row => row.id, (_, last) => rpc('admin_log_list', { p_before: last?.id ?? null }))
  return <>
    <div className="admin-head"><h2>İşlemler</h2><p>Yönetimden yapılan her değişiklik burada kalır.</p></div>
    <div className="flow">{!rows ? error ? <Problem why={error} onRetry={() => again()}/> : <div className="admin-wait" role="status">Yükleniyor…</div>
      : !rows.length ? <p>Henüz işlem yapılmadı.</p>
      : [...groupBy(rows, row => dayOf(row.at))].map(([day, list]) => <section key={day}><h3>{dayTitle(day)}</h3>
        <ul>{list.map(row => {
          const detail = detailText(row.detail)
          return <li key={row.id}><time dateTime={row.at}>{clock(row.at)}</time>
            <p><b>{row.actor ?? 'Silinmiş yönetici'}</b>{row.target && <>, <a href={'#/yonetim/oyuncu/' + row.target}>{row.target}</a>:</>} {actionName(row.action)}{detail && <small> {detail}</small>}</p></li>
        })}</ul></section>)}
    </div>
    {rows && error && <Problem why={error} onRetry={() => again()}/>}
    {more && !error && <button className="btn admin-more" disabled={busy} onClick={next}>{busy ? 'Yükleniyor…' : 'Daha fazla yükle'}</button>}
  </>
}
