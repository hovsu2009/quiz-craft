/* Quiz Craft – Kho tri thức cục bộ đọc từ bot-kb.json */
(function (global) {
  'use strict';

  let kbList = [];
  fetch('./scripts/addon/robot/bot-kb.json?v=' + Date.now())
    .then(r => (r.ok ? r.json() : []))
    .then(data => { if (Array.isArray(data)) kbList = data; })
    .catch(() => {});

  global.QCRobotLocal = {
    ask(question) {
      const low = String(question || '').toLowerCase();
      let best = null, maxHit = 0;
      kbList.forEach(item => {
        const hits = (item.keys || []).reduce((acc, k) => {
          const kw = String(k).toLowerCase().trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const rx = new RegExp(`(?<![\\p{L}\\p{N}])${kw}(?![\\p{L}\\p{N}])`, 'u');
          return acc + (rx.test(low) ? 1 : 0);
        }, 0);
        if (hits > maxHit) { maxHit = hits; best = item.ans; }
      });
      return maxHit > 0 ? best : null;
    }
  };
})(window);
