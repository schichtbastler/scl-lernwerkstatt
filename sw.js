const CACHE_NAME = 'scl-lernwerkstatt-v34';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './css/style.css',
  './js/app.js',
  './js/feedback-config.js',
  './js/ui/feedback.js',
  './js/storage.js',
  './js/reference-data.js',
  './js/scl/lexer.js',
  './js/scl/parser.js',
  './js/scl/runtime.js',
  './js/scl/styleguide.js',
  './js/scl/tia-export.js',
  './js/lessons/kop-svg.js',
  './js/lessons/lesson-01.js',
  './js/lessons/lesson-02.js',
  './js/lessons/lesson-03.js',
  './js/lessons/lesson-04.js',
  './js/lessons/lesson-05.js',
  './js/lessons/lesson-06.js',
  './js/lessons/lesson-07.js',
  './js/lessons/lesson-08.js',
  './js/lessons/lesson-09.js',
  './js/lessons/lesson-10.js',
  './js/lessons/lesson-11.js',
  './js/lessons/lesson-12.js',
  './js/lessons/lesson-13.js',
  './js/lessons/lesson-14.js',
  './js/lessons/lesson-15.js',
  './js/lessons/lesson-16.js',
  './js/lessons/lesson-17.js',
  './js/lessons/lesson-18.js',
  './js/lessons/lesson-19.js',
  './js/lessons/kombi-a.js',
  './js/lessons/kombi-b.js',
  './js/lessons/index.js',
  './js/ui/html.js',
  './js/ui/progress.js',
  './js/ui/snippets.js',
  './js/ui/editor.js',
  './js/ui/simulation.js',
  './js/ui/watchtable.js',
  './js/ui/testrunner.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Netzwerk zuerst, Cache als Fallback (damit Updates sofort ankommen)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // Nur eigene Dateien cachen (keine fremden Seiten wie Google Forms)
  if (new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.ok) {
          const copy = networkResponse.clone();
          event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)));
        }
        return networkResponse;
      })
      .catch(() =>
        caches.match(event.request, { ignoreSearch: true }).then(
          (hit) => hit || (event.request.mode === 'navigate' ? caches.match('./index.html') : undefined)
        )
      )
  );
});
