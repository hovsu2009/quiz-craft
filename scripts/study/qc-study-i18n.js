/* Quiz Craft Study — dùng chung các bộ ngôn ngữ của trang chính. */
(function initStudyI18n() {
  const LANGUAGE_KEY = 'qc-i18n-current-v1';
  const LIST_KEY = 'qc-i18n-list-v1';
  const CACHE_PREFIX = 'qc-lang-cache-';
  const DEFAULT_LANG = 'vi_VN';
  let activeCode = DEFAULT_LANG;
  let dictionary = {};
  let languageList = [];

  try { activeCode = localStorage.getItem(LANGUAGE_KEY) || DEFAULT_LANG; } catch (_) {}

  function parsePack(source) {
    const result = {};
    String(source || '').split(/\r?\n/).forEach(line => {
      const clean = line.trim();
      if (!clean || clean.startsWith('#') || clean.startsWith('//')) return;
      const splitAt = clean.indexOf('=');
      if (splitAt < 1) return;
      const key = clean.slice(0, splitAt).trim();
      if (key) result[key] = clean.slice(splitAt + 1).trim();
    });
    return result;
  }

  function translate(key, fallback, values) {
    const rawVal = Object.prototype.hasOwnProperty.call(dictionary, key) ? dictionary[key] : '';
    let text = (rawVal && String(rawVal).trim() !== '')
      ? rawVal
      : (fallback == null ? key : fallback);
    const vars = values && typeof values === 'object' ? values : {};
    return String(text).replace(/\{(\w+)\}/g, (_, name) => vars[name] == null ? '' : String(vars[name]));
  }

  function applyStaticTranslations() {
    document.documentElement.lang = (activeCode.split('_')[0] || 'vi').toLowerCase();
    document.querySelectorAll('[data-i18n]').forEach(node => {
      const value = dictionary[node.dataset.i18n];
      if (value !== undefined) node.textContent = value;
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(node => {
      const value = dictionary[node.dataset.i18nPlaceholder];
      if (value !== undefined) node.setAttribute('placeholder', value);
    });
    document.querySelectorAll('[data-i18n-title]').forEach(node => {
      const value = dictionary[node.dataset.i18nTitle];
      if (value !== undefined) node.setAttribute('title', value);
    });
    document.querySelectorAll('[data-i18n-aria-label]').forEach(node => {
      const value = dictionary[node.dataset.i18nAriaLabel];
      if (value !== undefined) node.setAttribute('aria-label', value);
    });
    const title = translate('study.pageTitle', document.title);
    document.title = title;
    const select = document.getElementById('stLangSelect');
    if (select && select.value !== activeCode) select.value = activeCode;
  }

  async function loadLanguage(code, persist = true) {
    const valid = languageList.some(item => item.code === code) ? code : DEFAULT_LANG;
    activeCode = valid;
    if (persist) {
      try { localStorage.setItem(LANGUAGE_KEY, activeCode); } catch (_) {}
    }

    try {
      const cached = localStorage.getItem(CACHE_PREFIX + activeCode);
      if (cached) dictionary = JSON.parse(cached) || {};
    } catch (_) { dictionary = {}; }
    applyStaticTranslations();

    try {
      const response = await fetch('./lang/' + encodeURIComponent(activeCode) + '.lang', { cache: 'no-cache' });
      if (!response.ok) throw new Error('Language pack unavailable');
      dictionary = parsePack(await response.text());
      try { localStorage.setItem(CACHE_PREFIX + activeCode, JSON.stringify(dictionary)); } catch (_) {}
      applyStaticTranslations();
    } catch (_) {
      // Keep the cached dictionary or Vietnamese fallbacks when offline.
    }

    window.dispatchEvent(new CustomEvent('qc:study-language-change', { detail: { code: activeCode } }));
    return activeCode;
  }

  async function init() {
    try {
      const cachedList = JSON.parse(localStorage.getItem(LIST_KEY) || 'null');
      if (Array.isArray(cachedList)) languageList = cachedList;
    } catch (_) {}
    try {
      const response = await fetch('./lang/languages.json', { cache: 'no-cache' });
      if (response.ok) {
        const list = await response.json();
        if (Array.isArray(list) && list.length) {
          languageList = list;
          try { localStorage.setItem(LIST_KEY, JSON.stringify(list)); } catch (_) {}
        }
      }
    } catch (_) {}
    if (!languageList.length) {
      languageList = [
        { code: 'vi_VN', name: 'Tiếng Việt' },
        { code: 'en_US', name: 'English' },
        { code: 'zh_CN', name: '简体中文' },
        { code: 'ja_JP', name: '日本語' },
        { code: 'ko_KR', name: '한국어' }
      ];
    }

    const select = document.getElementById('stLangSelect');
    if (select) {
      select.replaceChildren();
      languageList.forEach(item => {
        const option = document.createElement('option');
        option.value = item.code;
        option.textContent = item.name;
        select.append(option);
      });
      select.addEventListener('change', () => loadLanguage(select.value));
    }
    await loadLanguage(languageList.some(item => item.code === activeCode) ? activeCode : DEFAULT_LANG, false);
  }

  window.qcStudyT = translate;
  window.qcStudyLanguage = {
    get code() { return activeCode; },
    get list() { return languageList.slice(); },
    set: loadLanguage
  };
  document.addEventListener('DOMContentLoaded', init, { once: true });
})();
