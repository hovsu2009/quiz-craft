/* Ghép lại âm tiết tiếng Việt bị PDF/Word tách rời: "nh ất" -> "nhất", "B ắ c" -> "Bắc". */
(function (root) {
  'use strict';
  const L = 'A-Za-zÀ-ỹĐđ';
  const ONSET = /^(?:ngh|ng|nh|ch|tr|th|ph|kh|gh|qu|b|c|d|đ|g|h|k|l|m|n|r|s|t|v|x)$/i;
  const VOWEL_START = /^[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/i;
  // Những từ đứng một mình được, không ghép với chữ đứng trước ("điểm B ở đâu")
  const REAL = new Set(('ở ông ý ấy ừ ơi ạ ăn áo ít ô ồ êm ốm án ác ẩn âm ấm ép ích ảnh ước ứng ôn ổn ưu ác ái ơn ủy ẩm ức ào ầm ùa ủng').split(' '));
  const NEEDS_CODA = /[ăắằẳẵặâấầẩẫậ]$/i;
  function repair(text) {
    const src = String(text == null ? '' : text).normalize('NFC');
    const parts = src.split(new RegExp('([' + L + ']+)'));
    for (let i = 1; i < parts.length; i += 2) {
      let j = i + 2;
      while (j < parts.length && /^ $/.test(parts[j - 1])) {
        const a = parts[i], b = parts[j], low = b.toLowerCase();
        const head = ONSET.test(a) && b === low && VOWEL_START.test(b) && !REAL.has(low);
        const tail = a.length > 1 && ((/^(?:ng|nh)$/.test(b)) || (/^[cmnpt]$/.test(b) && NEEDS_CODA.test(a)));
        // "sớm nh ất": "nh" thuộc về chữ phía sau, không ghép vào chữ trước
        const ownsNext = tail && !head && ONSET.test(b) && /^ $/.test(parts[j + 1] || '') && VOWEL_START.test(parts[j + 2] || '') && !REAL.has(String(parts[j + 2]).toLowerCase());
        if ((!head && !tail) || ownsNext) break;
        parts[i] = a + b; parts.splice(j - 1, 2);
      }
    }
    return parts.join('');
  }
  function repairQuestion(q) {
    let changes = 0;
    const fix = (obj, key) => {
      if (typeof obj[key] !== 'string') return;
      const next = repair(obj[key]);
      if (next !== obj[key].normalize('NFC')) { obj[key] = next; changes++; }
    };
    fix(q, 'prompt'); fix(q, 'explanation');
    if (Array.isArray(q.options)) q.options.forEach((_, i) => fix(q.options, i));
    (q.statements || []).forEach((s) => s && fix(s, 'text'));
    return changes;
  }
  root.QCVnRepair = { repair, repairQuestion };
  if (typeof document === 'undefined') return;

  function addButton() {
    const ref = document.getElementById('bankUndoBtn');
    if (!ref || document.getElementById('vnRepairBtn')) return;
    const btn = document.createElement('button');
    btn.id = 'vnRepairBtn'; btn.type = 'button'; btn.className = 'bank-collapse-btn';
    btn.textContent = '🩹 Sửa chữ bị tách';
    btn.title = 'Ghép lại chữ tiếng Việt bị tách khi nhập từ PDF/Word';
    btn.addEventListener('click', async () => {
      if (typeof questions === 'undefined') return;
      const samples = [];
      const fixed = questions.map((q) => {
        const copy = JSON.parse(JSON.stringify(q));
        if (repairQuestion(copy) && samples.length < 5) {
          const before = [q.prompt, ...(q.options || [])].join(' | ').normalize('NFC').split(' ');
          const after = [copy.prompt, ...(copy.options || [])].join(' | ').split(' ');
          const k = after.findIndex((w, i) => w !== before[i]);
          if (k >= 0) samples.push('"' + before.slice(k, k + 3).join(' ') + '" → "' + after.slice(k, k + 2).join(' ') + '"');
        }
        return copy;
      });
      const count = fixed.filter((q, i) => JSON.stringify(q) !== JSON.stringify(questions[i])).length;
      if (!count) return typeof toast === 'function' && toast('Không thấy chữ nào bị tách.');
      if (!confirm('Sẽ sửa ' + count + ' câu. Ví dụ:\n' + samples.join('\n') + '\n\nNên xuất JSON để sao lưu trước. Tiếp tục?')) return;
      fixed.forEach((q, i) => { questions[i] = q; });
      if (typeof save === 'function') await save();
      if (typeof renderBank === 'function') renderBank();
      if (typeof toast === 'function') toast('Đã sửa ' + count + ' câu.');
    });
    ref.parentNode.insertBefore(btn, ref);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addButton);
  else addButton();
})(typeof window !== 'undefined' ? window : globalThis);
