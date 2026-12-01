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

  let activeSubject = 'all'; // 'all' | 'chem' | 'math' | 'phys'
  let isSubjectLocked = false;

  function detectSubjectAuto(token, fullLine) {
    if (isSubjectLocked) return;
    const line = fullLine || token;
    // 1. Dấu hiệu Vật lý đặc trưng
    if (/^(Wđ|Wt|lambda|Lambda|omega|Omega|phi|Phi|rho|tau|mu|Hz|kWh|eV)$/i.test(token) || /\b(Wđ|Wt|lambda|omega|Hz|m\/s)\b/i.test(line)) {
      activeSubject = 'phys';
      return;
    }
    // 2. Dấu hiệu Toán học đặc trưng
    if (/^(log|ln|lim|sin|cos|tan|cot|can|sqrt|Delta|Sigma|alpha|beta|gamma|theta|pi|inf|vocung)/i.test(token) || /[xyz]\^|\b(log|ln|lim|can|sqrt)\b/i.test(line)) {
      activeSubject = 'math';
      return;
    }
    // 3. Dấu hiệu Hóa học đặc trưng (phản ứng ->, <=>, công thức nguyên tố + số, hoặc công thức tổng quát CxHy, CnH2n)
    if (/(->|<=>)/.test(line) || /^(C[xn\d]|H[ym\d]|O[z\d]|N[t\d]|Fe|Cu|Na|Cl|Al|Mg|Ca|Ba|Zn|Ag|Mn|Cr|CH3|C2H5|C6H|H2SO|HNO|NaOH|KOH)/i.test(token)) {
      activeSubject = 'chem';
      return;
    }
    // Không thuộc riêng môn nào -> sáng đèn Tổng hợp
    activeSubject = 'all';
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

  // Chuyển chữ thường thành đúng ký hiệu nguyên tố Hóa học (VD: ch3cooch3 -> CH3COOCH3, fe2(so4)3 -> Fe2(SO4)3)
  function normalizeChemCase(raw) {
    if (!raw || activeSubject === 'math' || activeSubject === 'phys') return raw;
    // Bỏ qua các từ khóa toán/tiếng Việt thông dụng
    if (/^(can|sqrt|log|ln|lim|sin|cos|tan|cot|spb|spbs|pbd|pbs|pt|inf|vocung)$/i.test(raw)) return raw;
    // Chỉ xử lý chuỗi có cấu trúc giống công thức hóa học (chứa số, ngoặc, dấu chấm ngậm nước hoặc gồm các nguyên tố hợp lệ)
    if (!/[0-9\(\)\.]/.test(raw) && raw.length > 4) return raw;

    let i = 0;
    let out = '';
    while (i < raw.length) {
      const ch = raw.at(i);
      if (/[a-zA-Z]/.test(ch)) {
        const two = raw.slice(i, i + 2);
        const matchedTwo = TWO_LETTER_ELEMENTS.find(el => el.toLowerCase() === two.toLowerCase());
        // Ưu tiên tách 2 nguyên tố đơn nếu phổ biến như CH, CO, CS, NO, SO, PO, HO, HN, CN
        const isCommonPair = /^(ch|co|cs|no|so|po|ho|hn|cn|nh|sh|ph)$/i.test(two);
        if (matchedTwo && !isCommonPair) {
          out += matchedTwo;
          i += 2;
        } else {
          const oneUpper = ch.toUpperCase();
          if (ATOMIC_MASS[oneUpper] || /^[nmkxyzR]$/.test(ch)) {
            out += /^[nmkxyz]$/.test(ch) ? ch.toLowerCase() : oneUpper;
            i += 1;
          } else {
            return raw; // Gặp chữ cái không phải nguyên tố -> giữ nguyên văn bản gốc
          }
        }
      } else {
        out += ch;
        i += 1;
      }
    }
    return out;
  }

  function calcMolarMass(rawFormula) {
    if (activeSubject === 'math' || activeSubject === 'phys') return null;
    if (!rawFormula || typeof rawFormula !== 'string') return null;

    const subToNorm = { '₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9' };
    let clean = rawFormula
      .replace(/[₀-₉]/g, c => subToNorm[c] || c)
      .replace(/\^[0-9+-]+$/, '')
      .trim();

    let polySuffix = '';
    const polyMatch = clean.match(/^(\(.+\))([nmk])$/);
    if (polyMatch) {
      clean = polyMatch.at(1);
      polySuffix = polyMatch.at(2);
    }

    if (!/^[A-Z\(]/.test(clean)) return null;
    if (/^[A-Z][a-z]?$/.test(clean)) return null;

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
    let i = 0;
    let hasElement = false;

    while (i < str.length) {
      const ch = str[i];

      if (ch === '(' || ch === '[') {
        stack.push(0);
        i++;
      } else if (ch === ')' || ch === ']') {
        if (stack.length <= 1) return null;
        i++;
        let numStr = '';
        while (i < str.length && /\d/.test(str[i])) {
          numStr += str[i++];
        }
        const mult = numStr ? parseInt(numStr, 10) : 1;
        const groupMass = stack.pop();
        stack[stack.length - 1] += groupMass * mult;
      } else if (/[A-Z]/.test(ch)) {
        let symbol = ch;
        i++;
        if (i < str.length && /[a-z]/.test(str[i])) {
          symbol += str[i++];
        }
        if (!Object.prototype.hasOwnProperty.call(ATOMIC_MASS, symbol)) {
          return null;
        }
        let numStr = '';
        while (i < str.length && /\d/.test(str[i])) {
          numStr += str[i++];
        }
        const count = numStr ? parseInt(numStr, 10) : 1;
        stack[stack.length - 1] += ATOMIC_MASS[symbol] * count;
        hasElement = true;
      } else {
        return null;
      }
    }

    if (stack.length !== 1 || !hasElement) return null;
    return stack.at(0);
  }
  // Tự động bù dấu ngoặc mở "(" nếu gõ thiếu (VD: C12H22O11)n -> (C12H22O11)n, Fe2SO4)3 -> Fe2(SO4)3)
  function autoFixBrackets(raw) {
    let s = String(raw || '');
    if (!s.includes(')') || s.includes('(')) return s;
    // 1. Polime thiếu ngoặc đầu: C12H22O11)n -> (C12H22O11)n
    if (/^[A-Za-z0-9]+\)[nmk]$/i.test(s)) {
      return '(' + s;
    }
    // 2. Nhóm gốc axit / hidroxit thiếu ngoặc mở: Fe2SO4)3 -> Fe2(SO4)3, CaOH)2 -> Ca(OH)2
    s = s.replace(/^([A-Za-z]{1,2}\d*)(OH|NO3|SO4|CO3|PO4|HCO3|HSO4|NH4)\)(\d+)$/i, '$1($2)$3');
    // 3. Nhóm đứng đầu thiếu ngoặc: NH4)2SO4 -> (NH4)2SO4
    s = s.replace(/^(NH4)\)(\d+[A-Za-z0-9]+)$/i, '($1)$2');
    return s;
  }

  function formatScientificText(text) {
    let out = autoFixBrackets(text);

    out = out
      .replace(/<=>/g, '⇌')
      .replace(/->/g, '→')
      .replace(/=>/g, '⇒')
      .replace(/<=/g, '≤')
      .replace(/>=/g, '≥')
      .replace(/!=/g, '≠')
      .replace(/\+-/g, '±');

    // Góc độ & nhiệt độ (VD: 90do -> 90°, 25oC -> 25°C)
    out = out
      .replace(/(\d+(?:[.,]\d+)?)\s*oC\b/g, '$1°C')
      .replace(/(\d+(?:[.,]\d+)?)\s*do\b/gi, '$1°');

    // Đơn vị diện tích, thể tích, gia tốc (VD: m/s2 -> m/s², cm3 -> cm³)
    out = out.replace(/\b(m\/s|cm|dm|mm|km|m)([23])\b/g, (_, unit, p) => unit + (SUP_MAP[p] || p));

    out = out.replace(/(^|[^A-Za-zÀ-ỹ])(can|sqrt)(?=[0-9(a-zA-Z]|$)/gi, '$1√');

    out = out.replace(/_([0-9a-zA-Z+-]+)/g, (_, sub) =>
      sub.split('').map(c => SUB_MAP[c] || SUB_MAP[c.toLowerCase()] || c).join('')
    );

    out = out.replace(/\^([0-9a-zA-Z+-]+)/g, (_, exp) =>
      exp.split('').map(c => SUP_MAP[c] || SUP_MAP[c.toLowerCase()] || c).join('')
    );

    // Ion hóa học viết tắt không cần dấu ^ (VD: Fe3+ -> Fe³⁺, Cu2+ -> Cu²⁺, Cl- -> Cl⁻)
    out = out.replace(/([A-Za-z\)])(\d?)([+-])$/g, (_, prefix, chargeNum, sign) =>
      prefix + (SUP_MAP[chargeNum] || '') + (SUP_MAP[sign] || sign)
    );

    // Công thức tổng quát hữu cơ (VD: CxHyOzNt -> CₓHᵧO₂Nₜ, CnH2n+2 -> CₙH₂ₙ₊₂, CnH2n-1COOH -> CₙH₂ₙ₋₁COOH)
    out = out.replace(/([CHON])((?:\d*[xynmtz](?:[+-]\d+)?)+)(?=[A-Z\(\)]|$)/g, (_, el, subExpr) => {
      const subMapExt = Object.assign({}, SUB_MAP, { 'z': '₂', 'y': 'ᵧ' });
      return el + subExpr.split('').map(c => subMapExt[c] || c).join('');
    });

    out = out
      .replace(/\)([nmk])(?![A-Za-z])/g, (_, sub) => ')' + (SUB_MAP[sub] || sub))
      .replace(/([A-Za-z\)\]])(\d+)/g, (full, prefix, nums, offset, str) => {
        if (offset >= 2 && str.slice(offset - 2, offset + 1).toLowerCase() === 'log') return full;
        return prefix + nums.split('').map(d => SUB_MAP[d] || d).join('');
      });

    return out;
  }

  const SHORTCUTS = {
    'C6H12': 'C6H12O6',
    'C12': 'C12H22O11',
    'C6H10': '(C6H10O5)n',
    'CH3COO': 'CH3COOH',
    'CH3COOC': 'CH3COOC2H5',
    'HCOO': 'HCOOH',
    'C2H5': 'C2H5OH',
    'CH3O': 'CH3OH',
    'C3H5': 'C3H5(OH)3',
    'C6H5': 'C6H5OH',
    'C6H5N': 'C6H5NH2',
    'H2N': 'H2NCH2COOH',
    'H2SO': 'H2SO4',
    'HNO': 'HNO3',
    'H3PO': 'H3PO4',
    'Fe2(': 'Fe2(SO4)3',
    'Fe(': 'Fe(OH)3',
    'Cu(': 'Cu(OH)2',
    'Ca(': 'Ca(OH)2',
    'Ba(': 'Ba(OH)2',
    'Al(': 'Al(OH)3',
    'NaHCO': 'NaHCO3',
    'Na2CO': 'Na2CO3',
    'CaCO': 'CaCO3',
    'BaSO': 'BaSO4',
    'KMn': 'KMnO4',
    'K2Cr': 'K2Cr2O7',
    'lambda': 'λ', 'omega': 'ω', 'Omega': 'Ω', 'phi': 'φ', 'Delta': 'Δ',
    'alpha': 'α', 'beta': 'β', 'gamma': 'γ', 'sigma': 'σ', 'Sigma': 'Σ', 'pi': 'π',
    'Wđ': 'Wđ = 1/2.m.v^2', 'Wt': 'Wt = m.g.h', 'T=': 'T = 2π√(l/g)',
    'pt': '⇌',
    'spb': 'Số phát biểu đúng là:',
    'spbs': 'Số phát biểu sai là:',
    'pbd': 'Phát biểu nào sau đây đúng?',
    'pbs': 'Phát biểu nào sau đây sai?'
  };

  fetch('./keywords.txt?v=' + Date.now(), { cache: 'no-store' })
    .then(r => (r.ok ? r.text() : ''))
    .then(txt => {
      if (!txt) return;
      String(txt).split(/\r?\n/).forEach(line => {
        const clean = line.trim();
        if (!clean || clean.startsWith('#') || clean.startsWith('//')) return;
        const idx = clean.indexOf(':');
        if (idx > 0) {
          const k = clean.slice(0, idx).trim();
          const v = clean.slice(idx + 1).trim();
          if (k && v) SHORTCUTS[k] = v;
        }
      });
    })
    .catch(() => {});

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
      max-width: min(460px, calc(100vw - 24px)); padding: 6px 8px;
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

  const TARGET_SELECTOR = '#questionText, .option-copy, .tf-st-input, #textAnswer, #explanation, .option-explanation';
  const PRECIPITATES = new Set(['BaSO4', 'CaCO3', 'BaCO3', 'SrSO4', 'AgCl', 'AgBr', 'AgI', 'Ag3PO4', 'Fe(OH)3', 'Fe(OH)2', 'Cu(OH)2', 'Al(OH)3', 'Mg(OH)2', 'Zn(OH)2', 'CuS', 'FeS', 'Ag2S', 'PbS']);
  const GASES = new Set(['H2', 'O2', 'N2', 'Cl2', 'CO2', 'SO2', 'H2S', 'NH3', 'NO', 'NO2', 'CH4', 'C2H4', 'C2H2']);

  function getComposition(formula) {
    const subToNorm = { '₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9' };
    const clean = formula.replace(/[₀-₉]/g, c => subToNorm[c] || c).replace(/^\d+/, '').trim();
    const counts = {};
    const stack = Array.of(counts);
    let i = 0;
    while (i < clean.length) {
      const ch = clean.at(i);
      if (ch === '(' || ch === '[') {
        stack.push({});
        i++;
      } else if (ch === ')' || ch === ']') {
        if (stack.length <= 1) return null;
        i++;
        let num = '';
        while (i < clean.length && /\d/.test(clean.at(i))) num += clean.at(i++);
        const mult = num ? parseInt(num, 10) : 1;
        const top = stack.pop();
        const parent = stack.at(-1);
        for (const el in top) parent[el] = (parent[el] || 0) + top[el] * mult;
      } else if (/[A-Z]/.test(ch)) {
        let sym = ch;
        i++;
        if (i < clean.length && /[a-z]/.test(clean.at(i))) sym += clean.at(i++);
        if (!ATOMIC_MASS[sym]) return null;
        let num = '';
        while (i < clean.length && /\d/.test(clean.at(i))) num += clean.at(i++);
        const cnt = num ? parseInt(num, 10) : 1;
        const parent = stack.at(-1);
        parent[sym] = (parent[sym] || 0) + cnt;
      } else {
        return null;
      }
    }
    return stack.length === 1 && Object.keys(counts).length ? counts : null;
  }

  function predictProducts(lhsList) {
    const norm = lhsList.map(s => s.replace(/^\d+/, '').trim());
    if (norm.length === 2) {
      const a = norm.at(0), b = norm.at(1);
      const pair = Array.of(a, b);
      // 1. Thủy phân tinh bột / xenlulozơ
      if (pair.includes('(C6H10O5)n') && pair.includes('H2O')) {
        return { arrow: '→', rhs: Array.of('nC6H12O6'), rawText: '(C₆H₁₀O₅)ₙ + nH₂O → nC₆H₁₂O₆' };
      }
      // 2. Este hóa
      if ((a.endsWith('COOH') && b.endsWith('OH')) || (b.endsWith('COOH') && a.endsWith('OH'))) {
        const acid = a.endsWith('COOH') ? a : b;
        const alc = a.endsWith('OH') && !a.endsWith('COOH') ? a : b;
        const ester = acid.slice(0, -1) + alc.slice(0, -2);
        return { arrow: '⇌', rhs: Array.of(ester, 'H2O') };
      }
      // 3. Đốt cháy hữu cơ / đơn chất với O2
      if (pair.includes('O2')) {
        const fuel = a === 'O2' ? b : a;
        if (/^C\d*H\d*(O\d*)?$/.test(fuel)) return { arrow: '→', rhs: Array.of('CO2', 'H2O') };
        if (fuel === 'H2') return { arrow: '→', rhs: Array.of('H2O') };
        if (fuel === 'S') return { arrow: '→', rhs: Array.of('SO2') };
        if (fuel === 'SO2') return { arrow: '⇌', rhs: Array.of('SO3') };
        if (fuel === 'Fe') return { arrow: '→', rhs: Array.of('Fe3O4') };
        if (fuel === 'Al') return { arrow: '→', rhs: Array.of('Al2O3') };
        if (fuel === 'Cu' || fuel === 'Mg' || fuel === 'Ca' || fuel === 'Zn') return { arrow: '→', rhs: Array.of(fuel + 'O') };
      }
      // 4. Tổng hợp NH3, HI, HCl
      if (pair.includes('N2') && pair.includes('H2')) return { arrow: '⇌', rhs: Array.of('NH3') };
      if (pair.includes('H2') && pair.includes('I2')) return { arrow: '⇌', rhs: Array.of('HI') };
      if (pair.includes('H2') && pair.includes('Cl2')) return { arrow: '→', rhs: Array.of('HCl') };
      // 5. Kim loại + Axit HCl / H2SO4 loãng
      const valences = { Na: 1, K: 1, Li: 1, Ag: 1, Mg: 2, Ca: 2, Ba: 2, Zn: 2, Fe: 2, Cu: 2, Al: 3 };
      const metal = pair.find(x => valences[x]);
      const acid = pair.find(x => x === 'HCl' || x === 'H2SO4');
      if (metal && acid && metal !== 'Cu' && metal !== 'Ag') {
        const v = valences[metal];
        if (acid === 'HCl') {
          const salt = v === 1 ? `${metal}Cl` : `${metal}Cl${v}`;
          return { arrow: '→', rhs: Array.of(salt, 'H2') };
        }
        if (acid === 'H2SO4') {
          const salt = v === 1 ? `${metal}2SO4` : (v === 2 ? `${metal}SO4` : `${metal}2(SO4)3`);
          return { arrow: '→', rhs: Array.of(salt, 'H2') };
        }
      }
      // 6. Muối cacbonat + Axit
      const carb = pair.find(x => x.endsWith('CO3'));
      if (carb && acid) {
        const mPart = carb.replace(/CO3$/, '');
        if (acid === 'HCl') {
          const is2 = /^(Ca|Ba|Mg|Fe|Zn|Cu)$/.test(mPart);
          const salt = mPart === 'Na2' ? 'NaCl' : (mPart === 'K2' ? 'KCl' : (is2 ? `${mPart}Cl2` : `${mPart}Cl`));
          return { arrow: '→', rhs: Array.of(salt, 'CO2', 'H2O') };
        }
      }
    }
    return null;
  }

  function balanceChem(lhsList, rhsList) {
    const all = lhsList.concat(rhsList);
    const comps = all.map(getComposition);
    if (comps.some(c => !c)) return null;

    const elements = Array.from(new Set(comps.flatMap(c => Object.keys(c))));
    const nCols = all.length;
    const nRows = elements.length;
    if (nCols < 2 || nRows < 1) return null;

    // Ma trận phân số [num, den]
    const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
    const normFrac = (n, d) => {
      if (n === 0) return Array.of(0, 1);
      const s = d < 0 ? -1 : 1;
      const g = gcd(n, d);
      return Array.of((s * n) / g, (s * d) / g);
    };
    const subFrac = (a, b) => normFrac(a.at(0) * b.at(1) - b.at(0) * a.at(1), a.at(1) * b.at(1));
    const mulFrac = (a, b) => normFrac(a.at(0) * b.at(0), a.at(1) * b.at(1));
    const divFrac = (a, b) => normFrac(a.at(0) * b.at(1), a.at(1) * b.at(0));

    const mat = elements.map(el =>
      comps.map((c, j) => Array.of((j < lhsList.length ? 1 : -1) * (c[el] || 0), 1))
    );

    let r = 0;
    const pivots = [];
    for (let c = 0; c < nCols - 1 && r < nRows; c++) {
      let piv = r;
      while (piv < nRows && mat.at(piv).at(c).at(0) === 0) piv++;
      if (piv === nRows) continue;
      const tmp = mat.at(r);
      mat[r] = mat.at(piv);
      mat[piv] = tmp;
      pivots.push(c);

      const divVal = mat.at(r).at(c);
      for (let j = c; j < nCols; j++) mat[r][j] = divFrac(mat.at(r).at(j), divVal);

      for (let i = 0; i < nRows; i++) {
        if (i !== r && mat.at(i).at(c).at(0) !== 0) {
          const factor = mat.at(i).at(c);
          for (let j = c; j < nCols; j++) {
            mat[i][j] = subFrac(mat.at(i).at(j), mulFrac(factor, mat.at(r).at(j)));
          }
        }
      }
      r++;
    }

    if (pivots.length !== nCols - 1) return null;
    const sol = new Array(nCols).fill(null).map(() => Array.of(0, 1));
    sol[nCols - 1] = Array.of(1, 1);
    for (let i = pivots.length - 1; i >= 0; i--) {
      const col = pivots.at(i);
      sol[col] = normFrac(-mat.at(i).at(nCols - 1).at(0), mat.at(i).at(nCols - 1).at(1));
    }

    if (sol.some(f => f.at(0) <= 0)) return null;
    const lcm = (a, b) => (a * b) / gcd(a, b);
    const commonDen = sol.reduce((acc, f) => lcm(acc, f.at(1)), 1);
    return sol.map(f => (f.at(0) * commonDen) / f.at(1));
  }

  function solveAndFormatReaction(lhsRaw, arrowRaw, rhsRaw) {
    if (activeSubject === 'math') return null;
    const lhsParts = lhsRaw.split('+').map(s => normalizeChemCase(s.replace(/^\d+/, '').trim())).filter(Boolean);
    if (!lhsParts.length) return null;

    let rhsParts = rhsRaw ? rhsRaw.split('+').map(s => s.replace(/^\d+/, '').replace(/[↓↑]$/, '').trim()).filter(Boolean) : [];
    let arrow = arrowRaw === '<=>' || arrowRaw === '⇌' ? '⇌' : '→';

    if (!rhsParts.length) {
      const pred = predictProducts(lhsParts);
      if (!pred) return null;
      if (pred.rawText) return pred.rawText;
      rhsParts = pred.rhs;
      arrow = pred.arrow;
    }

    const coeffs = balanceChem(lhsParts, rhsParts);
    if (!coeffs) return null;

    const fmtSide = (list, offset, isRhs) =>
      list.map((sp, idx) => {
        const c = coeffs.at(offset + idx);
        const prefix = c > 1 ? String(c) : '';
        const mark = isRhs ? (PRECIPITATES.has(sp) ? '↓' : (GASES.has(sp) ? '↑' : '')) : '';
        return prefix + formatScientificText(sp) + mark;
      }).join(' + ');

    return `${fmtSide(lhsParts, 0, false)} ${arrow} ${fmtSide(rhsParts, lhsParts.length, true)}`;
  }

  function hideAll() {
    mirror.hidden = true;
    popup.hidden = true;
    currentMatches = [];
  }

  function renderGhostText(input, startIdx, matchObj) {
    const val = input.value || '';
    const caret = input.selectionStart ?? val.length;
    if (caret !== input.selectionEnd || !matchObj) {
      mirror.hidden = true;
      return;
    }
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

    if (!suffix && !massHint) {
      mirror.hidden = true;
      return;
    }

    const cs = getComputedStyle(input);
    const rect = input.getBoundingClientRect();

    mirror.style.left = rect.left + 'px';
    mirror.style.top = rect.top + 'px';
    mirror.style.width = rect.width + 'px';
    mirror.style.height = rect.height + 'px';
    mirror.style.padding = cs.padding;
    mirror.style.borderWidth = cs.borderWidth;
    mirror.style.borderStyle = 'solid';
    mirror.style.font = cs.font;
    mirror.style.letterSpacing = cs.letterSpacing;
    mirror.style.lineHeight = cs.lineHeight;
    mirror.style.textAlign = cs.textAlign;
    mirror.style.whiteSpace = input.tagName === 'INPUT' ? 'pre' : 'pre-wrap';

    const nodes = [document.createTextNode(val.slice(0, caret))];
    if (suffix) {
      nodes.push(Object.assign(document.createElement('span'), {
        className: 'qc-ghost-suffix',
        textContent: suffix
      }));
    }
    if (massHint) {
      nodes.push(Object.assign(document.createElement('span'), {
        className: 'qc-ghost-mass',
        textContent: massHint
      }));
    }

    mirror.replaceChildren(...nodes);
    mirror.hidden = false;
    mirror.scrollTop = input.scrollTop;
    mirror.scrollLeft = input.scrollLeft;
  }

  let lastAppliedInfo = null;

  function applySuggestion(word) {
    if (!activeInput || !word) return;
    const target = activeInput;
    const val = target.value;
    const caret = target.selectionStart ?? val.length;
    const rawTyped = val.slice(currentPrefixStart, caret);
    const before = val.slice(0, currentPrefixStart);
    const after = val.slice(caret);

    // Ngắt bộ đệm gạch chân IME (Unikey/EVKey) để không bị xả lặp từ gốc
    target.blur();
    target.focus();

    const finalValue = before + word + after;
    const nextPos = before.length + word.length;
    target.value = finalValue;
    target.setSelectionRange(nextPos, nextPos);

    lastAppliedInfo = {
      el: target,
      word: word,
      raw: rawTyped,
      pos: nextPos,
      time: Date.now()
    };

    target.dispatchEvent(new Event('input', { bubbles: true }));
    hideAll();
  }

  // Dọn sạch phần chữ thô nếu Unikey vẫn xả thêm sau khi bấm Tab
  document.addEventListener('compositionend', e => {
    if (!lastAppliedInfo || e.target !== lastAppliedInfo.el) return;
    if (Date.now() - lastAppliedInfo.time > 150) return;
    const el = lastAppliedInfo.el;
    const val = el.value;
    const dupPattern = lastAppliedInfo.word + lastAppliedInfo.raw;
    if (val.includes(dupPattern)) {
      const cleanVal = val.replace(dupPattern, lastAppliedInfo.word);
      const fixPos = cleanVal.indexOf(lastAppliedInfo.word) + lastAppliedInfo.word.length;
      el.value = cleanVal;
      el.setSelectionRange(fixPos, fixPos);
    }
    lastAppliedInfo = null;
  });

  function findMatches(input) {
    if (activeSubject === 'off') return hideAll();
    const val = input.value || '';
    const caret = input.selectionStart ?? val.length;
    if (caret !== input.selectionEnd) return hideAll();

    const textBefore = val.slice(0, caret);
    const tokenMatch = textBefore.match(/([^\s\n]+)$/);
    const token = tokenMatch ? tokenMatch.at(0) : '';
    // Lấy thêm cụm 2-4 từ cuối cùng để khớp các từ khóa tiếng Việt có dấu cách trong keywords.txt (VD: "căn 2", "số mol")
    const phraseMatch = textBefore.match(/([^\n,.;:!?()]{2,35})$/);
    const phrase = phraseMatch ? phraseMatch.at(0).trimStart() : token;
    if (token.length < 2 && phrase.length < 3) return hideAll();

    const lowTok = token.toLowerCase();
    const lowPhrase = phrase.toLowerCase();
    const results = [];
    const startIdx = caret - token.length;

    // Tự động nhận diện môn học đang gõ nếu chưa khóa cứng
    detectSubjectAuto(token, textBefore.split('\n').pop());

    // A. Tính nhanh số mol khi gõ khối lượng/công thức (VD: 11.2/Fe -> 0,2 mol, 17.1/C12H22O11 -> 0,05 mol)
    const molMatch = token.match(/^(\d+(?:[.,]\d+)?)\/([A-Za-z0-9\(\)₀-₉\.·]+)$/);
    if (molMatch) {
      const mVal = parseFloat(molMatch.at(1).replace(',', '.'));
      const formulaPart = molMatch.at(2);
      const molarMass = calcMolarMass(formulaPart) || ATOMIC_MASS[formulaPart];
      if (molarMass && mVal > 0) {
        const mol = Number((mVal / molarMass).toFixed(4));
        results.push({
          word: `${mol} mol`,
          mass: null,
          start: startIdx
        });
      }
    }

    // B1. Cân bằng phương trình tự động khi gõ cả dòng có dấu -> hoặc <=> (VD: Fe + HCl -> hoặc Fe3O4 + HNO3 -> Fe(NO3)3 + NO + H2O)
    const lineBeforeCursor = textBefore.split('\n').pop();
    const rxnMatch = lineBeforeCursor.match(/([A-Za-z0-9\(\)₀-₉\s\+\.·]+?)\s*(->|<=>|→|⇌)\s*([A-Za-z0-9\(\)₀-₉\s\+\.·]*)$/);
    if (rxnMatch) {
      const lhsRaw = rxnMatch.at(1).trim();
      const arrowRaw = rxnMatch.at(2);
      const rhsRaw = rxnMatch.at(3).trim();
      const rxnStart = caret - lineBeforeCursor.length + lineBeforeCursor.indexOf(lhsRaw);

      const solved = solveAndFormatReaction(lhsRaw, arrowRaw, rhsRaw);
      if (solved && solved !== lineBeforeCursor.slice(lineBeforeCursor.indexOf(lhsRaw))) {
        results.push({
          word: solved,
          mass: null,
          start: rxnStart
        });
      }
    }

    // B2. Tự động đoán mũi tên 2 chiều (⇌) hay 1 chiều (→) dựa vào chất đứng trước
    if (token === '->') {
      const lineBefore = textBefore.slice(0, startIdx).split('\n').pop().trim();
      const isReversible =
        /(CH3COOH|HCOOH|C2H5COOH|RCOOH).*?(CH3OH|C2H5OH|ROH)/i.test(lineBefore) ||
        /(CH3OH|C2H5OH|ROH).*?(CH3COOH|HCOOH|C2H5COOH|RCOOH)/i.test(lineBefore) ||
        /\b(N2|H2)\b.*\+\s*\b(N2|H2)\b/i.test(lineBefore) ||
        /\b(SO2|O2)\b.*\+\s*\b(SO2|O2)\b/i.test(lineBefore) ||
        /\b(H2|I2)\b.*\+\s*\b(H2|I2)\b/i.test(lineBefore) ||
        /\b(Cl2|H2O)\b.*\+\s*\b(Cl2|H2O)\b/i.test(lineBefore) ||
        /(CaCO3.*CO2.*H2O|NH3\s*\+\s*H2O)/i.test(lineBefore) ||
        /^(CH3COOH|HF|H2S|H2SO3|H3PO4|HNO2|HClO)$/i.test(lineBefore);

      if (isReversible) {
        results.push({ word: '⇌', mass: null, start: startIdx });
        results.push({ word: '→', mass: null, start: startIdx });
      } else {
        results.push({ word: '→', mass: null, start: startIdx });
        results.push({ word: '⇌', mass: null, start: startIdx });
      }
    }

    // C0. Gợi ý phân số đẹp (1/2 -> ½, 3/4 -> ¾...)
    const FRACTIONS = { '1/2': '½', '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾', '1/5': '⅕', '2/5': '⅖', '3/5': '⅗', '4/5': '⅘' };
    if (FRACTIONS[token]) {
      results.push({ word: FRACTIONS[token], mass: null, start: startIdx });
    }

    // C. Định dạng công thức hóa/toán & hiển thị phân tử khối M
    const bracketFixedToken = autoFixBrackets(token);
    const normalizedToken = activeSubject !== 'math' && activeSubject !== 'phys'
      ? normalizeChemCase(bracketFixedToken)
      : bracketFixedToken;
    const directFormatted = formatScientificText(normalizedToken);
    const directMass = calcMolarMass(normalizedToken);

    if ((directFormatted !== token || directMass !== null) && !results.some(r => r.word === directFormatted)) {
      results.push({
        word: directFormatted,
        mass: directMass,
        start: startIdx
      });
    }

    for (const [key, rawExpansion] of Object.entries(SHORTCUTS)) {
      const hasSpace = key.includes(' ');
      const queryStr = hasSpace ? phrase : token;
      const lowQuery = hasSpace ? lowPhrase : lowTok;
      if (queryStr.length < 2) continue;

      const isCaseExact = !hasSpace && key !== key.toLowerCase() && !/[0-9]/.test(key);
      const matched = isCaseExact
        ? (key.startsWith(queryStr) || rawExpansion.startsWith(queryStr))
        : (key.toLowerCase().startsWith(lowQuery) || rawExpansion.toLowerCase().startsWith(lowQuery));

      if (matched) {
        const formatted = formatScientificText(rawExpansion);
        const expMass = calcMolarMass(rawExpansion);
        const matchStart = caret - queryStr.length;
        if ((formatted !== queryStr || expMass !== null) && !results.some(r => r.word === formatted)) {
          results.push({
            word: formatted,
            mass: expMass,
            start: matchStart
          });
          if (results.length >= 4) break;
        }
      }
    }

    if (!results.length) return hideAll();

    currentMatches = results;
    selectedIndex = 0;

    popup.replaceChildren();

    // Thanh chọn nhanh 4 chế độ (Tự động nhảy môn khi gõ, bấm chọn để khóa cứng)
    const modeBar = document.createElement('div');
    modeBar.style.cssText = 'width:100%;display:flex;align-items:center;gap:5px;padding-bottom:5px;margin-bottom:3px;border-bottom:1px solid rgba(148,163,184,0.22);font-size:11.5px;';
    [
      { id: 'all', label: '✨ Tổng hợp' },
      { id: 'chem', label: '🧪 Hóa học' },
      { id: 'math', label: '📐 Toán' },
      { id: 'phys', label: '⚡ Vật lý' }
    ].forEach(tab => {
      const tag = document.createElement('span');
      tag.textContent = tab.label;
      const isCur = activeSubject === tab.id;
      tag.style.cssText = `padding:3px 8px;border-radius:6px;cursor:pointer;font-weight:700;user-select:none;${isCur ? 'background:#38bdf8;color:#0b0d14;' : 'background:rgba(15,23,42,0.6);color:#cbd5e1;'}`;
      tag.addEventListener('mousedown', e => {
        e.preventDefault();
        activeSubject = tab.id;
        isSubjectLocked = tab.id !== 'all';
        localStorage.setItem('qc_ac_subject', tab.id);
        if (activeInput) findMatches(activeInput);
      });
      modeBar.append(tag);
    });
    popup.append(modeBar);

    results.forEach((m, idx) => {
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

  document.addEventListener('input', e => {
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
    if (!activeInput || e.target !== activeInput) return;
    if (!currentMatches.length) return;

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
})();
