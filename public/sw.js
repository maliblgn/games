// Pages come from the network first, so a release is seen at once. Files under /assets/ carry
// a hash in their name and never change, so they come from the cache.
const cacheName = 'salon-1'
// The name without its hash says which file of an older release a new one replaces.
const stem = path => path.replace(/-[\w-]{8}(\.\w+)$/, '$1')

// On a metered connection: the files this page needs and new versions of the ones used here before.
async function used(files, needs, page, seen) {
  const html = await page.clone().text()
  const before = new Set(seen.map(stem))
  const wanted = new Set(files.filter(path => html.includes(path) || before.has(stem(path))))
  for (const path of wanted) for (const next of needs[path] ?? []) wanted.add(next)
  return [...wanted]
}

// The stored page only changes once every file it needs is stored too; until then the previous
// release stays whole and keeps working offline.
let work = Promise.resolve()
const refresh = (seen = []) => work = work.then(async () => {
  const cache = await caches.open(cacheName)
  const page = await fetch('/', { cache: 'no-store' })
  const { files, needs } = await (await fetch('/offline.json', { cache: 'no-store' })).json()
  const have = new Set((await cache.keys()).map(request => new URL(request.url).pathname))
  const wanted = navigator.connection?.saveData ? await used(files, needs, page, [...have, ...seen]) : files
  await cache.addAll(wanted.filter(path => !have.has(path)))
  if (!page.ok) return
  await cache.put('/', page)
  for (const path of have) if (path.startsWith('/assets/') && !files.includes(path)) await cache.delete(path)
}).catch(() => {})

self.addEventListener('install', event => {
  self.skipWaiting()
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(['/icon.svg', '/manifest.webmanifest'])))
})
self.addEventListener('activate', event => { event.waitUntil(self.clients.claim()) })
// Sent by the page once it has loaded and gone quiet, with what it fetched before this worker did.
self.addEventListener('message', event => { if (event.data?.type === 'refresh') event.waitUntil(refresh(event.data.seen)) })

self.addEventListener('fetch', event => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin) return
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => await caches.match('/', { ignoreVary: true }) ?? Response.error()))
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(caches.match(request, { ignoreVary: true }).then(async found => {
      if (found) return found
      const response = await fetch(request)
      if (response.ok) {
        const copy = response.clone()
        event.waitUntil(caches.open(cacheName).then(cache => cache.put(request, copy)))
      }
      return response
    }))
  }
})
