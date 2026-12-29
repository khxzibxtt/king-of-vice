// Network-first service worker: always fresh game code, cache only as offline fallback.
const CACHE = 'kov-v2';
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || e.request.url.includes('/api/')) return;
  e.respondWith((async () => {
    try {
      const fresh = await fetch(e.request, { cache: 'no-cache' });
      const copy = fresh.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
      return fresh;
    } catch {
      const hit = await caches.match(e.request);
      if (hit) return hit;
      throw new Error('offline');
    }
  })());
});
