/* Quiz Craft – Trợ lý AI Offline thuần JS: Soát chính tả, Gợi ý mức độ & Sinh câu tương tự */
(function (global) {
  'use strict';

  const SPELL_MAP = {
    // Tiếng Việt thường nhầm thanh điệu / phụ âm
    'sữ dụng': ['sử dụng'], 'phát biễu': ['phát biểu'], 'trắc nhiệm': ['trắc nghiệm'],
    'nghịch biển': ['nghịch biến'], 'đồng biển': ['đồng biến'], 'phương trinh': ['phương trình'],
    'xác xuất': ['xác suất'], 'suất hiện': ['xuất hiện'], 'chất lương': ['chất lượng'],
    'kết qủa': ['kết quả'], 'giải thich': ['giải thích'], 'nhận biêt': ['nhận biết'],
    'thông hiễu': ['thông hiểu'], 'vận dung': ['vận dụng'], 'đường thẵng': ['đường thẳng'],
    'vuông goc': ['vuông góc'], 'diên tích': ['diện tích'], 'thễ tích': ['thể tích'],
    'nguyên ham': ['nguyên hàm'], 'tích phan': ['tích phân'], 'đạo ham': ['đạo hàm'],
    'hàm sô': ['hàm số'], 'sữa chữa': ['sửa chữa'], 'bổ xung': ['bổ sung'],
    'sát nhập': ['sáp nhập'], 'tham quan': ['tham quan'], 'thăm quan': ['tham quan'],
    'chuẫn đoán': ['chẩn đoán'], 'chỉn chu': ['chỉn chu'], 'chỉnh chu': ['chỉn chu'],
    'dành giật': ['giành giật'], 'giấu diếm': ['giấu giếm'], 'sáng lạn': ['xán lạn'],
    // Tiếng Anh phổ biến trong đề thi
    'recieve': ['receive'], 'seperate': ['separate'], 'occured': ['occurred'],
    'definately': ['definitely'], 'enviroment': ['environment'], 'goverment': ['government'],
    'wich': ['which'], 'becuase': ['because'], 'untill': ['until'], 'accomodate': ['accommodate']
  };
  const IGNORED_WORDS = new Set();

  function analyzeTextIssues(raw) {
    const issues = [];
    let fixed = String(raw || '');
    TYPO_DICT.forEach(([rx, rep]) => {
      if (rx.test(fixed)) {
        issues.push(`Lỗi chính tả → "${rep}"`);
        fixed = fixed.replace(rx, rep);
      }
    });
    if (/\s+([,.;:?!])/.test(fixed)) {
      issues.push('Thừa khoảng trắng trước dấu câu');
      fixed = fixed.replace(/\s+([,.;:?!])/g, '$1');
    }
    if (/([,.;:?!])([^\s\d)\]"'”’])/.test(fixed)) {
      issues.push('Thiếu khoảng trắng sau dấu câu');
      fixed = fixed.replace(/([,.;:?!])([^\s\d)\]"'”’])/g, '$1 $2');
    }
    if (/ {2,}/.test(fixed)) {
      issues.push('Thừa nhiều khoảng trắng liên tiếp');
      fixed = fixed.replace(/ {2,}/g, ' ');
    }
    return { issues, fixed: fixed.trim() };
  }

  function predictBloomLevel(prompt) {
    const t = String(prompt || '').toLowerCase();
    if (/tham số|cực trị|giá trị lớn nhất|giá trị nhỏ nhất|có bao nhiêu giá trị|tổng tất cả|bất phương trình chứa|tìm m\b|khoảng cách giữa hai đường thẳng chéo/i.test(t)) return 'vd';
    if (/tính\b|giải\b|tìm tập nghiệm|đạo hàm của|nguyên hàm của|tích phân|tọa độ|giao điểm|giải thích|vì sao/i.test(t)) return 'th';
    return 'nb';
  }

  function evalSafeExpr(expr, vars = {}) {
    let s = String(expr || '').replace(/−/g, '-').replace(/[×·]/g, '*').replace(/[÷:]/g, '/').replace(/,/g, '.');
    s = s.replace(/(\d)\s*[xX]\s*(\d)/g, '$1*$2').replace(/²/g, '^2').replace(/³/g, '^3');
    Object.entries(vars).forEach(([k, v]) => {
      s = s.replace(new RegExp(`(?<![\\p{L}_])${k}(?![\\p{L}0-9_])`, 'gu'), `(${v})`);
    });
    s = s.replace(/\^/g, '**').replace(/(\d)([a-zA-Z(])/g, '$1*$2').replace(/(\))(\d|[a-zA-Z(])/g, '$1*$2');
    s = s.replace(/\b(sqrt|abs|sin|cos|tan|log)\b/gi, m => 'Math.' + m.toLowerCase()).replace(/\bpi\b/gi, 'Math.PI');
    if (!/^[0-9+\-*/().\sMathsqrtabincotlgPI]+$/.test(s) || !/\d/.test(s)) return null;
    try {
      const val = new Function(`return (${s});`)();
      return (typeof val === 'number' && Number.isFinite(val)) ? Math.round(val * 10000) / 10000 : null;
    } catch (_) { return null; }
  }

  function solveQuickAnswer(raw) {
    const txt = String(raw || '').trim();
    if (!txt) return null;
    const fmt = n => String(n).replace('.', ',');
    const unitMatch = txt.match(/(?<![\p{L}])(độ|cm|mm|dm|km|m|kg|g|giờ|phút|giây)(?![\p{L}])/iu);
    const unit = unitMatch ? ' ' + unitMatch[1].toLowerCase() : '';

    // 1. Dạng gán biến (chỉ lấy vế gán biến đơn lẻ, tránh bắt nhầm vế trái như "A + B = 9"):
    const vars = {};
    for (const m of txt.matchAll(/(?<![\p{L}0-9_+\-*/×·÷^²³.)])\s*([a-zA-Zα-ωΑ-Ω])\s*=\s*(-?\d+(?:[.,]\d+)?)(?![\p{L}0-9_+\-*/×·÷^²³.(])/gu)) {
      vars[m[1]] = parseFloat(m[2].replace(',', '.'));
    }
    const mAsk = txt.match(/(?:tính|tìm|giá trị(?: của)?(?: biểu thức)?|bằng)\s*[:=]?\s*([0-9a-zA-Zα-ωΑ-Ω+\-*/^().\s×·÷:²³]+?)(?:[?.!]|$)/iu);
    const targetExpr = mAsk ? mAsk[1].trim() : '';

    // 1b. Giải phương trình ẩn từ biểu thức như "A + B = 9" khi đã biết "A = 6" và hỏi "B":
    if (targetExpr && /^[a-zA-Zα-ωΑ-Ω]$/u.test(targetExpr) && !(targetExpr in vars)) {
      const unk = targetExpr;
      for (const eq of txt.matchAll(/([0-9a-zA-Zα-ωΑ-Ω+\-*/^().\s×·÷:²³]+?)\s*=\s*([0-9a-zA-Zα-ωΑ-Ω+\-*/^().\s×·÷:²³]+?)(?=[,;.?!]|biết|tính|tìm|$)/giu)) {
        const lhs = eq[1].trim(), rhs = eq[2].trim();
        if (lhs === unk || rhs === unk || !new RegExp(`(?<![\\p{L}_])${unk}(?![\\p{L}0-9_])`, 'u').test(lhs + rhs)) continue;
        const f0 = evalSafeExpr(`(${lhs})-(${rhs})`, { ...vars, [unk]: 0 });
        const f1 = evalSafeExpr(`(${lhs})-(${rhs})`, { ...vars, [unk]: 1 });
        const f2 = evalSafeExpr(`(${lhs})-(${rhs})`, { ...vars, [unk]: 2 });
        if (f0 !== null && f1 !== null && f2 !== null && Math.abs((f2 - f1) - (f1 - f0)) < 1e-6 && Math.abs(f1 - f0) > 1e-9) {
          const ans = Math.round((-f0 / (f1 - f0)) * 10000) / 10000;
          return { answer: fmt(ans) + unit, nums: [ans], suffix: unit };
        }
      }
    }

    const vals = Object.values(vars);
    if (vals.length) {
      if (targetExpr) {
        const res = evalSafeExpr(targetExpr, vars);
        if (res !== null) return { answer: fmt(res) + unit, nums: [res], suffix: unit };
      }
      if (vals.length === 2) {
        let res = null;
        if (/\btổng\b/i.test(txt)) res = vals[0] + vals[1];
        else if (/\bhiệu\b/i.test(txt)) res = vals[0] - vals[1];
        else if (/\btích\b/i.test(txt)) res = vals[0] * vals[1];
        if (res !== null) {
          res = Math.round(res * 10000) / 10000;
          return { answer: fmt(res) + unit, nums: [res], suffix: unit };
        }
      }
    }

    // 2. Dạng phần trăm: "25% của 200"
    const mPct = txt.match(/(-?\d+(?:[.,]\d+)?)\s*%\s*(?:của|\*)\s*(-?\d+(?:[.,]\d+)?)/i);
    if (mPct) {
      const res = Math.round((parseFloat(mPct[1].replace(',', '.')) / 100) * parseFloat(mPct[2].replace(',', '.')) * 10000) / 10000;
      return { answer: fmt(res), nums: [res] };
    }

    // 3. Phương trình bậc 1: ax + b = c
    const mLin = txt.match(/(-?\d+(?:[.,]\d+)?)?\s*x\s*([+-]\s*\d+(?:[.,]\d+)?)?\s*=\s*(-?\d+(?:[.,]\d+)?)/i);
    if (mLin && !/x\s*\^|x²/i.test(txt)) {
      const a = mLin[1] ? parseFloat(mLin[1].replace(',', '.')) : 1;
      const b = mLin[2] ? parseFloat(mLin[2].replace(/\s+/g, '').replace(',', '.')) : 0;
      const c = parseFloat(mLin[3].replace(',', '.'));
      if (a !== 0) {
        const x = Math.round(((c - b) / a) * 10000) / 10000;
        return { answer: `x = ${fmt(x)}`, nums: [x], prefix: 'x = ' };
      }
    }

    // 4. Biểu thức số học thuần túy
    const exprOnly = txt.replace(/^(?:tính|kết quả(?: của)?(?: phép tính)?|giá trị(?: của)?)\s*[:=]?\s*/i, '').replace(/[=?.!]+$/g, '').trim();
    if (/[+\-*/×·÷^²³]/.test(exprOnly) && !/[a-zA-Z]/.test(exprOnly.replace(/\b(?:sqrt|abs|sin|cos|tan|log|pi|x)\b/gi, ''))) {
      const res = evalSafeExpr(exprOnly);
      if (res !== null) return { answer: fmt(res), nums: [res] };
    }
    return null;
  }

  function applyQuickAnswer(sol) {
    if (!sol) return;
    const qType = document.getElementById('questionType')?.value || 'multiple';
    if (qType === 'short') {
      const inp = document.getElementById('textAnswer');
      if (inp) { inp.value = sol.answer; inp.dispatchEvent(new Event('input', { bubbles: true })); }
    } else if (qType === 'multiple') {
      const copies = Array.from(document.querySelectorAll('#optionFields .option-copy'));
      const corr = document.getElementById('correctAnswer');
      const prevIdx = corr ? Number(corr.value) : -1;
      const base = sol.nums[0];
      const pfx = sol.prefix || '';
      const sfx = sol.suffix || '';
      const step = Math.abs(base) >= 30 ? 10 : 1;
      const distractors = [
        `${pfx}${String(base + step).replace('.', ',')}${sfx}`,
        `${pfx}${String(base - step).replace('.', ',')}${sfx}`,
        `${pfx}${String(base + step * 2).replace('.', ',')}${sfx}`
      ].sort(() => Math.random() - 0.5);

      const choices = [0, 1, 2, 3].filter(i => i !== prevIdx);
      const ansIdx = choices[Math.floor(Math.random() * choices.length)];
      const pool = [];
      let dPtr = 0;
      for (let i = 0; i < 4; i++) {
        pool.push(i === ansIdx ? sol.answer : distractors[dPtr++]);
      }
      copies.slice(0, 4).forEach((el, i) => {
        el.value = pool[i];
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
      if (corr) { corr.value = String(ansIdx); corr.dispatchEvent(new Event('change', { bubbles: true })); }
    }
    if (typeof toast === 'function') toast(`⚡ Đã điền đáp án nhanh: ${sol.answer}`);
  }

  const ABBR_MAP = {
    'trg': ['trong', 'trường'], 'k': ['không'], 'ko': ['không'], 'kh': ['không'], 'khg': ['không'],
    'cs': ['có', 'cuộc sống'], 'đc': ['được'], 'dc': ['được'], 'dk': ['được', 'điều kiện'],
    'mik': ['mình'], 'mk': ['mình'], 'bn': ['bạn', 'bao nhiêu'], 'ng': ['người'],
    'hs': ['học sinh'], 'gv': ['giáo viên'], 'bt': ['bài tập', 'biết'], 'bth': ['bình thường'],
    'pt': ['phương trình'], 'bpt': ['bất phương trình'], 'hpt': ['hệ phương trình'],
    'đt': ['đường thẳng', 'đồ thị'], 'mp': ['mặt phẳng'], 'tg': ['tam giác', 'thời gian'],
    'hcn': ['hình chữ nhật'], 'hv': ['hình vuông'], 'hbh': ['hình bình hành'],
    'gtln': ['giá trị lớn nhất'], 'gtnn': ['giá trị nhỏ nhất'], 'txđ': ['tập xác định'],
    'ntn': ['như thế nào'], 'vđ': ['vấn đề'], 'nc': ['nước', 'nói chuyện'], 'vs': ['với']
  };
  const ALL_LOCAL_DICT = { ...SPELL_MAP, ...ABBR_MAP };
  const LOCAL_KEYS = Object.keys(ALL_LOCAL_DICT).sort((a, b) => b.length - a.length);
  const LOCAL_RX = new RegExp(`(?<![\\p{L}\\p{N}_])(${LOCAL_KEYS.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}\\p{N}_])`, 'giu');

  const LT_URL = ['https:/', 'api.languagetool' + '.org', 'v2', 'check'].join('/');
  const SPELL_CACHE = new Map();
  let lastRemoteMatches = [];
  let spellDebounce = 0;

  function findLocalMatches(text) {
    const out = [];
    if (!text) return out;
    LOCAL_RX.lastIndex = 0;
    let m;
    while ((m = LOCAL_RX.exec(text)) !== null) {
      const word = m[0], key = word.toLowerCase();
      if (IGNORED_WORDS.has(key)) continue;
      const sugs = (ALL_LOCAL_DICT[key] || []).map(s => /^[A-ZÀ-Ỹ]/.test(word) ? s[0].toUpperCase() + s.slice(1) : s);
      out.push({ start: m.index, end: m.index + word.length, word, key, sugs });
    }
    return out;
  }

  const MATH_SCI_TOKEN_RX = /^(?:sin|cos|tan|cot|arcsin|arccos|arctan|sinh|cosh|tanh|lim|log|ln|lg|exp|sqrt|max|min|det|vec|mod|gcd|lcm|sinx|cosx|tanx|cotx|sin2x|cos2x|tan2x|cot2x|lnx|logx|dx|dy|dt|du|dz|NaOH|HCl|HNO3|H2SO4|CaCO3|NaCl|CO2|SO2|NO2|NH3|CH4|H2O|O2|H2|N2|Cl2|Fe|Cu|Zn|Al|Ag|Mg|Ca|Ba|Na|K)$/i;

  async function checkOnlineSpelling(text) {
    const clean = String(text || '').trim();
    if (clean.length < 3 || !navigator.onLine) return [];
    const hasVi = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(clean);
    const isMathOrFormula = /(?:^|[^a-z])(?:sin|cos|tan|cot|lim|log|ln|sqrt)(?=[0-9(xXyYtTuUvV]|$)|[=^_√∫∑∏≤≥≠±→⇌°]|[A-Z][a-z]?\d+/i.test(clean);
    if (!hasVi && isMathOrFormula) return [];
    const lang = hasVi ? 'vi' : 'en-US';
    const cacheKey = lang + ':' + clean;
    if (SPELL_CACHE.has(cacheKey)) return SPELL_CACHE.get(cacheKey);
    try {
      const res = await fetch(LT_URL, { method: 'POST', body: new URLSearchParams({ text: clean, language: lang }) });
      if (!res.ok) return [];
      const data = await res.json();
      const lead = text.indexOf(clean);
      const list = (data.matches || [])
        .filter(m => m.replacements && m.replacements.length > 0 && m.rule?.issueType === 'misspelling')
        .map(m => {
          const start = lead + m.offset, end = start + m.length, word = text.slice(start, end);
          return { start, end, word, key: word.toLowerCase(), sugs: m.replacements.slice(0, 4).map(r => r.value) };
        })
        .filter(m => m.word.length >= 2 && /[\p{L}]/u.test(m.word) && !IGNORED_WORDS.has(m.key) && !MATH_SCI_TOKEN_RX.test(m.word));
      SPELL_CACHE.set(cacheKey, list);
      return list;
    } catch (_) { return []; }
  }

  function findSpellMatches(text) {
    const local = findLocalMatches(text);
    const remote = lastRemoteMatches.filter(m => !IGNORED_WORDS.has(m.key) && text.slice(m.start, m.end) === m.word && !local.some(l => l.start === m.start));
    return [...local, ...remote].sort((a, b) => a.start - b.start);
  }

  function showSpellPopover(qBox, match) {
    document.getElementById('qcSpellPop')?.remove();
    const pop = document.createElement('div');
    pop.id = 'qcSpellPop';
    pop.style.cssText = 'position:fixed;z-index:99999;padding:6px 8px;border-radius:10px;border:1px solid rgba(248,113,113,.55);background:#0f172a;box-shadow:0 10px 28px rgba(0,0,0,.65);display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px';
    const rect = qBox.getBoundingClientRect();
    pop.style.left = Math.max(12, Math.min(window.innerWidth - 260, rect.left + 16)) + 'px';
    pop.style.top = Math.max(12, rect.top - 42) + 'px';

    match.sugs.forEach(sug => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = '✓ ' + sug;
      b.style.cssText = 'padding:3px 9px;border-radius:7px;border:1px solid #38bdf8;background:rgba(56,189,248,.16);color:#7dd3fc;font-weight:750;cursor:pointer';
      b.onclick = () => {
        qBox.value = qBox.value.slice(0, match.start) + sug + qBox.value.slice(match.end);
        qBox.dispatchEvent(new Event('input', { bubbles: true }));
        pop.remove();
      };
      pop.appendChild(b);
    });

    const ign = document.createElement('button');
    ign.type = 'button';
    ign.textContent = 'Bỏ qua';
    ign.style.cssText = 'padding:3px 7px;border-radius:7px;border:1px solid #475569;background:transparent;color:#94a3b8;font-size:11px;cursor:pointer';
    ign.onclick = () => { IGNORED_WORDS.add(match.key); syncSpellMirror(qBox); pop.remove(); };
    pop.appendChild(ign);

    document.body.appendChild(pop);
  }

  function syncSpellMirror(qBox) {
    const mirror = document.getElementById('qcSpellMirror');
    if (!mirror) return;
    const val = qBox.value || '';
    const matches = findSpellMatches(val);
    const badge = document.getElementById('qcSpellCount');
    if (badge) {
      badge.hidden = !matches.length;
      badge.textContent = matches.length ? `⚠️ ${matches.length} từ gợi ý` : '';
    }
    const bar = document.getElementById('qcOfflineAiBar');
    const qBtn = document.getElementById('qcQuickAnsBtn');
    if (bar) bar.hidden = !matches.length && (!qBtn || qBtn.hidden);

    if (!matches.length) { mirror.innerHTML = ''; return; }
    const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const cs = getComputedStyle(qBox);
    mirror.style.padding = cs.padding;
    mirror.style.font = cs.font;
    mirror.style.lineHeight = cs.lineHeight;
    mirror.style.letterSpacing = cs.letterSpacing;
    let html = '', last = 0;
    matches.forEach(m => {
      html += esc(val.slice(last, m.start));
      html += `<span style="color:transparent;text-decoration:underline wavy #ef4444 1.5px;text-underline-offset:3px">${esc(m.word)}</span>`;
      last = m.end;
    });
    html += esc(val.slice(last)) + '\n';
    mirror.innerHTML = html;
    mirror.scrollTop = qBox.scrollTop;
  }

  function installSpellUnderliner(qBox) {
    if (qBox.dataset.qcSpellBound) return;
    qBox.dataset.qcSpellBound = '1';
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:relative;width:100%';
    qBox.parentNode.insertBefore(wrap, qBox);
    wrap.appendChild(qBox);

    const mirror = document.createElement('div');
    mirror.id = 'qcSpellMirror';
    const cs = getComputedStyle(qBox);
    mirror.style.cssText = `position:absolute;inset:0;pointer-events:none;color:transparent;white-space:pre-wrap;word-wrap:break-word;overflow:hidden;padding:${cs.padding};font:${cs.font};line-height:${cs.lineHeight};letter-spacing:${cs.letterSpacing};border:${cs.borderWidth} solid transparent;box-sizing:border-box;z-index:4`;
    wrap.appendChild(mirror);

    qBox.addEventListener('input', () => {
      lastRemoteMatches = [];
      syncSpellMirror(qBox);
      global.clearTimeout(spellDebounce);
      spellDebounce = global.setTimeout(async () => {
        const badge = document.getElementById('qcSpellCount');
        if (badge && qBox.value.trim().length >= 3) badge.textContent = '⏳ Đang soát...';
        lastRemoteMatches = await checkOnlineSpelling(qBox.value);
        syncSpellMirror(qBox);
      }, 550);
    });
    qBox.addEventListener('scroll', () => { mirror.scrollTop = qBox.scrollTop; });
    qBox.addEventListener('click', () => {
      const pos = qBox.selectionStart ?? -1;
      const hit = findSpellMatches(qBox.value).find(m => pos >= m.start && pos <= m.end);
      if (hit) showSpellPopover(qBox, hit);
      else document.getElementById('qcSpellPop')?.remove();
    });
  }

  function mountOfflineAiBar() {
    const qBox = document.getElementById('questionText');
    if (!qBox) return;
    installSpellUnderliner(qBox);
    syncSpellMirror(qBox);
    if (document.getElementById('qcOfflineAiBar')) return;

    const bar = document.createElement('div');
    bar.id = 'qcOfflineAiBar';
    bar.hidden = true;
    bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:6px 0;padding:6px 10px;border-radius:10px;border:1px solid rgba(168,85,247,.38);background:rgba(168,85,247,.09);font-size:12px';
    bar.innerHTML = `
      <small id="qcSpellCount" hidden style="color:#fca5a5;font-weight:700"></small>
      <button type="button" id="qcQuickAnsBtn" hidden style="min-height:28px;padding:0 11px;border-radius:8px;border:1px solid #34d399;background:rgba(16,185,129,.18);color:#6ee7b7;font-size:11.5px;font-weight:750;white-space:nowrap;cursor:pointer"></button>
    `;
    qBox.parentElement.insertAdjacentElement('afterend', bar);

    const syncQuickBtn = () => {
      const btn = document.getElementById('qcQuickAnsBtn');
      const badge = document.getElementById('qcSpellCount');
      if (!btn) return;
      const sol = solveQuickAnswer(qBox.value);
      if (sol) {
        btn.hidden = false;
        btn.textContent = `⚡ Điền đáp án nhanh (${sol.answer})`;
        btn.onclick = () => applyQuickAnswer(sol);
      } else {
        btn.hidden = true;
      }
      bar.hidden = btn.hidden && (!badge || badge.hidden);
    };
    qBox.addEventListener('input', syncQuickBtn);
    syncQuickBtn();
  }

  global.setInterval(mountOfflineAiBar, 400);
})(window);
