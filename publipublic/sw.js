const CACHE = 'hb-ludo-v10';

const FILES = [
  './',
  './index.html',
  './manifest.json',
  './style.css?v=5',
  './loading.js?v=1',
  './home.js?v=27',
  './sound.js?v=27',
  './profile.js?v=27',
  './board.js?v=27',
  './pieces.js?v=27',
  './game.js?v=27',
  './online.js?v=27',
  './back.js?v=27',
  './chat.js?v=27',
  './hb-ludo-app-icon-192.png',
  './hb-ludo-app-icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache =>
      cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Room को जानकारी cache नगर्ने
  if (url.pathname.startsWith('/api/')) return;
  if (url.origin !== location.origin) return;

  // Network-first: पुरानो र नयाँ फाइल मिसिन नदिन
  event.respondWith(
    fetch(event.request, { cache: 'reload' })
      .then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(event.request, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(event.request).then(cached => cached || caches.match('./index.html'))
      )
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window' }).then(list => list.length ? list[0].focus() : self.clients.openWindow('./')));
});
