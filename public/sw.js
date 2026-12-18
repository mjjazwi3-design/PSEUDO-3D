/* Pseudo 3D service worker. Placeholders are filled in at build time (vite.config.ts). */
const VERSION = '__VERSION__';
const SHELL = 'p3d-shell-' + VERSION;
const MODELS = 'p3d-models-v1';
const PRECACHE = /*__PRECACHE__*/[];
const INDEX = new URL('./index.html', self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL)
      .then((cache) => cache.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('p3d-shell-') && k !== SHELL).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Page loads: serve the cached shell instantly, fall back to network.
  if (req.mode === 'navigate') {
    event.respondWith(caches.match(INDEX).then((hit) => hit || fetch(req)));
    return;
  }

  // 3D geometry chunks: cache-first, stored once, kept across app updates.
  if (/\/models\/body-\d+\.bin(\.gz)?$/.test(url.pathname)) {
    event.respondWith(
      caches.open(MODELS).then((cache) =>
        cache.match(req).then((hit) => {
          if (hit) return hit;
          return fetch(req).then((res) => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          });
        })
      )
    );
    return;
  }

  // Everything else: cache-first, then network (and remember it).
  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(SHELL).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
