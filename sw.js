// Rede primeiro (para receber atualizações), cache quando estiver offline.
const CACHE = 'calc12c-v1';
const FILES = ['./', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
const FONTS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // O domínio é compartilhado com outros projetos: só apaga caches deste app.
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('calc12c-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const origin = new URL(e.request.url).origin;
  if (e.request.method !== 'GET' || (origin !== location.origin && !FONTS.includes(origin))) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const r = await fetch(e.request);
      if (r.ok || r.type === 'opaque') e.waitUntil(cache.put(e.request, r.clone()));
      return r;
    } catch (err) {
      const hit = await cache.match(e.request, {ignoreSearch: origin === location.origin});
      if (hit) return hit;
      if (e.request.mode === 'navigate') return (await cache.match('./')) || Response.error();
      return Response.error();
    }
  })());
});
