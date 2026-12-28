import { db, reason, type Reason } from '../online/client'

export type Online = { username: string, avatar: string, place: string, seen_at: string, touch: boolean }
export type Day = { day: string, visitors: number, signups: number, runs: number, matches: number }
export type Overview = {
  online: Online[], today: Omit<Day, 'day'>, days: Day[], hours: { dow: number, hour: number, count: number }[],
  games: { game: string, runs: number, players: number }[], perf: Speed[],
}
export type Speed = { place: string, fps: number, load: number, quality: number, runs: number }
export type Kind = 'kayit' | 'giris' | 'oyun' | 'tur' | 'oda' | 'mac' | 'basarim'
export type Move = {
  id: number, at: string, username: string, avatar: string, kind: Kind, game: string | null, value: number | null, touch: boolean | null,
  detail: { act?: number, seconds?: number, step?: 'kurdu' | 'katildi', quick?: boolean, won?: boolean, rival?: string | null, id?: string } | null,
}
export type Player = {
  username: string, avatar: string, created_at: string, seen_at: string | null, online: boolean, runs: number, points: number,
  wins: number, losses: number, suspended_at: string | null, badges: string[],
}
export type Person = {
  username: string, avatar: string, created_at: string, seen_at: string | null, online: boolean, suspended_at: string | null, badges: string[],
  points: number, place: number | null, tickets: number, runs: number,
  records: { game: string, score: number, reached_at: string, runs: number }[],
  matches: { game: string, created_at: string, won: boolean, rival: string | null }[],
  rooms: { id: string, game: string, code: string, created_at: string, rival: string | null }[],
}
export type Entry = { id: number, at: string, actor: string | null, action: string, target: string | null, detail: unknown }

export const rpc = (name: string, args: object = {}) => db(supabase => supabase.rpc(name, args))

export const problems: Record<Reason, string> = {
  missing: 'Bu bölüm sunucuda henüz açılmadı.', denied: 'Bu sayfa yalnız site sahibine açık.', failed: 'Yüklenemedi. Bağlantını kontrol et.',
}
export async function act(name: string, args: object) {
  const { error } = await rpc(name, args)
  const why = reason(error)
  return why ? why === 'failed' ? 'Yapılamadı. Tekrar dene.' : problems[why] : ''
}

export type Deed = 'password' | 'suspend' | 'restore' | 'rename'
const refusals: Record<string, string> = {
  auth: 'Oturumun kapanmış. Yeniden giriş yap.', 'not allowed': problems.denied, password: 'Kendi şifreni yanlış yazdın.',
  rate: 'Çok fazla deneme yapıldı. Biraz sonra tekrar dene.', taken: 'Bu kullanıcı adı alınmış.',
  username: 'Kullanıcı adı 3-16 karakter olmalı: a-z, 0-9 ve alt çizgi.', missing: 'Bu oyuncu artık yok.',
  unsure: 'Şifre değişmiş olabilir ama işlem tamamlanmadı. Bir kez daha yeni şifre ver.',
  protected: 'Yönetici hesabında bu işlem yapılamaz.',
}
export async function manage(body: { action: Deed, username: string, password: string, to?: string }): Promise<{ problem: string, temporary?: string }> {
  const { data, error } = await db(supabase => supabase.functions.invoke('yonetim', { body }))
  if (!error) return { problem: '', temporary: (data as { temporary?: string } | null)?.temporary }
  if (!('name' in error && error.name === 'FunctionsHttpError')) return { problem: 'Sunucuya ulaşılamadı. Tekrar dene.' }
  const answer = await error.context.json().catch(() => null)
  return { problem: refusals[answer?.error] ?? 'İşlem yapılamadı. Tekrar dene.' }
}
