const CACHE_NAME = 'qahwat-almasriyeen-v16';
const CORE_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './assets/logo_.png',
  './assets/profile-bg.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(
        CORE_SHELL.map((url) =>
          fetch(url, { cache: 'no-store' })
            .then((res) => {
              if (res && res.ok) return cache.put(url, res);
            })
            .catch(() => {})
        )
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (_) {
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.includes('/@vite/') ||
    url.pathname.includes('/ws') ||
    url.pathname.includes('/api/') ||
    url.pathname.includes('/export-zip.html') ||
    url.pathname.includes('firebase-applet-config.json')
  ) {
    return;
  }

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then((cached) => cached || caches.match('./')))
    );
    return;
  }

  const isAssetReq =
    url.pathname.includes('/assets/') ||
    url.pathname.includes('/sounds/') ||
    url.pathname.includes('/audio/') ||
    /\.(png|jpe?g|webp|gif|svg|ico|mp3|wav|ogg|json|js|css)$/i.test(url.pathname);

  event.respondWith(
    fetch(req.url, { cache: 'no-store' })
      .then((res) => {
        if (res && res.ok && res.status === 200) {
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          const cl = res.headers.get('content-length');
          const isValidAsset = !isAssetReq || (!ct.includes('text/html') && cl !== '0');
          if (isValidAsset) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
