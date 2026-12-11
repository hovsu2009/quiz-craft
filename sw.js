const CACHE_NAME = 'quiz-craft-pwa-v8';
const ASSETS = [
  './scripts/addon/qc-exam-variants.js',
  './',
  './index.html',
  './style.css',
  './config.js',
  './manifest.json',
  './icon.svg',
  './icon.png',
  './qc-human-activity.js',
  './scripts/01-core.js',
  './scripts/02-projects-and-teachers.js',
  './scripts/03-theme-and-ambience.js',
  './scripts/04-question-editor.js',
  './scripts/05-quiz-engine.js',
  './scripts/06-submit-and-export.js',
  './scripts/07-auth.js',
  './scripts/08-json-import.js',
  './scripts/09-events.js',
  './scripts/10-boot-and-utilities.js',
  './scripts/11-ui-enhancements.js',
  './scripts/12-startup.js',
  './scripts/addon/ai-prompt.js',
  './scripts/addon/qc-local-python.js',
  './scripts/addon/qc-teacher-navigation-guard.js',
  './scripts/addon/qc-pwa.js',
  './scripts/addon/qc-i18n.js',
  './scripts/addon/qc-keyword-loader.js',
  './scripts/addon/qc-keywords-finish.js',
  './scripts/addon/autocomplete.js',
  './scripts/addon/qc-drive-auto-refresh.js',
  './scripts/addon/qc-vn-ime.js'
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
