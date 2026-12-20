/* GYM OS — service worker.
   Réseau d'abord pour l'application (les mises à jour apparaissent dès l'ouverture),
   cache en secours quand il n'y a pas de connexion. Photos : cache d'abord. */
const VERSION = 'gymos-1.4.2';
const PHOTOS = 'gymos-photos-1';
const ASSETS = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest',
  'js/util.js', 'js/store.js', 'js/domain.js', 'js/ui.js', 'js/photos.js', 'js/v-dash.js', 'js/v-smith.js', 'js/v-tread.js',
  'js/v-weight.js', 'js/v-nutrition.js', 'js/v-recovery.js', 'js/v-stats.js', 'js/v-settings.js', 'js/v-welcome.js', 'js/setup.js', 'js/app.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== PHOTOS).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
    .then(() => self.clients.matchAll({ type: 'window' }))
    .then(cs => cs.forEach(c => { try { if (c.navigate) c.navigate(c.url); } catch (err) { /* */ } })));
});
const timeout = (p, ms) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); p.then(v => { clearTimeout(t); res(v); }, e => { clearTimeout(t); rej(e); }); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.hostname === 'images.unsplash.com') {
    e.respondWith(caches.open(PHOTOS).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(res => { c.put(e.request, res.clone()); return res; }))));
    return;
  }
  if (u.origin !== location.origin || u.pathname.includes('/api/')) return;
  e.respondWith(
    timeout(fetch(e.request, { cache: 'no-cache' }), 4000).then(res => {
      if (res.ok) { const cl = res.clone(); caches.open(VERSION).then(c => c.put(e.request, cl)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('index.html')))
  );
});
