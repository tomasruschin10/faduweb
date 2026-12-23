// Service Worker simple: cache first para assets estáticos.
// NO cachea HTML ni APIs — eso siempre desde la red para evitar contenido viejo.
const CACHE_NAME = 'muy-static-v1';
const STATIC_URLS = [
  '/new-logo.png',
  '/favicon.ico',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(STATIC_URLS).catch(() => {})));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Solo mismo origen
  if (url.origin !== self.location.origin) return;
  // Solo assets estáticos
  const isAsset = /\.(png|jpg|jpeg|webp|svg|ico|woff2?|ttf|css|js)$/i.test(url.pathname);
  if (!isAsset) return;
  // Nunca cachear sitemap, feed, api
  if (url.pathname.startsWith('/api/') || url.pathname === '/sitemap.xml' || url.pathname === '/feed.xml') return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res.ok && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone));
        }
        return res;
      }).catch(() => cached);
    })
  );
});
