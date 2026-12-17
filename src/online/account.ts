import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from './client'

export type Profile = { id: string, username: string, avatar: string }

const messages: Record<string, string> = {
  username: 'Kullanıcı adı 3-16 karakter olmalı: a-z, 0-9 ve alt çizgi.',
  password: 'Şifre en az 8 karakter olmalı.',
  taken: 'Bu kullanıcı adı alınmış.',
  rate: 'Çok fazla deneme yapıldı. Bir saat sonra tekrar dene.',
  login: 'Kullanıcı adı veya şifre hatalı.',
}
const generic = 'Sunucuya ulaşılamadı. Tekrar dene.'

export const normalize = (username: string) => username.trim().toLowerCase()

export function validate(username: string, password: string) {
  if (!/^[a-z0-9_]{3,16}$/.test(normalize(username))) return messages.username
  if (password.length < 8 || password.length > 72) return messages.password
  return ''
}

export async function login(username: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({
    email: `${normalize(username)}@users.games.muhammedalibilgin.com`, password,
  })
  if (!error) return ''
  return error.code === 'invalid_credentials' ? messages.login : generic
}

export async function register(username: string, password: string) {
  const { error } = await supabase.functions.invoke('register', {
    body: { username: normalize(username), password },
  })
  if (!error) return login(username, password)
  if (!(error instanceof FunctionsHttpError)) return generic
  const body = await error.context.json().catch(() => null)
  return messages[body?.error] ?? generic
}

export async function logout() {
  await supabase.auth.signOut({ scope: 'local' })
}

export async function deleteAccount() {
  const { error } = await supabase.rpc('delete_account')
  if (error) return false
  await logout()
  return true
}

export async function saveAvatar(id: string, avatar: string) {
  const { error } = await supabase.from('profiles').update({ avatar }).eq('id', id)
  return !error
}
