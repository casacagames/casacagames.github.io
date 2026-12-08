// Guarda o jogo no aparelho para abrir até sem internet
const CACHE = 'confluencia-v0-1';
const FILES = ['./', './index.html', './manifest.webmanifest', './icons/confluencia-192.png', './icons/confluencia-512.png', './icons/confluencia-maskable-512.png', './icons/confluencia-apple-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // tenta a rede (para pegar atualizações) e cai na cópia se estiver sem internet
  e.respondWith(fetch(e.request).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return res; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
