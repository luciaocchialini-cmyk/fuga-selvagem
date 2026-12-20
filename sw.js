// Modo offline: guarda o jogo no aparelho. Com internet, sempre busca a versão mais nova primeiro.
const CACHE = 'fuga-selvagem-v1';
const FILES = ['./', 'index.html', 'manifest.json', 'og-image.png', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'js/audio.js', 'js/chat.js', 'js/creatures.js', 'js/cutscene.js', 'js/data.js', 'js/decor.js', 'js/entities.js', 'js/game.js', 'js/main.js', 'js/pixel.js', 'js/sanctuary.js', 'js/save.js', 'js/ui.js', 'js/util.js', 'js/webspeech.js', 'js/world.js'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).catch(() => {})); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;
  const same = new URL(req.url).origin === self.location.origin;
  const net = req.mode === 'navigate' ? fetch(req.url, { cache: 'no-store' }) : fetch(req, same ? { cache: 'no-store' } : {});
  e.respondWith(
    net.then((res) => {
      if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
