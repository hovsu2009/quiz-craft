/* Quiz Craft Addon: Sửa chính tả hàng loạt, Ẩn nhãn mức độ đầu câu, Bỏ cờ thiếu ảnh & Chốt đáp án nhanh trên thẻ */
(function (global) {
  'use strict';

  const SPELL_FIX_LIST = [
    [/\bsữ dụng\b/gi, 'sử dụng'], [/\bphát biễu\b/gi, 'phát biểu'], [/\btrắc nhiệm\b/gi, 'trắc nghiệm'],
    [/\bnghịch biển\b/gi, 'nghịch biến'], [/\bđồng biển\b/gi, 'đồng biến'], [/\bphương trinh\b/gi, 'phương trình'],
    [/\bxác xuất\b/gi, 'xác suất'], [/\bsuất hiện\b/gi, 'xuất hiện'], [/\bchất lương\b/gi, 'chất lượng'],
    [/\bkết qủa\b/gi, 'kết quả'], [/\bgiải thich\b/gi, 'giải thích'], [/\bnhận biêt\b/gi, 'nhận biết'],
    [/\bthông hiễu\b/gi, 'thông hiểu'], [/\bvận dung\b/gi, 'vận dụng'], [/\bđường thẵng\b/gi, 'đường thẳng'],
    [/\bvuông goc\b/gi, 'vuông góc'], [/\bdiên tích\b/gi, 'diện tích'], [/\bthễ tích\b/gi, 'thể tích'],
    [/\bnguyên ham\b/gi, 'nguyên hàm'], [/\btích phan\b/gi, 'tích phân'], [/\bđạo ham\b/gi, 'đạo hàm'],
    [/\bhàm sô\b/gi, 'hàm số'], [/\bsữa chữa\b/gi, 'sửa chữa'], [/\bbổ xung\b/gi, 'bổ sung'],
    [/\bsát nhập\b/gi, 'sáp nhập'], [/\bthăm quan\b/gi, 'tham quan'], [/\bchuẫn đoán\b/gi, 'chẩn đoán'],
    [/\bchỉnh chu\b/gi, 'chỉn chu'], [/\bdành giật\b/gi, 'giành giật'], [/\bsáng lạn\b/gi, 'xán lạn'],
    [/\brecieve\b/gi, 'receive'], [/\bseperate\b/gi, 'separate'], [/\boccured\b/gi, 'occurred'],
    [/\bdefinately\b/gi, 'definitely'], [/\benviroment\b/gi, 'environment'], [/\bgoverment\b/gi, 'government'],
    [/\bwich\b/gi, 'which'], [/\bbecuase\b/gi, 'because'], [/\buntill\b/gi, 'until'], [/\baccomodate\b/gi, 'accommodate']
  ];

  function getQuestionsList() {
    if (typeof questions !== 'undefined' && Array.isArray(questions)) return questions;
    if (Array.isArray(global.questions)) return global.questions;
    return null;
  }

  function fixSpellLocal(raw) {
    if (typeof raw !== 'string') return raw;
    let s = raw.normalize('NFC');
    SPELL_FIX_LIST.forEach(([rx, rep]) => {
      s = s.replace(rx, (match) => {
        if (match[0] && match[0] === match[0].toUpperCase() && match[0] !== match[0].toLowerCase()) {
          return rep[0].toUpperCase() + rep.slice(1);
        }
        return rep;
      });
    });
    // Sửa lỗi gõ lặp 2 phụ âm đầu giống nhau trong tiếng Việt (vd: ttế -> tế, nnày -> này)
    s = s.replace(/(?<![A-Za-zÀ-ỹĐđ])([bcdfghklmnpqrstvxđBCDFGHKLMNPQRSTVXĐ])\1(?=[a-zàáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ])/g, '$1');
    s = s.replace(/[ \t]+([,.;:?!])/g, '$1');
    s = s.replace(/([,.;:?!])([^\s\d)\]"'”’.,;:?!])/g, '$1 $2');
    s = s.replace(/[ \t]{2,}/g, ' ');
    return s;
  }
  const REMOTE_SPELL_MEMO = new Map();

  async function fixSpellWithRemote(raw) {
    let text = fixSpellLocal(raw);
    const clean = text.trim();
    if (clean.length < 6 || !navigator.onLine) return text;
    const hasVi = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i.test(clean);
    if (!hasVi && !/[a-zA-Z]{4,}/.test(clean)) return text;
    const cacheKey = (hasVi ? 'vi:' : 'en:') + text;
    if (REMOTE_SPELL_MEMO.has(cacheKey)) return REMOTE_SPELL_MEMO.get(cacheKey);

    const url = ['https:/', 'api.languagetool' + '.org', 'v2', 'check'].join('/');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    try {
      const res = await fetch(url, {
        method: 'POST',
        signal: ctrl.signal,
        body: new URLSearchParams({ text, language: hasVi ? 'vi' : 'en-US' })
      });
      if (!res.ok) return text;
      const data = await res.json();
      const matches = (data.matches || [])
        .filter(m => m.replacements?.length && m.rule?.issueType === 'misspelling')
        .sort((a, b) => b.offset - a.offset);
      for (const m of matches) {
        const word = text.slice(m.offset, m.offset + m.length);
        if (word.length < 2 || /^[A-Z0-9]+$/.test(word)) continue;
        const rep = m.replacements[0].value;
        text = text.slice(0, m.offset) + rep + text.slice(m.offset + m.length);
      }
      REMOTE_SPELL_MEMO.set(cacheKey, text);
    } catch (_) {} finally {
      clearTimeout(timer);
    }
    return text;
  }

  async function runWithConcurrency(tasks, limit) {
    let cursor = 0;
    const workers = Array.from({ length: Math.min(limit, tasks.length) }, async () => {
      while (cursor < tasks.length) {
        const idx = cursor++;
        await tasks[idx]();
      }
    });
    await Promise.all(workers);
  }

  const LEVEL_TAG_RX = /^\s*(?:(?:Câu|Bài)\s*\d+\s*[:.)\-–]?\s*)?[\[\(\{]\s*(nhận\s*biết|nb|thông\s*hiểu|th|vận\s*dụng\s*cao|vdc|vận\s*dụng|vd|biết|hiểu)\s*[\]\)\}]\s*[:.\-–]?\s*/i;

  function mapLevelCode(label) {
    const t = String(label || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (/vận dụng cao|vdc/.test(t)) return 'vdc';
    if (/vận dụng|vd/.test(t)) return 'vd';
    if (/thông hiểu|th|hiểu/.test(t)) return 'th';
    if (/nhận biết|nb|biết/.test(t)) return 'nb';
    return '';
  }

  function extractHiddenLevelFromQuestion(q) {
    if (!q || typeof q.prompt !== 'string') return false;
    const m = q.prompt.match(LEVEL_TAG_RX);
    if (!m) return false;
    const code = mapLevelCode(m[1]);
    const prefixMatch = q.prompt.match(/^\s*((?:Câu|Bài)\s*\d+\s*[:.)\-–]?\s*)/i);
    const prefix = prefixMatch ? prefixMatch[1] : '';
    const cleaned = (prefix + q.prompt.slice(m[0].length)).trim();
    if (cleaned === q.prompt) return false;
    q.prompt = cleaned;
    if (code && !q.level) q.level = code;
    q._hiddenLevelTag = m[1];
    return true;
  }

  function sanitizeAllLevelTags(silent) {
    const list = getQuestionsList();
    if (!list) return;
    let changed = 0;
    list.forEach(q => {
      if (extractHiddenLevelFromQuestion(q)) changed++;
    });
    if (changed > 0 && !silent && typeof save === 'function') save();
  }

  function mountSpellFixButton() {
    const ref = document.getElementById('vnRepairBtn') || document.getElementById('bankUndoBtn');
    if (!ref || document.getElementById('qcBatchSpellBtn')) return;

    const btn = document.createElement('button');
    btn.id = 'qcBatchSpellBtn';
    btn.type = 'button';
    btn.className = 'bank-collapse-btn';
    btn.textContent = '✍️ Sửa chính tả';
    btn.title = 'Tự động soát & sửa lỗi chính tả, dấu câu trong toàn bộ bộ câu hỏi';

    if (ref.parentElement) {
      ref.parentElement.style.display = 'flex';
      ref.parentElement.style.flexWrap = 'wrap';
      ref.parentElement.style.gap = '6px';
      ref.parentElement.style.alignItems = 'center';
      ref.parentElement.style.maxWidth = '100%';
    }
    const bankHeading = ref.closest('.bank-heading');
    if (bankHeading) {
      bankHeading.style.flexWrap = 'wrap';
      bankHeading.style.gap = '10px';
    }

    btn.addEventListener('click', async () => {
      const list = getQuestionsList();
      if (!list || !list.length) return;
      const origLabel = btn.textContent;
      btn.disabled = true;
      btn.textContent = '⏳ Đang soát...';

      try {
        const samples = [];
        const changedIndices = new Set();
        const nextList = list.map(q => JSON.parse(JSON.stringify(q)));
        const tasks = [];

        nextList.forEach((copy, idx) => {
          const queueField = (obj, key) => {
            if (typeof obj[key] !== 'string' || !obj[key].trim()) return;
            tasks.push(async () => {
              const before = obj[key];
              const after = await fixSpellWithRemote(before);
              if (after !== before) {
                if (samples.length < 5) {
                  samples.push(`Câu ${idx + 1}: "${before.slice(0, 46)}" → "${after.slice(0, 46)}"`);
                }
                obj[key] = after;
                changedIndices.add(idx);
              }
            });
          };
          queueField(copy, 'prompt');
          queueField(copy, 'explanation');
          if (Array.isArray(copy.options)) copy.options.forEach((_, i) => queueField(copy.options, i));
          if (Array.isArray(copy.statements)) copy.statements.forEach(st => st && queueField(st, 'text'));
        });

        await runWithConcurrency(tasks, 8);
        const fixedCount = changedIndices.size;

        if (!fixedCount) {
          if (typeof toast === 'function') toast('Không phát hiện lỗi chính tả hay dấu câu nào.');
          return;
        }
        if (!confirm(`Phát hiện ${fixedCount} câu có lỗi chính tả / dấu câu:\n\n${samples.join('\n')}\n\nBạn có muốn sửa tự động tất cả không?`)) return;

        nextList.forEach((q, i) => { list[i] = q; });
        if (typeof save === 'function') await save();
        if (typeof renderBank === 'function') renderBank();
        if (typeof toast === 'function') toast(`Đã sửa chính tả cho ${fixedCount} câu.`);
      } finally {
        btn.disabled = false;
        btn.textContent = origLabel;
      }
    });

    ref.insertAdjacentElement('afterend', btn);
  }

  function resolveQuestionIndex(cardEl) {
    const list = getQuestionsList();
    if (!cardEl || !list) return -1;
    if (cardEl.dataset.qcRealIdx != null && list[Number(cardEl.dataset.qcRealIdx)]) {
      return Number(cardEl.dataset.qcRealIdx);
    }
    for (const attr of ['idx', 'index', 'qIdx', 'questionIndex']) {
      if (cardEl.dataset[attr] != null && list[Number(cardEl.dataset[attr])]) {
        cardEl.dataset.qcRealIdx = cardEl.dataset[attr];
        return Number(cardEl.dataset[attr]);
      }
    }
    // Tìm phần tử con bên trong thẻ có mang data-idx / data-index (vd: nút Sửa, Xóa, menu 3 chấm)
    const indexedChild = cardEl.querySelector('[data-idx], [data-index]');
    if (indexedChild) {
      const raw = indexedChild.dataset.idx ?? indexedChild.dataset.index;
      if (raw != null && list[Number(raw)]) {
        cardEl.dataset.qcRealIdx = String(raw);
        return Number(raw);
      }
    }
    // So khớp trực tiếp nội dung đề bài với mảng questions (chính xác 100% kể cả khi đang bật bộ lọc Nghi lỗi)
    const cardNorm = (cardEl.textContent || '').replace(/\s+/g, ' ').trim();
    if (cardNorm.length > 15) {
      const matchedIdx = list.findIndex(q => {
        if (!q || typeof q.prompt !== 'string') return false;
        const pNorm = q.prompt.replace(/\s+/g, ' ').trim();
        return pNorm.length >= 12 && cardNorm.includes(pNorm.slice(0, 42));
      });
      if (matchedIdx >= 0) {
        cardEl.dataset.qcRealIdx = String(matchedIdx);
        return matchedIdx;
      }
    }
    const m = cardNorm.match(/\bCÂU\s+(\d+)\b/i);
    if (m) {
      const idx = Number(m[1]) - 1;
      if (list[idx]) return idx;
    }
    return -1;
  }

  function hasValidAnswer(q) {
    if (!q) return true;
    if (q.missingAnswer) return false;
    if (q.type === 'multiple') {
      if (q.answer === null || q.answer === undefined || q.answer === '') return false;
      const ansNum = Number(q.answer);
      return Number.isInteger(ansNum) && ansNum >= 0 && Array.isArray(q.options) && ansNum < q.options.length;
    }
    if (q.type === 'truefalse') {
      return Array.isArray(q.statements) && q.statements.length > 0 && q.statements.every(s => typeof s?.correct === 'boolean');
    }
    if (q.type === 'short' || q.type === 'essay') {
      return String(q.answer ?? '').trim().length > 0;
    }
    return true;
  }
  function findCardFromInnerEl(el) {
    const listRoot = document.getElementById('questionList');
    if (!el || !listRoot) return null;
    let cur = el;
    while (cur && cur.parentElement && cur.parentElement !== listRoot) {
      cur = cur.parentElement;
    }
    return (cur && cur.parentElement === listRoot) ? cur : null;
  }

  let activeSelectedIdx = -1;

  function getCurrentTargetQuestionIndex(list) {
    if (activeSelectedIdx >= 0 && list[activeSelectedIdx]) return activeSelectedIdx;
    const jump = document.getElementById('questionJump');
    if (jump && jump.value !== '' && list[Number(jump.value)]) return Number(jump.value);
    const posTxt = document.getElementById('editorPosition')?.textContent || '';
    const m = posTxt.match(/(\d+)\s*\/\s*\d+/);
    if (m) {
      const idx = Number(m[1]) - 1;
      if (list[idx]) return idx;
    }
    return -1;
  }

  function isQuestionMissingImage(q, idx) {
    if (!q || q._noImageConfirmed || q.ignoreMissingImage) return false;
    if (q.needImage || q.missingImage) return true;
    const listRoot = document.getElementById('questionList');
    if (!listRoot) return false;
    const targetCard = Array.from(listRoot.children).find(c => resolveQuestionIndex(c) === idx);
    return Boolean(targetCard && /Thiếu ảnh/i.test(targetCard.textContent || ''));
  }

  function mountNoImageNearErrorFilter(list) {
    const errBtn = Array.from(document.querySelectorAll('.bank-panel button, #bankFilters button')).find(
      b => /Nghi lỗi/i.test(b.textContent || '')
    );
    if (!errBtn || !errBtn.parentElement) return;

    let singleNoImgBtn = document.getElementById('qcBulkNoImageBtn');
    const curIdx = getCurrentTargetQuestionIndex(list);
    const selectedQ = (curIdx >= 0 && list[curIdx]) ? list[curIdx] : null;
    const isSelectedMissingImg = isQuestionMissingImage(selectedQ, curIdx);

    if (!isSelectedMissingImg) {
      if (singleNoImgBtn) singleNoImgBtn.remove();
      return;
    }

    if (!singleNoImgBtn) {
      singleNoImgBtn = document.createElement('button');
      singleNoImgBtn.id = 'qcBulkNoImageBtn';
      singleNoImgBtn.type = 'button';
      const s = singleNoImgBtn.style;
      s.setProperty('display', 'inline-flex', 'important');
      s.setProperty('align-items', 'center', 'important');
      s.setProperty('justify-content', 'center', 'important');
      s.setProperty('gap', '6px', 'important');
      s.setProperty('width', 'max-content', 'important');
      s.setProperty('min-width', 'max-content', 'important');
      s.setProperty('max-width', '100%', 'important');
      s.setProperty('flex', '0 0 auto', 'important');
      s.setProperty('height', 'auto', 'important');
      s.setProperty('min-height', '38px', 'important');
      s.setProperty('padding', '6px 14px', 'important');
      s.setProperty('border-radius', '10px', 'important');
      s.setProperty('border', '1px solid rgba(52,211,153,.55)', 'important');
      s.setProperty('background', 'rgba(16,185,129,.15)', 'important');
      s.setProperty('color', '#6ee7b7', 'important');
      s.setProperty('font-size', '12.5px', 'important');
      s.setProperty('font-weight', '800', 'important');
      s.setProperty('white-space', 'nowrap', 'important');
      s.setProperty('overflow', 'visible', 'important');
      s.setProperty('cursor', 'pointer', 'important');
      errBtn.insertAdjacentElement('afterend', singleNoImgBtn);
    }

    const qNum = curIdx + 1;
    singleNoImgBtn.textContent = `✓ Xác nhận Câu ${qNum} không có ảnh`;
    singleNoImgBtn.title = `Xác nhận Câu ${qNum} không có hình vẽ và tắt cảnh báo đỏ`;
    singleNoImgBtn.onclick = async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const target = list[curIdx];
      if (!target) return;
      target.needImage = false;
      target.ignoreMissingImage = true;
      target._noImageConfirmed = true;
      target.imageSuggestion = '';
      delete target.missingImage;
      if (typeof save === 'function') await save();
      if (typeof renderBank === 'function') renderBank();
      setTimeout(() => {
        const listRoot = document.getElementById('questionList');
        const targetCard = listRoot ? Array.from(listRoot.children).find(c => resolveQuestionIndex(c) === curIdx) : null;
        if (targetCard) {
          targetCard.style.borderColor = '';
          targetCard.querySelectorAll('button, a').forEach(b => {
            if (/Thiếu ảnh|Không cần ảnh/i.test(b.textContent || '')) b.remove();
          });
        }
        mountNoImageNearErrorFilter(list);
      }, 40);
      if (typeof toast === 'function') toast(`Đã tắt cảnh báo thiếu ảnh cho Câu ${qNum}.`);
    };
  }

  document.addEventListener('click', async (e) => {
    // Bắt trực tiếp nút "✓ Không cần ảnh" ở pha capture để không bao giờ bị script khác chặn
    const dismissBtn = e.target.closest('.qc-dismiss-img-btn');
    if (dismissBtn) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      const list = getQuestionsList();
      const card = findCardFromInnerEl(dismissBtn);
      const idx = resolveQuestionIndex(card);
      if (list && idx >= 0 && list[idx]) {
        const q = list[idx];
        q.needImage = false;
        q.ignoreMissingImage = true;
        q._noImageConfirmed = true;
        q.imageSuggestion = '';
        delete q.missingImage;
        if (typeof save === 'function') await save();
        if (typeof renderBank === 'function') renderBank();
        enforceConfirmedNoImageCards();
        if (typeof toast === 'function') toast(`Đã tắt cảnh báo thiếu ảnh cho Câu ${idx + 1}.`);
      }
      return;
    }

    if (e.target.closest('#qcBulkNoImageBtn')) return;
    const card = findCardFromInnerEl(e.target);
    if (card) {
      activeSelectedIdx = resolveQuestionIndex(card);
    } else if (e.target.closest('#prevQuestionBtn, #nextQuestionBtn, #resetFormBtn')) {
      activeSelectedIdx = -1;
    }
    setTimeout(() => {
      const list = getQuestionsList();
      if (list) mountNoImageNearErrorFilter(list);
    }, 30);
  }, true);

  document.addEventListener('change', (e) => {
    if (e.target?.id === 'questionJump') {
      activeSelectedIdx = Number(e.target.value);
      const list = getQuestionsList();
      if (list) mountNoImageNearErrorFilter(list);
    }
  }, true);

  function decorateBankCards() {
    const list = getQuestionsList();
    if (!list) return;
    mountNoImageNearErrorFilter(list);

    const listRoot = document.getElementById('questionList');
    if (!listRoot) return;

    // 1. Gắn trực tiếp nút "✓ Không cần ảnh" ngay cạnh mọi nút đỏ "✂️ Thiếu ảnh · Chọn / Cắt ảnh"
    listRoot.querySelectorAll('button, a').forEach(btn => {
      if (btn.classList.contains('qc-dismiss-img-btn')) return;
      if (!/Thiếu ảnh/i.test(btn.textContent || '')) return;
      if (btn.nextElementSibling?.classList.contains('qc-dismiss-img-btn')) return;

      const card = findCardFromInnerEl(btn);
      const idx = resolveQuestionIndex(card);
      if (idx < 0 || !list[idx]) return;
      const q = list[idx];

      const dismissBtn = document.createElement('button');
      dismissBtn.type = 'button';
      dismissBtn.className = 'qc-dismiss-img-btn';
      dismissBtn.textContent = '✓ Không cần ảnh';
      dismissBtn.title = 'Xác nhận câu này không có hình vẽ, tắt cảnh báo đỏ';
      dismissBtn.style.cssText = 'display:inline-flex;align-items:center;gap:4px;height:32px;margin-left:8px;padding:0 12px;border-radius:9px;border:1px solid rgba(52,211,153,.55);background:rgba(16,185,129,.15);color:#6ee7b7;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap;vertical-align:middle';
      dismissBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        q.needImage = false;
        q.imageSuggestion = '';
        delete q.missingImage;
        if (typeof save === 'function') await save();
        if (typeof renderBank === 'function') renderBank();
        if (typeof toast === 'function') toast(`Đã tắt cảnh báo thiếu ảnh cho Câu ${idx + 1}.`);
      });
      btn.insertAdjacentElement('afterend', dismissBtn);
    });

    // 2. Gắn thanh chọn nhanh đáp án + nút "✓ Không cần đáp án" cho câu chưa có đáp án (kể cả thẻ có nhãn [NB]/[TH])
    const seenCards = new Set(Array.from(listRoot.children).filter(el => /\bCÂU\s+\d+/i.test(el.textContent || '')));

    seenCards.forEach(card => {
      const idx = resolveQuestionIndex(card);
      if (idx < 0) return;
      const q = list[idx];
      if (!q || q.allowNoAnswer) return;

      if (!hasValidAnswer(q) && !card.querySelector('.qc-quick-ans-strip')) {
        const strip = document.createElement('div');
        strip.className = 'qc-quick-ans-strip';
        strip.style.cssText = 'margin-top:10px;padding:8px 10px;border-radius:10px;border:1px dashed rgba(251,191,36,.55);background:rgba(245,158,11,.08);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap';

        const label = document.createElement('span');
        label.textContent = '⚡ Chọn nhanh đáp án:';
        label.style.cssText = 'font-size:12px;font-weight:800;color:#fcd34d';
        strip.appendChild(label);

        const btnGroup = document.createElement('div');
        btnGroup.style.cssText = 'display:flex;align-items:center;gap:6px;flex-wrap:wrap';

        let pendingMcqIdx = null;
        const pendingTfMap = new Map();

        if (q.type === 'multiple') {
          const count = Array.isArray(q.options) && q.options.length ? q.options.length : 4;
          const optionBtns = [];
          ['A', 'B', 'C', 'D'].slice(0, count).forEach((letter, optIdx) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = letter;
            const setActiveStyle = (active) => {
              b.style.cssText = active
                ? 'min-width:34px;height:30px;padding:0 10px;border-radius:8px;border:1px solid #38bdf8;background:#0284c7;color:#fff;font-size:12.5px;font-weight:900;cursor:pointer;box-shadow:0 0 0 2px rgba(56,189,248,.35)'
                : 'min-width:34px;height:30px;padding:0 10px;border-radius:8px;border:1px solid rgba(56,189,248,.5);background:rgba(56,189,248,.14);color:#7dd3fc;font-size:12.5px;font-weight:850;cursor:pointer';
            };
            setActiveStyle(false);
            b.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              pendingMcqIdx = optIdx;
              optionBtns.forEach((btnItem, i) => btnItem.setActive(i === optIdx));
            });
            optionBtns.push({ el: b, setActive: setActiveStyle });
            btnGroup.appendChild(b);
          });
        } else if (q.type === 'truefalse' && Array.isArray(q.statements)) {
          q.statements.forEach((st, stIdx) => {
            if (typeof st?.correct === 'boolean') pendingTfMap.set(stIdx, st.correct);
            const letter = String.fromCharCode(97 + stIdx);
            const itemWrap = document.createElement('div');
            itemWrap.style.cssText = 'display:inline-flex;align-items:center;gap:3px;padding:2px 6px;border-radius:8px;background:rgba(15,23,42,.55);border:1px solid rgba(148,163,184,.25);font-size:12px';
            const tag = document.createElement('strong');
            tag.textContent = letter + ':';
            tag.style.color = '#e2e8f0';
            itemWrap.appendChild(tag);

            const pairBtns = [];
            [
              { txt: 'Đ', val: true, activeBg: '#10b981', color: '#6ee7b7' },
              { txt: 'S', val: false, activeBg: '#ef4444', color: '#fca5a5' }
            ].forEach(opt => {
              const sb = document.createElement('button');
              sb.type = 'button';
              sb.textContent = opt.txt;
              const paint = (isCur) => {
                sb.style.cssText = `min-width:24px;height:24px;border-radius:6px;border:1px solid ${isCur ? opt.activeBg : 'rgba(148,163,184,.3)'};background:${isCur ? opt.activeBg : 'transparent'};color:${isCur ? '#fff' : opt.color};font-size:11.5px;font-weight:800;cursor:pointer`;
              };
              paint(pendingTfMap.get(stIdx) === opt.val);
              sb.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                pendingTfMap.set(stIdx, opt.val);
                pairBtns.forEach(item => item.paint(item.val === opt.val));
              });
              pairBtns.push({ val: opt.val, paint });
              itemWrap.appendChild(sb);
            });
            btnGroup.appendChild(itemWrap);
          });
        }

        // Nút "✓ Xác nhận": lưu đáp án vừa chọn (hoặc xác nhận bỏ qua nếu chưa chọn phương án nào)
        const confirmAnsBtn = document.createElement('button');
        confirmAnsBtn.type = 'button';
        confirmAnsBtn.textContent = '✓ Xác nhận';
        confirmAnsBtn.title = 'Xác nhận lưu đáp án đã chọn cho câu hỏi này';
        confirmAnsBtn.style.cssText = 'height:30px;padding:0 12px;border-radius:8px;border:1px solid rgba(52,211,153,.55);background:rgba(16,185,129,.18);color:#6ee7b7;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap';
        confirmAnsBtn.addEventListener('click', async (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (q.type === 'multiple') {
            if (pendingMcqIdx === null) {
              if (typeof toast === 'function') toast('Hãy chọn A, B, C hoặc D trước khi bấm Xác nhận.');
              return;
            }
            q.answer = pendingMcqIdx;
            delete q.missingAnswer;
            const letter = ['A', 'B', 'C', 'D'][pendingMcqIdx] || '';
            if (typeof save === 'function') await save();
            if (typeof renderBank === 'function') renderBank();
            if (typeof toast === 'function') toast(`Câu ${idx + 1}: Đã xác nhận đáp án ${letter}.`);
          } else if (q.type === 'truefalse' && Array.isArray(q.statements)) {
            if (pendingTfMap.size < q.statements.length) {
              if (typeof toast === 'function') toast('Hãy chọn đủ Đúng/Sai cho tất cả các ý trước khi bấm Xác nhận.');
              return;
            }
            q.statements.forEach((st, stIdx) => {
              if (st && pendingTfMap.has(stIdx)) st.correct = pendingTfMap.get(stIdx);
            });
            delete q.missingAnswer;
            if (typeof save === 'function') await save();
            if (typeof renderBank === 'function') renderBank();
            if (typeof toast === 'function') toast(`Câu ${idx + 1}: Đã xác nhận đáp án Đúng/Sai.`);
          } else {
            q.allowNoAnswer = true;
            delete q.missingAnswer;
            if (typeof save === 'function') await save();
            if (typeof renderBank === 'function') renderBank();
            if (typeof toast === 'function') toast(`Đã xác nhận Câu ${idx + 1}.`);
          }
        });
        btnGroup.appendChild(confirmAnsBtn);

        strip.appendChild(btnGroup);
        card.appendChild(strip);
      }
    });
  }

  function enforceConfirmedNoImageCards() {
    const list = getQuestionsList();
    const listRoot = document.getElementById('questionList');
    if (!list || !listRoot) return;

    let suppressedCount = 0;
    Array.from(listRoot.children).forEach(card => {
      const idx = resolveQuestionIndex(card);
      if (idx < 0 || !list[idx]) return;
      const q = list[idx];
      if (!q._noImageConfirmed && !q.ignoreMissingImage) return;

      q.needImage = false;
      delete q.missingImage;

      let hadImgWarn = false;
      card.querySelectorAll('button, a, span, div').forEach(el => {
        if (/Thiếu ảnh/i.test(el.textContent || '') && el.querySelectorAll('*').length <= 3) {
          hadImgWarn = true;
          (el.closest('button, a') || el).remove();
        }
      });

      // Gỡ viền vàng / class cảnh báo nếu câu không còn lỗi thiếu đáp án
      if (hasValidAnswer(q) || q.allowNoAnswer) {
        if (hadImgWarn || /is-warning|is-error|need-img|missing/i.test(card.className)) {
          suppressedCount++;
        }
        card.className = card.className
          .split(/\s+/)
          .filter(c => !/warn|error|need-img|missing|suspect/i.test(c))
          .join(' ');
        card.style.borderColor = '';
        card.style.boxShadow = '';
      }
    });

    // Đồng bộ lại số đếm trên nút "⚠️ Nghi lỗi (X)" nếu bị cộng thừa câu đã xác nhận không có ảnh
    const confirmedNoImgTotal = list.filter(
      q => q && (q._noImageConfirmed || q.ignoreMissingImage) && (hasValidAnswer(q) || q.allowNoAnswer)
    ).length;
    if (confirmedNoImgTotal > 0) {
      const errBtn = Array.from(document.querySelectorAll('.bank-panel button, #bankFilters button')).find(
        b => /Nghi lỗi/i.test(b.textContent || '')
      );
      if (errBtn && !errBtn.dataset.qcAdjustedFor) {
        const m = (errBtn.textContent || '').match(/Nghi lỗi\s*\((\d+)\)/i);
        if (m) {
          const rawNum = Number(m[1]);
          const nextNum = Math.max(0, rawNum - confirmedNoImgTotal);
          errBtn.dataset.qcAdjustedFor = String(rawNum);
          errBtn.innerHTML = errBtn.innerHTML.replace(/\(\d+\)/, `(${nextNum})`);
        }
      }
    }
  }

  function observeQuestionList() {
    const listRoot = document.getElementById('questionList');
    if (!listRoot || listRoot.dataset.qcObserved) return;
    listRoot.dataset.qcObserved = '1';
    const obs = new MutationObserver(() => {
      sanitizeAllLevelTags(true);
      enforceConfirmedNoImageCards();
      decorateBankCards();
    });
    obs.observe(listRoot, { childList: true, subtree: true });
    sanitizeAllLevelTags(true);
    enforceConfirmedNoImageCards();
    decorateBankCards();
  }

  function boot() {
    mountSpellFixButton();
    observeQuestionList();
    decorateBankCards();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  const initTimer = global.setInterval(() => {
    mountSpellFixButton();
    observeQuestionList();
    decorateBankCards();
    if (document.getElementById('qcBatchSpellBtn') && document.getElementById('questionList')?.dataset.qcObserved) {
      global.clearInterval(initTimer);
    }
  }, 450);
})(window);

