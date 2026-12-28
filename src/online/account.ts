import { db, getSupabase } from './client'
import { read, write } from '../shared/storage'

export type Profile = { id: string, username: string, avatar: string }

const messages: Record<string, string> = {
  username: 'Kullanıcı adı 3-16 karakter olmalı: a-z, 0-9 ve alt çizgi.',
  password: 'Şifre en az 8 karakter olmalı.',
  taken: 'Bu kullanıcı adı alınmış.',
  rate: 'Çok fazla deneme yapıldı. Bir saat sonra tekrar dene.',
  login: 'Kullanıcı adı veya şifre hatalı.',
  banned: 'Bu hesap askıya alındı.',
  same_password: 'Bu zaten şu anki şifren. Başka bir şifre seç.',
  weak_password: 'Bu şifre çok kolay. Daha uzun ya da daha karışık bir şifre seç.',
  reauthentication_needed: 'Güvenlik için önce çıkış yapıp yeniden gir, sonra şifreni değiştir.',
  over_request_rate_limit: 'Çok fazla deneme yapıldı. Biraz sonra tekrar dene.',
}
const generic = 'Sunucuya ulaşılamadı. Tekrar dene.'

export const normalize = (username: string) => username.trim().toLowerCase()

export function validate(username: string, password: string) {
  if (!/^[a-z0-9_]{3,16}$/.test(normalize(username))) return messages.username
  if (password.length < 8 || password.length > 72) return messages.password
  return ''
}

export async function login(username: string, password: string) {
  const { error } = await db(supabase => supabase.auth.signInWithPassword({
    email: `${normalize(username)}@users.games.muhammedalibilgin.com`, password,
  }))
  if (!error) return ''
  const code = 'code' in error ? error.code : ''
  return code === 'invalid_credentials' ? messages.login : code === 'user_banned' ? messages.banned : generic
}

// Asks for the old one too: a phone left open must not be enough to take an account over.
export async function changePassword(username: string, current: string, password: string) {
  if (password.length < 8 || password.length > 72) return messages.password
  const refused = await login(username, current)
  if (refused) return refused === messages.login ? 'Şu anki şifren hatalı.' : refused
  const { error } = await db(supabase => supabase.auth.updateUser({ password }))
  if (!error) return ''
  return messages['code' in error ? String(error.code) : ''] ?? generic
}

// Members from before the current privacy text are told about it once on each device.
const privacyKey = (name: string) => 'salon:privacy-2:' + name
export const knowsPrivacy = (name: string) => read(privacyKey(name)) === 'yes'
export const learnPrivacy = (name: string) => { write(privacyKey(name), 'yes') }

export async function register(username: string, password: string) {
  const { error } = await db(supabase => supabase.functions.invoke('register', {
    body: { username: normalize(username), password },
  }))
  if (!error) {
    learnPrivacy(normalize(username))
    return login(username, password)
  }
  // The function answered and refused; anything else never reached it.
  if (!('name' in error && error.name === 'FunctionsHttpError')) return generic
  const body = await error.context.json().catch(() => null)
  return messages[body?.error] ?? generic
}

export async function logout() {
  await (await getSupabase()).auth.signOut({ scope: 'local' })
}

export async function deleteAccount() {
  const { error } = await db(supabase => supabase.rpc('delete_account'))
  if (error) return false
  await logout()
  return true
}

export async function saveAvatar(id: string, avatar: string) {
  const { error } = await db(supabase => supabase.from('profiles').update({ avatar }).eq('id', id))
  return !error
}
