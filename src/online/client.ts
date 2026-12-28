import type { SupabaseClient } from '@supabase/supabase-js'
import { read } from '../shared/storage'

// The anon key is public by design; row level security guards the data.
export const url = 'https://wisjoyribpyzzbbvjjxg.supabase.co'
export const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indpc2pveXJpYnB5enpiYnZqanhnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0OTQwNTUsImV4cCI6MjExMzA3MDA1NX0.L4-CyBx_zn2291uLo6O2YzRJ2ujWeAu9wjMLMzMAlqo'
// The library's own default, named here because the first paint reads it before the library is loaded.
export const storageKey = 'sb-wisjoyribpyzzbbvjjxg-auth-token'

let client: Promise<SupabaseClient> | null = null
export function getSupabase() {
  return client ??= import('@supabase/supabase-js')
    .then(({ createClient }) => createClient(url, anonKey, { auth: { storageKey } }))
    .catch(error => { client = null; throw error })
}

// One request. A library that cannot be loaded reads like any other failed request.
export function db<T>(run: (supabase: SupabaseClient) => PromiseLike<T>) {
  return getSupabase().then(run, (error: unknown) => ({ data: null, error: { message: String(error) } }))
}

// Why a request failed. 'missing': the server does not have the function yet.
export type Reason = 'missing' | 'denied' | 'failed'
export function reason(error: { message: string, code?: string } | null): Reason | null {
  if (!error) return null
  if (error.code === 'PGRST202' || error.message.includes('Could not find the function')) return 'missing'
  return error.message.includes('not allowed') ? 'denied' : 'failed'
}

export type Stored = { id: string, username: string }
export function storedSession(): Stored | null {
  try {
    const user = JSON.parse(read(storageKey) ?? 'null')?.user
    return user?.id ? { id: user.id, username: String(user.email ?? '').split('@')[0] } : null
  } catch { return null }
}
