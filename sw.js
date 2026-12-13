const CACHE_NAME = 'quiz-craft-pwa-v12';
const ASSETS = [
  './scripts/addon/qc-exam-variants.js',
  './scripts/addon/qc-print-a4.js',
  './scripts/addon/geo/assets/geo-styles.css',
  './scripts/addon/geo/dist/core/geo-math-utils.js',
  './scripts/addon/geo/dist/core/geo-models.js',
  './scripts/addon/geo/dist/core/geo-animator.js',
  './scripts/addon/geo/dist/detection/geo-detection.js',
  './scripts/addon/geo/dist/integration/geo-media.js',
  './scripts/addon/geo/dist/renderers/geo-3d-viewer.js',
  './scripts/addon/geo/dist/recognition/geo-recognition-engine.js',
  './scripts/addon/geo/dist/integration/geo-persistence.js',
  './scripts/addon/geo/dist/core/geo-core.js',
  './scripts/addon/geo/dist/plugins/math-geometry-plugin.js',
  './scripts/addon/geo/dist/ui/geo-suggest-ui.js',
  './scripts/addon/geo/dist/index.js',
  './scripts/addon/geo-sync-guard.js',
  './scripts/addon/geo-frustum-3d.js',
  './scripts/addon/geo-graph-pro.js',
  './scripts/addon/geo-studio-lock.js',
  './scripts/addon/geo-3d-force-delete.js',
  './scripts/addon/offline-ai-assistant.js',
  './scripts/addon/robot/bot-kb.json',
  './scripts/addon/robot/bot-chat-brain.js',
  './scripts/addon/robot/bot-local-kb.js',
  './scripts/addon/robot/bot-web-search.js',
  './scripts/addon/robot/bot-fx-actions.js',
  './scripts/addon/robot/bot-ui.js',
  './scripts/addon/geo-student-tools.js',
  './exam-shell.html',
  './',
  './index.html',
  './style.css',
  './config.js',
  './scripts/00-supabase-bridge.js',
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
  if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') return;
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
