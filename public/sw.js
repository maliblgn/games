// Pages come from the network first, so a release is seen at once. Files under /assets/ carry
// a hash in their name and never change, so they come from the cache.
const cacheName = 'salon-1'

// The stored page only changes once every file it needs is stored too; until then the previous
// release stays whole and keeps working offline.
let work = Promise.resolve()
const refresh = () => work = work.then(async () => {
  const cache = await caches.open(cacheName)
  const page = await fetch('/', { cache: 'no-store' })
  const list = await (await fetch('/offline.json', { cache: 'no-store' })).json()
  const have = new Set((await cache.keys()).map(request => new URL(request.url).pathname))
  await cache.addAll(list.filter(path => !have.has(path)))
  if (!page.ok) return
  await cache.put('/', page)
  for (const path of have) if (path.startsWith('/assets/') && !list.includes(path)) await cache.delete(path)
}).catch(() => {})

self.addEventListener('install', event => {
  self.skipWaiting()
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(['/icon.svg', '/manifest.webmanifest'])))
})
self.addEventListener('activate', event => { event.waitUntil(self.clients.claim().then(refresh)) })

self.addEventListener('fetch', event => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin) return
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      event.waitUntil(refresh())
      return response
    }).catch(async () => await caches.match('/', { ignoreVary: true }) ?? Response.error()))
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(caches.match(request, { ignoreVary: true }).then(found => found ?? fetch(request)))
  }
})
