// Username-only sign-up: the address below is internal and never receives mail.
import { createClient } from 'npm:@supabase/supabase-js@2'

const DOMAIN = 'users.games.muhammedalibilgin.com'
const LIMIT_PER_HOUR = 8
const GLOBAL_LIMIT_PER_HOUR = 200

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const reply = (status: number, error?: string) =>
  new Response(JSON.stringify(error ? { error } : { ok: true }), {
    status, headers: { ...cors, 'Content-Type': 'application/json' },
  })

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (req.method !== 'POST') return reply(405, 'method')

  const body = await req.json().catch(() => null)
  const username = typeof body?.username === 'string' ? body.username.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  if (!/^[a-z0-9_]{3,16}$/.test(username)) return reply(400, 'username')
  if (password.length < 8 || password.length > 72) return reply(400, 'password')

  const url = Deno.env.get('SUPABASE_URL')!
  const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const admin = createClient(url, secret, { auth: { persistSession: false } })

  // cf-connecting-ip is set by the edge; the first x-forwarded-for entry can be forged by the caller.
  const ip = req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for')?.split(',').pop()?.trim() ?? 'unknown'
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret.slice(-16) + ip))
  const ipHash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
  const since = new Date(Date.now() - 3600_000).toISOString()
  await admin.from('signup_attempts').delete().lt('created_at', since)
  const { count } = await admin.from('signup_attempts')
    .select('*', { count: 'exact', head: true }).eq('ip_hash', ipHash)
  if ((count ?? 0) >= LIMIT_PER_HOUR) return reply(429, 'rate')
  const total = await admin.from('signup_attempts').select('*', { count: 'exact', head: true })
  if ((total.count ?? 0) >= GLOBAL_LIMIT_PER_HOUR) return reply(429, 'rate')
  await admin.from('signup_attempts').insert({ ip_hash: ipHash })

  const { data: taken } = await admin.from('profiles').select('id').eq('username', username).maybeSingle()
  if (taken) return reply(409, 'taken')

  const { data, error } = await admin.auth.admin.createUser({
    email: `${username}@${DOMAIN}`, password, email_confirm: true,
  })
  if (error || !data.user) {
    return error?.code === 'email_exists' ? reply(409, 'taken') : reply(400, 'create')
  }
  const profile = await admin.from('profiles').insert({ id: data.user.id, username })
  if (profile.error) {
    await admin.auth.admin.deleteUser(data.user.id)
    return reply(409, 'taken')
  }
  return reply(200)
})
