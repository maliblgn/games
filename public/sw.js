// Pages come from the network first, so a release is seen at once. Files under /assets/ carry
// a hash in their name and never change, so they come from the cache.
const cacheName = 'salon-1'

async function fill() {
  const cache = await caches.open(cacheName)
  const list = await (await fetch('/offline.json', { cache: 'no-store' })).json()
  const have = new Set((await cache.keys()).map(request => new URL(request.url).pathname))
  await Promise.all(list.filter(path => !have.has(path)).map(path => cache.add(path).catch(() => {})))
  for (const path of have) if (path.startsWith('/assets/') && !list.includes(path)) await cache.delete(path)
}

self.addEventListener('install', event => {
  self.skipWaiting()
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(['/', '/icon.svg', '/manifest.webmanifest'])))
})
self.addEventListener('activate', event => { event.waitUntil(self.clients.claim().then(fill).catch(() => {})) })

self.addEventListener('fetch', event => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin) return
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      if (response.ok && url.pathname === '/') {
        const copy = response.clone()
        event.waitUntil(caches.open(cacheName).then(cache => cache.put('/', copy)).then(fill).catch(() => {}))
      }
      return response
    }).catch(async () => await caches.match('/') ?? Response.error()))
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(caches.match(request).then(found => found ?? fetch(request)))
  }
})
