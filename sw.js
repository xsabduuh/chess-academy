/* عامل الخدمة: هيكل أساسي مخزن مسبقاً، بيانات وقطع تُخزن عند أول جلب، وصفحة HTML بتحديث خلفي */
var CACHE = 'chess-academy-v12';
var CORE = [
  '.', 'index.html', 'css/style.css', 'manifest.json', 'assets/icons/icon.svg', 'assets/icons/apple-touch-icon.png', 'apple-touch-icon.png', 'assets/icons/icon-120.png', 'assets/icons/icon-152.png', 'assets/icons/icon-167.png', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png', 'assets/icons/maskable-512.png', 'assets/icons/icon-1024.png',
  'assets/icons/splash-1170x2532.png', 'assets/icons/splash-1242x2688.png', 'assets/icons/splash-1125x2436.png', 'assets/icons/splash-828x1792.png',
  'js/vendor/chess.js', 'js/storage.js', 'js/engine.js', 'js/engine-worker.js', 'js/loader.js',
  'js/pieces-data.js', 'js/icons.js', 'js/board.js', 'js/render.js', 'js/app.js'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE.map(function(u){ return new Request(u,{cache:'reload'}); })); }).then(function () { return self.skipWaiting(); }));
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
