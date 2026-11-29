const CACHE_NAME = 'quiz-craft-pwa-v1';
const ASSETS = [
  '/quiz-craft/',
  '/quiz-craft/index.html',
  '/quiz-craft/manifest.json',
  '/quiz-craft/icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});