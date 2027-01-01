/* Quiz Craft Study — Bộ Lọc Tên Bậy & Đồng Âm Tục (Tự Nạp Nguồn Cộng Đồng + Cache) */
window.QC_GUARD = (function () {
  const CACHE_KEY = 'qc_community_badwords_v1';
  const CACHE_TTL = 7 * 86400 * 1000;
  // Nguồn từ điển từ cấm tiếng Việt mã nguồn mở trên GitHub Raw
  const COMMUNITY_SOURCES = [
    'https://githubusercontent.com',
    'https://githubusercontent.com'
  ];

  // Lõi dự phòng tối thiểu nếu người dùng mất mạng hoàn toàn lúc vào lần đầu
  let badSet = new Set(['dit', 'dm', 'dcm', 'dkm', 'vcl', 'vkl', 'lon', 'buoi', 'cac', 'occho', 'sucvat', 'fuck', 'shit', 'bitch', 'porn']);

  // Danh sách từ tiếng Việt hợp lệ tránh bắt nhầm (VD: Cúc, Phúc, Dự, Phố...)
  const SAFE_WORDS = new Set(['cúc', 'phúc', 'dự', 'dữ', 'dụ', 'dù', 'du', 'phố', 'phổ', 'phở', 'phụ', 'phú', 'ngũ', 'ngự', 'ngủ', 'lớn', 'lợn', 'buổi', 'các', 'cách', 'chi', 'chí', 'chỉ', 'chị', 'lý', 'lâm', 'lân', 'lộc', 'lợi', 'long', 'luân', 'lương', 'lưu']);

  function stripAccent(str) {
    return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  }

  function addWordsToSet(words) {
    if (!Array.isArray(words)) return;
    words.forEach(w => {
      const flat = stripAccent(w).replace(/[^a-z0-9]/g, '');
      if (flat.length >= 2) badSet.add(flat);
    });
  }

  // Nạp từ cache trước, nếu quá 7 ngày thì tải ngầm bản mới từ link cộng đồng
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (raw && Array.isArray(raw.words)) {
      addWordsToSet(raw.words);
      if (Date.now() - (raw.time || 0) < CACHE_TTL) return buildApi();
    }
  } catch (_) {}

  (async function syncCommunityDict() {
    for (const url of COMMUNITY_SOURCES) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const txt = await res.text();
        let list = [];
        if (txt.trim().startsWith('[') || txt.trim().startsWith('{')) {
          const parsed = JSON.parse(txt);
          list = Array.isArray(parsed) ? parsed : (parsed.words || parsed.badwords || []);
        } else {
          list = txt.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
        }
        if (list.length > 10) {
          addWordsToSet(list);
          try { localStorage.setItem(CACHE_KEY, JSON.stringify({ time: Date.now(), words: Array.from(badSet) })); } catch (_) {}
          break;
        }
      } catch (_) {}
    }
  })();

  function buildApi() {
    function hasProfanity(rawText) {
      const clean = String(rawText || '').trim();
      if (!clean) return false;
      const tokens = clean.toLowerCase().split(/[\s.,\-_!@#$%^&*()+=/\\|<>?]+/).filter(Boolean);
      for (const tk of tokens) {
        if (SAFE_WORDS.has(tk)) continue;
        const flat = stripAccent(tk).replace(/[^a-z0-9]/g, '');
        if (badSet.has(flat)) return true;
      }
      const squashed = stripAccent(clean).replace(/[^a-z0-9]/g, '');
      for (const bad of badSet) {
        if (bad.length >= 4 && squashed.includes(bad)) return true;
      }
      return false;
    }

    function hasEmojiOrSymbol(str) {
      try {
        if (/\p{Extended_Pictographic}/u.test(str)) return true;
      } catch (_) {}
      return /[\u2600-\u27BF\uD83C-\uDBFF\uDC00-\uDFFF]/.test(str);
    }

    function validateText(value, label, maxLen) {
      const text = String(value || '').trim().replace(/\s+/g, ' ');
      if (text.length > maxLen) return { ok: false, error: `${label} tối đa ${maxLen} ký tự (hiện có ${text.length} ký tự).` };
      if (hasEmojiOrSymbol(text)) return { ok: false, error: `${label} không được chứa biểu tượng cảm xúc (emoji / icon) để giữ công bằng vật phẩm.` };
      if (hasProfanity(text)) return { ok: false, error: `${label} chứa từ ngữ nhạy cảm hoặc không phù hợp. Vui lòng đổi tên khác.` };
      return { ok: true, value: text };
    }

    return { hasProfanity, validateText };
  }

  return buildApi();
})();
