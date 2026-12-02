(function () {
  const SUB_MAP = {
    '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
    '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎',
    'a': 'ₐ', 'e': 'ₑ', 'h': 'ₕ', 'i': 'ᵢ', 'j': 'ⱼ', 'k': 'ₖ', 'l': 'ₗ', 'm': 'ₘ',
    'n': 'ₙ', 'o': 'ₒ', 'p': 'ₚ', 'r': 'ᵣ', 's': 'ₛ', 't': 'ₜ', 'u': 'ᵤ', 'v': 'ᵥ', 'x': 'ₓ'
  };

  const SUP_MAP = {
    '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
    '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾',
    'a': 'ᵃ', 'b': 'ᵇ', 'c': 'ᶜ', 'd': 'ᵈ', 'e': 'ᵉ', 'f': 'ᶠ', 'g': 'ᵍ', 'h': 'ʰ', 'i': 'ⁱ', 'j': 'ʲ',
    'k': 'ᵏ', 'l': 'ˡ', 'm': 'ᵐ', 'n': 'ⁿ', 'o': 'ᵒ', 'p': 'ᵖ', 'r': 'ʳ', 's': 'ˢ', 't': 'ᵗ', 'u': 'ᵘ',
    'v': 'ᵛ', 'w': 'ʷ', 'x': 'ˣ', 'y': 'ʸ', 'z': 'ᶻ'
  };

  let activeSubject = 'all';
  let isSubjectLocked = false;

  function detectSubjectFromContext(token, fullLine) {
    if (isSubjectLocked) return;
    const currentInputTxt = (activeInput?.value || '') + ' ' + (fullLine || '') + ' ' + (token || '');
    const bgSamples = [];
    document.querySelectorAll('input[placeholder*="tên đề" i], input[placeholder*="tiêu đề" i], #quizTitle, .quiz-title, .question-list, .question-item, .q-card').forEach(el => {
      const txt = el.value || el.textContent || '';
      if (txt.trim()) bgSamples.push(txt.slice(0, 250));
    });
    const bgBlob = bgSamples.join(' ');

    const isChemFormula = /^[A-Z][a-z]?\d+(?:[A-Z\(][A-Za-z0-9\)]*)*$/.test((token || '').trim());
    const rules = {
      chem: /(->|<=>|\bmol\b|hòa tan|đốt cháy|este|axit|bazơ|muối|polime|kim loại|phi kim|dung dịch|kết tủa|khí|hiđrocacbon|ancol|andehit|amin|peptit|fe|cu|zn|al|mg|naoh|hcl|h2so4|hno3|caco3|ch3cooh)/gi,
      phys: /(sóng|từ thông|dao động|con lắc|điện xoay chiều|mạch điện|tần số|bước sóng|vận tốc|gia tốc|công suất|điện trở|cảm ứng|từ trường|điện trường|quang|hạt nhân|phóng xạ|wđ|wt|lambda|omega|hz|kwh|ev)/gi,
      math: /(hình chóp|lăng trụ|hàm số|đạo hàm|tích phân|nguyên hàm|logarit|mũ|phương trình|bất phương trình|tọa độ|vectơ|xác suất|tổ hợp|chỉnh hợp|diện tích|thể tích|tam giác|đường tròn|mặt cầu|log|ln|lim|sin|cos|tan|cot|sqrt)/gi,
      bio: /(nhân đôi|phiên mã|dịch mã|gen|alen|nhiễm sắc thể|nst|quần thể|quần xã|hệ sinh thái|tiến hóa|sinh quyển|adn|arn|protein|nguyên phân|giảm phân|đột biến|menđen|di truyền|quang hợp|hô hấp tế bào)/gi
    };

    const scores = { chem: 0, math: 0, phys: 0, bio: 0 };
    for (const [sub, regex] of Object.entries(rules)) {
      const curHits = (currentInputTxt.match(regex) || []).length;
      const bgHits = (bgBlob.match(regex) || []).length;
      scores[sub] = curHits * 5 + Math.min(bgHits, 4);
    }

    if (isChemFormula) scores.chem += 5; if (/(^|[\s\(])(E\s*=|F\s*=|P\s*=|U\s*=|I\s*=|Wđ|Wt|λ|ω|Ω|Φ)/i.test(currentInputTxt)) scores.phys += 5; if (/(^|[\s\(])(y\s*=|f\(x\)|∫|lim|log|ln|sin|cos|tan|√|Δ\s*=)/i.test(currentInputTxt)) scores.math += 5; const matchedKw = KEYWORD_LIST.find(it => it.subject !== 'all' && currentInputTxt.trim().toLowerCase().endsWith(it.key.toLowerCase())); if (matchedKw && scores[matchedKw.subject] !== undefined) scores[matchedKw.subject] += 6;
    let bestSub = 'all', maxScore = 0;
    for (const [sub, sc] of Object.entries(scores)) {
      if (sc > maxScore) { maxScore = sc; bestSub = sub; }
    }
    activeSubject = maxScore >= 2 ? bestSub : 'all';
    const sel = document.getElementById('qcSubjectSelect');
    if (sel && !isSubjectLocked) {
      const labels = { all: '🤖 Tự động', math: '📐 Toán (Tự động)', phys: '⚡ Vật lý (Tự động)', chem: '🧪 Hóa (Tự động)', bio: '🧬 Sinh (Tự động)' };
      sel.options[0].text = labels[activeSubject] || '🤖 Tự động';
      sel.value = 'auto';
    }
  }

  const ATOMIC_MASS = {
    H: 1, He: 4, Li: 7, Be: 9, B: 11, C: 12, N: 14, O: 16, F: 19, Ne: 20,
    Na: 23, Mg: 24, Al: 27, Si: 28, P: 31, S: 32, Cl: 35.5, Ar: 40,
    K: 39, Ca: 40, Sc: 45, Ti: 48, V: 51, Cr: 52, Mn: 55, Fe: 56, Co: 59, Ni: 59,
    Cu: 64, Zn: 65, Ga: 70, Ge: 73, As: 75, Se: 79, Br: 80, Kr: 84,
    Rb: 85.5, Sr: 88, Y: 89, Zr: 91, Nb: 93, Mo: 96, Ag: 108, Cd: 112,
    In: 115, Sn: 119, Sb: 122, Te: 128, I: 127, Xe: 131,
    Cs: 133, Ba: 137, Pt: 195, Au: 197, Hg: 201, Pb: 207, Bi: 209, Ra: 226
  };

  const TWO_LETTER_ELEMENTS = Object.keys(ATOMIC_MASS).filter(k => k.length === 2);

  function normalizeChemCase(raw) {
    if (!raw || (activeSubject !== 'all' && activeSubject !== 'chem')) return raw;
    if (/^(can|sqrt|log|ln|lim|sin|cos|tan|cot|spb|spbs|pbd|pbs|pt|inf|vocung)$/i.test(raw)) return raw;
    if (!/[0-9\(\)\.]/.test(raw) && raw.length > 4) return raw;
    let i = 0, out = '';
    while (i < raw.length) {
      const ch = raw.at(i);
      if (/[a-zA-Z]/.test(ch)) {
        const two = raw.slice(i, i + 2);
        const matchedTwo = TWO_LETTER_ELEMENTS.find(el => el.toLowerCase() === two.toLowerCase());
        const isCommonPair = /^(ch|co|cs|no|so|po|ho|hn|cn|nh|sh|ph)$/i.test(two);
        if (matchedTwo && !isCommonPair) { out += matchedTwo; i += 2; }
        else {
          const oneUpper = ch.toUpperCase();
          if (ATOMIC_MASS[oneUpper] || /^[nmkxyzR]$/.test(ch)) {
            out += /^[nmkxyz]$/.test(ch) ? ch.toLowerCase() : oneUpper;
            i += 1;
          } else return raw;
        }
      } else { out += ch; i += 1; }
    }
    return out;
  }

  function calcMolarMass(rawFormula) {
    if (activeSubject !== 'all' && activeSubject !== 'chem') return null;
    if (!rawFormula || typeof rawFormula !== 'string') return null;
    const subToNorm = { '₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9' };
    let clean = rawFormula.replace(/[₀-₉]/g, c => subToNorm[c] || c).replace(/\^[0-9+-]+$/, '').trim();
    let polySuffix = '';
    const polyMatch = clean.match(/^(\(.+\))([nmk])$/);
    if (polyMatch) { clean = polyMatch.at(1); polySuffix = polyMatch.at(2); }
    if (!/^[A-Z\(]/.test(clean) || /^[A-Z][a-z]?$/.test(clean)) return null;
    const parts = clean.split(/[\.·]/);
    let totalMass = 0;
    for (const part of parts) {
      if (!part) return null;
      const multMatch = part.match(/^(\d+)(.+)$/);
      const partMult = multMatch ? parseInt(multMatch.at(1), 10) : 1;
      const body = multMatch ? multMatch.at(2) : part;
      const mass = parseFormulaBlock(body);
      if (mass === null) return null;
      totalMass += partMult * mass;
    }
    if (totalMass <= 0) return null;
    const finalVal = Number.isInteger(totalMass) ? totalMass : Number(totalMass.toFixed(1));
    return polySuffix ? `${finalVal}${polySuffix}` : finalVal;
  }

  function parseFormulaBlock(str) {
    const stack = Array.of(0);
    let i = 0, hasElement = false;
    while (i < str.length) {
      const ch = str[i];
      if (ch === '(' || ch === '[') { stack.push(0); i++; }
      else if (ch === ')' || ch === ']') {
        if (stack.length <= 1) return null;
        i++;
        let numStr = '';
        while (i < str.length && /\d/.test(str[i])) numStr += str[i++];
        const mult = numStr ? parseInt(numStr, 10) : 1;
        stack[stack.length - 1] += stack.pop() * mult;
      } else if (/[A-Z]/.test(ch)) {
        let symbol = ch; i++;
        if (i < str.length && /[a-z]/.test(str[i])) symbol += str[i++];
        if (!Object.prototype.hasOwnProperty.call(ATOMIC_MASS, symbol)) return null;
        let numStr = '';
        while (i < str.length && /\d/.test(str[i])) numStr += str[i++];
        stack[stack.length - 1] += ATOMIC_MASS[symbol] * (numStr ? parseInt(numStr, 10) : 1);
        hasElement = true;
      } else return null;
    }
    return stack.length === 1 && hasElement ? stack.at(0) : null;
  }
    function autoFixBrackets(raw) {
    let s = String(raw || '');
    if (!s.includes(')') || s.includes('(')) return s;
    if (/^[A-Za-z0-9]+\)[nmk]$/i.test(s)) return '(' + s;
    s = s.replace(/^([A-Za-z]{1,2}\d*)(OH|NO3|SO4|CO3|PO4|HCO3|HSO4|NH4)\)(\d+)$/i, '$1($2)$3');
    s = s.replace(/^(NH4)\)(\d+[A-Za-z0-9]+)$/i, '($1)$2');
    return s;
  }

  function formatScientificText(text) {
    return autoFixBrackets(text)
      .replace(/<=>/g, '⇌').replace(/->/g, '→').replace(/=>/g, '⇒')
      .replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/!=/g, '≠').replace(/\+-/g, '±')
      .replace(/(\d+(?:[.,]\d+)?)\s*oC\b/g, '$1°C')
      .replace(/(\d+(?:[.,]\d+)?)\s*do\b/gi, '$1°')
      .replace(/\b(m\/s|cm|dm|mm|km|m)([23])\b/g, (_, unit, p) => unit + (SUP_MAP[p] || p))
      .replace(/(^|[^A-Za-zÀ-ỹ])(can|sqrt)(?=[0-9(a-zA-Z]|$)/gi, '$1√')
      .replace(/_([0-9a-zA-Z+-]+)/g, (_, sub) => sub.split('').map(c => SUB_MAP[c] || SUB_MAP[c.toLowerCase()] || c).join(''))
      .replace(/\^([0-9a-zA-Z+-]+)/g, (_, exp) => exp.split('').map(c => SUP_MAP[c] || SUP_MAP[c.toLowerCase()] || c).join(''))
      .replace(/([A-Za-z\)])(\d?)([+-])$/g, (_, prefix, chargeNum, sign) => prefix + (SUP_MAP[chargeNum] || '') + (SUP_MAP[sign] || sign))
      .replace(/([CHON])((?:\d*[xynmtz](?:[+-]\d+)?)+)(?=[A-Z\(\)]|$)/g, (_, el, subExpr) => {
        const subMapExt = Object.assign({}, SUB_MAP, { 'z': '₂', 'y': 'ᵧ' });
        return el + subExpr.split('').map(c => subMapExt[c] || c).join('');
      })
      .replace(/\)([nmk])(?![A-Za-z])/g, (_, sub) => ')' + (SUB_MAP[sub] || sub))
      .replace(/([A-Za-z\)\]])(\d+)/g, (full, prefix, nums, offset, str) => {
        if (offset >= 2 && str.slice(offset - 2, offset + 1).toLowerCase() === 'log') return full;
        return prefix + nums.split('').map(d => SUB_MAP[d] || d).join('');
      });
  }

  const KEYWORD_LIST = [
    { key: 'C6H12', value: 'C6H12O6', subject: 'chem' },
    { key: 'C12', value: 'C12H22O11', subject: 'chem' },
    { key: 'C6H10', value: '(C6H10O5)n', subject: 'chem' },
    { key: 'CH3COO', value: 'CH3COOH', subject: 'chem' },
    { key: 'CH3COOC', value: 'CH3COOC2H5', subject: 'chem' },
    { key: 'HCOO', value: 'HCOOH', subject: 'chem' },
    { key: 'C2H5', value: 'C2H5OH', subject: 'chem' },
    { key: 'H2SO', value: 'H2SO4', subject: 'chem' },
    { key: 'HNO', value: 'HNO3', subject: 'chem' },
    { key: 'CaCO', value: 'CaCO3', subject: 'chem' },
    { key: 'BaSO', value: 'BaSO4', subject: 'chem' },
    { key: 'KMn', value: 'KMnO4', subject: 'chem' },
    { key: 'lambda', value: 'λ', subject: 'phys' },
    { key: 'omega', value: 'ω', subject: 'phys' },
    { key: 'Omega', value: 'Ω', subject: 'phys' },
    { key: 'phi', value: 'φ', subject: 'phys' },
    { key: 'Delta', value: 'Δ', subject: 'all' },
    { key: 'alpha', value: 'α', subject: 'all' },
    { key: 'beta', value: 'β', subject: 'all' },
    { key: 'gamma', value: 'γ', subject: 'all' },
    { key: 'pi', value: 'π', subject: 'all' },
    { key: 'Wđ', value: 'Wđ = 1/2.m.v^2', subject: 'phys' },
    { key: 'Wt', value: 'Wt = m.g.h', subject: 'phys' },
    { key: 'spb', value: 'Số phát biểu đúng là:', subject: 'all' },
    { key: 'spbs', value: 'Số phát biểu sai là:', subject: 'all' },
    { key: 'pbd', value: 'Phát biểu nào sau đây đúng?', subject: 'all' },
    { key: 'pbs', value: 'Phát biểu nào sau đây sai?', subject: 'all' }
  ];

  function parseKeywordsText(txt) {
    if (!txt) return;
    const customItems = [];
    String(txt).split(/\r?\n/).forEach(line => {
      const clean = line.normalize('NFC').trim();
      if (!clean || clean.startsWith('#') || clean.startsWith('//')) return;
      let subject = 'all';
      let body = clean;
      const tagMatch = clean.match(/^\[(all|math|phys|chem|bio|hist|geo|eng|lit|tin|tech|civic|pe|art|music|defense)\]\s*(.+)$/i);
      if (tagMatch) {
        subject = tagMatch.at(1).toLowerCase();
        body = tagMatch.at(2).trim();
      }
      const idx = body.indexOf(':');
      if (idx > 0) {
        const k = body.slice(0, idx).trim();
        const v = body.slice(idx + 1).trim();
        if (k && v) customItems.push({ key: k, value: v, subject });
      }
    });
    KEYWORD_LIST.unshift(...customItems);
  }

  const SUBJECT_FILES = {
    all: './theo_mon/keywords_all.txt',
    math: './theo_mon/keywords_math.txt',
    phys: './theo_mon/keywords_phys.txt',
    chem: './theo_mon/keywords_chem.txt',
    bio: './theo_mon/keywords_bio.txt',
    lit: './theo_mon/keywords_lit.txt',
    eng: './theo_mon/keywords_eng.txt',
    hist: './theo_mon/keywords_hist.txt',
    geo: './theo_mon/keywords_geo.txt',
    civic: './theo_mon/keywords_civic.txt',
    tin: './theo_mon/keywords_tin.txt',
    tech: './theo_mon/keywords_tech.txt',
    defense: './theo_mon/keywords_defense.txt',
    music: './theo_mon/keywords_music.txt',
    art: './theo_mon/keywords_art.txt',
    pe: './theo_mon/keywords_pe.txt'
  };
  const loadedSubjectFiles = new Set();

  function loadSubjectKeywords(sub) {
    const file = SUBJECT_FILES[sub];
    if (!file || loadedSubjectFiles.has(file)) return;
    loadedSubjectFiles.add(file);

    const sc = document.createElement('script');
    sc.src = file;
    sc.onload = () => {
      if (window.QC_KEYWORDS) {
        parseKeywordsText(window.QC_KEYWORDS);
        window.QC_KEYWORDS = '';
        if (activeInput) findMatches(activeInput);
      }
    };
    sc.onerror = () => {
      // Dự phòng nếu trình duyệt chặn tag script cục bộ thì dùng fetch
      fetch(file)
        .then(r => (r.ok ? r.text() : ''))
        .then(txt => {
          const match = txt.match(/window\.QC_KEYWORDS\s*=\s*`([\s\S]*?)`/);
          parseKeywordsText(match ? match[1] : txt);
          if (activeInput) findMatches(activeInput);
        })
        .catch(err => console.warn('Không tải được từ khóa:', file, err));
    };
    document.head.append(sc);
  }

  if (window.QC_KEYWORDS) parseKeywordsText(window.QC_KEYWORDS);
  loadSubjectKeywords('all');

  const style = document.createElement('style');
  style.textContent = `
    .qc-ghost-mirror {
      position: fixed; pointer-events: none; z-index: 99990;
      overflow: hidden; white-space: pre-wrap; word-wrap: break-word;
      background: transparent !important; border-color: transparent !important;
      color: transparent !important; box-shadow: none !important;
    }
    .qc-ghost-suffix { color: var(--muted, #94a3b8); opacity: 0.72; font-weight: 600; }
    .qc-ghost-mass { color: #38bdf8; opacity: 0.85; font-weight: 700; font-style: italic; }
    .qc-ac-popup {
      position: fixed; z-index: 99999; display: flex; flex-wrap: wrap; gap: 6px;
      max-width: min(480px, calc(100vw - 24px)); padding: 6px 8px;
      border-radius: 11px; border: 1px solid var(--primary, #38bdf8);
      background: var(--surface, #151a27); color: var(--ink, #f8fafc);
      box-shadow: 0 12px 30px rgba(0,0,0,.45); font-size: 12.5px;
    }
    .qc-ac-popup[hidden], .qc-ghost-mirror[hidden] { display: none !important; }
    .qc-ac-chip {
      padding: 4px 10px; border-radius: 8px; border: 1px solid var(--line, #334155);
      background: var(--paper, #0b0d14); color: var(--ink, #f8fafc);
      font-weight: 700; cursor: pointer;
    }
    .qc-ac-chip.is-active {
      border-color: var(--primary, #38bdf8);
      background: color-mix(in srgb, var(--primary, #38bdf8) 25%, var(--paper, #0b0d14));
      box-shadow: 0 0 0 1px var(--primary, #38bdf8);
    }
  `;
  document.head.append(style);

  const mirror = document.createElement('div');
  mirror.className = 'qc-ghost-mirror';
  mirror.hidden = true;
  document.body.append(mirror);

  const popup = document.createElement('div');
  popup.className = 'qc-ac-popup';
  popup.hidden = true;
  document.body.append(popup);
  let activeInput = null;
  let currentMatches = [];
  let currentPrefixStart = 0;
  let selectedIndex = 0;

  function hideAll() {
    mirror.hidden = true;
    popup.hidden = true;
    currentMatches = [];
  }

  function renderGhostText(input, startIdx, matchObj) {
    const val = input.value || '';
    const caret = input.selectionStart ?? val.length;
    if (caret !== input.selectionEnd || !matchObj) { mirror.hidden = true; return; }

    const displayWord = matchObj.word;
    const massHint = matchObj.mass ? ` (M = ${matchObj.mass})` : '';
    const typedPart = val.slice(startIdx, caret);
    const typedFormatted = formatScientificText(typedPart);

    let suffix = '';
    if (displayWord.toLowerCase().startsWith(typedPart.toLowerCase())) {
      suffix = displayWord.slice(typedPart.length);
    } else if (displayWord.toLowerCase().startsWith(typedFormatted.toLowerCase()) && typedFormatted.length === typedPart.length) {
      suffix = displayWord.slice(typedFormatted.length);
    }

    if (!suffix && !massHint) { mirror.hidden = true; return; }

    const cs = getComputedStyle(input);
    const rect = input.getBoundingClientRect();
    Object.assign(mirror.style, {
      left: rect.left + 'px', top: rect.top + 'px',
      width: rect.width + 'px', height: rect.height + 'px',
      padding: cs.padding, borderWidth: cs.borderWidth, borderStyle: 'solid',
      font: cs.font, letterSpacing: cs.letterSpacing, lineHeight: cs.lineHeight,
      textAlign: cs.textAlign, whiteSpace: input.tagName === 'INPUT' ? 'pre' : 'pre-wrap'
    });

    const nodes = [document.createTextNode(val.slice(0, caret))];
    if (suffix) nodes.push(Object.assign(document.createElement('span'), { className: 'qc-ghost-suffix', textContent: suffix }));
    if (massHint) nodes.push(Object.assign(document.createElement('span'), { className: 'qc-ghost-mass', textContent: massHint }));

    mirror.replaceChildren(...nodes);
    mirror.hidden = false;
    mirror.scrollTop = input.scrollTop;
    mirror.scrollLeft = input.scrollLeft;
  }

  function renderPopupSelection() {
    if (!activeInput || !currentMatches.length) return;
    const activeMatch = currentMatches.at(selectedIndex) || currentMatches.at(0);
    currentPrefixStart = activeMatch.start;
    renderGhostText(activeInput, activeMatch.start, activeMatch);

    const token = activeInput.value.slice(activeMatch.start, activeInput.selectionStart ?? activeInput.value.length);
    Array.from(popup.querySelectorAll('.qc-ac-chip')).forEach((btn, idx) => {
      const m = currentMatches.at(idx);
      if (!m) return;
      const massLabel = m.mass ? ` · M = ${m.mass}` : '';
      const isSel = idx === selectedIndex;
      btn.classList.toggle('is-active', isSel);
      btn.textContent = isSel
        ? (m.word !== token ? `${m.word}${massLabel} (Tab)` : `${m.word}${massLabel}`)
        : `${m.word}${massLabel}`;
    });
  }

  function applySuggestion(word) {
    if (!activeInput || !word) return;
    isApplying = true;
    const target = activeInput;
    const wasComposing = isComposing;
    if (wasComposing) {
      target.blur();
      target.focus();
    }
    setTimeout(() => {
      const val = target.value;
      const caret = target.selectionStart ?? val.length;
      const start = Math.min(currentPrefixStart, caret);
      const before = val.slice(0, start);
      const after = val.slice(caret);
      const nextPos = before.length + word.length;
      target.value = before + word + after;
      target.setSelectionRange(nextPos, nextPos);
      hideAll();
      setTimeout(() => {
        target.dispatchEvent(new Event('input', { bubbles: true }));
        isApplying = false;
        isComposing = false;
      }, 40);
    }, wasComposing ? 15 : 0);
  }

  const TARGET_SELECTOR = 'textarea, input[type="text"], #questionText, .option-copy, .tf-st-input, #textAnswer, #explanation, .option-explanation';

  function findMatches(input) {
    const val = input.value || '';
    const caret = input.selectionStart ?? val.length;
    if (caret !== input.selectionEnd) return hideAll();

    const textBefore = val.slice(0, caret);
    const tokenMatch = textBefore.match(/([^\s\n]+)$/);
    const token = tokenMatch ? tokenMatch.at(0) : '';
    const currentLine = textBefore.split('\n').pop();
    const lineTrimStart = currentLine.trimStart();

    if (token.length < 1 && lineTrimStart.length < 1) return hideAll();

    detectSubjectFromContext(token, currentLine);

    const results = [];
    const startIdx = caret - token.length;

    for (const item of KEYWORD_LIST) {
      if (activeSubject !== 'all' && item.subject !== 'all' && item.subject !== activeSubject) {
        continue;
      }

      const formatted = formatScientificText(item.value);
      const expMass = calcMolarMass(item.value);
      const keyLow = item.key.toLowerCase();

      let matchedTyped = null;
      if (currentLine.length >= item.key.length) {
        const tail = currentLine.slice(-item.key.length);
        const isMatch = item.key.length === 1
          ? tail === item.key
          : tail.toLowerCase() === keyLow;

        if (isMatch) matchedTyped = tail;
      }

      if (!matchedTyped && lineTrimStart.length > item.key.length && formatted.toLowerCase().startsWith(lineTrimStart.toLowerCase())) {
        matchedTyped = lineTrimStart;
      }

      if (matchedTyped && formatted !== matchedTyped) {
        const finalWord = formatted.toLowerCase().startsWith(matchedTyped.toLowerCase())
          ? matchedTyped + formatted.slice(matchedTyped.length)
          : formatted;

        const mStart = caret - matchedTyped.length;
        if (!results.some(r => r.word === finalWord)) {
          results.push({ word: finalWord, mass: expMass, start: mStart });
          if (results.length >= 8) break;
        }
      }
    }

    if (token.length >= 2) {
      const bracketFixed = autoFixBrackets(token);
      const normalizedToken = (activeSubject === 'all' || activeSubject === 'chem')
        ? normalizeChemCase(bracketFixed)
        : bracketFixed;
      const directFormatted = formatScientificText(normalizedToken);
      const directMass = calcMolarMass(normalizedToken);

      if ((directFormatted !== token || directMass !== null) && !results.some(r => r.word === directFormatted)) {
        results.push({ word: directFormatted, mass: directMass, start: startIdx });
      }
    }

    if (!results.length) return hideAll();

    currentMatches = results;
    selectedIndex = 0;

    popup.replaceChildren();

    const modeBar = document.createElement('div'); modeBar.style.display = 'none';
    modeBar.style.cssText = 'width:100%;display:flex;flex-wrap:wrap;align-items:center;gap:4px;padding-bottom:5px;margin-bottom:3px;border-bottom:1px solid rgba(148,163,184,0.22);font-size:11.5px;';
    [
      { id: 'all', label: '✨ Tổng hợp' },
      { id: 'math', label: '📐 Toán' },
      { id: 'phys', label: '⚡ Vật lý' },
      { id: 'chem', label: '🧪 Hóa' },
      { id: 'bio', label: '🧬 Sinh' }
    ].forEach(tab => {
      const tag = document.createElement('span');
      const isCur = activeSubject === tab.id;
      const lockIcon = (isCur && isSubjectLocked) ? ' 🔒' : '';
      tag.textContent = tab.label + lockIcon;
      tag.style.cssText = `padding:3px 8px;border-radius:6px;cursor:pointer;font-weight:700;user-select:none;${isCur ? 'background:#38bdf8;color:#0b0d14;' : 'background:rgba(15,23,42,0.6);color:#cbd5e1;'}`;
      tag.addEventListener('mousedown', e => {
        e.preventDefault();
        activeSubject = tab.id;
        isSubjectLocked = true;
        if (activeInput) findMatches(activeInput);
      });
      modeBar.append(tag);
    });
    //

    results.forEach(m => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'qc-ac-chip';
      btn.addEventListener('mousedown', e => {
        e.preventDefault();
        currentPrefixStart = m.start;
        applySuggestion(m.word);
      });
      popup.append(btn);
    });

    renderPopupSelection();

    const rect = input.getBoundingClientRect();
    popup.hidden = false;
    const popH = popup.offsetHeight || 72;
    const spaceBelow = window.innerHeight - rect.bottom;
    const top = spaceBelow >= popH + 12 ? (rect.bottom + 6) : Math.max(10, rect.top - popH - 6);
    popup.style.left = Math.max(12, Math.min(window.innerWidth - 360, rect.left)) + 'px';
    popup.style.top = top + 'px';
  }

  let isComposing = false;
  let isApplying = false;
  document.addEventListener('compositionstart', () => { isComposing = true; });
  document.addEventListener('compositionend', e => {
    isComposing = false;
    if (isApplying) return;
    if (e.target.matches?.(TARGET_SELECTOR)) {
      activeInput = e.target;
      findMatches(e.target);
    }
  });
  document.addEventListener('input', e => {
    if (isApplying) return;
    if (!e.target.matches?.(TARGET_SELECTOR)) return;
    activeInput = e.target;
    findMatches(e.target);
  });
  document.addEventListener('scroll', e => {
    if (activeInput && e.target === activeInput && !mirror.hidden) {
      mirror.scrollTop = activeInput.scrollTop;
      mirror.scrollLeft = activeInput.scrollLeft;
    }
  }, true);

  document.addEventListener('keydown', e => {
    if (mirror.hidden && popup.hidden) return;
    if (!activeInput || e.target !== activeInput || !currentMatches.length) return;

    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      if (currentMatches.length > 1 && activeInput.selectionStart === activeInput.value.length) {
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        selectedIndex = (selectedIndex + dir + currentMatches.length) % currentMatches.length;
        renderPopupSelection();
      }
    } else if (e.key === 'Tab') {
      const chosen = currentMatches.at(selectedIndex) || currentMatches.at(0);
      if (chosen.word === activeInput.value.slice(chosen.start, activeInput.selectionStart)) return;
      e.preventDefault();
      currentPrefixStart = chosen.start;
      applySuggestion(chosen.word);
    } else if (e.key === 'Escape') {
      hideAll();
    }
  });

  document.addEventListener('focusout', () => setTimeout(hideAll, 150));
  function syncSubjectToolbarUI() {
    const sel = document.getElementById('qcSubjectSelect');
    if (!sel) return;
    const baseNames = {
      math: '📐 Toán học', phys: '⚡ Vật lý', chem: '🧪 Hóa học', bio: '🧬 Sinh học',
      lit: '📖 Ngữ văn', eng: '🔤 Tiếng Anh', hist: '🏛️ Lịch sử', geo: '🌍 Địa lí',
      civic: '⚖️ GDKT & PL', tin: '💻 Tin học', tech: '⚙️ Công nghệ',
      defense: '🛡️ GDQP & AN', music: '🎵 Âm nhạc', art: '🎨 Mỹ thuật', pe: '⚽ Thể dục'
    };
    Array.from(sel.options).forEach(opt => {
      if (opt.value !== 'auto' && baseNames[opt.value]) {
        opt.text = (isSubjectLocked && activeSubject === opt.value) ? (baseNames[opt.value] + ' 🔒') : baseNames[opt.value];
      }
    });
    if (!isSubjectLocked) {
      const autoLabels = {
        all: '🤖 Tự động nhận diện', math: '📐 Toán học (Tự động)', phys: '⚡ Vật lý (Tự động)',
        chem: '🧪 Hóa học (Tự động)', bio: '🧬 Sinh học (Tự động)'
      };
      sel.options[0].text = autoLabels[activeSubject] || '🤖 Tự động nhận diện';
      sel.value = 'auto';
    } else {
      sel.value = activeSubject;
    }
  }
  document.addEventListener('change', e => {
    if (e.target?.id !== 'qcSubjectSelect') return;
    const val = e.target.value;
    if (val === 'auto') {
      isSubjectLocked = false;
      activeSubject = 'all';
    } else {
      activeSubject = val;
      isSubjectLocked = true;
      loadSubjectKeywords(val);
    }
    syncSubjectToolbarUI();
    if (activeInput) findMatches(activeInput);
  });

  function syncFromDOM() {
    const sel = document.getElementById('qcSubjectSelect');
    if (sel && sel.value) {
      if (sel.value === 'auto') {
        isSubjectLocked = false;
      } else if (activeSubject !== sel.value || !isSubjectLocked) {
        activeSubject = sel.value;
        isSubjectLocked = true;
        loadSubjectKeywords(sel.value);
        syncSubjectToolbarUI();
      }
    }
  }

  document.addEventListener('click', () => setTimeout(syncFromDOM, 50));
  setTimeout(syncFromDOM, 150);
})();
