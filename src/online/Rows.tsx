import { Avatar } from './Avatar'

export type Row = { place: number, username: string, avatar: string, score: number, is_me: boolean }

export function Rows({ rows, unit, empty }: { rows: Row[], unit: string, empty: string }) {
  if (!rows.length) return <p>{empty}</p>
  return <table>
    <thead><tr><th>Sıra</th><th>Oyuncu</th><th>{unit}</th></tr></thead>
    <tbody>{rows.map(row => <tr key={row.username} className={row.is_me ? 'me' : ''}>
      <td>{row.place}</td><td><a href={'#/profil/' + row.username}><Avatar value={row.avatar} size={18}/> {row.username}</a></td><td>{row.score.toLocaleString('tr')}</td>
    </tr>)}</tbody>
  </table>
}
