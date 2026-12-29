/**
 * Quiz Craft Addon: bộ gõ nội bộ Telex / VNI / VIQR, Toán nhanh,
 * phiên âm Cyrillic và chế độ để trình duyệt xử lý.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'qc-vn-ime-mode-v1';
  const MODES = ['off', 'telex', 'vni', 'viqr', 'auto', 'ms', 'en'];
  let imeMode = 'off';
  try {
    const saved = localStorage.getItem(STORAGE_KEY) || 'off';
    imeMode = MODES.includes(saved) ? saved : 'off';
  } catch (_) {}

  const VOWEL_TABLE = {
    a: ['a', 'á', 'à', 'ả', 'ã', 'ạ'], 'ă': ['ă', 'ắ', 'ằ', 'ẳ', 'ẵ', 'ặ'], 'â': ['â', 'ấ', 'ầ', 'ẩ', 'ẫ', 'ậ'],
    e: ['e', 'é', 'è', 'ẻ', 'ẽ', 'ẹ'], 'ê': ['ê', 'ế', 'ề', 'ể', 'ễ', 'ệ'], i: ['i', 'í', 'ì', 'ỉ', 'ĩ', 'ị'],
    o: ['o', 'ó', 'ò', 'ỏ', 'õ', 'ọ'], 'ô': ['ô', 'ố', 'ồ', 'ổ', 'ỗ', 'ộ'], 'ơ': ['ơ', 'ớ', 'ờ', 'ở', 'ỡ', 'ợ'],
    u: ['u', 'ú', 'ù', 'ủ', 'ũ', 'ụ'], 'ư': ['ư', 'ứ', 'ừ', 'ử', 'ữ', 'ự'], y: ['y', 'ý', 'ỳ', 'ỷ', 'ỹ', 'ỵ']
  };
  const CHAR_INFO = {};
  Object.entries(VOWEL_TABLE).forEach(([base, tones]) => tones.forEach((ch, tone) => {
    CHAR_INFO[ch] = { base, tone, upper: false };
    CHAR_INFO[ch.toUpperCase()] = { base, tone, upper: true };
  }));

  function renderVowel(base, tone, upper) {
    const ch = VOWEL_TABLE[base]?.[tone] || base;
    return upper ? ch.toUpperCase() : ch;
  }

  function transformVietnameseWord(word, key, mode) {
    if (!word || word.length > 14) return null;
    if (/[0-9^_\/\\=<>+*(){}\[\]]/.test(word) && (mode === 'telex' || mode === 'vni')) return null;
    const kLow = key.toLowerCase();
    const chars = [...word];
    const isTelex = mode === 'telex' || mode === 'auto';
    const isVni = mode === 'vni' || mode === 'auto';
    const ddTrigger = (isTelex && kLow === 'd') || (isVni && key === '9') || (mode === 'viqr' && key === '-') || (mode === 'ms' && key === '0');
    if (ddTrigger && /^[dDđĐ]$/.test(chars[0] || '')) {
      chars[0] = chars[0] === 'D' ? 'Đ' : chars[0] === 'd' ? 'đ' : chars[0] === 'Đ' ? 'D' : 'd';
      return chars.join('');
    }

    const vowelIndices = [];
    chars.forEach((ch, index) => { if (CHAR_INFO[ch]) vowelIndices.push(index); });
    if (!vowelIndices.length) return null;

    for (let i = vowelIndices.length - 1; i >= 0; i--) {
      const idx = vowelIndices[i], info = CHAR_INFO[chars[idx]];
      let nextBase = null;
      if (isTelex && ['a', 'e', 'o', 'w'].includes(kLow)) {
        if (kLow === 'a' && info.base === 'a') nextBase = 'â';
        else if (kLow === 'e' && info.base === 'e') nextBase = 'ê';
        else if (kLow === 'o' && info.base === 'o') nextBase = 'ô';
        else if (kLow === 'w' && info.base === 'a') nextBase = 'ă';
        else if (kLow === 'w' && info.base === 'o') nextBase = 'ơ';
        else if (kLow === 'w' && info.base === 'u') nextBase = 'ư';
      }
      if (!nextBase && isVni && ['6', '7', '8'].includes(key)) {
        if (key === '6' && ['a', 'e', 'o'].includes(info.base)) nextBase = ({ a: 'â', e: 'ê', o: 'ô' })[info.base];
        else if (key === '7' && ['o', 'u'].includes(info.base)) nextBase = info.base === 'o' ? 'ơ' : 'ư';
        else if (key === '8' && info.base === 'a') nextBase = 'ă';
      }
      if (!nextBase && mode === 'viqr') {
        if (key === '^' && ['a', 'e', 'o'].includes(info.base)) nextBase = ({ a: 'â', e: 'ê', o: 'ô' })[info.base];
        else if (key === '(' && info.base === 'a') nextBase = 'ă';
        else if (key === '+' && ['o', 'u'].includes(info.base)) nextBase = info.base === 'o' ? 'ơ' : 'ư';
      }
      if (!nextBase && mode === 'ms') {
        if (key === '1' && info.base === 'a') nextBase = 'ă';
        else if (key === '2' && info.base === 'a') nextBase = 'â';
        else if (key === '3' && info.base === 'e') nextBase = 'ê';
        else if (key === '4' && info.base === 'o') nextBase = 'ô';
        else if (key === '[' && info.base === 'o') nextBase = 'ơ';
        else if (key === ']' && info.base === 'u') nextBase = 'ư';
      }
      if (nextBase) {
        chars[idx] = renderVowel(nextBase, info.tone, info.upper);
        return chars.join('');
      }
    }

    const toneTelex = { s: 1, f: 2, r: 3, x: 4, j: 5, z: 0 };
    const toneVni = { '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '0': 0 };
    const toneViqr = { "'": 1, '`': 2, '?': 3, '~': 4, '.': 5 };
    const toneMs = { '8': 1, '5': 2, '6': 3, '7': 4, '9': 5, '-': 0 };
    const targetTone = mode === 'auto' ? (toneTelex[kLow] ?? toneVni[key])
      : mode === 'telex' ? toneTelex[kLow] : mode === 'vni' ? toneVni[key] : mode === 'viqr' ? toneViqr[key] : toneMs[key];
    if (targetTone === undefined) return null;

    let targetIdx = vowelIndices[vowelIndices.length - 1];
    if (vowelIndices.length >= 2) {
      const special = vowelIndices.find(idx => ['ê', 'ơ', 'ô', 'â', 'ă', 'ư'].includes(CHAR_INFO[chars[idx]].base));
      if (special !== undefined) targetIdx = special;
      else if (vowelIndices[vowelIndices.length - 1] === chars.length - 1) targetIdx = vowelIndices[vowelIndices.length - 2];
    }
    const info = CHAR_INFO[chars[targetIdx]];
    vowelIndices.forEach(idx => {
      const v = CHAR_INFO[chars[idx]];
      chars[idx] = renderVowel(v.base, 0, v.upper);
    });
    if (info.tone === targetTone && targetTone !== 0) return chars.join('') + key;
    chars[targetIdx] = renderVowel(info.base, targetTone, info.upper);
    return chars.join('');
  }

  function insertAtSelection(el, start, end, text) {
    const value = el.value || '';
    el.value = value.slice(0, start) + text + value.slice(end);
    const pos = start + text.length;
    el.setSelectionRange(pos, pos);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }

  document.addEventListener('focusin', e => {
    const el = e.target;
    if (!el?.matches?.('textarea, input[type="text"], input[type="search"]')) return;
    el.spellcheck = imeMode === 'en';
  });

  document.addEventListener('keydown', e => {
    const el = e.target;
    if (!el?.matches?.('textarea, input[type="text"], input[type="search"]') || el.readOnly || el.disabled) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.key === 'Process' || e.keyCode === 229) return;
    if (imeMode === 'off' || imeMode === 'en') return;
    if (e.key.length !== 1) return;
    const pos = el.selectionStart ?? 0;
    if (pos !== el.selectionEnd || pos === 0) return;
    const before = el.value.slice(0, pos);
    const m = before.match(/([a-zA-ZàáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉịòóỏõôốồổỗộơớờợởỡùúủụưứừửựỳýỷỹỵđĐ]+)$/);
    if (!m) return;
    const replaced = transformVietnameseWord(m[1], e.key, imeMode);
    if (!replaced) return;
    e.preventDefault();
    insertAtSelection(el, pos - m[1].length, pos, replaced);
  }, true);

  function mountImeSwitch() {
    const kbdBtn = document.getElementById('qcToggleMathKbdBtn');
    if (!kbdBtn || document.getElementById('qcVnImeSelect')) return;
    const box = document.createElement('div');
    box.style.cssText = 'display:inline-flex;align-items:center;gap:6px;flex:none';
    const sel = document.createElement('select');
    sel.id = 'qcVnImeSelect';
    sel.title = 'Chọn bộ gõ nội bộ hoặc để hệ thống xử lý';
    sel.style.cssText = 'width:auto!important;min-width:112px;height:30px;min-height:30px;margin:0;padding:0 24px 0 9px;border-radius:9px;border:1px solid color-mix(in srgb,var(--primary,#38bdf8) 38%,var(--line,#334155));background:var(--surface,#151a27);color:var(--ink,#f8fafc);font-size:11.5px;font-weight:800;cursor:pointer;transition:all .18s ease';
    sel.innerHTML = `
      <option value="off">🌐 Hệ thống</option>
      <option value="telex">🇻🇳 Telex</option>
      <option value="vni">🇻🇳 VNI</option>
      <option value="viqr">🇻🇳 VIQR</option>
      <option value="auto">🇻🇳 Telex + VNI</option>
      <option value="ms">🇻🇳 Microsoft VN</option>
      <option value="en">🇬🇧 Tiếng Anh</option>`;
    sel.value = imeMode;
    sel.addEventListener('change', () => {
      imeMode = MODES.includes(sel.value) ? sel.value : 'off';
      try { localStorage.setItem(STORAGE_KEY, imeMode); } catch (_) {}
      document.querySelectorAll('textarea, input[type="text"], input[type="search"]').forEach(el => {
        if (document.activeElement === el) el.spellcheck = imeMode === 'en';
      });
      if (typeof global.toast === 'function') toast('Đã chuyển sang: ' + sel.options[sel.selectedIndex].textContent);
    });
    kbdBtn.parentNode.insertBefore(box, kbdBtn);
    box.append(sel, kbdBtn);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountImeSwitch);
  else mountImeSwitch();
  const imeTimer = global.setInterval(() => {
    mountImeSwitch();
    if (document.getElementById('qcVnImeSelect')) global.clearInterval(imeTimer);
  }, 500);
})(window);
