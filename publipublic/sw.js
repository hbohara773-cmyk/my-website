const CACHE = 'hb-ludo-v3';

const FILES = [
  './',
  './index.html',
  './manifest.json',
  './style.css?v=5',
  './loading.js?v=1',
  './home.js?v=25',
  './sound.js?v=25',
  './profile.js?v=25',
  './board.js?v=25',
  './pieces.js?v=25',
  './game.js?v=25',
  './online.js?v=25',
  './back.js?v=25',
  './season.js?v=25',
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

  // Room को जानकारी cache नगर्ने, सधैं server बाट ल्याउने
  if (new URL(event.request.url).pathname.startsWith('/api/')) return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request)
        .then(res => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(event.request, copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
