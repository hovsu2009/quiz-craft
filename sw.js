const CACHE_NAME = 'quiz-craft-pwa-v6';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './ai-prompt.js',
  './script.js',
  './config.js',
  './qc-i18n.js',
  './qc-pwa.js',
  './qc-human-activity.js',
  './qc-teacher-navigation-guard.js',
  './qc-keyword-loader.js',
  './qc-keywords-finish.js',
  './autocomplete.js',
  './manifest.json',
  './icon.svg',
  './icon.png',
  './qc-smart-import.js'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.ok && new URL(event.request.url).origin === location.origin) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});
