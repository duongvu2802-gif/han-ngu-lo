// Service worker: lets the site open and work offline after the first visit.
// The build (vite.config.ts) fills in the build id and the list of files to precache below.
const BUILD = '__BUILD__';
const PRECACHE = __PRECACHE__;
const APP = `hnl-app-${BUILD}`;      // app shell: html, js, css, icons — replaced on every build
const DATA = 'hnl-data-v1';          // learning data (data/*.json, dict.tsv) — kept across builds, refreshed in background
const EXT = 'hnl-ext-v1';            // stroke-order data from the CDN — never changes

self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('hnl-app-') && k !== APP) await caches.delete(k);
    await self.clients.claim();
  })());
});

/** Serve from cache, update the cache from the network in the background. */
async function staleWhileRevalidate(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  const net = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => undefined);
  return hit || (await net) || Response.error();
}
async function cacheFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Pages: network first so a new version shows up at once; the cached shell when offline.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(async () => (await caches.match(req, { ignoreSearch: true })) || caches.match(new URL('./index.html', self.registration.scope).href)));
    return;
  }
  if (url.origin === self.location.origin) {
    if (url.pathname.includes('/data/')) { e.respondWith(staleWhileRevalidate(req, DATA)); return; }
    e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
    return;
  }
  // Stroke-order data for hanzi-writer.
  if (url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('hanzi-writer-data')) e.respondWith(cacheFirst(req, EXT));
});
