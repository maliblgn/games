import { gameName, gameOf } from '../games/catalog'
import { today } from '../salon/program'
import { describe } from '../salon/achievements'
import { withSuffix } from '../shared/turkish'
import type { Move } from './api'

export function groupBy<T>(list: T[], key: (item: T) => string) {
  const groups = new Map<string, T[]>()
  for (const item of list) groups.set(key(item), [...groups.get(key(item)) ?? [], item])
  return groups
}

const zone = 'Europe/Istanbul'
export const number = (value: number) => value.toLocaleString('tr')
export const clock = (at: string) => new Date(at).toLocaleTimeString('tr', { timeZone: zone, hour: '2-digit', minute: '2-digit' }).replace(':', '.')
export const dayOf = (at: string) => today(new Date(at))
export const shortDay = (day: string) => new Date(day).toLocaleDateString('tr', { timeZone: zone, day: 'numeric', month: 'short' })
export const longDay = (day: string) => new Date(day).toLocaleDateString('tr', { timeZone: zone, day: 'numeric', month: 'long', weekday: 'long' })
export const fullDate = (at: string) => new Date(at).toLocaleDateString('tr', { timeZone: zone, day: 'numeric', month: 'long', year: 'numeric' })

export function dayTitle(day: string, now = new Date()) {
  if (day === today(now)) return 'Bugün'
  if (day === today(new Date(now.getTime() - 864e5))) return 'Dün'
  return longDay(day)
}
export function ago(at: string | null, now = Date.now()) {
  if (!at) return 'hiç'
  const minutes = Math.floor((now - Date.parse(at)) / 60_000)
  if (minutes < 1) return 'az önce'
  if (minutes < 60) return minutes + ' dk önce'
  if (minutes < 1440) return Math.floor(minutes / 60) + ' saat önce'
  return minutes < 43_200 ? Math.floor(minutes / 1440) + ' gün önce' : shortDay(at)
}
export function duration(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  return [minutes && minutes + ' dk', (seconds % 60 || !minutes) && seconds % 60 + ' sn'].filter(Boolean).join(' ')
}

const places: Record<string, string> = { ana: 'Ana ekran', siralama: 'Sıralama', program: 'Günün Programı', profil: 'Profil', yonetim: 'Yönetim' }
export const placeName = (place: string) => places[place] ?? gameName(place)

export const kinds = { kayit: 'Kayıt', giris: 'Giriş', oyun: 'Oyun açma', tur: 'Tur', oda: 'Oda', mac: 'Maç', basarim: 'Başarım' } as const

// What happened, to be read right after the player's name; more is the small print.
export function tell({ kind, game, value, detail }: Move): { text: string, more?: string } {
  const played = game ? gameName(gameOf(game)) : ''
  const at = played && withSuffix(played, 'in')
  const mode = game === 'glitch-matrix-classic' ? 'klasik kipte ' : game === 'glitch-matrix-ordered' ? 'sıralı kipte ' : ''
  if (kind === 'kayit') return { text: ' hesap açtı' }
  if (kind === 'giris') return { text: ' siteye girdi' }
  if (kind === 'oyun') return { text: played ? `, ${withSuffix(played, 'object')} açtı` : ' bir oyun açtı' }
  if (kind === 'tur') {
    const more = [detail?.act && detail.act + '. perde', detail?.seconds && duration(detail.seconds)].filter(Boolean).join(', ')
    const result = mode ? `${mode}${number(value ?? 0)}. seviyeye ulaştı` : `${number(value ?? 0)} puan yaptı`
    return { text: `, ${at} ${result}`, more: more || undefined }
  }
  if (kind === 'oda') {
    if (detail?.step === 'katildi') return { text: `, ${at} ${detail.quick ? 'hızlı eşleşmeyle rakip buldu' : 'bir odaya katıldı'}` }
    return { text: `, ${at} ${detail?.quick ? 'hızlı eşleşme aradı' : 'oda kurdu'}` }
  }
  if (kind === 'mac') {
    if (detail?.won) return { text: `, ${at} ${detail.rival ? withSuffix(detail.rival, 'object') : 'silinmiş bir hesabı'} yendi` }
    return { text: `, ${at} ${detail?.rival ? withSuffix(detail.rival, 'to') : 'silinmiş bir hesaba'} yenildi` }
  }
  if (kind === 'basarim') {
    const [title, how] = describe(detail?.id ?? '')
    return { text: `, “${title}” başarımını kazandı`, more: how || undefined }
  }
  return { text: ' bir hareket yaptı' }
}

const actions: Record<string, string> = {
  password: 'yeni şifre verdi', suspend: 'askıya aldı', restore: 'askıyı kaldırdı', rename: 'adını değiştirdi',
  remove_best: 'skorunu sildi', close_room: 'odayı kapattı', announce: 'duyuru yayınladı',
}
// The log is evidence: a word this page does not know is shown as it was written.
export const actionName = (action: string) => actions[action.replace(/^admin_/, '')] ?? action
const fields: Record<string, string> = { score: 'puan', to: 'yeni adı', from: 'eski adı', text: 'metin', until: 'bitiş', code: 'oda' }
export function detailText(detail: unknown): string {
  if (detail === null || detail === undefined || detail === '') return ''
  if (typeof detail !== 'object') return String(detail)
  return Object.entries(detail).filter(([, value]) => value !== null && value !== '')
    .map(([key, value]) => key === 'game' ? gameName(String(value)) : `${fields[key] ?? key}: ${typeof value === 'object' ? JSON.stringify(value) : value}`).join(', ')
}
