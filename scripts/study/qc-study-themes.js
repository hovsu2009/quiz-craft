/* Quiz Craft — Bộ 10 Chủ Đề Đa Sắc (Sáng & Tối Tương Phản Cao) */
(function initStudyThemes() {
  const THEME_KEY = 'qc_study_theme_v2';
  const translate = (key, fallback) => typeof window.qcStudyT === 'function' ? window.qcStudyT(key, fallback) : fallback;

  const THEMES = [
    { id: 'dark', fallback: 'Vũ trụ tối', mode: 'dark' },
    { id: 'cyber', fallback: 'Băng giá Cyber', mode: 'dark' },
    { id: 'nebula', fallback: 'Tinh vân tím', mode: 'dark' },
    { id: 'matrix', fallback: 'Ma trận xanh', mode: 'dark' },
    { id: 'mint', fallback: 'Ngọc bích', mode: 'light' },
    { id: 'ocean', fallback: 'Đại dương', mode: 'light' },
    { id: 'sunset', fallback: 'Hoàng hôn', mode: 'light' },
    { id: 'cream', fallback: 'Giấy kem', mode: 'light' },
    { id: 'ember', fallback: 'Than lửa', mode: 'dark' },
    { id: 'lavender', fallback: 'Oải hương', mode: 'light' }
  ].map(theme => ({ ...theme, get name() { return translate('study.theme.' + theme.id, theme.fallback); } }));

  const THEME_CSS = `
    /* 1. VŨ TRỤ TỐI (Mặc định) */
    :root[data-theme="dark"] {
      --bg: #070b14;
      --bg-glow: radial-gradient(circle at 15% 0%, rgba(56, 189, 248, 0.16), transparent 45%),
                 radial-gradient(circle at 85% 15%, rgba(16, 185, 129, 0.12), transparent 42%);
      --surface: #0f172a;
      --card: #1e293b;
      --paper: #162032;
      --line: #334155;
      --ink: #f8fafc;
      --muted: #94a3b8;
      --primary: #38bdf8;
      --primary-dark: #0284c7;
      --primary-ink: #041322;
      --accent: #10b981;
      --shadow: 0 20px 45px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.06);
    }

    /* 2. BĂNG GIÁ CYBER */
    :root[data-theme="cyber"] {
      --bg: #050d18;
      --bg-glow: radial-gradient(circle at 20% 10%, rgba(6, 182, 212, 0.22), transparent 46%),
                 radial-gradient(circle at 80% 80%, rgba(59, 130, 246, 0.18), transparent 45%);
      --surface: #0b192c;
      --card: #132844;
      --paper: #0f2138;
      --line: #23456b;
      --ink: #ecfeff;
      --muted: #8ab4d8;
      --primary: #22d3ee;
      --primary-dark: #0891b2;
      --primary-ink: #041620;
      --accent: #34d399;
      --shadow: 0 20px 48px rgba(0, 12, 28, 0.65), inset 0 1px 0 rgba(103, 232, 249, 0.12);
    }

    /* 3. TINH VÂN TÍM NEBULA */
    :root[data-theme="nebula"] {
      --bg: #0d081d;
      --bg-glow: radial-gradient(circle at 18% 12%, rgba(168, 85, 247, 0.24), transparent 48%),
                 radial-gradient(circle at 85% 20%, rgba(236, 72, 153, 0.16), transparent 45%);
      --surface: #17102e;
      --card: #241946;
      --paper: #1d143a;
      --line: #3d2c6e;
      --ink: #faf5ff;
      --muted: #b8a8d8;
      --primary: #c084fc;
      --primary-dark: #9333ea;
      --primary-ink: #160726;
      --accent: #f472b6;
      --shadow: 0 20px 48px rgba(10, 4, 26, 0.65), inset 0 1px 0 rgba(216, 180, 254, 0.12);
    }

    /* 4. MA TRẬN XANH MATRIX */
    :root[data-theme="matrix"] {
      --bg: #05110a;
      --bg-glow: radial-gradient(circle at 20% 10%, rgba(16, 185, 129, 0.2), transparent 48%),
                 radial-gradient(circle at 80% 80%, rgba(132, 204, 22, 0.14), transparent 45%);
      --surface: #0c1f14;
      --card: #153221;
      --paper: #10281a;
      --line: #265439;
      --ink: #ecfdf5;
      --muted: #8cc4a2;
      --primary: #34d399;
      --primary-dark: #059669;
      --primary-ink: #031a0e;
      --accent: #a3e635;
      --shadow: 0 20px 48px rgba(2, 18, 9, 0.65), inset 0 1px 0 rgba(110, 231, 183, 0.12);
    }

    /* 5. NGỌC BÍCH (Sáng đậm đà, tương phản rõ) */
    :root[data-theme="mint"], :root[data-theme="light"] {
      --bg: #c6d8d1;
      --bg-glow: radial-gradient(circle at 15% 0%, rgba(13, 148, 136, 0.18), transparent 50%),
                 radial-gradient(circle at 85% 90%, rgba(5, 150, 105, 0.15), transparent 48%);
      --surface: #f4f9f7;
      --card: #e1ede8;
      --paper: #d7e6e0;
      --line: #8fb0a4;
      --ink: #0f2922;
      --muted: #36574e;
      --primary: #0f766e;
      --primary-dark: #115e59;
      --primary-ink: #ffffff;
      --accent: #059669;
      --shadow: 0 14px 34px rgba(15, 41, 34, 0.14), inset 0 1px 0 #ffffff;
    }

    /* 6. ĐẠI DƯƠNG (Sáng xanh biển sâu) */
    :root[data-theme="ocean"] {
      --bg: #c4d5e6;
      --bg-glow: radial-gradient(circle at 15% 5%, rgba(2, 132, 199, 0.2), transparent 50%),
                 radial-gradient(circle at 85% 85%, rgba(37, 99, 235, 0.15), transparent 48%);
      --surface: #f2f7fc;
      --card: #dfeaf5;
      --paper: #d4e2f0;
      --line: #8aa6c4;
      --ink: #0c2238;
      --muted: #334e6b;
      --primary: #0369a1;
      --primary-dark: #075985;
      --primary-ink: #ffffff;
      --accent: #0284c7;
      --shadow: 0 14px 34px rgba(12, 34, 56, 0.14), inset 0 1px 0 #ffffff;
    }

    /* 7. HOÀNG HÔN ẤM (Sáng cam đất sang trọng) */
    :root[data-theme="sunset"] {
      --bg: #e2cfc3;
      --bg-glow: radial-gradient(circle at 15% 5%, rgba(217, 119, 6, 0.18), transparent 50%),
                 radial-gradient(circle at 85% 85%, rgba(225, 29, 72, 0.12), transparent 48%);
      --surface: #fbf6f3;
      --card: #f0e3db;
      --paper: #e8d7cd;
      --line: #bfa393;
      --ink: #2b1810;
      --muted: #5c3f32;
      --primary: #c2410c;
      --primary-dark: #9a3412;
      --primary-ink: #ffffff;
      --accent: #d97706;
      --shadow: 0 14px 34px rgba(43, 24, 16, 0.14), inset 0 1px 0 #ffffff;
    }

    /* 8. GIẤY KEM CỔ ĐIỂN (Sáng chống mỏi mắt) */
    :root[data-theme="cream"] {
      --bg: #dcd4c4;
      --bg-glow: radial-gradient(circle at 20% 0%, rgba(180, 83, 9, 0.14), transparent 50%),
                 radial-gradient(circle at 80% 90%, rgba(101, 163, 13, 0.12), transparent 48%);
      --surface: #faf7f0;
      --card: #ede7da;
      --paper: #e5decb;
      --line: #b5aa94;
      --ink: #262118;
      --muted: #544b3c;
      --primary: #b45309;
      --primary-dark: #92400e;
      --primary-ink: #ffffff;
      --accent: #4d7c0f;
      --shadow: 0 14px 34px rgba(38, 33, 24, 0.14), inset 0 1px 0 #ffffff;
    }

    /* 9. THAN LỬA — giao diện tối ấm, tương phản cao */
    :root[data-theme="ember"] {
      --bg: #14090b;
      --bg-glow: radial-gradient(circle at 15% 0%, rgba(244, 63, 94, 0.20), transparent 48%),
                 radial-gradient(circle at 85% 85%, rgba(245, 158, 11, 0.14), transparent 46%);
      --surface: #241216;
      --card: #331a20;
      --paper: #201216;
      --line: #60313b;
      --ink: #fff1f2;
      --muted: #d1a5ad;
      --primary: #fb7185;
      --primary-dark: #be123c;
      --primary-ink: #2a0610;
      --accent: #f59e0b;
      --shadow: 0 20px 48px rgba(24, 4, 8, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.07);
    }

    /* 10. OẢI HƯƠNG — giao diện sáng tím dịu */
    :root[data-theme="lavender"] {
      --bg: #e5ddf3;
      --bg-glow: radial-gradient(circle at 15% 0%, rgba(139, 92, 246, 0.18), transparent 50%),
                 radial-gradient(circle at 85% 90%, rgba(192, 38, 211, 0.12), transparent 48%);
      --surface: #fbf8ff;
      --card: #ede5f7;
      --paper: #e6daf3;
      --line: #b7a4ce;
      --ink: #2b1744;
      --muted: #5b4773;
      --primary: #7c3aed;
      --primary-dark: #6d28d9;
      --primary-ink: #ffffff;
      --accent: #c026d3;
      --shadow: 0 14px 34px rgba(43, 23, 68, 0.14), inset 0 1px 0 #ffffff;
    }

    /* Nút chọn giao diện gọn đẹp dùng chung */
    .qc-theme-select {
      height: 40px;
      padding: 0 12px;
      border-radius: 12px;
      border: 1.5px solid var(--line);
      background: var(--surface);
      color: var(--ink);
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 800;
      cursor: pointer;
      box-shadow: 0 3px 0 var(--line);
      transition: border-color 0.18s ease, transform 0.15s ease;
    }
    .qc-theme-select:hover {
      border-color: var(--primary);
      transform: translateY(-1px);
    }
  `;

  const styleTag = document.createElement('style');
  styleTag.id = 'qcStudyThemesStyle';
  styleTag.textContent = THEME_CSS;
  document.head.appendChild(styleTag);

  let activeTheme = 'dark';
  function getSavedTheme() {
    let saved = activeTheme;
    try { saved = localStorage.getItem(THEME_KEY) || localStorage.getItem('qc_study_theme_v1') || activeTheme; } catch (_) {}
    if (saved === 'light') return 'mint';
    return THEMES.some(t => t.id === saved) ? saved : 'dark';
  }

  function applyStudyTheme(themeId) {
    const normalized = themeId === 'light' ? 'mint' : themeId;
    const valid = THEMES.find(t => t.id === normalized) ? normalized : 'dark';
    activeTheme = valid;
    document.documentElement.setAttribute('data-theme', valid);
    try { localStorage.setItem(THEME_KEY, valid); } catch (_) {}
    document.querySelectorAll('.qc-theme-select').forEach(sel => {
      if (sel.value !== valid) sel.value = valid;
    });
    return valid;
  }

  function buildThemeSelectHtml(extraClass = '') {
    const current = getSavedTheme();
    const opts = THEMES.map(t =>
      '<option value="' + t.id + '"' + (t.id === current ? ' selected' : '') + '>' + t.name + '</option>'
    ).join('');
    return '<select class="qc-theme-select ' + extraClass + '" title="' + translate('study.changeTheme', 'Change color theme') + '">' + opts + '</select>';
  }

  window.__qcStudyThemes = {
    list: THEMES,
    get: getSavedTheme,
    apply: applyStudyTheme,
    buildSelectHtml: buildThemeSelectHtml
  };

  document.addEventListener('change', (e) => {
    if (e.target && e.target.classList?.contains('qc-theme-select')) {
      applyStudyTheme(e.target.value);
    }
  });

  const HOLIDAY_THEMES = {
    '01-01': { id: 'newyear', label: '🎆 Chúc mừng Năm mới', p: '#fbbf24', pd: '#d97706', ac: '#f87171', g: 'rgba(251,191,36,0.12)' },
    '04-30': { id: 'vn_flag', label: '🇻🇳 Kỷ niệm 30/4 – 1/5', p: '#f43f5e', pd: '#be123c', ac: '#fbbf24', g: 'rgba(244,63,94,0.11)' },
    '05-01': { id: 'vn_flag', label: '🇻🇳 Kỷ niệm 30/4 – 1/5', p: '#f43f5e', pd: '#be123c', ac: '#fbbf24', g: 'rgba(244,63,94,0.11)' },
    '09-02': { id: 'vn_flag', label: '🇻🇳 Quốc khánh 2/9', p: '#f43f5e', pd: '#be123c', ac: '#fbbf24', g: 'rgba(244,63,94,0.12)' },
    '11-20': { id: 'teacher', label: '📖 Tri ân Nhà giáo 20/11', p: '#38bdf8', pd: '#0284c7', ac: '#fbbf24', g: 'rgba(56,189,248,0.12)' },
    '11-29': { id: 'web_bday', label: '🎂 Kỷ niệm thành lập Quiz Craft', p: '#a78bfa', pd: '#7c3aed', ac: '#34d399', g: 'rgba(167,139,250,0.12)' },
    '12-24': { id: 'xmas', label: '🎄 Giáng sinh an lành', p: '#34d399', pd: '#059669', ac: '#f87171', g: 'rgba(52,211,153,0.11)' },
    '12-25': { id: 'xmas', label: '🎄 Giáng sinh an lành', p: '#34d399', pd: '#059669', ac: '#f87171', g: 'rgba(52,211,153,0.11)' }
  };

  window.__qcApplyHolidayTheme = function () {
    const now = window.__qcGetRealNow ? window.__qcGetRealNow() : new Date();
    const key = String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    const hol = HOLIDAY_THEMES[key];
    let hStyle = document.getElementById('qcHolidayThemeStyle');
    if (!hol) {
      document.documentElement.removeAttribute('data-qc-holiday');
      if (hStyle) hStyle.textContent = '';
      return;
    }
    if (!hStyle) {
      hStyle = document.createElement('style');
      hStyle.id = 'qcHolidayThemeStyle';
      document.head.appendChild(hStyle);
    }
    hStyle.textContent =
      'html[data-qc-holiday]:not([data-qc-relic-skin="on"]){' +
        '--primary:' + hol.p + ';--primary-dark:' + hol.pd + ';--accent:' + hol.ac + ';' +
      '}' +
      'html[data-qc-holiday]:not([data-qc-relic-skin="on"]) body{' +
        'background-image:radial-gradient(circle at 18% 8%,' + hol.g + ',transparent 48%),var(--bg-glow)!important;' +
      '}';
    document.documentElement.setAttribute('data-qc-holiday', hol.id);
  };

  applyStudyTheme(getSavedTheme());
  window.__qcApplyHolidayTheme();
})();
