// The panel's account actions. They need the service key, so they run here and not in the browser,
// and each one asks for the staff member's own password again.
import { createClient } from 'npm:@supabase/supabase-js@2'

const DOMAIN = 'users.games.muhammedalibilgin.com'
const FOREVER = '876000h'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const answer = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
const refuse = (status: number, error: string) => answer(status, { error })

// Twelve characters that are easy to type on a phone and hard to misread: about 59 bits.
function temporaryPassword(): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'
  const limit = 256 - (256 % alphabet.length)
  for (;;) {
    let text = ''
    while (text.length < 12) {
      const [byte] = crypto.getRandomValues(new Uint8Array(1))
      if (byte < limit) text += alphabet[byte % alphabet.length]
    }
    if (/[a-z]/.test(text) && /[0-9]/.test(text)) return text
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (req.method !== 'POST') return refuse(405, 'method')
  try {
    return await handle(req)
  } catch {
    return refuse(500, 'failed')
  }
})

async function handle(req: Request): Promise<Response> {
  const url = Deno.env.get('SUPABASE_URL')!
  const stateless = { auth: { persistSession: false, autoRefreshToken: false } }
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, stateless)

  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? ''
  if (!token) return refuse(401, 'auth')
  const { data: { user: caller } } = await admin.auth.getUser(token)
  if (!caller?.email) return refuse(401, 'auth')

  const staff = await admin.from('staff').select('user_id').eq('user_id', caller.id).maybeSingle()
  if (staff.error) return refuse(500, 'failed')
  if (!staff.data) return refuse(403, 'not allowed')

  const body = await req.json().catch(() => null)
  const text = (value: unknown) => typeof value === 'string' ? value : ''
  const action = text(body?.action)
  const username = text(body?.username).trim().toLowerCase()
  const password = text(body?.password)
  const to = text(body?.to).trim().toLowerCase()
  if (!['password', 'suspend', 'restore', 'rename'].includes(action)) return refuse(400, 'failed')
  if (action === 'rename' && !/^[a-z0-9_]{3,16}$/.test(to)) return refuse(400, 'username')
  if (!password) return refuse(403, 'password')

  const slot = await admin.rpc('take_admin_attempt', { p_user: caller.id })
  if (slot.error) return refuse(500, 'failed')
  if (slot.data === null) return refuse(429, 'rate')

  // A client of its own: signing in on "admin" would replace the service key with this session.
  const check = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, stateless)
  const signIn = await check.auth.signInWithPassword({ email: caller.email, password })
  if (signIn.error?.code === 'invalid_credentials') return refuse(403, 'password')
  // Only an answer that says nothing about the password gives the attempt back.
  const { status = 0 } = signIn.error ?? {}
  if (!signIn.error || status === 429 || status >= 500) await admin.rpc('return_admin_attempt', { p_id: slot.data })
  if (signIn.error) return refuse(500, 'failed')
  await check.auth.signOut({ scope: 'local' })

  const found = await admin.from('profiles').select('id, username, suspended_at').eq('username', username).maybeSingle()
  if (found.error) return refuse(500, 'failed')
  if (!found.data) return refuse(404, 'missing')
  const target = found.data
  const guarded = await admin.from('staff').select('user_id').eq('user_id', target.id).maybeSingle()
  if (guarded.error) return refuse(500, 'failed')
  if (guarded.data) return refuse(403, 'protected')

  if (action === 'rename') {
    const taken = await admin.from('profiles').select('id').eq('username', to).maybeSingle()
    if (taken.error) return refuse(500, 'failed')
    if (taken.data) return refuse(409, 'taken')
  }

  const temporary = action === 'password' ? temporaryPassword() : undefined
  const change = action === 'password' ? { password: temporary }
    : action === 'rename' ? { email: `${to}@${DOMAIN}`, email_confirm: true }
    : { ban_duration: action === 'suspend' ? FOREVER : 'none' }
  // A lost answer may hide a change that was made, so the profile is read again and Auth is made to
  // match it. True when the profile already is as asked. Without that reading nothing is touched.
  const settle = async (): Promise<boolean> => {
    const now = await admin.from('profiles').select('username, suspended_at').eq('id', target.id).maybeSingle()
    if (now.error || !now.data) return false
    const { username: name, suspended_at: suspended } = now.data
    await admin.auth.admin.updateUserById(target.id, action === 'rename'
      ? { email: `${name}@${DOMAIN}`, email_confirm: true } : { ban_duration: suspended ? FOREVER : 'none' })
    return action === 'rename' ? name === to : !!suspended === (action === 'suspend')
  }

  const auth = await admin.auth.admin.updateUserById(target.id, change)
  if (auth.error) {
    if (auth.error.code === 'email_exists') return refuse(409, 'taken')
    // An old password cannot be put back; the owner asks for another one.
    if (action === 'password') return refuse(500, 'unsure')
    await settle()
    return refuse(500, 'failed')
  }
  const applied = await admin.rpc('staff_apply', { p_actor: caller.id, p_target: target.id, p_action: action, p_from: target.username, p_to: action === 'rename' ? to : null })
  if (applied.error) {
    if (action === 'password') return refuse(500, 'unsure')
    if (!await settle()) return applied.error.code === '23505' ? refuse(409, 'taken') : refuse(500, 'failed')
  }
  return answer(200, temporary ? { ok: true, temporary } : { ok: true })
}
