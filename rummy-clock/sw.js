// Guarda o relógio no aparelho para abrir até sem internet
const CACHE = 'rummy-clock-v4';
const FILES = ['./', './index.html', './manifest.webmanifest', './icons/rummy-clock-192.png', './icons/rummy-clock-512.png', './icons/rummy-clock-maskable-512.png', './icons/rummy-clock-apple-180.png', './privacidade.html'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // vídeo da tela acesa: deixa o navegador buscar direto (pedidos parciais do Safari)
  if (/\.(mp4|webm)$/.test(u.pathname)) return;
  // fontes do Google: usa a cópia guardada, busca uma vez
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(e.request).then(r => r || fetch(e.request).then(res => { c.put(e.request, res.clone()); return res; }))));
    return;
  }
  // arquivos do app: tenta a rede (para pegar atualizações) e cai na cópia se estiver sem internet
  if (u.origin === location.origin) {
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return res; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
  }
});
