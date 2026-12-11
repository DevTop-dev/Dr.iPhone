// Service worker: app shell works offline; API calls always go to the network.
const V = 'flagged-v1';
const SHELL = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/game.js', 'js/views.js', 'js/ui.js', 'js/store.js', 'js/api.js', 'js/share.js', 'js/shared.js', 'js/analyzer.js', 'data/scenarios.js', 'icons/icon.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  // network-first so updates ship instantly; cache is the offline fallback
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(V).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request).then((m) => m || caches.match('index.html'))));
});
