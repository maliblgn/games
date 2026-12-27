import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'
import { AuthGate } from './AuthGate'
import { storageKey, storedSession } from './client'
import { statusOf, visitor } from './session'

vi.mock('../stage/Stage', () => ({ Stage: () => null }))

const store = (value: string | null) => vi.stubGlobal('localStorage', { getItem: (key: string) => key === storageKey ? value : null })
const session = JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_at: 1, user: { id: 'u1', email: 'ada@users.example' } })
const open = () => renderToStaticMarkup(<AuthGate><p>salon</p></AuthGate>)
afterEach(() => vi.unstubAllGlobals())

test('without a session every address opens on the form that makes an account', () => {
  store(null)
  const page = open()
  expect(page).not.toContain('salon</p>')
  expect(page).toMatch(/aria-pressed="true"[^>]*>Hesap oluştur/)
  expect(page.match(/<input/g)).toHaveLength(2)
  expect(page).not.toMatch(/[Hh]esapsız da|Ana ekran/)
})

test('a stored session shows the app at once, before the library or the network', () => {
  store(session)
  expect(open()).toContain('<p>salon</p>')
  expect(storedSession()).toEqual({ id: 'u1', username: 'ada' })
})

test('a damaged store counts as no session', () => {
  store('{')
  expect(storedSession()).toBeNull()
})

test('an expired session without a connection keeps the same person signed in', () => {
  const kept = visitor(null, { id: 'u1', username: 'ada' })
  expect(kept).toEqual({ id: 'u1', live: false })
  expect(statusOf(kept.id, undefined, true)).toBe('failed')
})

test('only an empty store signs out, and a session is loading until its profile is here', () => {
  expect(statusOf(visitor(null, null).id, 'u1', false)).toBe('guest')
  expect(statusOf('u1', undefined, false)).toBe('loading')
  expect(statusOf('u1', 'u1', true)).toBe('member')
})
