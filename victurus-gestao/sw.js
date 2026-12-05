// Endereço antigo: limpa o cache e se desliga para não prender a versão velha
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('victurus-gestao-v1')).map(k => caches.delete(k)))).then(() => self.registration.unregister())); });
