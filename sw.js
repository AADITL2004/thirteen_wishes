// Lets the site open without internet. It always tries for the newest files first.
const CACHE = 'wishes-1';
const FILES = ['./', 'sound.js', 'music.mp3', 'room.webp', 'lids.png', 'flame.png', 'stones.png', 'cauldron.png', 'drawer.png', 'chit.png',
  'magic.png', 'marks.png', 'parchment.png', 'roll.png', 'quill.png', 'icon-192.png', 'manifest.webmanifest',
  'pixelify-sans-latin-400-normal.woff2', 'pixelify-sans-latin-600-normal.woff2', 'jacquard-12-latin-400-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.status === 200) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
