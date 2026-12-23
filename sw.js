// 有網路就拿最新的，沒網路才用上次存下來的
const C = 'ghost-market-12';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  e.respondWith(fetch(q).then(r => { if (r.ok && r.status === 200) { const c = r.clone(); caches.open(C).then(b => b.put(q, c)); } return r; }).catch(() => caches.match(q, { ignoreSearch: true }).then(r => r || Response.error())));
});
