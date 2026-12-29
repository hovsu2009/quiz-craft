/* Quiz Craft — truy xuất kho tri thức cục bộ bằng khớp cụm từ + điểm tương đồng từ khóa. */
(function (global) {
  'use strict';

  let kbList = [];
  let loadState = 'loading';
  const STOP = new Set([
    'la','gi','thi','va','cua','cho','toi','tui','minh','ban','may','neko','mot','nhung','cac','co','khong','nao','the','sao','nhu','the','voi','duoc','hay','giup','hoi','ve','trong','tren','duoi','khi','o','den','tu','do','nay','kia','ay','a','nha','nhe','di','ha','khong','phai','lam','the','nao','ra','sao'
  ]);

  function normalize(value) {
    return String(value || '').toLocaleLowerCase('vi-VN').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  }

  function tokens(value) {
    return normalize(value).split(' ').filter(word => word.length > 1 && !STOP.has(word));
  }

  function scoreKey(queryNorm, queryTokens, key) {
    const keyNorm = normalize(key);
    if (!keyNorm) return 0;
    if (queryNorm === keyNorm) return 20 + Math.min(5, keyNorm.length / 12);
    if (queryNorm.includes(keyNorm) && keyNorm.length >= 5) return 14 + Math.min(4, keyNorm.length / 18);
    if (keyNorm.includes(queryNorm) && queryTokens.length >= 2) return 8 + Math.min(2, queryNorm.length / 20);

    const keyTokens = tokens(keyNorm);
    if (!keyTokens.length || !queryTokens.length) return 0;
    const querySet = new Set(queryTokens);
    const overlap = keyTokens.filter(word => querySet.has(word)).length;
    if (!overlap) return 0;
    const queryCoverage = overlap / querySet.size;
    const keyCoverage = overlap / new Set(keyTokens).size;
    // Ưu tiên khi đa số ý chính trong cụm khóa xuất hiện; giảm điểm với câu hỏi quá chung.
    return overlap * 1.45 + queryCoverage * 2.1 + keyCoverage * 2.6 - Math.max(0, queryTokens.length - overlap) * 0.12;
  }

  async function load() {
    try {
      const response = await fetch('./scripts/addon/robot/bot-kb.json?v=25', { cache: 'force-cache' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      kbList = Array.isArray(data) ? data.filter(item => item && Array.isArray(item.keys) && typeof item.ans === 'string') : [];
      loadState = 'ready';
    } catch (_) {
      kbList = [];
      loadState = 'error';
    }
  }

  load();

  global.QCRobotLocal = {
    ask(question) {
      if (!kbList.length) return null;
      const queryNorm = normalize(question);
      const queryTokens = tokens(question);
      if (!queryNorm || !queryTokens.length) return null;

      const ranked = kbList.map((item, index) => {
        let best = 0;
        for (const key of item.keys) best = Math.max(best, scoreKey(queryNorm, queryTokens, key));
        return { item, score: best, index };
      }).sort((a, b) => b.score - a.score || a.index - b.index);

      const first = ranked[0], second = ranked[1];
      // Không trả đáp án chỉ vì một từ phổ biến trùng nhau.
      if (!first || first.score < 5.2) return null;
      if (second && first.score - second.score < 0.65 && first.score < 11) return null;
      return first.item.ans;
    },
    getStatus() { return { state: loadState, entries: kbList.length }; }
  };
})(window);
