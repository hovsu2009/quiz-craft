/* Quiz Craft — Bộ Phiên Mã & Dịch Mã 1 Bảng Duy Nhất (Tương thích qc-dict.json {"names": [...]}) */
window.QC_CODEC = (function () {
  const B62 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const CACHE_KEY = 'qc_names_dict_v1';

  let nameList = [''];
  let nameMap = new Map();

  const ALIASES = {
    'ng': 'nguyễn', 'ng.': 'nguyễn', 'nguyen': 'nguyễn',
    'tr': 'trần', 'tr.': 'trần', 'tran': 'trần',
    'le': 'lê', 'ph': 'phạm', 'pham': 'phạm',
    'hg': 'hoàng', 'hoang': 'hoàng', 'huynh': 'huỳnh',
    'vu': 'vũ', 'vo': 'võ', 'dang': 'đặng',
    'bui': 'bùi', 'do': 'đỗ', 'ho': 'hồ', 'ngo': 'ngô', 'duong': 'dương', 'ly': 'lý',
    'v': 'văn', 'v.': 'văn', 'van': 'văn',
    't': 'thị', 't.': 'thị', 'thi': 'thị'
  };

  const SCHOOL_PREFIXES = [
    ['trường tiểu học và trung học cơ sở', '^7'], ['trường th và thcs', '^7'], ['trường th & thcs', '^7'],
    ['trường thcs và thpt', '^8'], ['trường thcs & thpt', '^8'],
    ['trường thpt chuyên', '^4'], ['thpt chuyên', '^4'],
    ['trường trung học phổ thông', '^3'], ['trường thpt', '^3'], ['thpt', '^3'],
    ['trường trung học cơ sở', '^2'], ['trường thcs', '^2'], ['thcs', '^2'],
    ['trường tiểu học', '^1'], ['tiểu học', '^1'],
    ['trường đại học', '^5'], ['đại học', '^5'],
    ['trường cao đẳng', '^6'], ['cao đẳng', '^6']
  ];

  const SCHOOL_DECODE = {
    '^1': 'Trường Tiểu học ', '^2': 'Trường THCS ', '^3': 'Trường THPT ',
    '^4': 'Trường THPT Chuyên ', '^5': 'Trường Đại học ', '^6': 'Trường Cao đẳng ',
    '^7': 'Trường TH & THCS ', '^8': 'Trường THCS & THPT '
  };

  function rebuildIndex(data) {
    const arr = Array.isArray(data) ? data : (data && data.names);
    if (!Array.isArray(arr) || !arr.length) return;
    // Đệm "" ở index 0 để số thứ tự bắt đầu từ 1
    nameList = [''].concat(arr.map(w => String(w).normalize('NFC').trim()));
    nameMap = new Map(nameList.map((w, i) => [w.toLocaleLowerCase('vi-VN'), i]));
  }

  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) rebuildIndex(JSON.parse(cached));
  } catch (_) {}

  const readyPromise = (typeof fetch === 'function')
    ? fetch('./scripts/study/qc-VN-name.json').then(r => r.ok ? r : fetch('./qc-VN-name.json'))        .then(r => r.ok ? r.json() : null)
        .then(data => {
          if (data) {
            rebuildIndex(data);
            try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)); } catch (_) {}
          }
          return true;
        })
        .catch(() => false)
    : Promise.resolve(false);

  function toB62(num) {
    if (!num || num <= 0) return '0';
    let s = '';
    while (num > 0) { s = B62[num % 62] + s; num = Math.floor(num / 62); }
    return s;
  }

  function fromB62(str) {
    let num = 0;
    for (let i = 0; i < str.length; i++) {
      const idx = B62.indexOf(str[i]);
      if (idx < 0) return -1;
      num = num * 62 + idx;
    }
    return num;
  }

  function titleCase(w) {
    return w ? w.charAt(0).toLocaleUpperCase('vi-VN') + w.slice(1).toLocaleLowerCase('vi-VN') : '';
  }

  function formatFullName(raw) {
    return String(raw || '').normalize('NFC').trim().replace(/\s+/g, ' ')
      .split(' ').filter(Boolean).map(titleCase).join(' ');
  }

  // Mã hóa cả Họ + Đệm + Tên bằng 1 mảng names duy nhất
  function encodeName(rawName) {
    const clean = formatFullName(rawName);
    if (!clean || clean.startsWith('~') || nameList.length <= 1) return clean;

    const words = clean.toLocaleLowerCase('vi-VN').split(' ').map(w => ALIASES[w] || w);
    const tokens = words.map(w => {
      const hit = nameMap.get(w) || 0;
      if (hit > 0) {
        const c = toB62(hit);
        return c.length === 1 ? c : '(' + c + ')';
      }
      return '!' + w.replace(/[~!()]/g, '') + '.';
    });

    const encoded = '~' + tokens.join('').replace(/\.$/, '');
    return encoded.length < clean.length ? encoded : clean;
  }

  // Dịch ngược về Họ + Đệm + Tên tiếng Việt chuẩn (lấy nguyên bản viết hoa từ qc-dict.json)
  function decodeName(stored) {
    const s = String(stored || '').trim();
    if (!s.startsWith('~') || nameList.length <= 1) return s;

    const body = s.slice(1);
    const out = [];
    let i = 0;
    while (i < body.length) {
      if (body[i] === '!') {
        const end = body.indexOf('.', i + 1);
        const raw = end >= 0 ? body.slice(i + 1, end) : body.slice(i + 1);
        out.push(titleCase(raw));
        i = end >= 0 ? end + 1 : body.length;
      } else if (body[i] === '(') {
        const end = body.indexOf(')', i + 1);
        if (end < 0) { out.push(body.slice(i)); break; }
        const num = fromB62(body.slice(i + 1, end));
        if (num > 0 && nameList[num]) out.push(nameList[num]);
        i = end + 1;
      } else {
        const num = fromB62(body[i]);
        if (num > 0 && nameList[num]) out.push(nameList[num]);
        i += 1;
      }
    }
    return out.filter(Boolean).join(' ');
  }

  function encodeSchool(val) {
    const raw = String(val || '').normalize('NFC').trim();
    if (!raw || raw.startsWith('#') || raw.startsWith('@') || raw.startsWith('^')) return raw;
    const mS = raw.match(/^school_(\d+)$/);
    if (mS) return '#' + toB62(Number(mS[1]));
    const mU = raw.match(/^university_2025_([a-z0-9]+)$/i);
    if (mU) return '@' + mU[1].toLowerCase();
    const lower = raw.toLocaleLowerCase('vi-VN');
    for (const [prefix, code] of Object.entries(SCHOOL_PREFIXES)) {
      if (lower.startsWith(prefix + ' ')) return code + raw.slice(prefix.length).trim();
    }
    return raw;
  }

  function decodeSchool(stored, lookupMap) {
    const s = String(stored || '').trim();
    if (!s) return '';
    if (s.startsWith('#')) {
      const id = 'school_' + fromB62(s.slice(1));
      return (lookupMap && lookupMap[id]) ? lookupMap[id] : id;
    }
    if (s.startsWith('@')) {
      const id = 'university_2025_' + s.slice(1);
      return (lookupMap && lookupMap[id]) ? lookupMap[id] : id;
    }
    const p = s.slice(0, 2);
    if (SCHOOL_DECODE[p]) return SCHOOL_DECODE[p] + s.slice(2).trim();
    return s;
  }

  const EXAM_TOKENS = [
    ['ôn tập cuối học kỳ', '^1'], ['ôn tập cuối kì', '^1'], ['ôn tập cuối hk', '^1'],
    ['đề cương ôn tập', '^2'], ['luyện đề cuối kì', '^3'], ['kết nối tri thức', '^4'],
    ['lịch sử lớp', '^L'], ['sinh học', '^S'], ['tin học', '^T'],
    ['toán học', '^M'], ['vật lý', '^P'], ['hóa học', '^C'], ['tiếng anh', '^E']
  ];

  function encodeExamTitle(title) {
    let s = String(title || '').normalize('NFC').trim();
    if (!s || s.startsWith('~')) return s;
    for (const [phrase, code] of EXAM_TOKENS) {
      s = s.replace(new RegExp(phrase, 'gi'), code);
    }
    return s.replace(/\s+/g, ' ');
  }

  function decodeExamTitle(stored) {
    let s = String(stored || '').trim();
    if (!s) return s;
    if (s.startsWith('~')) return decodeName(s);
    for (const [phrase, code] of EXAM_TOKENS) {
      const pretty = phrase.charAt(0).toUpperCase() + phrase.slice(1);
      s = s.split(code).join(pretty);
    }
    return s;
  }

  function packCfg(opt = {}) {
    if (opt.cfg) return String(opt.cfg);
    const d = Number(opt.maxScore ?? opt.diem_toi_da ?? 10);
    const tail =
      (opt.emailRequired || opt.email_required ? 'T' : 'F') +
      (opt.antiCopy || opt.anti_copy ? 'T' : 'F') +
      (opt.antiScreenshot || opt.anti_screenshot ? 'T' : 'F') +
      (String(opt.accessMode || opt.che_do_truy_cap || 'PUBLIC').toUpperCase() === 'PRIVATE' ? 'R' : 'P') +
      (String(opt.status || opt.trang_thai || 'ACTIVE').toUpperCase() === 'LOCKED' ? 'L' : 'A');
    return d === 10 ? tail : `${d}|${tail}`;
  }

  function unpackCfg(cfg) {
    const s = String(cfg || 'FFFPA');
    const [scoreStr, tail] = s.includes('|') ? s.split('|') : ['10', s];
    return {
      diem_toi_da: Number(scoreStr) || 10,
      email_required: tail[0] === 'T',
      anti_copy: tail[1] === 'T',
      anti_screenshot: tail[2] === 'T',
      che_do_truy_cap: tail[3] === 'R' ? 'PRIVATE' : 'PUBLIC',
      trang_thai: tail[4] === 'L' ? 'LOCKED' : 'ACTIVE'
    };
  }

  return { ready: readyPromise, loadDict: rebuildIndex, formatFullName, encodeName, decodeName, encodeSchool, decodeSchool, encodeExamTitle, decodeExamTitle, packCfg, unpackCfg };
})();
