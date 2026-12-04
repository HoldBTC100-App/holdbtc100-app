const CACHE = 'holdbtc100-v0.9.20';
const FLAGS = 'holdbtc100-flags';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-192.png', './icon-maskable-512.png'];
const EXTRA = ['./privacidade.html', './apple-touch-icon.png', './favicon.ico'];
const isAPI = h => /coingecko|binance|mempool\.space|blockstream\.info|bcb\.gov\.br|frankfurter|brasilapi\.com\.br/.test(h);
const isApp = u => /\/(index\.html)?$/.test(u.pathname);
const doSite = u => new Request(u, { cache: 'reload' });

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(doSite)).then(() => Promise.all(EXTRA.map(u => c.add(doSite(u)).catch(() => { }))))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('holdbtc100-') && k !== CACHE && k !== FLAGS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => 'focus' in x); return c ? c.focus() : self.clients.openWindow('./');
  }));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url), same = url.origin === location.origin;
  if (!same && !isAPI(url.hostname)) return;
  e.respondWith(handle(req, url, same));
});
async function handle(req, url, same) {
  const nav = req.mode === 'navigate', copia = nav && isApp(url) ? './index.html' : req;
  const off = await caches.match('/__offline', { cacheName: FLAGS }).catch(() => null);
  if (off) {
    if (!same) return Response.error();
    return (await caches.match(copia, { ignoreSearch: true })) || Response.error();
  }
  if (isAPI(url.hostname)) return fetch(req);
  if (nav) {
    try {
      const r = await fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin', redirect: 'manual' }));
      if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(copia, cp)); return r; }
      return (await caches.match(copia, { ignoreSearch: true })) || r;
    } catch (err) { return (await caches.match(copia, { ignoreSearch: true })) || Response.error(); }
  }
  const hit = await caches.match(req); if (hit) return hit;
  const r = await fetch(req); if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r;
}
