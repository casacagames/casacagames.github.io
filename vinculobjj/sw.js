// Guarda o site do Vínculo BJJ para abrir rápido, até sem internet.
// Não mexe nas páginas dos clientes (ex.: /victurus/), que têm o próprio app.
const CACHE = 'vinculobjj-v2';
const FILES = ['./', './index.html', './manifest.webmanifest', './img/victurus-stab.webp',
  './fonts/anton-latin-400-normal.woff2', './fonts/inter-latin-wght-normal.woff2', './fonts/black-ops-one-latin-400-normal.woff2',
  './icons/vinculo-192.png', './icons/vinculo-512.png', './icons/vinculo-maskable-512.png', './icons/vinculo-apple-180.png', './icons/favicon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('vinculobjj-') && k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.includes('/vinculobjj/') || url.pathname.includes('/vinculobjj/victurus/')) return;
  e.respondWith(fetch(e.request).then(r => { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); return r; }).catch(() => caches.match(e.request)));
});
