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
  let autoDetectEnabled = localStorage.getItem('qc_auto_subject_enabled') === '1';

  function classifySubjectText(rawText) {
    const text = String(rawText || '').normalize('NFC').trim();
    if (text.length < 4) return 'all';

    const rules = {
      chem: ['mol', 'nồng độ', 'dung dịch', 'kết tủa', 'axit', 'bazơ', 'muối', 'este', 'ancol', 'andehit', 'amin', 'peptit', 'polime', 'hiđrocacbon', 'oxi hóa', 'khử', 'đốt cháy', 'điện phân', 'thủy phân', 'phản ứng hóa học', 'phương trình hóa học', 'kim loại', 'phi kim', 'hòa tan'],
      phys: ['sóng', 'từ thông', 'dao động', 'con lắc', 'điện xoay chiều', 'mạch điện', 'tần số', 'bước sóng', 'vận tốc', 'gia tốc', 'công suất', 'điện trở', 'cảm ứng điện từ', 'từ trường', 'điện trường', 'quang học', 'hạt nhân', 'phóng xạ', 'động năng', 'thế năng', 'nhiệt lượng', 'cường độ dòng điện'],
      math: ['hình tứ diện', 'tứ diện', 'hình chóp', 'hình lăng trụ', 'lăng trụ', 'hình hộp', 'hình lập phương', 'hình nón', 'hình trụ', 'hình cầu', 'tam giác', 'đường tròn', 'mặt cầu', 'hình học', 'hàm số', 'đạo hàm', 'tích phân', 'nguyên hàm', 'logarit', 'bất phương trình', 'phương trình', 'tọa độ', 'vectơ', 'vector', 'xác suất', 'tổ hợp', 'chỉnh hợp', 'diện tích', 'thể tích', 'đồ thị', 'trục số', 'tập hợp'],
      bio: ['nhân đôi', 'phiên mã', 'dịch mã', 'alen', 'gen', 'nhiễm sắc thể', 'quần thể', 'quần xã', 'hệ sinh thái', 'tiến hóa', 'sinh quyển', 'adn', 'arn', 'protein', 'nguyên phân', 'giảm phân', 'đột biến', 'menđen', 'di truyền', 'quang hợp', 'hô hấp tế bào', 'chuỗi thức ăn', 'enzym']
    };

    const lowerText = text.toLocaleLowerCase();
    // Explicit solid-geometry vocabulary is decisive. Do not let a formula-like
    // vertex label (SABC, ABCD) or a stray chemistry keyword override Mathematics.
    if (/(?:tứ\s*diện|hình\s*chóp|hình\s*lập\s*phương|hình\s*hộp|hình\s*lăng\s*trụ|lăng\s*trụ|hình\s*nón|hình\s*trụ|mặt\s*cầu|hình\s*cầu)/i.test(lowerText)) return 'math';
    const scores = { chem: 0, math: 0, phys: 0, bio: 0 };
    for (const [subject, terms] of Object.entries(rules)) {
      const hits = terms.reduce((count, term) => count + (lowerText.includes(term) ? 1 : 0), 0);
      scores[subject] = hits * 4;
    }
    if (/(?:^|[^a-z])(?:y\s*=|f\s*\(\s*x\s*\)|(?:sin|cos|tan|cot|arcsin|arccos|arctan|lim|log|ln|sqrt)(?=[0-9(xXyYtTuUvVα-ωΑ-Ω\s]|$)|∫|√|≤|≥)/i.test(text)) scores.math += 4;
    if (/(?:^|[^a-z])(?:[EFPUWI]\s*=|W[đt]\s*=|λ\s*=|ω\s*=|Ω\s*=|Φ\s*=)(?:$|[^a-z])/i.test(text)) scores.phys += 4;
    if (/(?:^|[^a-z])(?:NaOH|HCl|H2SO4|HNO3|CaCO3|CH3COOH|NaCl|CO2|O2|H2O|NH3|CH4|C2H5OH)(?:$|[^a-z])/i.test(text)) scores.chem += 5;


    // Chỉ coi chuỗi có cấu trúc công thức và có chữ số là công thức hóa học.
    // Tránh nhận nhầm tên đỉnh như SABC, ABCD thành ký hiệu nguyên tố.
    const formulaTokens = text.match(/(?:^|[^A-Za-z])(?:[A-Z][a-z]?\d*){2,}(?:\([A-Z][a-z]?\d*\)\d*)?(?=$|[^A-Za-z])/g) || [];
    if (formulaTokens.some(token => /\d/.test(token))) scores.chem += 5;

    // Chỉ xét từ kích hoạt cuối cùng, không dò đuôi tùy ý trong cả câu.
    const tail = (text.match(/[\p{L}\p{N}]+$/u) || [''])[0].toLocaleLowerCase();
    if (tail.length >= 3) {
      const matched = KEYWORD_LIST
        .filter(item => item.subject !== 'all' && item.key && item.key.length >= 3 && item.key.toLocaleLowerCase() === tail)
        .sort((a, b) => b.key.length - a.key.length)[0];
      if (matched && Object.prototype.hasOwnProperty.call(scores, matched.subject)) scores[matched.subject] += 4;
    }

    const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const top = ranked[0], second = ranked[1];
    // Khi tín hiệu yếu hoặc có nhiều môn ngang nhau, để ở Tự động thay vì đoán bừa.
    return top[1] >= 4 && top[1] - second[1] >= 2 ? top[0] : 'all';
  }

  function applyAutoSubject(rawText) {
    if (isSubjectLocked) return activeSubject;
    if (!autoDetectEnabled) {
      activeSubject = 'all';
      if (typeof syncSubjectToolbarUI === 'function') syncSubjectToolbarUI();
      return activeSubject;
    }
    activeSubject = classifySubjectText(rawText);
    const sel = document.getElementById('qcSubjectSelect');
    if (sel) {
      if (typeof syncSubjectToolbarUI === 'function') syncSubjectToolbarUI();
      else {
        sel.value = 'auto';
        if (sel.options[0]) sel.options[0].text = '🤖 Tự động nhận diện';
      }
    }
    return activeSubject;
  }

  function detectSubjectFromContext(input) {
    if (isSubjectLocked) return;
    let field = input?._targetInput || input || activeInput?._targetInput || activeInput;
    if (field?.closest?.('.qc-rich-input-overlay[data-for="questionText"]')) {
      field = document.getElementById('questionText') || field;
    }
    // Chỉ nội dung câu hỏi đang soạn được dùng để nhận diện; ô trống phải trở về Tự động.
    if (field && field.id !== 'questionText') return;
    applyAutoSubject(field?.value || '');
  }

  globalThis.__qcSetAutoSubjectFromQuestion = function (text) {
    return applyAutoSubject(text);
  };
  globalThis.__qcResetAutoSubject = function () {
    if (!isSubjectLocked) applyAutoSubject('');
  };

  // Full 118 nguyên tố Bảng tuần hoàn: 'Nguyên_tử_khối_M|Số_hiệu_Z'
  const PERIODIC_RAW = {
    H: '1|1', He: '4|2',
    Li: '7|3', Be: '9|4', B: '11|5', C: '12|6', N: '14|7', O: '16|8', F: '19|9', Ne: '20|10',
    Na: '23|11', Mg: '24|12', Al: '27|13', Si: '28|14', P: '31|15', S: '32|16', Cl: '35.5|17', Ar: '40|18',
    K: '39|19', Ca: '40|20', Sc: '45|21', Ti: '48|22', V: '51|23', Cr: '52|24', Mn: '55|25', Fe: '56|26', Co: '59|27', Ni: '59|28', Cu: '64|29', Zn: '65|30', Ga: '70|31', Ge: '73|32', As: '75|33', Se: '79|34', Br: '80|35', Kr: '84|36',
    Rb: '85.5|37', Sr: '88|38', Y: '89|39', Zr: '91|40', Nb: '93|41', Mo: '96|42', Tc: '98|43', Ru: '101|44', Rh: '103|45', Pd: '106|46', Ag: '108|47', Cd: '112|48', In: '115|49', Sn: '119|50', Sb: '122|51', Te: '128|52', I: '127|53', Xe: '131|54',
    Cs: '133|55', Ba: '137|56',
    La: '139|57', Ce: '140|58', Pr: '141|59', Nd: '144|60', Pm: '145|61', Sm: '150|62', Eu: '152|63', Gd: '157|64', Tb: '159|65', Dy: '162.5|66', Ho: '165|67', Er: '167|68', Tm: '169|69', Yb: '173|70', Lu: '175|71',
    Hf: '178.5|72', Ta: '181|73', W: '184|74', Re: '186|75', Os: '190|76', Ir: '192|77', Pt: '195|78', Au: '197|79', Hg: '201|80', Tl: '204|81', Pb: '207|82', Bi: '209|83', Po: '209|84', At: '210|85', Rn: '222|86',
    Fr: '223|87', Ra: '226|88',
    Ac: '227|89', Th: '232|90', Pa: '231|91', U: '238|92', Np: '237|93', Pu: '244|94', Am: '243|95', Cm: '247|96', Bk: '247|97', Cf: '251|98', Es: '252|99', Fm: '257|100', Md: '258|101', No: '259|102', Lr: '262|103',
    Rf: '267|104', Db: '268|105', Sg: '271|106', Bh: '272|107', Hs: '270|108', Mt: '276|109', Ds: '281|110', Rg: '280|111', Cn: '285|112', Nh: '286|113', Fl: '289|114', Mc: '290|115', Lv: '293|116', Ts: '294|117', Og: '294|118'
  };

  const ATOMIC_MASS = {};
  const ATOMIC_Z = {};
  for (const [sym, raw] of Object.entries(PERIODIC_RAW)) {
    const [mStr, zStr] = raw.split('|');
    ATOMIC_MASS[sym] = parseFloat(mStr);
    ATOMIC_Z[sym] = parseInt(zStr, 10);
  }

  const TWO_LETTER_ELEMENTS = Object.keys(ATOMIC_MASS).filter(k => k.length === 2);

  function normalizeChemCase(raw) {
    if (!raw || (activeSubject !== 'all' && activeSubject !== 'chem')) return raw;
    if (/^(can|sqrt|log|ln|lim|sin|cos|tan|cot|spb|spbs|pbd|pbs|pt|inf|vocung)$/i.test(raw)) return raw;
    // Khi đang ở môn Hóa, nếu gõ đúng ký hiệu nguyên tố viết thường (vd: fe, zn, cu, na, cl, br, ag...) thì luôn chuẩn hóa
    const exactEl = Object.keys(ATOMIC_MASS).find(el => el.toLowerCase() === raw.toLowerCase());
    if (activeSubject === 'chem' && exactEl) return exactEl;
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
          // Nếu đang ở môn Hóa và chữ 'n' đứng đầu công thức (vd: n2, no2, nh3, naoh...) thì viết hoa thành Nitơ 'N'
          const isLeadingNitrogen = ch === 'n' && i === 0 && activeSubject === 'chem';
          if (ATOMIC_MASS[oneUpper] || /^[nmkxyzR]$/.test(ch)) {
            out += (!isLeadingNitrogen && /^[nmkxyz]$/.test(ch)) ? ch.toLowerCase() : oneUpper;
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
    if (!/^[A-Z\(]/.test(clean)) return null;

  function getValenceElectronConfig(z) {
    if (!z || z < 1 || z > 118) return '';
    // Trật tự mức năng lượng Klechkowski + số e tối đa từng phân lớp
    const orbitals = [
      ['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2], ['3p', 6],
      ['4s', 2], ['3d', 10], ['4p', 6], ['5s', 2], ['4d', 10], ['5p', 6],
      ['6s', 2], ['4f', 14], ['5d', 10], ['6p', 6],
      ['7s', 2], ['5f', 14], ['6d', 10], ['7p', 6]
    ];
    let rem = z;
    const filled = {};
    for (const [orb, cap] of orbitals) {
      if (rem <= 0) break;
      const take = Math.min(rem, cap);
      filled[orb] = take;
      rem -= take;
    }

    // Hiệu chỉnh các nguyên tố ngoại lệ (bão hòa / bán bão hòa d, f)
    const exceptions = {
      24: { '3d': 5, '4s': 1 },   // Cr
      29: { '3d': 10, '4s': 1 },  // Cu
      41: { '4d': 4, '5s': 1 },   // Nb
      42: { '4d': 5, '5s': 1 },   // Mo
      44: { '4d': 7, '5s': 1 },   // Ru
      45: { '4d': 8, '5s': 1 },   // Rh
      46: { '4d': 10, '5s': 0 },  // Pd
      47: { '4d': 10, '5s': 1 },  // Ag
      57: { '5d': 1, '4f': 0 },   // La
      58: { '4f': 1, '5d': 1 },   // Ce
      64: { '4f': 7, '5d': 1 },   // Gd
      78: { '5d': 9, '6s': 1 },   // Pt
      79: { '5d': 10, '6s': 1 },  // Au
      89: { '6d': 1, '5f': 0 },   // Ac
      90: { '6d': 2, '5f': 0 },   // Th
      91: { '5f': 2, '6d': 1 },   // Pa
      92: { '5f': 3, '6d': 1 },   // U
      93: { '5f': 4, '6d': 1 },   // Np
      96: { '5f': 7, '6d': 1 },   // Cm
      103: { '5f': 14, '6d': 0, '7p': 1 } // Lr
    };
    if (exceptions[z]) {
      for (const [k, v] of Object.entries(exceptions[z])) {
        if (v === 0) delete filled[k];
        else filled[k] = v;
      }
    }

    // Sắp xếp theo số lớp (n) rồi đến phân lớp (s, p, d, f)
    const subOrder = { s: 1, p: 2, d: 3, f: 4 };
    const sortedOrbs = Object.keys(filled).sort((a, b) => {
      const na = parseInt(a[0], 10), nb = parseInt(b[0], 10);
      if (na !== nb) return na - nb;
      return subOrder[a[1]] - subOrder[b[1]];
    });

    // Lấy 2 phân lớp đuôi cuối cùng trong cấu hình electron (nếu chỉ có 1 phân lớp như H, He thì lấy 1)
    const tail = sortedOrbs.slice(-2);

    const toSup = num => String(num).split('').map(d => SUP_MAP[d] || d).join('');
    return tail.map(o => `${o}${toSup(filled[o])}`).join(' ');
  }

    // Kiểm tra đơn chất (chỉ gồm 1 loại nguyên tố, vd: Fe, Cu, O2, N2, Cl2, O3, P4, S8)
    const singleElMatch = clean.match(/^([A-Z][a-z]?)(\d*)$/);
    if (singleElMatch && Object.prototype.hasOwnProperty.call(ATOMIC_MASS, singleElMatch[1])) {
      const sym = singleElMatch[1];
      const count = singleElMatch[2] ? parseInt(singleElMatch[2], 10) : 1;
      if (count === 1 && sym.length === 1 && activeSubject !== 'chem') return null;
      const mTotal = ATOMIC_MASS[sym] * count;
      const mVal = Number.isInteger(mTotal) ? mTotal : Number(mTotal.toFixed(1));
      const z = ATOMIC_Z[sym];
      const eTail = getValenceElectronConfig(z);
      return `${mVal} · ${eTail}`;
    }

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

    // 1. Nhóm gốc axit hữu cơ / este đa chức đứng trước: vd c17h35coo)3c3h5 hoặc c17h35coo)c3h5 -> (C17H35COO)3C3H5
    s = s.replace(/^([A-Za-z0-9]+COO)\)(\d*)(C3H5|C2H4|C3H6|CH2)$/i, (_, acid, num, alc) => {
      const autoSub = num || (/^C3H5$/i.test(alc) ? '3' : (/^(C2H4|C3H6|CH2)$/i.test(alc) ? '2' : ''));
      return `(${acid})${autoSub}${alc}`;
    });

    // 2. Nhóm gốc + số/chữ bất kỳ ở đầu bị thiếu ngoặc mở: vd ch3coo)2ca, c15h31coo)3c3h5, c2h4)n
    s = s.replace(/^([A-Za-z0-9]+)\)(\d+[A-Za-z0-9]*|[nmk])$/i, '($1)$2');

    // 3. Nhóm vô cơ ở cuối bị thiếu ngoặc mở: vd feoh)3, caoh)2, al2so4)3, cu(no3)2
    s = s.replace(/^([A-Za-z]{1,2}\d*)(OH|NO3|SO4|CO3|PO4|HCO3|HSO4|NH4|CH3COO|HCOO)\)(\d+)$/i, '$1($2)$3');

    // 4. Nhóm NH4 đứng đầu bị thiếu ngoặc mở: vd nh4)2so4, nh4)2co3
    s = s.replace(/^(NH4)\)(\d+[A-Za-z0-9]+)$/i, '($1)$2');

    return s;
  }

  const UNICODE_FRACS_MAP = {
    '1/2': '½', '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾',
    '1/5': '⅕', '2/5': '⅖', '3/5': '⅗', '4/5': '⅘', '1/6': '⅙', '5/6': '⅚',
    '1/7': '⅐', '1/8': '⅛', '3/8': '⅜', '5/8': '⅝', '7/8': '⅞', '1/9': '⅑', '1/10': '⅒'
  };

  function hasRealMathFraction(text) {
    if (!text || !text.includes('/')) return false;
    const cleaned = String(text).replace(/(?:ngày|mùng|tháng|hôm|sáng|chiều|tối|đêm|vào)?\s*\b\d{1,2}\s*\/\s*\d{1,2}(?:\s*\/\s*\d{2,4})?\b/gi, ' ');
    return /(\([^()\n]+\)|[A-Za-z0-9⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]+)\s*\/\s*(\([^()\n]+\)|[A-Za-z0-9⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]+)/.test(cleaned);
  }

  function formatCleanFractionText(text) {
    if (!text || !text.includes('/')) return text;
    return text.replace(/(\([^()\n]+\)|[A-Za-z0-9²³⁴⁵⁶⁷⁸⁹⁰¹ⁿ]+)\s*\/\s*(\([^()\n]+\)|[A-Za-z0-9²³⁴⁵⁶⁷⁸⁹⁰¹ⁿ]+)/g, (full, num, den) => {
      if (/^(m|km|cm|mm|dm|mol|g|kg|l|ml|dvC|đvC)$/i.test(num) && /^(s|h|ph|phút|giờ|l|ml|mol)$/i.test(den)) return full;
      const nFmt = formatScientificText(num).trim();
      const dFmt = formatScientificText(den).trim();
      return `${nFmt}/${dFmt}`;
    });
  }

  const SUB_TO_NORM = { '₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9' };
  const SUP_TO_NORM = { '⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','₆':'6','⁷':'7','⁸':'8','⁹':'9','⁺':'+','⁻':'-' };

  function parseSpeciesAtoms(rawSpecies) {
    let s = rawSpecies
      .replace(/[₀-₉]/g, c => SUB_TO_NORM[c] || c)
      .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/g, c => SUP_TO_NORM[c] || c)
      .replace(/^[0-9]+/, '').replace(/[↑↓]/g, '').trim();
    if (!s) return null;
    if (/^e-?$/i.test(s)) return { cleanFormula: 'e-', atoms: { _Q: -1 } };

    let charge = 0, formulaBody = s;
    const chargeMatch = s.match(/\^?(\d*)([+-])$/);
    if (chargeMatch && !/\d$/.test(s)) {
      const mag = chargeMatch[1] ? parseInt(chargeMatch[1], 10) : 1;
      charge = chargeMatch[2] === '+' ? mag : -mag;
      formulaBody = s.slice(0, chargeMatch.index);
    }

    const normalizedBody = normalizeChemCase(autoFixBrackets(formulaBody));
    const parts = normalizedBody.split(/[\.·]/);
    const totalAtoms = {};

    for (const part of parts) {
      if (!part) return null;
      const multMatch = part.match(/^(\d+)(.+)$/);
      const partMult = multMatch ? parseInt(multMatch[1], 10) : 1;
      const body = multMatch ? multMatch[2] : part;
      const stack = [{}];
      let i = 0, hasEl = false;
      while (i < body.length) {
        const ch = body[i];
        if (ch === '(' || ch === '[') { stack.push({}); i++; }
        else if (ch === ')' || ch === ']') {
          if (stack.length <= 1) return null;
          i++;
          let numStr = '';
          while (i < body.length && /\d/.test(body[i])) numStr += body[i++];
          const mult = numStr ? parseInt(numStr, 10) : 1;
          const popped = stack.pop();
          for (const [el, cnt] of Object.entries(popped)) stack[stack.length - 1][el] = (stack[stack.length - 1][el] || 0) + cnt * mult;
        } else if (/[A-Z]/.test(ch)) {
          let sym = ch; i++;
          if (i < body.length && /[a-z]/.test(body[i])) sym += body[i++];
          if (!Object.prototype.hasOwnProperty.call(ATOMIC_MASS, sym)) return null;
          let numStr = '';
          while (i < body.length && /\d/.test(body[i])) numStr += body[i++];
          stack[stack.length - 1][sym] = (stack[stack.length - 1][sym] || 0) + (numStr ? parseInt(numStr, 10) : 1);
          hasEl = true;
        } else return null;
      }
      if (stack.length !== 1 || !hasEl) return null;
      for (const [el, cnt] of Object.entries(stack[0])) totalAtoms[el] = (totalAtoms[el] || 0) + cnt * partMult;
    }
    if (charge !== 0) totalAtoms._Q = charge;
    const chargeSuffix = charge !== 0 ? `^${Math.abs(charge) > 1 ? Math.abs(charge) : ''}${charge > 0 ? '+' : '-'}` : '';
    return { cleanFormula: normalizedBody + chargeSuffix, atoms: totalAtoms };
  }

  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; }
  function lcm(a, b) { return (a && b) ? Math.abs(a * b) / gcd(a, b) : 0; }

  function solveNullSpace(matrix) {
    const rows = matrix.length, cols = matrix[0].length;
    const M = matrix.map(r => r.map(v => [v, 1]));
    const norm = ([n, d]) => { if (!n) return new Array(0, 1); if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return new Array(n / g, d / g); };
    const sub = ([n1, d1], [n2, d2]) => norm([n1 * d2 - n2 * d1, d1 * d2]);
    const mul = ([n1, d1], [n2, d2]) => norm([n1 * n2, d1 * d2]);
    const div = ([n1, d1], [n2, d2]) => norm([n1 * d2, d1 * n2]);

    let pivotRow = 0; const pivotCols = [];
    for (let col = 0; col < cols && pivotRow < rows; col++) {
      let sel = -1;
      for (let r = pivotRow; r < rows; r++) if (M[r][col][0] !== 0) { sel = r; break; }
      if (sel === -1) continue;
      [M[pivotRow], M[sel]] = [M[sel], M[pivotRow]];
      const pv = M[pivotRow][col];
      for (let c = col; c < cols; c++) M[pivotRow][c] = div(M[pivotRow][c], pv);
      for (let r = 0; r < rows; r++) {
        if (r !== pivotRow && M[r][col][0] !== 0) {
          const f = M[r][col];
          for (let c = col; c < cols; c++) M[r][c] = sub(M[r][c], mul(f, M[pivotRow][c]));
        }
      }
      pivotCols.push(col); pivotRow++;
    }
    const freeCols = [];
    for (let c = 0; c < cols; c++) if (!pivotCols.includes(c)) freeCols.push(c);
    if (freeCols.length !== 1) return null;

    const freeCol = freeCols[0], sol = Array(cols).fill(new Array(0, 1));
    sol[freeCol] = new Array(1, 1);
    for (let r = 0; r < pivotCols.length; r++) sol[pivotCols[r]] = [-M[r][freeCol][0], M[r][freeCol][1]];
    let commonDen = 1;
    for (const [, d] of sol) commonDen = lcm(commonDen, d);
    const ints = sol.map(([n, d]) => (n * commonDen) / d);
    if (ints.some(v => v <= 0 || !Number.isInteger(v))) return null;
    const gAll = ints.reduce((a, b) => gcd(a, b));
    return ints.map(v => v / gAll);
  }

  function detectReactionDirection(leftList, rightList, userArrow) {
    if (userArrow && /<=>|<->|⇌|↔/.test(userArrow)) return { arrow: '⇌', isReversible: true };
    const L = new Set(leftList.map(x => x.cleanFormula.toUpperCase()));
    const R = new Set(rightList.map(x => x.cleanFormula.toUpperCase()));
    const hasAll = (set, arr) => arr.every(x => set.has(x));
    const revPairs = [
      [['N2', 'H2'], ['NH3']], [['SO2', 'O2'], ['SO3']], [['H2', 'I2'], ['HI']],
      [['NO2'], ['N2O4']], [['CO', 'H2O'], ['CO2', 'H2']], [['CACO3'], ['CAO', 'CO2']],
      [['CL2', 'H2O'], ['HCL', 'HCLO']], [['CO2', 'H2O'], ['H2CO3']], [['SO2', 'H2O'], ['H2SO3']],
      [['NH3', 'H2O'], ['NH4^+', 'OH^-']], [['CH3COOH'], ['CH3COO^-', 'H^+']], [['HF'], ['H^+', 'F^-']], [['H2S'], ['H^+', 'HS^-']]
    ];
    for (const [a, b] of revPairs) if ((hasAll(L, a) && hasAll(R, b)) || (hasAll(L, b) && hasAll(R, a))) return { arrow: '⇌', isReversible: true };
    const hasH2O = R.has('H2O') || L.has('H2O');
    const hasCOOH = [...L, ...R].some(f => f.includes('COOH'));
    const hasOH = [...L, ...R].some(f => f.endsWith('OH') && !/^(NAOH|KOH|CA\(OH\)2|BA\(OH\)2|MG\(OH\)2|FE\(OH\)[23]|AL\(OH\)3|CU\(OH\)2|ZN\(OH\)2)$/.test(f));
    if (hasH2O && hasCOOH && hasOH) return { arrow: '⇌', isReversible: true };
    return { arrow: '→', isReversible: false };
  }

  function tryBalanceChemEquation(rawLine) {
    if (activeSubject !== 'all' && activeSubject !== 'chem') return null;
    const prefixMatch = String(rawLine || '').match(/^(.*?[:：]\s*)?([^:：\n]+)$/);
    const leadingText = prefixMatch?.[1] || '';
    const eqCandidate = (prefixMatch?.[2] || rawLine).trim();
    const arrowMatch = eqCandidate.match(/^(.+?)\s*(<=>|<->|⇌|↔|->|=>|→|=)\s*(.*)$/);
    if (!arrowMatch) return null;

    const leftRaw = arrowMatch[1].split('+').map(s => s.trim()).filter(Boolean);
    const rightRaw = (arrowMatch[3] || '').split('+').map(s => s.trim()).filter(Boolean);
    if (leftRaw.length < 1 || leftRaw.length + rightRaw.length > 10) return null;

    const leftParsed = leftRaw.map(parseSpeciesAtoms);
    if (leftParsed.some(x => !x)) return null;

    // Nếu người dùng mới gõ vế trái + mũi tên (chưa gõ vế phải) -> tự gợi ý sản phẩm & chiều phản ứng
    if (rightRaw.length === 0) {
      const LSet = new Set(leftParsed.map(x => x.cleanFormula.toUpperCase()));
      const LStr = leftParsed.map(sp => formatScientificText(sp.cleanFormula)).join(' + ');

      // 1. Phản ứng este hóa: Axit (-COOH) + Ancol (-OH) ⇌ Este + H2O
      const acidSp = leftParsed.find(x => /COOH$/i.test(x.cleanFormula));
      const alcSp = leftParsed.find(x => /OH$/i.test(x.cleanFormula) && !/COOH$/i.test(x.cleanFormula) && !/^(NAOH|KOH|CA\(OH\)2|BA\(OH\)2|MG\(OH\)2|FE\(OH\)[23]|AL\(OH\)3|CU\(OH\)2|ZN\(OH\)2)$/i.test(x.cleanFormula));
      if (acidSp && alcSp && leftParsed.length === 2) {
        const rAcid = acidSp.cleanFormula.slice(0, -4);
        const rAlc = alcSp.cleanFormula.slice(0, -2);
        const ester = formatScientificText(`${rAcid}COO${rAlc}`);
        return {
          fullEquation: `${leadingText}${LStr} ⇌ ${ester} + H₂O`,
          altEquation: `${leadingText}${LStr} → ${ester} + H₂O`,
          isReversible: true
        };
      }

      // 2. Các cặp chất tham gia phản ứng thuận nghịch (2 chiều) phổ biến
      const leftRevPredict = [
        { l: ['N2', 'H2'], eq: 'N₂ + 3H₂ ⇌ 2NH₃', alt: 'N₂ + 3H₂ → 2NH₃' },
        { l: ['SO2', 'O2'], eq: '2SO₂ + O₂ ⇌ 2SO₃', alt: '2SO₂ + O₂ → 2SO₃' },
        { l: ['H2', 'I2'], eq: 'H₂ + I₂ ⇌ 2HI', alt: 'H₂ + I₂ → 2HI' },
        { l: ['CO', 'H2O'], eq: 'CO + H₂O ⇌ CO₂ + H₂', alt: 'CO + H₂O → CO₂ + H₂' },
        { l: ['CL2', 'H2O'], eq: 'Cl₂ + H₂O ⇌ HCl + HClO', alt: 'Cl₂ + H₂O → HCl + HClO' },
        { l: ['CO2', 'H2O'], eq: 'CO₂ + H₂O ⇌ H₂CO₃', alt: 'CO₂ + H₂O → H₂CO₃' },
        { l: ['SO2', 'H2O'], eq: 'SO₂ + H₂O ⇌ H₂SO₃', alt: 'SO₂ + H₂O → H₂SO₃' },
        { l: ['NO2'], eq: '2NO₂ ⇌ N₂O₄', alt: '2NO₂ → N₂O₄' },
        { l: ['N2O4'], eq: 'N₂O₄ ⇌ 2NO₂', alt: 'N₂O₄ → 2NO₂' },
        { l: ['CH3COOH'], eq: 'CH₃COOH ⇌ CH₃COO⁻ + H⁺', alt: 'CH₃COOH → CH₃COO⁻ + H⁺' }
      ];
      for (const p of leftRevPredict) {
        if (p.l.length === LSet.size && p.l.every(x => LSet.has(x))) {
          return { fullEquation: `${leadingText}${p.eq}`, altEquation: `${leadingText}${p.alt}`, isReversible: true };
        }
      }
      return null;
    }

    const rightParsed = rightRaw.map(parseSpeciesAtoms);
    if (leftParsed.some(x => !x) || rightParsed.some(x => !x)) return null;

    const elements = new Set();
    [...leftParsed, ...rightParsed].forEach(sp => Object.keys(sp.atoms).forEach(el => elements.add(el)));
    const matrix = [...elements].map(el => [...leftParsed.map(sp => sp.atoms[el] || 0), ...rightParsed.map(sp => -(sp.atoms[el] || 0))]);
    const coeffs = solveNullSpace(matrix);
    if (!coeffs) return null;

    const dir = detectReactionDirection(leftParsed, rightParsed, arrowMatch[2]);
    const fmtSide = (list, off) => list.map((sp, i) => (coeffs[off + i] > 1 ? coeffs[off + i] : '') + formatScientificText(sp.cleanFormula)).join(' + ');
    const LStr = fmtSide(leftParsed, 0), RStr = fmtSide(rightParsed, leftParsed.length);

    return {
      fullEquation: `${leadingText}${LStr} ${dir.arrow} ${RStr}`,
      altEquation: `${leadingText}${LStr} ${dir.isReversible ? '→' : '⇌'} ${RStr}`,
      isReversible: dir.isReversible
    };
  }

  function formatScientificText(text) {
    return autoFixBrackets(String(text || '').replace(/([A-Za-zÀ-ỹ]+)\u20D7/g, 'vec($1)'))
      .replace(/<=>|<->|↔/g, '⇌').replace(/->/g, '→').replace(/=>/g, '⇒')
      .replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/!=/g, '≠').replace(/\+-/g, '±')
      .replace(/(\d+(?:[.,]\d+)?)\s*oC\b/g, '$1°C')
      .replace(/(\d+(?:[.,]\d+)?)\s*do\b/gi, '$1°')
      .replace(/\b(m\/s|cm|dm|mm|km|m)([23])\b/g, (_, unit, p) => unit + (SUP_MAP[p] || p))
      .replace(/(?:căn|can|sqrt)\s*bậc\s*(ba|hai|\d+|n)\s*(?:của)?\s*/gi, (_, degree) => {
        if (/^hai$/i.test(degree)) return '√';
        return (/^ba$/i.test(degree) ? '3' : degree) + '√';
      })
      .replace(/(^|[^A-Za-zÀ-ỹ0-9]|[0-9]+)(căn|can|sqrt)\s*(?=[0-9(a-zA-Z]|$)/gi, '$1√')
      .replace(/_([0-9a-zA-Z+-]+)/g, (_, sub) => sub.split('').map(c => SUB_MAP[c] || SUB_MAP[c.toLowerCase()] || c).join(''))
      .replace(/\^([0-9a-zA-Z+-]+)/g, (_, exp) => exp.split('').map(c => SUP_MAP[c] || SUP_MAP[c.toLowerCase()] || c).join(''))
      .replace(/([A-Za-z\)])(\d?)([+-])$/g, (full, prefix, chargeNum, sign) => {
        if (activeSubject !== 'chem' && activeSubject !== 'all') return full;
        return prefix + (SUP_MAP[chargeNum] || '') + (SUP_MAP[sign] || sign);
      })
      .replace(/([CHON])((?:\d*[xynmtz](?:[+-]\d+)?)+)(?=[A-Z\(\)]|$)/g, (full, el, subExpr) => {
        if (activeSubject !== 'chem' && activeSubject !== 'all') return full;
        const subMapExt = Object.assign({}, SUB_MAP, { 'z': '₂', 'y': 'ᵧ' });
        return el + subExpr.split('').map(c => subMapExt[c] || c).join('');
      })
      .replace(/\)([nmk])(?![A-Za-z])/g, (full, sub) => {
        if (activeSubject !== 'chem' && activeSubject !== 'all') return full;
        return ')' + (SUB_MAP[sub] || sub);
      })
      .replace(/([A-Za-z\)\]])(\d+)/g, (full, prefix, nums, offset, str) => {
        if (activeSubject !== 'chem' && activeSubject !== 'all') return full;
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
    { key: 'delta', value: 'δ', subject: 'all' },
    { key: 'alpha', value: 'α', subject: 'all' },
    { key: 'beta', value: 'β', subject: 'all' },
    { key: 'gamma', value: 'γ', subject: 'all' },
    { key: 'gama', value: 'γ', subject: 'all' },
    { key: 'Gamma', value: 'Γ', subject: 'all' },
    { key: 'sigma', value: 'σ', subject: 'all' },
    { key: 'Sigma', value: 'Σ', subject: 'all' },
    { key: 'theta', value: 'θ', subject: 'all' },
    { key: 'epsilon', value: 'ε', subject: 'all' },
    { key: 'eta', value: 'η', subject: 'all' },
    { key: 'tau', value: 'τ', subject: 'all' },
    { key: 'psi', value: 'ψ', subject: 'all' },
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
        const fixVec = s => s.replace(/([A-Za-zÀ-ỹ]+)\u20D7/g, 'vec($1)');
        const k = fixVec(body.slice(0, idx).trim());
        const v = fixVec(body.slice(idx + 1).trim());
        if (k && v) customItems.push({ key: k, value: v, subject });
      }
    });
    KEYWORD_LIST.unshift(...customItems);
  }

  const SUBJECT_FILES = {
    all: './faster_text/keywords_all.txt',
    math: './faster_text/keywords_math.txt',
    phys: './faster_text/keywords_phys.txt',
    chem: './faster_text/keywords_chem.txt',
    bio: './faster_text/keywords_bio.txt',
    lit: './faster_text/keywords_lit.txt',
    eng: './faster_text/keywords_eng.txt',
    hist: './faster_text/keywords_hist.txt',
    geo: './faster_text/keywords_geo.txt',
    civic: './faster_text/keywords_civic.txt',
    tin: './faster_text/keywords_tin.txt',
    tech: './faster_text/keywords_tech.txt',
    defense: './faster_text/keywords_defense.txt',
    music: './faster_text/keywords_music.txt',
    art: './faster_text/keywords_art.txt',
    pe: './faster_text/keywords_pe.txt'
  };
  const loadedSubjectFiles = new Set();

  function loadSubjectKeywords(sub) {
    const file = SUBJECT_FILES[sub];
    if (!file || loadedSubjectFiles.has(file)) return;
    loadedSubjectFiles.add(file);
    if (Array.isArray(window._QC_ALL_KW) && window._QC_ALL_KW.length > 0) return;

    const sc = document.createElement('script');
    sc.src = file;
    sc.onload = () => {
      if (window.QC_KEYWORDS) {
        parseKeywordsText(window.QC_KEYWORDS);
        if (Array.isArray(window._QC_ALL_KW)) window._QC_ALL_KW.length = 0;
        if (activeInput) findMatches(activeInput);
      }
    };
    sc.onerror = () => {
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

  if (Array.isArray(window._QC_ALL_KW) && window._QC_ALL_KW.length) {
    parseKeywordsText(window._QC_ALL_KW.join('\n'));
  } else if (window.QC_KEYWORDS) {
    parseKeywordsText(window.QC_KEYWORDS);
  }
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
    .qc-math-live-preview {
      position: fixed; z-index: 99998; padding: 8px 14px;
      border-radius: 12px; border: 1px solid var(--primary, #38bdf8);
      background: var(--surface, #151a27); color: var(--ink, #f8fafc);
      box-shadow: 0 12px 30px rgba(0,0,0,.48);
      font-size: 15px; line-height: 1.8; pointer-events: none;
      max-width: min(560px, calc(100vw - 24px)); overflow-x: auto;
    }
    .qc-math-live-preview[hidden] { display: none !important; }
    .qc-math-live-label {
      display: block; font-size: 10.5px; font-weight: 800;
      color: var(--primary, #38bdf8); margin-bottom: 3px; letter-spacing: .03em;
    }
    .qc-rich-input-overlay {
      position: absolute; inset: 0; z-index: 4;
      padding: 13px 14px; border-radius: inherit;
      background: var(--paper, #0b0d14); color: var(--ink, #f8fafc);
      font-size: 15px; line-height: 1.9; overflow-y: auto;
      cursor: text; white-space: pre-wrap; word-wrap: break-word;
    }
    .qc-rich-input-overlay:focus {
      outline: none;
      box-shadow: inset 0 0 0 1.5px var(--primary, #38bdf8);
    }
    /* Dấu căn có chiều cao ổn định, không co giãn theo baseline của từng dòng. */
    .rich-sqrt {
      display: inline-flex !important;
      align-items: stretch !important;
      vertical-align: baseline !important;
      line-height: 1.18 !important;
      margin: 0 2px !important;
      position: relative !important;
      transform: translateY(-0.04em) !important;
      white-space: nowrap !important;
    }
    .rich-sqrt-sign {
      display: inline-flex !important;
      align-items: stretch !important;
      align-self: stretch !important;
      width: 0.62em !important;
      min-width: 0.62em !important;
      flex: 0 0 0.62em !important;
      height: auto !important;
      min-height: 1.18em !important;
      color: inherit !important;
      font-size: 1em !important;
      line-height: 1.18 !important;
      overflow: hidden !important;
      user-select: none !important;
      background-color: currentColor !important;
      -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 20' preserveAspectRatio='none'%3E%3Cpath d='M0.5 11.5 L3.2 11.5 L5.8 18.8 L11.5 1.2 L12 1.2' fill='none' stroke='%23000' stroke-width='1.85' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat center / 100% 100% !important;
      mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 20' preserveAspectRatio='none'%3E%3Cpath d='M0.5 11.5 L3.2 11.5 L5.8 18.8 L11.5 1.2 L12 1.2' fill='none' stroke='%23000' stroke-width='1.85' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat center / 100% 100% !important;
      transform: none !important;
      margin: 0 !important;
    }
    .rich-sqrt-body {
      display: inline-block !important;
      align-self: stretch !important;
      border-top: 1.55px solid currentColor !important;
      padding: 0.02em 0.18em 0 0.08em !important;
      margin-top: 0 !important;
      line-height: 1.18 !important;
    }


    .qc-rich-input-overlay .rich-frac-num,
    .qc-rich-input-overlay .rich-frac-den,
    .qc-rich-input-overlay .rich-sqrt-body {
      min-width: 12px;
      outline: none;
      border-radius: 0 !important;
      box-shadow: none !important;
      background: transparent !important;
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

  const livePreview = document.createElement('div');
  livePreview.className = 'qc-math-live-preview';
  livePreview.hidden = true;
  document.body.append(livePreview);

  let activeInput = null;
  let currentMatches = [];
  let currentPrefixStart = 0;
  let selectedIndex = 0;

  function hideAll() {
    mirror.hidden = true;
    popup.hidden = true;
    livePreview.hidden = true;
    currentMatches = [];
  }

  function activateInline2FloorView(input) {
    if (!input || typeof window.renderRichText !== 'function') return;
    const parent = input.parentElement;
    if (!parent) return;
    if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';

    let overlay = parent.querySelector('.qc-rich-input-overlay[data-for="' + (input.id || 'q') + '"]');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'qc-rich-input-overlay rich-text';
      overlay.dataset.for = input.id || 'q';
      overlay.title = 'Nhấn vào đây để tiếp tục sửa công thức';
      overlay.addEventListener('mousedown', e => {
        e.preventDefault();
        overlay.remove();
        input.focus();
      });
      parent.append(overlay);
    }
    const r = input.getBoundingClientRect(), pr = parent.getBoundingClientRect();
    Object.assign(overlay.style, {
      top: (r.top - pr.top) + 'px',
      left: (r.left - pr.left) + 'px',
      width: r.width + 'px',
      height: r.height + 'px',
      bottom: 'auto',
      right: 'auto'
    });
    overlay.innerHTML = window.renderRichText(input.value);
    input.blur();
  }

  function syncOverlayToTextarea(overlay, input) {
    if (!overlay || !input) return;
    const clone = overlay.cloneNode(true);
    clone.querySelectorAll('.rich-sqrt').forEach(sq => {
      const body = sq.querySelector('.rich-sqrt-body')?.textContent?.trim() || '';
      if (!body) { sq.remove(); return; }
      sq.replaceWith(body.length > 1 ? `√(${body})` : `√${body}`);
    });
    clone.querySelectorAll('.rich-frac').forEach(fr => {
      const num = fr.querySelector('.rich-frac-num')?.textContent?.trim() || '';
      const den = fr.querySelector('.rich-frac-den')?.textContent?.trim() || '';
      if (!num && !den) { fr.remove(); return; }
      const wrapNum = /[+\-*/\s]/.test(num) ? `(${num})` : num;
      const wrapDen = /[+\-*/\s]/.test(den) ? `(${den})` : den;
      fr.replaceWith(`${wrapNum}/${wrapDen}`);
    });
    input.value = clone.innerText.replace(/\u00A0/g, ' ').replace(/\s+$/, '');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function makeFractionsEditable(root) {
    root.querySelectorAll('.rich-frac').forEach(fr => {
      fr.contentEditable = 'false';
      const n = fr.querySelector('.rich-frac-num');
      const d = fr.querySelector('.rich-frac-den');
      if (n) n.contentEditable = 'true';
      if (d) d.contentEditable = 'true';
    });
    root.querySelectorAll('.rich-sqrt').forEach(sq => {
      sq.contentEditable = 'false';
      const b = sq.querySelector('.rich-sqrt-body');
      if (b) {
        b.contentEditable = 'true';
        b.style.outline = 'none';
      }
    });
  }
  function activateInline2FloorView(input) {
    if (!input || typeof window.renderRichText !== 'function') return;
    const parent = input.parentElement;
    if (!parent) return;
    if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';

    let overlay = parent.querySelector('.qc-rich-input-overlay[data-for="' + (input.id || 'q') + '"]');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'qc-rich-input-overlay rich-text';
      overlay.contentEditable = 'true';
      overlay.spellcheck = false;
      overlay.dataset.for = input.id || 'q';
      overlay._targetInput = input;

      let overlayComposing = false, lastSyncedVal = '';
      const safeSyncOverlay = () => {
        syncOverlayToTextarea(overlay, input);
        lastSyncedVal = input.value;
      };
      overlay.addEventListener('compositionstart', () => {
        overlayComposing = true;
        overlay._pendingFrac = null;
        popup.hidden = true;
      });
      overlay.addEventListener('compositionend', () => {
        overlayComposing = false;
        setTimeout(() => {
          safeSyncOverlay();
          handleOverlayTyping(overlay);
        }, 0);
      });
      overlay.addEventListener('input', (ev) => {
        if (overlayComposing || ev.isComposing || (ev.inputType && ev.inputType.startsWith('insertComposition'))) return;
        safeSyncOverlay();
        handleOverlayTyping(overlay);
      });
      overlay.addEventListener('keydown', e => {
        if (e.key === 'Backspace') {
          const sel = window.getSelection();
          if (sel && sel.isCollapsed) {
            const node = sel.anchorNode;
            const offset = sel.anchorOffset;
            const unwrapWidget = (widget) => {
              e.preventDefault();
              e.stopPropagation();
              const plain = widget.classList.contains('rich-sqrt')
                ? (widget.querySelector('.rich-sqrt-body')?.textContent || '')
                : ((widget.querySelector('.rich-frac-num')?.textContent || '') + '/' + (widget.querySelector('.rich-frac-den')?.textContent || ''));
              const cleanPlain = plain.replace(/\u00A0/g, '').replace(/^\/|\/$/g, '');
              const txtNode = document.createTextNode(cleanPlain);
              widget.replaceWith(txtNode);
              const r = document.createRange();
              r.setStart(txtNode, txtNode.length);
              r.collapse(true);
              sel.removeAllRanges();
              sel.addRange(r);
              syncOverlayToTextarea(overlay, input);
            };
            // Trường hợp 1: Con trỏ đang nằm ngay sau thẻ .rich-sqrt hoặc .rich-frac (kể cả sau dấu cách \u00A0)
            let prevWidget = null;
            if (node && node.nodeType === 3) {
              const beforeText = node.textContent.slice(0, offset).replace(/\u00A0/g, '');
              if (beforeText.length === 0 && node.previousSibling && node.previousSibling.nodeType === 1 && node.previousSibling.matches('.rich-sqrt, .rich-frac')) {
                prevWidget = node.previousSibling;
              }
            } else if (node && node.nodeType === 1 && offset > 0) {
              const prevEl = node.childNodes[offset - 1];
              if (prevEl && prevEl.nodeType === 1 && prevEl.matches('.rich-sqrt, .rich-frac')) prevWidget = prevEl;
            }
            if (prevWidget) { unwrapWidget(prevWidget); return; }

            // Trường hợp 2: Con trỏ đang nằm bên trong .rich-sqrt-body ở vị trí đầu tiên (offset === 0) hoặc ruột rỗng
            const insideWidget = (node && node.nodeType === 3 ? node.parentElement : node)?.closest?.('.rich-sqrt, .rich-frac');
            if (insideWidget) {
              const bodyEl = insideWidget.querySelector('.rich-sqrt-body, .rich-frac-num');
              const isAtStart = (offset === 0 && (!node.previousSibling));
              const isEmpty = !insideWidget.textContent.replace(/\u00A0/g, '').trim();
              if (isAtStart || isEmpty) { unwrapWidget(insideWidget); return; }
            }
          }
        }
        if ((e.key === 'Tab' || e.keyCode === 9) && !e.shiftKey) {
          if (!overlay._pendingFrac) handleOverlayTyping(overlay);
          if (!overlay._pendingFrac) return;
          e.preventDefault();
          e.stopPropagation();
          const { node, start, end, formatted } = overlay._pendingFrac;
          overlay._pendingFrac = null;
          popup.hidden = true;

          const before = node.textContent.slice(0, start);
          const after = node.textContent.slice(end);
          const frag = document.createDocumentFragment();
          if (before) frag.append(document.createTextNode(before));

          const temp = document.createElement('span');
          temp.innerHTML = window.renderRichText(formatted);
          makeFractionsEditable(temp);
          while (temp.firstChild) frag.append(temp.firstChild);

          const trail = document.createTextNode(after || '\u00A0');
          frag.append(trail);
          node.replaceWith(frag);

          const range = document.createRange();
          range.setStart(trail, after ? 0 : 1);
          range.collapse(true);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
          syncOverlayToTextarea(overlay, input);
        } else if (e.key === 'Escape') {
          popup.hidden = true;
          overlay._pendingFrac = null;
        }
      });

      parent.append(overlay);
    }
    const r = input.getBoundingClientRect(), pr = parent.getBoundingClientRect();
    Object.assign(overlay.style, {
      top: (r.top - pr.top) + 'px',
      left: (r.left - pr.left) + 'px',
      width: r.width + 'px',
      height: r.height + 'px',
      bottom: 'auto',
      right: 'auto'
    });
    const rawValue = String(input.value || '');
    const requestedCaret = Math.max(0, Math.min(rawValue.length, input.selectionStart ?? rawValue.length));
    const caretMarker = '\uE000';
    const markedValue = rawValue.slice(0, requestedCaret) + caretMarker + rawValue.slice(requestedCaret);

    overlay.innerHTML = window.renderRichText(markedValue) + '\u00A0';
    makeFractionsEditable(overlay);
    livePreview.hidden = true;
    overlay.focus();

    // Đặt con trỏ đúng vị trí cũ thay vì luôn nhảy về cuối ô.
    const walker = document.createTreeWalker(overlay, NodeFilter.SHOW_TEXT);
    let markerNode = null;
    let markerOffset = -1;
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const at = node.textContent.indexOf(caretMarker);
      if (at !== -1) {
        markerNode = node;
        markerOffset = at;
        node.deleteData(at, caretMarker.length);
        break;
      }
    }

    const range = document.createRange();
    if (markerNode) {
      range.setStart(markerNode, markerOffset);
    } else {
      range.selectNodeContents(overlay);
      range.collapse(false);
    }
    range.collapse(true);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  function handleOverlayTyping(overlay) {
    overlay._pendingFrac = null;
    const sel = window.getSelection();
    if (!sel || !sel.isCollapsed || !sel.anchorNode || sel.anchorNode.nodeType !== 3) {
      popup.hidden = true;
      return;
    }
    const textBefore = sel.anchorNode.textContent.slice(0, sel.anchorOffset).replace(/\u00A0/g, ' ');
    const fracMatch = textBefore.match(/((?:\([^()\n]+\)|[A-Za-z0-9⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]+)\s*\/\s*(?:\([^()\n]+\)|[A-Za-z0-9⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]+))$/);
    const sqrtMatch = textBefore.match(/(\d*\s*(?:√|căn|can|sqrt)\s*(?:\([^()\n]+\)|[A-Za-z0-9²³⁴⁵⁶⁷⁸⁹⁰¹ⁿ₀₁₂₃₄₅₆₇₈₉]+))$/i);
    const tokenMatch = textBefore.match(/([^\s\n]+)$/);
    const rawExpr = fracMatch ? fracMatch[1] : (sqrtMatch ? sqrtMatch[1].trimStart() : (tokenMatch ? tokenMatch[1] : ''));
    if (!rawExpr) {
      popup.hidden = true;
      return;
    }
    const bracketFixed = autoFixBrackets(rawExpr);
    const normalizedToken = (activeSubject === 'all' || activeSubject === 'chem')
      ? normalizeChemCase(bracketFixed)
      : bracketFixed;
    const formatted = formatCleanFractionText(formatScientificText(normalizedToken));
    const isVisualBlock = /\/|⁄|√/.test(formatted);
    if (formatted === rawExpr && !isVisualBlock) {
      popup.hidden = true;
      return;
    }
    overlay._pendingFrac = {
      node: sel.anchorNode,
      start: sel.anchorOffset - rawExpr.length,
      end: sel.anchorOffset,
      formatted
    };
    popup.replaceChildren();
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'qc-ac-chip is-active';
    btn.textContent = `${formatted} (Tab)`;
    btn.addEventListener('mousedown', e => {
      e.preventDefault();
      overlay.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', keyCode: 9, bubbles: true }));
    });
    popup.append(btn);
    const rect = overlay.getBoundingClientRect();
    popup.hidden = false;
    popup.style.left = Math.max(12, Math.min(window.innerWidth - 360, rect.left)) + 'px';
    popup.style.top = (rect.bottom + 6) + 'px';
  }

  function applyFullPreviewToInput(input) {
    if (!input) return;
    const val = String(input.value || '');
    const lines = val.split('\n').map(line => {
      const balanced = tryBalanceChemEquation(line);
      if (balanced) return balanced.fullEquation;
      return formatCleanFractionText(formatScientificText(
        line.replace(/[A-Za-z0-9\(\)\.]+/g, tok => (activeSubject === 'all' || activeSubject === 'chem') ? normalizeChemCase(tok) : tok)
      ));
    });
    const finalVal = lines.join('\n');
    input.value = finalVal;
    input.setSelectionRange(finalVal.length, finalVal.length);
    hideAll();
    if (finalVal.includes('⁄') || hasRealMathFraction(finalVal) || finalVal.includes('√')) {
      activateInline2FloorView(input);
    }
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function updateStackedFractionPreview(input) {
    const val = String(input?.value || '');
    const hasFormula = hasRealMathFraction(val) || /(?:√|(?:căn|can|sqrt)(?![A-Za-zÀ-ỹ]))\s*(?:\([^()\n]+\)|[A-Za-z0-9²³⁴⁵⁶⁷⁸⁹⁰¹ⁿ₀₁₂₃₄₅₆₇₈₉]+)/i.test(val) || /[\^_]|->|<=>|<->/.test(val);
    if (!hasFormula || typeof window.renderRichText !== 'function') {
      livePreview.hidden = true;
      return;
    }
    const balanced = tryBalanceChemEquation(val.split('\n').pop());
    const previewSource = balanced ? balanced.fullEquation : formatScientificText(val);
    const rect = input.getBoundingClientRect();

    livePreview.style.pointerEvents = 'auto';
    livePreview.style.cursor = 'pointer';
    livePreview.title = 'Nhấn vào đây (hoặc Shift+Tab) để lấy toàn bộ nội dung này';
    livePreview.innerHTML = `<span class="qc-math-live-label">Xem trước hiển thị 2 tầng (Nhấn để lấy):</span><div class="rich-text">${window.renderRichText(previewSource)}</div>`;
    livePreview.onmousedown = e => {
      e.preventDefault();
      applyFullPreviewToInput(input);
    };

    livePreview.hidden = false;
    const popVisible = !popup.hidden;
    const offsetTop = popVisible ? (popup.getBoundingClientRect().bottom + 6) : (rect.bottom + 6);
    const pvH = livePreview.offsetHeight || 64;
    const top = (offsetTop + pvH <= window.innerHeight - 8) ? offsetTop : Math.max(10, rect.top - pvH - 6);
    livePreview.style.left = Math.max(12, Math.min(window.innerWidth - 380, rect.left)) + 'px';
    livePreview.style.top = top + 'px';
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
    } else if (typedPart.trim().length >= 3) {
      const shortPreview = displayWord.length > 42 ? displayWord.slice(0, 42) + '...' : displayWord;
      suffix = ' → ' + shortPreview;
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
      const extraLabel = m.labelExtra ? ` · ${m.labelExtra}` : (m.mass ? ` · M = ${m.mass}` : '');
      const isSel = idx === selectedIndex;
      btn.classList.toggle('is-active', isSel);
      btn.textContent = isSel
        ? ((m.word !== token || m.word.includes('/') || m.isFullLine) ? `${m.word}${extraLabel} (Tab)` : `${m.word}${extraLabel}`)
        : `${m.word}${extraLabel}`;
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
      if (word.includes('⁄') || hasRealMathFraction(word) || word.includes('√')) {
        activateInline2FloorView(target);
      }
      setTimeout(() => {
        target.dispatchEvent(new Event('input', { bubbles: true }));
        isApplying = false;
        isComposing = false;
      }, 40);
    }, wasComposing ? 15 : 0);
  }

  const TARGET_SELECTOR = 'textarea, input[type="text"], #questionText, .option-copy, .tf-st-input, #textAnswer, #explanation, .option-explanation';

  // Các ô cấu hình xuất đề hoặc hộp thoại tải tệp / nhập JSON không dùng gợi ý từ khóa môn học.
  function isAutocompleteExcluded(target) {
    if (window.__qcBulkImporting) return true;
    if (!target || target.nodeType !== 1 || !target.closest) return false;
    if (target.closest('#exportModal, #qcNekoChatBox, #importModal, #jsonModal, #smartImportModal, [data-no-autocomplete]')) return true;
    const modal = target.closest('.modal, .st-modal, [role="dialog"]');
    if (modal && modal.querySelector('input[type="file"]')) return true;
    return false;
  }

  function findMatches(input) {
    if (!input || isAutocompleteExcluded(input)) {
      if (activeInput === input) activeInput = null;
      hideAll();
      return;
    }
    syncFromDOM();
    const selVal = document.getElementById('qcSubjectSelect')?.value;
    if (selVal === 'all' || selVal === 'off' || selVal === 'none' || (!isSubjectLocked && !autoDetectEnabled)) {
      activeInput = null;
      hideAll();
      return;
    }
    const val = input.value || '';
    const caret = Math.max(input.selectionStart ?? val.length, input.selectionEnd ?? val.length);
    if (!isComposing && input.selectionStart !== input.selectionEnd) return hideAll();

    const textBefore = val.slice(0, caret);
    const fracMatch = textBefore.match(/((?:\([^()\n]+\)|[A-Za-z0-9⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]+)\s*\/\s*(?:\([^()\n]+\)|[A-Za-z0-9⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]+))$/);
    const sqrtMatch = textBefore.match(/(\d*\s*(?:√|căn|can|sqrt)\s*(?:\([^()\n]+\)|[A-Za-z0-9²³⁴⁵⁶⁷⁸⁹⁰¹ⁿ₀₁₂₃₄₅₆₇₈₉]+))$/i);
    const tokenMatch = textBefore.match(/([^\s\n]+)$/);
    const token = fracMatch ? fracMatch[1] : (sqrtMatch ? sqrtMatch[1].trimStart() : (tokenMatch ? tokenMatch.at(0) : ''));
    const currentLine = textBefore.split('\n').pop();
    const lineTrimStart = currentLine.trimStart();

    detectSubjectFromContext(input);
    if (token.length < 1 && lineTrimStart.length < 1) return hideAll();

    const results = [];
    const startIdx = caret - token.length;
    const lineStartIdx = caret - currentLine.length;

    // 1. Gợi ý Cân bằng PTHH & nhận diện phản ứng 1 chiều (→) / 2 chiều (⇌)
    const balancedEq = tryBalanceChemEquation(currentLine);
    if (balancedEq) {
      const dirTag = balancedEq.isReversible ? ' [⇌ 2 chiều]' : ' [→ 1 chiều]';
      results.push({ word: balancedEq.fullEquation, mass: null, labelExtra: `⚖️ Cân bằng${dirTag}`, start: lineStartIdx, isFullLine: true });
      results.push({ word: balancedEq.altEquation, mass: null, labelExtra: balancedEq.isReversible ? 'Đổi thành 1 chiều (→)' : 'Đổi thành 2 chiều (⇌)', start: lineStartIdx, isFullLine: true });
    }

    // (Đã chuyển sang ưu tiên hiển thị chip nguyên tố/công thức kèm M và cấu hình e)

    for (const item of KEYWORD_LIST) {
      if (isSubjectLocked) {
        if (item.subject !== activeSubject && item.subject !== 'all') continue;
      } else if (activeSubject !== 'all' && item.subject !== 'all' && item.subject !== activeSubject) {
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

      if (!matchedTyped && lineTrimStart.length >= 3 && item.key.length > 2 && keyLow.startsWith(lineTrimStart.toLowerCase())) {
        matchedTyped = lineTrimStart;
      }

      if (!matchedTyped && lineTrimStart.length >= 3 && formatted.toLowerCase().startsWith(lineTrimStart.toLowerCase())) {
        matchedTyped = lineTrimStart;
      }

      if (matchedTyped && formatted !== matchedTyped) {
        const finalWord = formatted.toLowerCase().startsWith(matchedTyped.toLowerCase())
          ? matchedTyped + formatted.slice(matchedTyped.length)
          : formatted;

        const mStart = caret - matchedTyped.length;
        if (!results.some(r => r.word === finalWord)) {
          results.push({ word: finalWord, mass: expMass, start: mStart });
          if (results.length >= 4) break;
        }
      }
    }

    const allowChem = (activeSubject === 'chem' || activeSubject === 'all');
    const isLikelyFormula = /[0-9\(\)\+\-\^_\/]/.test(token) || (allowChem && /^[A-Z]/.test(token)) || activeSubject === 'chem';
    if (isLikelyFormula && ((activeSubject === 'chem' && token.length >= 1) || token.length >= 2)) {
      const bracketFixed = autoFixBrackets(token);
      const normalizedToken = allowChem ? normalizeChemCase(bracketFixed) : bracketFixed;
      const directFormatted = formatCleanFractionText(formatScientificText(normalizedToken));
      const directMass = calcMolarMass(normalizedToken);

      const isFractionToken = directFormatted.includes('/') || /⁄/.test(directFormatted);
      const isSqrtToken = /√/.test(directFormatted);
      if ((directFormatted !== token || directMass !== null || isFractionToken || isSqrtToken) && !results.some(r => r.word === directFormatted)) {
        results.push({ word: directFormatted, mass: directMass, start: startIdx });
      }
    }

    if (!results.length) {
      hideAll();
      updateStackedFractionPreview(input);
      return;
    }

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
    updateStackedFractionPreview(input);
  }

  let isComposing = false;
  let isApplying = false;
  document.addEventListener('compositionstart', () => { isComposing = true; });
  document.addEventListener('focusin', e => {
    if (!isAutocompleteExcluded(e.target)) return;
    activeInput = null;
    hideAll();
  });
  document.addEventListener('focusin', e => {
    const target = e.target;
    const questionField = target?.id === 'questionText'
      || target?.closest?.('.qc-rich-input-overlay[data-for="questionText"]');
    // Recalculate when the editor is focused even before the first keystroke.
    // This prevents a previous question's subject from lingering on an empty prompt.
    if (questionField && !isSubjectLocked) detectSubjectFromContext(target);
  });
  document.addEventListener('compositionend', e => {
    isComposing = false;
    if (isApplying) return;
    if (isAutocompleteExcluded(e.target)) {
      activeInput = null;
      hideAll();
      return;
    }
    if (e.target.matches?.(TARGET_SELECTOR)) {
      activeInput = e.target;
      findMatches(e.target);
    }
  });
  document.addEventListener('input', e => {
    if (isApplying || !e.isTrusted) {
      hideAll();
      return;
    }
    if (isAutocompleteExcluded(e.target)) {
      activeInput = null;
      hideAll();
      return;
    }
    if (!e.target.matches?.(TARGET_SELECTOR)) return;
    activeInput = e.target;
    findMatches(e.target);
  });
  document.addEventListener('keyup', e => {
    if (isApplying || !e.target.matches?.(TARGET_SELECTOR) || isAutocompleteExcluded(e.target)) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab', 'Escape', 'Shift', 'Control', 'Alt'].includes(e.key)) return;
    activeInput = e.target;
    setTimeout(() => findMatches(e.target), 12);
  });
  document.addEventListener('scroll', e => {
    if (activeInput && e.target === activeInput && !mirror.hidden) {
      mirror.scrollTop = activeInput.scrollTop;
      mirror.scrollLeft = activeInput.scrollLeft;
    }
  }, true);

  document.addEventListener('keydown', e => {
    const curSel = document.getElementById('qcSubjectSelect')?.value;
    if (curSel === 'all' || curSel === 'off' || curSel === 'none' || (!isSubjectLocked && !autoDetectEnabled)) {
      hideAll();
      return;
    }
    if ((e.key === 'Tab' || e.code === 'Tab' || e.keyCode === 9) && !e.shiftKey) {
      const inp = e.target;
      if (inp && inp.matches && inp.matches(TARGET_SELECTOR) && !isAutocompleteExcluded(inp)) {
        const val = inp.value || '';
        const caret = Math.max(inp.selectionStart ?? 0, inp.selectionEnd ?? 0);
        const tailAfter = val.slice(caret).match(/^[A-Za-z0-9⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]+/);
        const realCaret = caret + (tailAfter ? tailAfter[0].length : 0);
        const before = val.slice(0, realCaret);
        const mFrac = before.match(/((?:\([^()\n]+\)|[A-Za-z0-9⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]+)\s*\/\s*(?:\([^()\n]+\)|[A-Za-z0-9⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]+))$/);
        const mSqrt = before.match(/(\d*\s*(?:√|căn|can|sqrt)\s*(?:\([^()\n]+\)|[A-Za-z0-9²³⁴⁵⁶⁷⁸⁹⁰¹ⁿ₀₁₂₃₄₅₆₇₈₉]+))$/i);
        const rawTok = mFrac ? mFrac[1] : (mSqrt ? mSqrt[1].trimStart() : '');
        if (rawTok) {
          e.preventDefault();
          e.stopPropagation();
          isComposing = false;
          inp.blur();
          setTimeout(() => {
            const formatted = formatCleanFractionText(formatScientificText(rawTok));
            const start = realCaret - rawTok.length;
            inp.value = val.slice(0, start) + formatted + val.slice(realCaret);
            const nextPos = start + formatted.length;
            inp.setSelectionRange(nextPos, nextPos);
            hideAll();
            activateInline2FloorView(inp);
            const ov = inp.parentElement?.querySelector('.qc-rich-input-overlay');
            if (ov) {
              const blockDup = (ev) => { ev.preventDefault(); ev.stopImmediatePropagation(); };
              ov.addEventListener('beforeinput', blockDup, true);
              setTimeout(() => ov.removeEventListener('beforeinput', blockDup, true), 90);
            }
            inp.dispatchEvent(new Event('input', { bubbles: true }));
          }, 0);
          return;
        }
      }
    }
    if (isAutocompleteExcluded(e.target)) {
      activeInput = null;
      hideAll();
      return;
    }
    if ((e.key === 'Tab' || e.code === 'Tab' || e.keyCode === 9) && !e.shiftKey) {
      const inp = e.target;
      if (inp && inp.matches && inp.matches(TARGET_SELECTOR)) {
        activeInput = inp;
        if (!currentMatches.length) findMatches(inp);
      }
    }
    if (mirror.hidden && popup.hidden) return;
    if (!activeInput || e.target !== activeInput || !currentMatches.length) return;

    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      if (currentMatches.length > 1 && activeInput.selectionStart === activeInput.value.length) {
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        selectedIndex = (selectedIndex + dir + currentMatches.length) % currentMatches.length;
        renderPopupSelection();
      }
    } else if (e.key === 'Tab' || e.code === 'Tab' || e.keyCode === 9) {
      if (e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        applyFullPreviewToInput(activeInput);
        return;
      }
      const chosen = currentMatches.at(selectedIndex) || currentMatches.at(0);
      if (!chosen) return;
      const typed = activeInput.value.slice(chosen.start, activeInput.selectionStart ?? activeInput.value.length);
      if (chosen.word === typed && !chosen.word.includes('/') && !chosen.word.includes('√') && !chosen.isFullLine) return;
      e.preventDefault();
      e.stopPropagation();
      isComposing = false;
      currentPrefixStart = chosen.start;
      applySuggestion(chosen.word);
    } else if (e.key === 'Escape') {
      hideAll();
    }
  }, true);

  document.addEventListener('focusout', () => setTimeout(hideAll, 150));
  document.addEventListener('change', e => {
    if (e.target?.type === 'file') {
      activeInput = null;
      hideAll();
    }
  }, true);
  document.addEventListener('drop', () => {
    activeInput = null;
    hideAll();
  }, true);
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
    let offOpt = sel.querySelector('option[value="all"]');
    if (!offOpt) {
      offOpt = document.createElement('option');
      offOpt.value = 'all';
      offOpt.text = 'Tắt gợi ý';
      sel.insertBefore(offOpt, sel.firstChild);
    }
    const autoOpt = sel.querySelector('option[value="auto"]');
    if (!isSubjectLocked) {
      if (!autoDetectEnabled) {
        if (autoOpt) autoOpt.text = '🤖 Tự động nhận diện';
        sel.value = 'all';
      } else {
        const autoLabels = {
          all: '🤖 Tự động nhận diện', math: '📐 Toán học (Tự động)', phys: '⚡ Vật lý (Tự động)',
          chem: '🧪 Hóa học (Tự động)', bio: '🧬 Sinh học (Tự động)'
        };
        if (autoOpt) autoOpt.text = autoLabels[activeSubject] || '🤖 Tự động nhận diện';
        sel.value = 'auto';
      }
    } else {
      if (autoOpt) autoOpt.text = '🤖 Tự động nhận diện';
      sel.value = activeSubject;
    }
  }
  document.addEventListener('change', e => {
    if (e.target?.id !== 'qcSubjectSelect') return;
    const val = e.target.value;
    if (val === 'all' || val === 'off' || val === 'none' || !val) {
      autoDetectEnabled = false;
      isSubjectLocked = false;
      activeSubject = 'all';
      localStorage.setItem('qc_auto_subject_enabled', '0');
      activeInput = null;
      hideAll();
    } else if (val === 'auto') {
      autoDetectEnabled = true;
      isSubjectLocked = false;
      localStorage.setItem('qc_auto_subject_enabled', '1');
      const qVal = document.getElementById('questionText')?.value || '';
      activeSubject = classifySubjectText(qVal);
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
    if (!sel) return;
    if (!sel.querySelector('option[value="all"]')) {
      syncSubjectToolbarUI();
      return;
    }
    if (sel.value === 'all') {
      autoDetectEnabled = false;
      isSubjectLocked = false;
      activeSubject = 'all';
    } else if (sel.value === 'auto') {
      autoDetectEnabled = true;
      isSubjectLocked = false;
    } else if (sel.value && (activeSubject !== sel.value || !isSubjectLocked)) {
      activeSubject = sel.value;
      isSubjectLocked = true;
      loadSubjectKeywords(sel.value);
      syncSubjectToolbarUI();
    }
  }

  window.__qcApplyProjectSubject = function(subCode) {
    const validSubs = ['auto','math','phys','chem','bio','lit','eng','hist','geo','civic','tin','tech','defense','music','art','pe'];
    const code = validSubs.includes(subCode) ? subCode : 'auto';
    const sel = document.getElementById('qcSubjectSelect');
    if (sel) {
      sel.value = code;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };
  window.__qcNormalizeMathChemText = function(rawText, subjectHint) {
    const str = String(rawText || '');
    if (!str.trim()) return str;
    const prevSub = activeSubject, prevLock = isSubjectLocked;
    if (subjectHint && subjectHint !== 'auto') { activeSubject = subjectHint; isSubjectLocked = true; }
    try {
      return str.split('\n').map(line => {
        const balanced = tryBalanceChemEquation(line);
        if (balanced) return balanced.fullEquation;
        const allowChem = (activeSubject === 'all' || activeSubject === 'chem');
        return formatCleanFractionText(formatScientificText(
          line.replace(/[A-Za-z0-9\(\)\.]+/g, tok => allowChem ? normalizeChemCase(tok) : tok)
        ));
      }).join('\n');
    } finally {
      activeSubject = prevSub; isSubjectLocked = prevLock;
    }
  };

  // ==================== BÀN PHÍM CÔNG THỨC & KÝ HIỆU NHANH (KÉO THẢ TỰ DO) ====================
  let kbdEnabled = localStorage.getItem('qc_math_kbd_enabled') === '1';
  const kbdBar = document.createElement('div');
  kbdBar.id = 'qcMathQuickKbd';
  kbdBar.hidden = !kbdEnabled;
  kbdBar.addEventListener('mousedown', e => {
    if (e.target.id !== 'qcKbdResetPos' && e.target.id !== 'qcKbdQuickClose') e.preventDefault();
  });
  kbdBar.style.cssText = 'position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:99997;display:flex;flex-wrap:wrap;justify-content:center;gap:4px;width:min(620px,calc(100vw - 20px));max-width:calc(100vw - 16px);padding:5px 8px 7px;border-radius:12px;border:1.5px solid var(--primary,#38bdf8);background:var(--surface,#151a27);box-shadow:0 10px 28px rgba(0,0,0,.52)';

  // Thanh nắm kéo di chuyển tự do + nút đặt lại vị trí
  const dragHeader = document.createElement('div');
  dragHeader.style.cssText = 'width:100%;display:flex;align-items:center;justify-content:space-between;padding:2px 6px 5px;margin-bottom:2px;border-bottom:1px solid rgba(148,163,184,0.2);cursor:grab;user-select:none;font-size:11px;font-weight:800;color:#7dd3fc';
  dragHeader.innerHTML = '<span>⠿ Kéo để di chuyển bàn phím</span><span style="display:inline-flex;align-items:center;gap:6px"><span id="qcKbdResetPos" title="Đưa về giữa đáy màn hình" style="cursor:pointer;opacity:.85;padding:2px 7px;border-radius:6px;background:rgba(56,189,248,.12)">↺ Mặc định</span><span id="qcKbdQuickClose" title="Đóng bàn phím" style="cursor:pointer;padding:2px 8px;border-radius:6px;background:rgba(244,63,94,.18);color:#fda4af;font-weight:900">✕</span></span>';
  kbdBar.append(dragHeader);

  const applySavedKbdPos = () => {
    try {
      const saved = JSON.parse(localStorage.getItem('qc_math_kbd_pos') || 'null');
      if (saved && typeof saved.left === 'number' && typeof saved.top === 'number') {
        kbdBar.style.transform = 'none';
        kbdBar.style.bottom = 'auto';
        kbdBar.style.left = Math.max(6, Math.min(window.innerWidth - 180, saved.left)) + 'px';
        kbdBar.style.top = Math.max(6, Math.min(window.innerHeight - 90, saved.top)) + 'px';
      }
    } catch (e) {}
  };
  applySavedKbdPos();

  dragHeader.querySelector('#qcKbdResetPos')?.addEventListener('mousedown', e => {
    e.stopPropagation();
    localStorage.removeItem('qc_math_kbd_pos');
    kbdBar.style.top = 'auto';
    kbdBar.style.bottom = '12px';
    kbdBar.style.left = '50%';
    kbdBar.style.transform = 'translateX(-50%)';
  });
  dragHeader.querySelector('#qcKbdQuickClose')?.addEventListener('mousedown', e => {
    e.stopPropagation();
    kbdEnabled = false;
    localStorage.setItem('qc_math_kbd_enabled', '0');
    kbdBar.hidden = true;
    const tBtn = document.getElementById('qcToggleMathKbdBtn');
    if (tBtn) {
      tBtn.textContent = '⌨️ Bàn phím';
      tBtn.style.background = 'rgba(56,189,248,0.12)';
      tBtn.style.color = '#7dd3fc';
      tBtn.style.borderColor = 'rgba(56,189,248,0.45)';
      tBtn.style.boxShadow = 'none';
    }
  });

  let isDraggingKbd = false, dragOffX = 0, dragOffY = 0;
  dragHeader.addEventListener('pointerdown', e => {
    if (e.target.id === 'qcKbdResetPos' || e.target.id === 'qcKbdQuickClose') return;
    e.preventDefault();
    isDraggingKbd = true;
    dragHeader.style.cursor = 'grabbing';
    const rect = kbdBar.getBoundingClientRect();
    kbdBar.style.transform = 'none';
    kbdBar.style.bottom = 'auto';
    kbdBar.style.left = rect.left + 'px';
    kbdBar.style.top = rect.top + 'px';
    dragOffX = e.clientX - rect.left;
    dragOffY = e.clientY - rect.top;
    dragHeader.setPointerCapture(e.pointerId);
  });
  dragHeader.addEventListener('pointermove', e => {
    if (!isDraggingKbd) return;
    const maxL = Math.max(6, window.innerWidth - kbdBar.offsetWidth - 6);
    const maxT = Math.max(6, window.innerHeight - kbdBar.offsetHeight - 6);
    const nextL = Math.max(6, Math.min(maxL, e.clientX - dragOffX));
    const nextT = Math.max(6, Math.min(maxT, e.clientY - dragOffY));
    kbdBar.style.left = nextL + 'px';
    kbdBar.style.top = nextT + 'px';
  });
  const endKbdDrag = () => {
    if (!isDraggingKbd) return;
    isDraggingKbd = false;
    dragHeader.style.cursor = 'grab';
    localStorage.setItem('qc_math_kbd_pos', JSON.stringify({ left: parseFloat(kbdBar.style.left) || 20, top: parseFloat(kbdBar.style.top) || 20 }));
  };
  dragHeader.addEventListener('pointerup', endKbdDrag);
  dragHeader.addEventListener('pointercancel', endKbdDrag);
  const KBD_KEYS = [
    { lbl: 'a/b', ins: '()/()', back: 4, tip: 'Phân số 2 tầng' },
    { lbl: '√( )', ins: '√()', back: 1, tip: 'Căn bậc 2' },
    { lbl: '³√( )', ins: '3√()', back: 1, tip: 'Căn bậc 3' },
    { lbl: 'x²', ins: '^()', back: 1, tip: 'Số mũ' },
    { lbl: 'xₙ', ins: '_', back: 0, tip: 'Chỉ số dưới' },
    { lbl: '|x|', ins: '||', back: 1, tip: 'Giá trị tuyệt đối' },
    { lbl: '∫', ins: '∫_0^1 ', back: 0, tip: 'Tích phân' },
    { lbl: '∑', ins: '∑', tip: 'Tổng Sigma' },
    { lbl: 'lim', ins: 'lim_(x→)', back: 1, tip: 'Giới hạn' },
    { lbl: '≤', ins: '≤' }, { lbl: '≥', ins: '≥' }, { lbl: '≠', ins: '≠' },
    { lbl: '±', ins: '±' }, { lbl: '≈', ins: '≈' }, { lbl: '∞', ins: '∞' },
    { lbl: '×', ins: '×' }, { lbl: '÷', ins: '÷' }, { lbl: '·', ins: '·' },
    { lbl: '∈', ins: '∈' }, { lbl: '∉', ins: '∉' }, { lbl: '⊂', ins: '⊂' },
    { lbl: '∪', ins: '∪' }, { lbl: '∩', ins: '∩' }, { lbl: '∅', ins: '∅' },
    { lbl: 'ℝ', ins: 'ℝ' }, { lbl: 'ℤ', ins: 'ℤ' }, { lbl: 'ℕ', ins: 'ℕ' },
    { lbl: '∠', ins: '∠' }, { lbl: '⊥', ins: '⊥' }, { lbl: '∥', ins: '∥' },
    { lbl: '△', ins: '△' }, { lbl: '°', ins: '°' }, { lbl: '°C', ins: '°C' },
    { lbl: '→', ins: '→' }, { lbl: '⇌', ins: '⇌' }, { lbl: '⇒', ins: '⇒' }, { lbl: '⇔', ins: '⇔' },
    { lbl: '↑', ins: '↑' }, { lbl: '↓', ins: '↓' },
    { lbl: 'π', ins: 'π' }, { lbl: 'Δ', ins: 'Δ' }, { lbl: 'δ', ins: 'δ' },
    { lbl: 'α', ins: 'α' }, { lbl: 'β', ins: 'β' }, { lbl: 'γ', ins: 'γ' },
    { lbl: 'Γ', ins: 'Γ' }, { lbl: 'σ', ins: 'σ' }, { lbl: 'Σ', ins: 'Σ' },
    { lbl: 'θ', ins: 'θ' }, { lbl: 'ε', ins: 'ε' }, { lbl: 'η', ins: 'η' },
    { lbl: 'τ', ins: 'τ' }, { lbl: 'ψ', ins: 'ψ' }, { lbl: 'φ', ins: 'φ' },
    { lbl: 'Φ', ins: 'Φ' }, { lbl: 'ω', ins: 'ω' }, { lbl: 'Ω', ins: 'Ω' },
    { lbl: 'λ', ins: 'λ' }, { lbl: 'μ', ins: 'μ' }, { lbl: 'ρ', ins: 'ρ' }
  ];
  KBD_KEYS.forEach(k => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = k.lbl;
    if (k.tip) b.title = k.tip;
    b.style.cssText = 'min-width:24px;height:23px;padding:0 5px;border-radius:6px;border:1px solid var(--line,#334155);background:var(--paper,#0b0d14);color:var(--ink,#f8fafc);font-size:11px;font-weight:750;cursor:pointer';
    b.addEventListener('mousedown', e => {
      e.preventDefault();
      const target = activeInput || document.activeElement?._targetInput || document.getElementById('questionText');
      if (!target) return;
      target.parentElement?.querySelector('.qc-rich-input-overlay')?.remove();
      target.focus();
      const s = target.selectionStart ?? target.value.length;
      const end = target.selectionEnd ?? s;
      const selTxt = target.value.slice(s, end);
      let insertStr = k.ins, caretOffset = k.ins.length - (k.back || 0);
      if (selTxt && k.lbl === 'a/b') { insertStr = `(${selTxt})/()`; caretOffset = insertStr.length - 1; }
      else if (selTxt && k.lbl === '√( )') { insertStr = `√(${selTxt})`; caretOffset = insertStr.length; }
      else if (selTxt && k.lbl === '³√( )') { insertStr = `3√(${selTxt})`; caretOffset = insertStr.length; }
      else if (selTxt && k.lbl === 'x²') { insertStr = `(${selTxt})^()`; caretOffset = insertStr.length - 1; }
      else if (selTxt && k.lbl === '|x|') { insertStr = `|${selTxt}|`; caretOffset = insertStr.length; }
      target.value = target.value.slice(0, s) + insertStr + target.value.slice(end);
      target.setSelectionRange(s + caretOffset, s + caretOffset);
      target.dispatchEvent(new Event('input', { bubbles: true }));
    });
    kbdBar.append(b);
  });
  document.body.append(kbdBar);

  // Nút Ẩn / Hiện bàn phím công thức đặt gọn bên phải dòng tiêu đề "Nội dung câu hỏi/hình ảnh"
  function mountKbdToggleBtn() {
    const qBox = document.getElementById('questionText');
    const lbl = qBox?.previousElementSibling?.tagName === 'LABEL' ? qBox.previousElementSibling : document.querySelector('label[for="questionText"]');
    if (!lbl || document.getElementById('qcToggleMathKbdBtn')) return;
    lbl.removeAttribute('data-i18n');
    [...lbl.childNodes].forEach(n => {
      if (n.nodeType === 3 || (n.nodeType === 1 && !n.querySelector('#qcSubjectSelect') && n.id !== 'qcSubjectSelect')) n.remove();
    });
    const row = document.createElement('div');
    row.id = 'qcQuestionLabelRow';
    row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;margin-top:4px';
    const titleSpan = document.createElement('span');
    titleSpan.textContent = 'Nội dung câu hỏi / hình ảnh';
    titleSpan.style.cssText = 'font-size:13px;font-weight:750;line-height:1.3';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'qcToggleMathKbdBtn';
    btn.style.cssText = 'flex:none;height:30px;min-height:30px;white-space:nowrap;padding:0 11px;border-radius:9px;border:1px solid rgba(56,189,248,0.45);background:rgba(56,189,248,0.12);color:#7dd3fc;font-size:11.5px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:5px;transition:all .18s ease';
    const syncBtnUI = () => {
      btn.textContent = kbdEnabled ? '⌨️ Đang mở' : '⌨️ Bàn phím';
      if (kbdEnabled) {
        btn.style.background = 'linear-gradient(135deg,#38bdf8,#0284c7)';
        btn.style.color = '#06111e';
        btn.style.borderColor = '#38bdf8';
        btn.style.boxShadow = '0 3px 12px rgba(56,189,248,0.35)';
      } else {
        btn.style.background = 'rgba(56,189,248,0.12)';
        btn.style.color = '#7dd3fc';
        btn.style.borderColor = 'rgba(56,189,248,0.45)';
        btn.style.boxShadow = 'none';
      }
    };
    syncBtnUI();
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      kbdEnabled = !kbdEnabled;
      localStorage.setItem('qc_math_kbd_enabled', kbdEnabled ? '1' : '0');
      syncBtnUI();
      kbdBar.hidden = !kbdEnabled;
      if (kbdEnabled) (activeInput || document.getElementById('questionText'))?.focus();
    });
    row.append(titleSpan, btn);
    lbl.append(row);
  }
  // The editor controls are mounted once; avoid a permanent DOM polling timer.
  mountKbdToggleBtn();

  document.addEventListener('focusin', e => {
    const inp = e.target?._targetInput || e.target;
    if (inp?.matches?.(TARGET_SELECTOR) && !isAutocompleteExcluded(inp)) {
      activeInput = inp;
      kbdBar.hidden = !kbdEnabled;
    }
  });
  /* Giữ bàn phím luôn hiển thị cho tới khi bấm nút Ẩn bàn phím */
  document.addEventListener('click', () => setTimeout(syncFromDOM, 50));
  setTimeout(syncFromDOM, 150);
})();

