/**
 * Quiz Craft Addon: Bộ gõ Tiếng Việt tích hợp (Telex / VNI) & Chống lỗi IME
 * File: scripts/addon/qc-vn-ime.js
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'qc-vn-ime-mode-v1'; // 'off' | 'telex' | 'vni'
  let imeMode = 'off';
  try { imeMode = localStorage.getItem(STORAGE_KEY) || 'off'; } catch (e) {}

  // Bảng nguyên âm có dấu tiếng Việt
  const VOWEL_TABLE = {
    'a':  ['a', 'á', 'à', 'ả', 'ã', 'ạ'],
    'ă':  ['ă', 'ắ', 'ằ', 'ẳ', 'ẵ', 'ặ'],
    'â':  ['â', 'ấ', 'ầ', 'ẩ', 'ẫ', 'ậ'],
    'e':  ['e', 'é', 'è', 'ẻ', 'ẽ', 'ẹ'],
    'ê':  ['ê', 'ế', 'ề', 'ể', 'ễ', 'ệ'],
    'i':  ['i', 'í', 'ì', 'ỉ', 'ĩ', 'ị'],
    'o':  ['o', 'ó', 'ò', 'ỏ', 'õ', 'ọ'],
    'ô':  ['ô', 'ố', 'ồ', 'ổ', 'ỗ', 'ộ'],
    'ơ':  ['ơ', 'ớ', 'ờ', 'ở', 'ỡ', 'ợ'],
    'u':  ['u', 'ú', 'ù', 'ủ', 'ũ', 'ụ'],
    'ư':  ['ư', 'ứ', 'ừ', 'ử', 'ữ', 'ự'],
    'y':  ['y', 'ý', 'ỳ', 'ỷ', 'ỹ', 'ỵ']
  };

  // Ánh xạ ngược từ ký tự có dấu về [nguyên_âm_gốc, chỉ_số_thanh_điệu, viết_hoa]
  const CHAR_INFO = {};
  Object.entries(VOWEL_TABLE).forEach(([base, tones]) => {
    tones.forEach((ch, toneIdx) => {
      CHAR_INFO[ch] = { base, tone: toneIdx, upper: false };
      CHAR_INFO[ch.toUpperCase()] = { base, tone: toneIdx, upper: true };
    });
  });

  function renderVowel(base, tone, upper) {
    const ch = (VOWEL_TABLE[base] && VOWEL_TABLE[base][tone]) || base;
    return upper ? ch.toUpperCase() : ch;
  }

  // Biến đổi từ tiếng Việt theo phím Telex hoặc VNI
  function transformVietnameseWord(word, key, mode) {
    if (!word || word.length > 10) return null;
    // Bỏ qua nếu từ chứa ký hiệu công thức Toán/Hóa
    if (/[0-9^_\/\\=<>+\-*(){}\[\]]/.test(word) && mode === 'telex') return null;

    const kLow = key.toLowerCase();
    const chars = [...word];

    // 1. Xử lý chữ Đ / đ
    const ddTrigger = (mode === 'telex' && kLow === 'd') || (mode === 'vni' && key === '9');
    if (ddTrigger && (chars[0] === 'd' || chars[0] === 'D')) {
      const isUp = chars[0] === 'D';
      chars[0] = isUp ? 'Đ' : 'đ';
      return chars.join('');
    }
    if (ddTrigger && (chars[0] === 'đ' || chars[0] === 'Đ')) {
      const isUp = chars[0] === 'Đ';
      chars[0] = (isUp ? 'D' : 'd') + key;
      return chars.join('');
    }

    // Tìm các nguyên âm trong từ
    const vowelIndices = [];
    chars.forEach((c, idx) => {
      if (CHAR_INFO[c]) vowelIndices.push(idx);
    });
    if (!vowelIndices.length) return null;

    // 2. Xử lý dấu mũ / trăng / móc (aa->â, aw->ă, ee->ê, oo->ô, ow->ơ, uw->ư, w->ư)
    const modMapTelex = { 'a': ['a', 'â'], 'w': ['a', 'ă', 'o', 'ơ', 'u', 'ư'], 'e': ['e', 'ê'], 'o': ['o', 'ô'] };
    const modMapVni   = { '6': ['a', 'â', 'e', 'ê', 'o', 'ô'], '7': ['o', 'ơ', 'u', 'ư'], '8': ['a', 'ă'] };

    let modApplied = false;
    if ((mode === 'telex' && modMapTelex[kLow]) || (mode === 'vni' && modMapVni[key])) {
      for (let i = vowelIndices.length - 1; i >= 0; i--) {
        const idx = vowelIndices[i];
        const info = CHAR_INFO[chars[idx]];
        let nextBase = null;
        if (mode === 'telex') {
          if (kLow === 'a' && info.base === 'a') nextBase = 'â';
          else if (kLow === 'e' && info.base === 'e') nextBase = 'ê';
          else if (kLow === 'o' && info.base === 'o') nextBase = 'ô';
          else if (kLow === 'w' && info.base === 'a') nextBase = 'ă';
          else if (kLow === 'w' && info.base === 'o') nextBase = 'ơ';
          else if (kLow === 'w' && info.base === 'u') nextBase = 'ư';
        } else {
          if (key === '6' && (info.base === 'a' || info.base === 'e' || info.base === 'o')) {
            nextBase = info.base === 'a' ? 'â' : (info.base === 'e' ? 'ê' : 'ô');
          } else if (key === '7' && (info.base === 'o' || info.base === 'u')) {
            nextBase = info.base === 'o' ? 'ơ' : 'ư';
          } else if (key === '8' && info.base === 'a') {
            nextBase = 'ă';
          }
        }
        if (nextBase) {
          chars[idx] = renderVowel(nextBase, info.tone, info.upper);
          modApplied = true;
          break;
        }
      }
      if (modApplied) return chars.join('');
    }

    // 3. Xử lý 5 thanh điệu + xóa dấu
    const toneTelex = { 's': 1, 'f': 2, 'r': 3, 'x': 4, 'j': 5, 'z': 0 };
    const toneVni   = { '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '0': 0 };
    const targetTone = mode === 'telex' ? toneTelex[kLow] : toneVni[key];

    if (targetTone !== undefined) {
      // Chọn vị trí nguyên âm đặt dấu chuẩn (ưu tiên ê, ơ, ô, â, ă, ư hoặc nguyên âm gần cuối)
      let targetIdx = vowelIndices[vowelIndices.length - 1];
      if (vowelIndices.length >= 2) {
        const special = vowelIndices.find(idx => ['ê', 'ơ', 'ô', 'â', 'ă', 'ư'].includes(CHAR_INFO[chars[idx]].base));
        if (special !== undefined) targetIdx = special;
        else if (vowelIndices[vowelIndices.length - 1] === chars.length - 1) {
          targetIdx = vowelIndices[vowelIndices.length - 2];
        }
      }
      const info = CHAR_INFO[chars[targetIdx]];
      // Bỏ dấu cũ trên các nguyên âm khác nếu có
      vowelIndices.forEach(idx => {
        const v = CHAR_INFO[chars[idx]];
        chars[idx] = renderVowel(v.base, 0, v.upper);
      });
      // Nếu gõ lặp lại cùng dấu -> trả về không dấu + ký tự vừa gõ
      if (info.tone === targetTone && targetTone !== 0) {
        return chars.join('') + key;
      }
      chars[targetIdx] = renderVowel(info.base, targetTone, info.upper);
      return chars.join('');
    }

    return null;
  }

  // Tự động tắt gạch chân đỏ kiểm tra chính tả gây lag khi gõ tiếng Việt
  document.addEventListener('focusin', (e) => {
    if (e.target && e.target.matches?.('textarea, input[type="text"], input[type="search"]')) {
      e.target.spellcheck = false;
    }
  });

  // Bắt sự kiện gõ phím trên các ô input / textarea
  document.addEventListener('keydown', (e) => {
    if (imeMode === 'off') return;
    // Nếu phát hiện bộ gõ hệ điều hành (Unikey/Windows IME) đang hoạt động (isComposing), nhường quyền để không bị trùng dấu
    if (e.isComposing || e.key === 'Process' || e.keyCode === 229) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    const el = e.target;
    if (!el || !(el.matches('textarea, input[type="text"], input[type="search"]'))) return;
    if (el.readOnly || el.disabled) return;
    if (e.key.length !== 1) return;

    const pos = el.selectionStart ?? 0;
    if (pos !== el.selectionEnd || pos === 0) return;

    const before = el.value.slice(0, pos);
    const m = before.match(/([a-zA-ZàáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđĐ]+)$/);
    if (!m) return;

    const word = m[1];
    const replaced = transformVietnameseWord(word, e.key, imeMode);
    if (!replaced) return;

    e.preventDefault();
    const start = pos - word.length;
    el.value = el.value.slice(0, start) + replaced + el.value.slice(pos);
    const nextPos = start + replaced.length;
    el.setSelectionRange(nextPos, nextPos);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, true);

  // Giao diện nút chuyển chế độ gõ đặt gọn cạnh nút Hiện bàn phím
  function mountImeSwitch() {
    const kbdBtn = document.getElementById('qcToggleMathKbdBtn');
    if (!kbdBtn || document.getElementById('qcVnImeSelect')) return;

    const box = document.createElement('div');
    box.style.cssText = 'display:inline-flex;align-items:center;gap:6px;flex:none';

    const sel = document.createElement('select');
    sel.id = 'qcVnImeSelect';
    sel.title = 'Bộ gõ Tiếng Việt tích hợp (Dùng khi máy không có Unikey hoặc bị lỗi dấu)';
    sel.style.cssText = 'width:auto!important;min-width:104px;height:30px;min-height:30px;margin:0;padding:0 24px 0 9px;border-radius:9px;border:1px solid color-mix(in srgb,var(--primary,#38bdf8) 38%,var(--line,#334155));background:var(--surface,#151a27);color:var(--ink,#f8fafc);font-size:11.5px;font-weight:800;cursor:pointer;transition:all .18s ease';
    sel.innerHTML = `
      <option value="off">🌐 Hệ thống</option>
      <option value="telex">🇻🇳 Telex</option>
      <option value="vni">🇻🇳 VNI</option>
    `;
    sel.value = imeMode;
    sel.addEventListener('change', () => {
      imeMode = sel.value;
      try { localStorage.setItem(STORAGE_KEY, imeMode); } catch (e) {}
      if (typeof toast === 'function') {
        const label = imeMode === 'telex' ? 'Telex nội bộ (Nên tắt Unikey/IME Windows để tránh trùng dấu)' : (imeMode === 'vni' ? 'VNI nội bộ' : 'Bộ gõ mặc định của máy');
        toast('Đã chuyển sang: ' + label);
      }
    });

    kbdBtn.parentNode.insertBefore(box, kbdBtn);
    box.append(sel, kbdBtn);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountImeSwitch);
  else mountImeSwitch();
  const imeTimer = setInterval(() => {
    mountImeSwitch();
    if (document.getElementById('qcVnImeSelect')) clearInterval(imeTimer);
  }, 500);
})(window);
