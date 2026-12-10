// Guarda a tela do Victurus Gestão para abrir rápido, até sem internet
const CACHE = 'victurus-gestao-v5';
const FILES = ['./', './index.html', './manifest.webmanifest', './icons/victurus-192.png', './icons/victurus-512.png', './icons/victurus-maskable-512.png', './icons/victurus-apple-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('victurus-gestao-') && k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.includes('/vinculobjj/victurus/')) return;
  e.respondWith(fetch(e.request).then(r => { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); return r; }).catch(() => caches.match(e.request)));
});
