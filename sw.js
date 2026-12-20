/* GYM OS — service worker : fonctionnement hors ligne (cache d'abord).
   Pour publier une mise à jour, augmentez VERSION : l'ancien cache sera remplacé. */
const VERSION = 'gymos-1.4.0';
const ASSETS = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest',
  'js/util.js', 'js/store.js', 'js/domain.js', 'js/ui.js', 'js/photos.js', 'js/v-dash.js', 'js/v-smith.js', 'js/v-tread.js',
  'js/v-weight.js', 'js/v-nutrition.js', 'js/v-recovery.js', 'js/v-stats.js', 'js/v-settings.js', 'js/v-welcome.js', 'js/setup.js', 'js/app.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== PHOTOS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const PHOTOS = 'gymos-photos-1';
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // Photos Unsplash : cache d'abord, conservées pour le hors ligne
  if (e.request.method === 'GET' && u.hostname === 'images.unsplash.com') {
    e.respondWith(caches.open(PHOTOS).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(res => { c.put(e.request, res.clone()); return res; }))));
    return;
  }
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
      if (res.ok) { const cl = res.clone(); caches.open(VERSION).then(c => c.put(e.request, cl)); }
      return res;
    }).catch(() => caches.match('index.html')))
  );
});
