/* Offline-first Service Worker for Android / Desktop PWA install */
const CACHE_NAME = 'ae-pyq-mocks-v2';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './revision.html',
  './revision.css',
  './revision.js',
  './supabase-config.js',
  './auth-sync.js',
  './manifest.json',
  './icon.svg',
  './vendor/katex/katex.min.css',
  './vendor/katex/katex.min.js',
  './vendor/katex/auto-render.min.js',
  './vendor/supabase/supabase.min.js',
  './data/catalog.js',
  './data/formula-charts.js',
  './data/revision.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Never cache Supabase API / Auth calls
  if (url.hostname.endsWith('supabase.co') || url.origin !== self.location.origin) return;

  // Mock data bundles: cache-first (they rarely change and can be ~200-500 KB)
  if (url.pathname.includes('/data/mocks/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      })
    );
    return;
  }

  // App shell: network-first so deployments update immediately, falling back to cache offline
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});
