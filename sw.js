const CACHE = 'life-v1';
const CORE = ['./', './index.html', './style.css', './app.js', './firebase-config.js', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png', './fonts/lexend-latin-400-normal.woff2', './fonts/lexend-latin-600-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Firebase API calls handle their own offline behaviour
  if (url.hostname.endsWith('googleapis.com') || url.hostname.endsWith('firebaseio.com') || url.hostname.endsWith('identitytoolkit.googleapis.com')) return;
  // Own files: try the network first so updates arrive, fall back to cache when offline
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return r; }).catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
    return;
  }
  // Firebase scripts: cache after first load
  e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })));
});
