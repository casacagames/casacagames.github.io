// Offline: tenta a versão nova na rede e, sem sinal, abre a cópia guardada.
const CACHE = 'ceu-v9';
const ARQ = ['./', 'index.html', 'data.js?v=9', 'ceu-dados.js?v=9', 'astro.js?v=9', 'nucleo.js?v=9', 'app.js?v=9', 'manifest.json?v=9', 'icone-48.png', 'icone-180.png', 'icone-192.png', 'icone-512.png', 'icone-mask-512.png', 'LICENCAS.txt'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQ.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('ceu-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const guardado = await caches.match(e.request);
    if (guardado && e.request.url.includes('?v=')) return guardado;
    const rede = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)); } return r; });
    if (!guardado) return rede.catch(() => caches.match('index.html'));
    return Promise.race([rede.catch(() => guardado), new Promise(ok => setTimeout(() => ok(guardado), 2500))]);
  })());
});
