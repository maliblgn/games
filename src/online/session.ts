import type { Stored } from './client'

export type Status = 'loading' | 'guest' | 'member' | 'failed'

// What an auth event says about the visitor. Offline with an expired token the library reports
// no session but keeps it stored: that is still the same person. Only an empty store signs out.
export function visitor(session: { user: { id: string } } | null, stored: Stored | null) {
  if (session) return { id: session.user.id, live: true }
  return { id: stored?.id ?? null, live: false }
}

export function statusOf(userId: string | null, profileId: string | undefined, failed: boolean): Status {
  if (userId === null) return 'guest'
  if (profileId === userId) return 'member'
  return failed ? 'failed' : 'loading'
}
