import { expect, test } from 'vitest'
import source from '../public/sw.js?raw'

const origin = 'https://salon.example'
const needs = { '/assets/kule-bbbbbbbb.js': ['/assets/Solo-bbbbbbbb.js'] }
const files = ['/assets/index-bbbbbbbb.js', '/assets/kule-bbbbbbbb.js', '/assets/Solo-bbbbbbbb.js', '/assets/topak-bbbbbbbb.js']
const html = '<script src="/assets/index-bbbbbbbb.js">'

function worker({ stored = [] as string[], saveData = false, broken = '' } = {}) {
  const path = (request: string | { url: string }) => new URL(typeof request === 'string' ? request : request.url, origin).pathname
  const cache = new Map<string, string>(stored.map(p => [p, p === '/' ? 'old page' : p]))
  const handlers: Record<string, (event: object) => void> = {}
  const store = {
    keys: async () => [...cache.keys()].map(p => ({ url: origin + p })),
    addAll: async (paths: string[]) => {
      if (paths.includes(broken)) throw new Error('offline')
      paths.forEach(p => cache.set(p, p))
    },
    put: async (request: string | { url: string }, response: Response) => { cache.set(path(request), await response.text()) },
    delete: async (p: string) => cache.delete(p),
  }
  const self = { addEventListener: (name: string, run: (event: object) => void) => { handlers[name] = run }, skipWaiting() {}, clients: { claim: async () => {} } }
  const caches = { open: async () => store, match: async (request: string | { url: string }) => cache.has(path(request)) ? new Response(cache.get(path(request))) : undefined }
  const fetch = async (request: string | { url: string }) => new Response(path(request) === '/' ? html : path(request) === '/offline.json' ? JSON.stringify({ files, needs }) : 'from network')
  new Function('self', 'caches', 'fetch', 'navigator', 'location', source)(self, caches, fetch, { connection: { saveData } }, { origin })
  async function send(name: string, event: object) {
    const waits: Promise<unknown>[] = []
    let answer: Promise<unknown> | undefined
    handlers[name]({ ...event, waitUntil: (p: Promise<unknown>) => waits.push(p), respondWith: (p: Promise<unknown>) => { answer = p } })
    await answer
    await Promise.all(waits)
  }
  return { cache, send, refresh: (seen: string[] = []) => send('message', { data: { type: 'refresh', seen } }) }
}

const old = ['/', '/assets/index-aaaaaaaa.js', '/assets/kule-aaaaaaaa.js']

test('the whole release is stored before the page, and the old files go', async () => {
  const { cache, refresh } = worker({ stored: old })
  await refresh()
  expect([...cache.keys()].sort()).toEqual(['/', ...files].sort())
  expect(cache.get('/')).toBe(html)
})

test('a download that breaks off leaves the previous release whole', async () => {
  const { cache, refresh } = worker({ stored: old, broken: '/assets/topak-bbbbbbbb.js' })
  await refresh()
  expect([...cache.keys()].sort()).toEqual([...old].sort())
  expect(cache.get('/')).toBe('old page')
})

test('saving data fetches only the page and the games played here, with what they need', async () => {
  const { cache, refresh } = worker({ stored: old, saveData: true })
  await refresh()
  expect([...cache.keys()].sort()).toEqual(['/', '/assets/Solo-bbbbbbbb.js', '/assets/index-bbbbbbbb.js', '/assets/kule-bbbbbbbb.js'])
})

test('a first visit on a metered connection stores what the page had already fetched', async () => {
  const { cache, refresh } = worker({ saveData: true })
  await refresh(['/assets/topak-bbbbbbbb.js', '/elsewhere'])
  expect([...cache.keys()].sort()).toEqual(['/', '/assets/index-bbbbbbbb.js', '/assets/topak-bbbbbbbb.js'])
})

test('a file is kept the first time it is used', async () => {
  const { cache, send } = worker()
  await send('fetch', { request: { url: origin + '/assets/mayin-bbbbbbbb.js', method: 'GET', mode: 'cors' } })
  expect(cache.get('/assets/mayin-bbbbbbbb.js')).toBe('from network')
})
