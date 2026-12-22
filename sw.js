const CACHE_NAME = 'quiz-craft-pwa-v41-organized-assets';
const ASSETS = [
  './index.html',
  './stats.html',
  './exam-shell.html',
  './play.html',
  './about.html',
  './guide.html',
  './terms.html',
  './support.html',
  './security.html',
  './feedback.html',
  './style.css',
  './scripts/addon/system/qc-runtime-enhancements.js',
  './config.js',
  './manifest.json',
  './icon.svg',
  './icon.png',
  './scripts/00-supabase-bridge.js',
  './scripts/01-core.js',
  './scripts/02-projects-and-teachers.js',
  './scripts/03-theme-and-ambience.js',
  './scripts/04-question-editor.js',
  './scripts/addon/geo/qc-editor-live-sync.js',
  './scripts/05-quiz-engine.js',
  './scripts/06-submit-and-export.js',
  './scripts/07-auth.js',
  './scripts/08-json-import.js',
  './scripts/09-events.js',
  './scripts/10-boot-and-utilities.js',
  './scripts/11-ui-enhancements.js',
  './scripts/12-startup.js',
  './scripts/addon/editor/ai-prompt.js',
  './scripts/addon/editor/autocomplete.js',
  './scripts/addon/editor/offline-ai-assistant.js',
  './scripts/addon/editor/qc-exam-variants.js',
  './scripts/addon/editor/qc-flashcard-practice.js',
  './scripts/addon/editor/qc-keyword-loader.js',
  './scripts/addon/editor/qc-keywords-finish.js',
  './scripts/addon/editor/keywords/keywords_all.js',
  './scripts/addon/editor/keywords/keywords_math.js',
  './scripts/addon/editor/keywords/keywords_phys.js',
  './scripts/addon/editor/keywords/keywords_chem.js',
  './scripts/addon/editor/keywords/keywords_bio.js',
  './scripts/addon/editor/keywords/keywords_hist.js',
  './scripts/addon/editor/keywords/keywords_geo.js',
  './scripts/addon/editor/keywords/keywords_eng.js',
  './scripts/addon/editor/keywords/keywords_lit.js',
  './scripts/addon/editor/keywords/keywords_tin.js',
  './scripts/addon/editor/keywords/keywords_tech.js',
  './scripts/addon/editor/keywords/keywords_civic.js',
  './scripts/addon/editor/keywords/keywords_pe.js',
  './scripts/addon/editor/keywords/keywords_art.js',
  './scripts/addon/editor/keywords/keywords_music.js',
  './scripts/addon/editor/keywords/keywords_defense.js',
  './scripts/addon/editor/qc-crop-memory.js',
  './scripts/addon/editor/qc-crop-pro-addon.js',
  './scripts/addon/editor/qc-global-file-drop.js',
  './scripts/addon/editor/qc-local-python.js',
  './scripts/addon/editor/qc-pdf-magic-crop.js',
  './scripts/addon/editor/qc-offline-solver.js',
  './scripts/addon/editor/qc-vn-ime.js',
  './scripts/addon/editor/qc-live-score-controller.js',
  './scripts/addon/system/qc-human-activity.js',
  './scripts/addon/system/qc-i18n.js',
  './scripts/addon/system/qc-perf-boost.js',
  './scripts/addon/system/qc-print-a4.js',
  './scripts/addon/system/qc-pwa.js',
  './scripts/addon/system/qc-teacher-navigation-guard.js',
  './scripts/addon/geo/geo-3d-force-delete.js',
  './scripts/addon/geo/geo-frustum-3d.js',
  './scripts/addon/geo/geo-graph-pro.js',
  './scripts/addon/geo/geo-studio-lock.js',
  './scripts/addon/geo/geo-sync-guard.js',
  './scripts/addon/geo/qc-single-figure-guard.js',
  './scripts/addon/geo/assets/geo-styles.css',
  './scripts/addon/geo/dist/core/geo-math-utils.js',
  './scripts/addon/geo/dist/core/geo-models.js',
  './scripts/addon/geo/dist/core/geo-animator.js',
  './scripts/addon/geo/dist/core/geo-core.js',
  './scripts/addon/geo/dist/detection/geo-detection.js',
  './scripts/addon/geo/dist/integration/geo-media.js',
  './scripts/addon/geo/dist/integration/geo-persistence.js',
  './scripts/addon/geo/dist/renderers/geo-3d-viewer.js',
  './scripts/addon/geo/dist/recognition/geo-recognition-engine.js',
  './scripts/addon/geo/dist/plugins/math-geometry-plugin.js',
  './scripts/addon/geo/dist/ui/geo-suggest-ui.js',
  './scripts/addon/geo/dist/index.js',
  './scripts/addon/robot/bot-kb.json',
  './scripts/addon/robot/bot-chat-brain.js',
  './scripts/addon/robot/bot-local-kb.js',
  './scripts/addon/robot/bot-web-search.js',
  './scripts/addon/robot/bot-fx-actions.js',
  './scripts/addon/robot/neko-memory.js',
  './scripts/addon/robot/neko-math.js',
  './scripts/addon/robot/neko-adaptive.js',
  './scripts/addon/robot/bot-ui.js',
  './lang/languages.json',
  './lang/vi_VN.lang',
  './lang/en_US.lang',
  './lang/zh_CN.lang',
  './lang/ja_JP.lang',
  './lang/ko_KR.lang',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)).catch(error => {
    console.warn('[Quiz Craft SW] Precache không hoàn tất:', error);
  }));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key.startsWith('quiz-craft-pwa-') && key !== CACHE_NAME).map(key => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;
  event.respondWith(
    fetch(request).then(response => {
      if (response && response.ok) {
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, clone)).catch(() => {});
      }
      return response;
    }).catch(() => caches.match(request, { ignoreSearch: true }))
  );
});
