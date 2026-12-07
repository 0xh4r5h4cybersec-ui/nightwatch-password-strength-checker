/* global BUILD_VERSION, BUILD_ASSETS */
/* The build supplies the content version and exact static asset allowlist. */
const scope = self.registration.scope
const cachePrefix = `nightwatch-shell:${scope}:`
const cacheName = cachePrefix + BUILD_VERSION
const shellUrl = new URL('index.html', scope).href
const allowed = new Set(BUILD_ASSETS.map((file) => new URL(file, scope).href))

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) =>
        cache.addAll(
          [...allowed].map(
            (url) => new Request(url, { cache: 'reload', redirect: 'error' }),
          ),
        ),
      )
      .catch(async (error) => {
        await caches.delete(cacheName)
        throw error
      }),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(async (keys) => {
      await Promise.all(
        keys
          .filter((key) => key.startsWith(cachePrefix) && key !== cacheName)
          .map((key) => caches.delete(key)),
      )
      await self.clients.claim()
    }),
  )
})

self.addEventListener('fetch', (event) => {
  const { method, url, mode } = event.request
  if (method !== 'GET') return
  const key = mode === 'navigate' && url === scope ? shellUrl : url
  // Only build assets and the exact app entry may use the offline cache.
  if (!allowed.has(key)) return
  event.respondWith(
    caches
      .open(cacheName)
      .then(async (cache) => (await cache.match(key)) ?? fetch(event.request)),
  )
})
