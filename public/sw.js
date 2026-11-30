// A small service worker so the app opens, and keeps working, with a poor or no connection after the first visit.
//
// What it keeps: the page itself and the app's own files (scripts, styles, fonts, icons, the install settings). The files
// under /assets/ have the content's fingerprint in their names, so a saved copy is never out of date and is served
// first. Everything else (the page, the install settings, the icons) keeps the same name when it changes, so it is asked
// for from the network first, and the saved copy is used only when the network fails.
//
// What it leaves alone: everything from other sites (the City's data, map tiles) and anything that is not a plain GET.
// The City's data has its own saved copy inside the app, so the list still loads offline.
// Changing this name makes every browser throw away what an older version of this file saved.
const CACHE = 'cah-shell-v2'
const MAX_ENTRIES = 80

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key)
      await self.clients.claim()
    })(),
  )
})

async function remember(request, response) {
  if (!response || !response.ok) return
  const cache = await caches.open(CACHE)
  await cache.put(request, response.clone())
  // Old versions' files pile up, so keep only the most recent ones.
  const keys = await cache.keys()
  for (const key of keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES))) await cache.delete(key)
}

async function networkFirst(request) {
  try {
    const response = await fetch(request)
    await remember(request, response)
    return response
  } catch (error) {
    const saved = (await caches.match(request)) || (request.mode === 'navigate' ? (await caches.match('./index.html')) || (await caches.match('./')) : undefined)
    if (saved) return saved
    throw error
  }
}

async function cacheFirst(request) {
  const saved = await caches.match(request)
  if (saved) return saved
  const response = await fetch(request)
  await remember(request, response)
  return response
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request))
  } else if (url.pathname.includes('/assets/')) {
    event.respondWith(cacheFirst(request))
  } else if (/\.(png|svg|webmanifest)$/.test(url.pathname)) {
    event.respondWith(networkFirst(request))
  }
})
