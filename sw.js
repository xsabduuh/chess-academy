/* عامل الخدمة: هيكل أساسي مخزن مسبقاً، بيانات وقطع تُخزن عند أول جلب، وصفحة HTML بتحديث خلفي */
var CACHE = 'chess-academy-v2';
var CORE = [
  '.', 'index.html', 'css/style.css', 'manifest.json', 'assets/icons/icon.svg',
  'js/vendor/chess.js', 'js/storage.js', 'js/engine.js', 'js/engine-worker.js', 'js/loader.js',
  'js/board.js', 'js/render.js', 'js/app.js',
  'assets/pieces/cburnett/wK.svg', 'assets/pieces/cburnett/wQ.svg', 'assets/pieces/cburnett/wR.svg',
  'assets/pieces/cburnett/wB.svg', 'assets/pieces/cburnett/wN.svg', 'assets/pieces/cburnett/wP.svg',
  'assets/pieces/cburnett/bK.svg', 'assets/pieces/cburnett/bQ.svg', 'assets/pieces/cburnett/bR.svg',
  'assets/pieces/cburnett/bB.svg', 'assets/pieces/cburnett/bN.svg', 'assets/pieces/cburnett/bP.svg'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var isPage = e.request.mode === 'navigate' || /\.html($|\?)/.test(e.request.url);
  if (isPage) {
    e.respondWith(caches.match(e.request).then(function (cached) {
      var network = fetch(e.request).then(function (res) {
        if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
        return res;
      }).catch(function () { return cached; });
      return cached || network;
    }));
    return;
  }
  e.respondWith(caches.match(e.request).then(function (cached) {
    if (cached) return cached;
    return fetch(e.request).then(function (res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
      return res;
    });
  }));
});
