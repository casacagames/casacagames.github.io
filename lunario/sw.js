// Service worker do Lunário: funciona offline e recebe as notificações push (OneSignal).
try {
  importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js');
} catch (e) { /* sem internet na primeira instalação: o push volta a funcionar depois */ }

const CACHE = 'lunario-v10';
const ARQUIVOS = [
  './', './index.html', './astronomy.min.js', './moon.js', './config.js', './manifest.webmanifest',
  './img/fundo.jpg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('lunario-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const fontes = url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com');
  if (url.origin !== self.location.origin && !fontes) return;
  // sempre a rede primeiro (pega atualizações na hora); o cache só entra quando está offline
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then((r) => {
      if (r.ok || r.type === 'opaque') { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(req.mode === 'navigate' ? './index.html' : req, copia)); }
      return r;
    }).catch(() => caches.match(req.mode === 'navigate' ? './index.html' : req))
  );
});
