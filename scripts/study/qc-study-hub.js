/* Quiz Craft — Logic Góc Học Tập, Streak, Bảng Xếp Hạng & Mã Xuất/Nhận */
(function initStudyHub() {
  const STORAGE_KEY = 'qc_student_hub_profile_v1';
  const ROADMAP_KEY = 'qc_teacher_study_roadmap_v1';
  const PROJECTS_KEY = 'quiz_craft_projects_v1';
  const LESSON_SETS_KEY = 'qc_student_lesson_sets_v1';
  const ACTIVE_SET_KEY = 'qc_student_active_lesson_set_v1';
  const PATH_CELEBRATION_KEY = 'qc_study_path_celebration_v1';
  const THEME_KEY = 'qc_study_theme_v1';
  const SECRET_SALT = 'QC_HUB_2026_SAFE';
  const AUTH_SESSION_KEY = 'quiz-craft-auth-session-v1';
  const GUEST_ID_KEY = 'quiz-craft-guest-id-v1';
  const t = (key, fallback, values) => typeof window.qcStudyT === 'function'
    ? window.qcStudyT(key, fallback, values)
    : String(fallback == null ? key : fallback).replace(/\{(\w+)\}/g, (_, name) => values?.[name] ?? '');
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>\"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', "'": '&#39;' })[ch]);
  const safeCount = (value, fallback = 0) => {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  };

  const sanitizeCompletedNodes = (value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    const safe = {};
    Object.entries(value).slice(0, 500).forEach(([id, record]) => {
      if (!id || ['__proto__', 'prototype', 'constructor'].includes(String(id)) || !record || typeof record !== 'object' || Array.isArray(record)) return;
      safe[String(id).slice(0, 160)] = {
        bestScore: Math.max(0, Math.min(10, safeCount(record.bestScore))),
        passed: record.passed === true || record.passed === 1 || record.passed === 'true'
      };
    });
    return safe;
  };

  function applyTheme(theme) {
    const known = window.__qcStudyThemes?.list?.some(item => item.id === theme);
    const tName = known ? theme : (theme === 'light' ? 'mint' : 'dark');
    if (window.__qcStudyThemes?.apply) window.__qcStudyThemes.apply(tName);
    else document.documentElement.setAttribute('data-theme', tName);
    try { localStorage.setItem(THEME_KEY, tName); } catch (_) {}
    const isDark = ['dark', 'cyber', 'nebula', 'matrix', 'ember'].includes(tName);
    const btn = document.getElementById('stThemeToggleBtn');
    if (btn) btn.textContent = isDark ? t('study.themeLight', 'Giao diện sáng') : t('study.themeDark', 'Giao diện tối');
  }

  function showToast(message, type = 'info') {
    let wrap = document.getElementById('stToastWrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'stToastWrap';
      wrap.className = 'st-toast-wrap';
      document.body.appendChild(wrap);
    }
    const toast = document.createElement('div');
    toast.className = 'st-toast ' + (type === 'success' ? 'is-success' : (type === 'warn' ? 'is-warn' : ''));
    toast.textContent = String(message ?? '');
    wrap.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 3200);
  }
  window.__qcStudyToast = showToast;

  function getStudyGuestId() {
    let id = '';
    try { id = localStorage.getItem(GUEST_ID_KEY) || ''; } catch (_) {}
    if (!id) {
      id = 'GUEST-' + Math.random().toString(36).slice(2, 10).toUpperCase();
      try { localStorage.setItem(GUEST_ID_KEY, id); } catch (_) {}
    }
    return id;
  }

  function decodeGoogleCredential(token) {
    try {
      const part = String(token || '').split('.')[1];
      if (!part) return null;
      const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
      const binary = atob(base64);
      const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (_) { return null; }
  }

  async function handleGoogleCredential(response) {
    const idToken = String(response?.credential || '');
    const claims = decodeGoogleCredential(idToken);
    const clientId = String(window.QUIZ_CRAFT_CONFIG?.googleClientId || '').trim();
    const email = String(claims?.email || '').trim().toLowerCase();
    const validIssuer = claims?.iss === 'https://accounts.google.com' || claims?.iss === 'accounts.google.com';
    const validClaims = claims && claims.aud === clientId && validIssuer &&
      Number(claims.exp) * 1000 > Date.now() && claims.email_verified === true;
    if (!idToken || !email || !validClaims) {
      showToast(t('study.loginFailed', 'Không thể xác minh thông tin đăng nhập Google. Vui lòng thử lại.'), 'warn');
      return;
    }
    try {
      const guestId = getStudyGuestId();
      const session = {
        uuid: profile.id,
        email: email,
        name: String(claims?.name || profile.name || email.split('@')[0]).trim(),
        avatar: String(claims?.picture || ''),
        role: 'HOCSINH',
        sessionToken: idToken,
        expiresAt: Number(claims?.exp || 0) * 1000 || (Date.now() + 30 * 86400000),
        guestId: guestId
      };
      localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
      window.quizCraftSession = session;
      profile.email = session.email;
      if (!profile.name && session.name) profile.name = session.name;
      saveProfile();
      renderMainPane();
      setupGoogleSignIn();
      showToast(t('study.loginSuccess', 'Đăng nhập Google thành công.'), 'success');
    } catch (error) {
      showToast(error?.message || t('study.loginFailed', 'Không thể đăng nhập Google. Vui lòng thử lại.'), 'warn');
    }
  }

  function setupGoogleSignIn() {
    const mount = document.getElementById('stGoogleLoginMount');
    if (!mount || profile.email) return;
    const clientId = String(window.QUIZ_CRAFT_CONFIG?.googleClientId || '').trim();
    if (!clientId) {
      mount.textContent = t('study.loginMissingConfig', 'Chưa cấu hình Google Client ID cho ứng dụng.');
      return;
    }
    let attempts = 0;
    const render = () => {
      if (profile.email) return true;
      if (!window.google?.accounts?.id) return false;
      try {
        mount.replaceChildren();
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: handleGoogleCredential,
          auto_select: false,
          cancel_on_tap_outside: true
        });
        const isDarkTheme = ['dark', 'cyber', 'nebula', 'matrix', 'ember'].includes(document.documentElement.dataset.theme);
        window.google.accounts.id.renderButton(mount, {
          type: 'standard', shape: 'pill', theme: isDarkTheme ? 'filled_black' : 'outline',
          size: 'medium', text: 'signin_with', locale: (window.qcStudyLanguage?.code || 'vi_VN').split('_')[0]
        });
        return true;
      } catch (_) { return false; }
    };
    const retry = () => {
      if (render()) return;
      if (attempts++ >= 24) {
        mount.textContent = t('study.loginSdkMissing', 'Không tải được dịch vụ đăng nhập Google. Hãy kiểm tra kết nối mạng rồi tải lại trang.');
        return;
      }
      setTimeout(retry, 250);
    };
    retry();
  }

  async function restoreGoogleSession() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(AUTH_SESSION_KEY) || 'null'); } catch (_) {}
    if (!saved?.email) return;
    window.quizCraftSession = saved;
    profile.email = saved.email;
    if (!profile.name && saved.name) profile.name = saved.name;
    saveProfile();
  }

  async function signOutGoogle() {
    try {
      if (typeof window.__qcSupabaseBridge === 'function') {
        await window.__qcSupabaseBridge({ action: 'logout', email: profile.email, sessionToken: window.quizCraftSession?.sessionToken || '' });
      }
    } catch (_) {}
    try { localStorage.removeItem(AUTH_SESSION_KEY); } catch (_) {}
    try { window.google?.accounts?.id?.disableAutoSelect?.(); } catch (_) {}
    window.quizCraftSession = null;
    profile.email = '';
    saveProfile();
    renderMainPane();
    setupGoogleSignIn();
    showToast(t('study.logoutSuccess', 'Đã đăng xuất khỏi tài khoản. Tiến độ trên thiết bị vẫn được giữ nguyên.'), 'success');
  }

  const localDateStr = (date = new Date()) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  const todayStr = () => localDateStr();
  const yesterdayStr = () => localDateStr(new Date(Date.now() - 86400000));

  function createDefaultProfile() {
    return {
      id: 'HS-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
      name: '', className: '', school: '', teacherTag: '',
      xp: 0, streak: 0, lastStudyDate: '', historyDates: [], completedNodes: {}
    };
  }

  function loadProfile() {
    const defaults = createDefaultProfile();
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults;
      return {
        ...defaults,
        ...raw,
        id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 80) : defaults.id,
        name: typeof raw.name === 'string' ? raw.name.slice(0, 120) : '',
        className: typeof raw.className === 'string' ? raw.className.slice(0, 80) : '',
        school: typeof raw.school === 'string' ? raw.school.slice(0, 160) : '',
        teacherTag: typeof raw.teacherTag === 'string' ? raw.teacherTag.slice(0, 120) : '',
        xp: Math.max(0, safeCount(raw.xp)),
        streak: Math.max(0, safeCount(raw.streak)),
        lastStudyDate: typeof raw.lastStudyDate === 'string' ? raw.lastStudyDate : '',
        historyDates: Array.isArray(raw.historyDates) ? raw.historyDates.filter(x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)).slice(-120) : [],
        completedNodes: sanitizeCompletedNodes(raw.completedNodes)
      };
    } catch (_) { return defaults; }
  }

  const PEERS_KEY = 'qc_study_real_peers_v1';
  let profile = loadProfile();
  let activeTab = 'roadmap';
  let lbScope = 'class';

  function loadRealPeers() {
    try {
      const list = JSON.parse(localStorage.getItem(PEERS_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (_) { return []; }
  }

  function saveRealPeers(list) {
    try { localStorage.setItem(PEERS_KEY, JSON.stringify(list.slice(0, 100))); } catch (_) {}
  }

  function buildShareAchievementUrl() {
    const publicData = {
      id: profile.id,
      name: (profile.name || '').trim() || 'Học sinh Quiz Craft',
      className: (profile.className || '').trim(),
      school: (profile.school || '').trim(),
      xp: Number(profile.xp) || 0,
      streak: Number(profile.streak) || 0,
      updatedAt: Date.now()
    };
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(publicData))));
    const sig = computeChecksum(b64);
    const url = new URL(window.location.href.split('?')[0]);
    url.searchParams.set('peer', 'QCP1-' + sig + '-' + b64);
    return url.toString();
  }

  function removeStudyQueryParam(name) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete(name);
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    } catch (_) {}
  }

  function decodeRoadmapToken(token) {
    const normalized = String(token || '').replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '='.repeat((4 - normalized.length % 4) % 4);
    return JSON.parse(decodeURIComponent(escape(atob(padded))));
  }

  function absorbIncomingRoadmapFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('roadmap');
    if (!token) return false;

    try {
      const payload = decodeRoadmapToken(token);
      const stages = Array.isArray(payload?.stages) ? payload.stages : [];
      const incomingProjects = Array.isArray(payload?.projects) ? payload.projects : [];
      if (!stages.length || !incomingProjects.length) {
        throw new Error('Link lộ trình không có đủ dữ liệu chặng và câu hỏi.');
      }

      const projectMap = new Map(incomingProjects
        .filter(project => project && project.id !== undefined && project.id !== null)
        .map(project => [String(project.id), project]));
      const validStages = stages.filter(stage => {
        if (!stage || stage.id === undefined || stage.id === null) return false;
        const project = projectMap.get(String(stage.id));
        return Boolean(project && Array.isArray(project.questions) && project.questions.length);
      });
      if (!validStages.length) throw new Error('Không tìm thấy câu hỏi hợp lệ trong link lộ trình này.');

      const readArray = (key) => {
        try {
          const value = JSON.parse(localStorage.getItem(key) || '[]');
          return Array.isArray(value) ? value : [];
        } catch (_) { return []; }
      };
      const existingProjects = readArray(PROJECTS_KEY);
      const projectById = new Map(existingProjects
        .filter(project => project && project.id !== undefined && project.id !== null)
        .map(project => [String(project.id), project]));
      validStages.forEach(stage => {
        const project = projectMap.get(String(stage.id));
        projectById.set(String(stage.id), {
          ...(projectById.get(String(stage.id)) || {}),
          ...project,
          id: String(stage.id),
          name: String(project.name || stage.title || 'Bài luyện tập'),
          questions: project.questions
        });
      });

      // Link lộ trình mới là cấu hình được giao hiện tại; không giữ các chặng cũ
      // trong ROADMAP_KEY vì chúng sẽ xuất hiện lẫn vào lộ trình mới.
      const roadmapConfigs = validStages.map((stage, index) => {
        const id = String(stage.id);
        const minRaw = stage.minScore === '' || stage.minScore === null || stage.minScore === undefined ? NaN : Number(stage.minScore);
        const xpRaw = stage.xpReward === '' || stage.xpReward === null || stage.xpReward === undefined ? NaN : Number(stage.xpReward);
        return {
          ...stage,
          id,
          step: index + 1,
          title: String(stage.title || 'Thử thách học tập'),
          minScore: Number.isFinite(minRaw) ? Math.max(0, Math.min(10, minRaw)) : 5,
          xpReward: Number.isFinite(xpRaw) ? Math.max(0, xpRaw) : 50,
          questionCount: projectMap.get(id).questions.length
        };
      });

      localStorage.setItem(PROJECTS_KEY, JSON.stringify(Array.from(projectById.values())));
      localStorage.setItem(ROADMAP_KEY, JSON.stringify(roadmapConfigs));
      removeStudyQueryParam('roadmap');
      setTimeout(() => showToast('Đã nhận lộ trình ' + (payload.teacherName ? 'từ ' + payload.teacherName : 'được chia sẻ') + ' (' + validStages.length + ' chặng).', 'success'), 350);
      return true;
    } catch (error) {
      showToast(error?.message || 'Không thể đọc link lộ trình học tập.', 'warn');
      return false;
    }
  }

  function absorbIncomingPeerFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      const token = params.get('peer');
      if (!token) return;
      const parts = token.split('-');
      if (parts.length < 3 || parts[0] !== 'QCP1') return;
      const sig = parts[1];
      const b64 = parts.slice(2).join('-');
      if (computeChecksum(b64) !== sig) return;
      const peer = JSON.parse(decodeURIComponent(escape(atob(b64))));
      if (peer && peer.id && peer.id !== profile.id) {
        const peers = loadRealPeers().filter(p => p.id !== peer.id);
        peers.push(peer);
        saveRealPeers(peers);
        setTimeout(() => showToast('Đã thêm thành tích của ' + peer.name + ' vào bảng xếp hạng!', 'success'), 500);
      }
      removeStudyQueryParam('peer');
    } catch (_) {}
  }

  function downloadAchievementCardPng() {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Nền gradient tối sang trọng
    const bg = ctx.createLinearGradient(0, 0, 960, 540);
    bg.addColorStop(0, '#070b14');
    bg.addColorStop(0.55, '#0f172a');
    bg.addColorStop(1, '#082f49');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 960, 540);

    // Khung viền phát sáng
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(28, 28, 904, 484, 28);
    ctx.stroke();

    // Header thương hiệu
    ctx.fillStyle = '#38bdf8';
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText('QUIZ CRAFT · CHỨNG NHẬN THÀNH TÍCH HỌC TẬP', 64, 84);

    // Tên & Lớp / Trường
    const displayName = (profile.name || '').trim() || 'Học sinh Quiz Craft';
    const subMeta = [
      profile.className ? 'Lớp ' + profile.className : '',
      profile.school || ''
    ].filter(Boolean).join(' · ') || 'Thành viên tích cực';

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillText(displayName, 64, 155);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText(subMeta, 64, 196);

    // 3 thẻ chỉ số (XP, Chuỗi ngày, Hạng giải đấu)
    const league = getLeagueInfo(Number(profile.xp) || 0);
    const stats = [
      { label: 'TỔNG ĐIỂM KINH NGHIỆM', val: (Number(profile.xp) || 0) + ' XP', color: '#38bdf8' },
      { label: 'CHUỖI NGÀY HỌC LIÊN TỤC', val: (Number(profile.streak) || 0) + ' ngày', color: '#fb923c' },
      { label: 'DANH HIỆU HIỆN TẠI', val: league.name, color: league.color }
    ];

    stats.forEach((st, i) => {
      const x = 64 + i * 284;
      const y = 248;
      ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
      ctx.beginPath();
      ctx.roundRect(x, y, 264, 155, 20);
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.fillText(st.label, x + 22, y + 42);

      ctx.fillStyle = st.color;
      ctx.font = '900 30px system-ui, sans-serif';
      ctx.fillText(st.val, x + 22, y + 102);
    });

    // Footer ngày xuất
    ctx.fillStyle = '#64748b';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText('ID: ' + profile.id + ' · Ngày ghi nhận: ' + new Date().toLocaleDateString('vi-VN'), 64, 466);

    const link = document.createElement('a');
    link.download = 'QuizCraft-ThanhTich-' + displayName.replace(/\s+/g, '_') + '.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Đã tải xuống ảnh Thẻ thành tích!', 'success');
  }

  let syncLeaderboardTimer = null;
  function syncProfileToAcc7() {
    clearTimeout(syncLeaderboardTimer);
    syncLeaderboardTimer = setTimeout(async () => {
      try {
        const studyCluster = window.QC_ROUTER?.getStudyCluster?.();
        if (!studyCluster?.url || !studyCluster?.key) return;
        const rawName = (profile.name || '').trim();
        if (!rawName && !profile.email && (Number(profile.xp) || 0) <= 0) return;
        const nameCode = window.QC_CODEC?.encodeName ? window.QC_CODEC.encodeName(rawName || 'Học sinh Quiz Craft') : (rawName || 'Học sinh Quiz Craft');
        const schoolCode = window.QC_CODEC?.encodeSchool ? window.QC_CODEC.encodeSchool(profile.school || '') : (profile.school || '');
        await fetch(studyCluster.url + '/rest/v1/study_leaderboard', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': studyCluster.key,
            'Authorization': 'Bearer ' + studyCluster.key,
            'Prefer': 'resolution=merge-duplicates,return=minimal'
          },
          body: JSON.stringify({
            user_id: profile.id,
            email: profile.email || '',
            name_code: nameCode,
            class_code: (profile.className || '').slice(0, 28),
            school_code: schoolCode.slice(0, 28),
            xp: Math.max(0, safeCount(profile.xp)),
            streak: Math.max(0, safeCount(profile.streak)),
            updated_at: new Date().toISOString()
          })
        });
      } catch (_) {}
    }, 900);
  }

  async function pullGlobalLeaderboardFromAcc7() {
    try {
      const studyCluster = window.QC_ROUTER?.getStudyCluster?.();
      if (!studyCluster?.url || !studyCluster?.key) return;
      const res = await fetch(
        studyCluster.url + '/rest/v1/study_leaderboard?select=user_id,name_code,class_code,school_code,xp,streak&order=xp.desc&limit=100',
        { headers: { apikey: studyCluster.key, Authorization: 'Bearer ' + studyCluster.key } }
      );
      if (!res.ok) return;
      const rows = await res.json();
      if (!Array.isArray(rows) || !rows.length) return;
      await window.QC_CODEC?.ready;
      const remotePeers = rows
        .filter(r => r && r.user_id && r.user_id !== profile.id)
        .map(r => ({
          id: String(r.user_id),
          name: window.QC_CODEC?.decodeName ? window.QC_CODEC.decodeName(r.name_code) : String(r.name_code || 'Học sinh'),
          className: String(r.class_code || ''),
          school: window.QC_CODEC?.decodeSchool ? window.QC_CODEC.decodeSchool(r.school_code) : String(r.school_code || ''),
          xp: safeCount(r.xp),
          streak: safeCount(r.streak)
        }));
      const mergedMap = new Map(loadRealPeers().map(p => [String(p.id), p]));
      remotePeers.forEach(p => mergedMap.set(p.id, p));
      saveRealPeers(Array.from(mergedMap.values()));
      if (activeTab === 'leaderboard') renderMainPane();
    } catch (_) {}
  }

  function saveProfile() {
    let saved = false;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      saved = true;
    } catch (_) {
      showToast('Không thể lưu tiến độ trên trình duyệt này. Hãy kiểm tra dung lượng lưu trữ hoặc quyền riêng tư của trang.', 'warn');
    }
    renderHeader();
    syncProfileToAcc7();
    return saved;
  }

  function computeChecksum(payloadStr) {
    let hash = 2166136261;
    const full = payloadStr + '|' + SECRET_SALT;
    for (let i = 0; i < full.length; i++) {
      hash ^= full.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36).toUpperCase();
  }

  function generateExportCode() {
    const clean = {
      id: profile.id,
      name: profile.name,
      className: profile.className,
      xp: Number(profile.xp) || 0,
      streak: Number(profile.streak) || 0,
      lastStudyDate: profile.lastStudyDate || '',
      historyDates: Array.isArray(profile.historyDates) ? profile.historyDates.slice(-30) : [],
      completedNodes: profile.completedNodes || {}
    };
    const json = JSON.stringify(clean);
    const b64 = btoa(unescape(encodeURIComponent(json)));
    const sig = computeChecksum(b64);
    return 'QC1-' + sig + '-' + b64;
  }

  function restoreFromImportCode(rawCode) {
    const trimmed = String(rawCode || '').trim();
    const parts = trimmed.split('-');
    if (parts.length < 3 || parts.at(0) !== 'QC1') throw new Error(t('study.importInvalidFormat', 'Mã không đúng định dạng QC1-...'));
    const sig = parts.at(1);
    const b64 = parts.slice(2).join('-');
    if (computeChecksum(b64) !== sig) throw new Error(t('study.importChecksumInvalid', 'Mã bị sai ký tự hoặc đã bị chỉnh sửa.'));
    const json = decodeURIComponent(escape(atob(b64)));
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error(t('study.importDataInvalid', 'Dữ liệu mã không hợp lệ.'));
    const current = loadProfile();
    const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
    profile = {
      ...current,
      id: typeof parsed.id === 'string' && /^HS-[A-Z0-9]+$/i.test(parsed.id) ? parsed.id.slice(0, 80) : current.id,
      name: typeof parsed.name === 'string' ? parsed.name.slice(0, 120) : current.name,
      className: typeof parsed.className === 'string' ? parsed.className.slice(0, 80) : current.className,
      xp: Math.max(0, safeCount(parsed.xp, current.xp)),
      streak: Math.max(0, safeCount(parsed.streak, current.streak)),
      lastStudyDate: validDate(parsed.lastStudyDate) ? parsed.lastStudyDate : current.lastStudyDate,
      historyDates: Array.isArray(parsed.historyDates)
        ? Array.from(new Set(parsed.historyDates.filter(validDate))).slice(-120)
        : current.historyDates,
      completedNodes: parsed.completedNodes && typeof parsed.completedNodes === 'object' && !Array.isArray(parsed.completedNodes)
        ? sanitizeCompletedNodes(parsed.completedNodes)
        : current.completedNodes
    };
    saveProfile();
  }

  function getRoadmapStages() {
    let teacherConfigs = [];
    let customStages = [];
    try {
      const saved = JSON.parse(localStorage.getItem(ROADMAP_KEY) || 'null');
      if (Array.isArray(saved)) teacherConfigs = saved.filter(item => item && typeof item === 'object');
    } catch (_) {}
    try {
      const rawCustom = JSON.parse(localStorage.getItem('qc_student_custom_stages_v1') || '[]');
      if (Array.isArray(rawCustom)) customStages = rawCustom.filter(item => item && typeof item === 'object');
    } catch (_) {}

    const teacherMap = new Map(teacherConfigs.map(item => [String(item.id), item]));
    const studentMap = new Map(customStages.map(item => [String(item.id), item]));
    const getConfig = id => ({ ...(studentMap.get(String(id)) || {}), ...(teacherMap.get(String(id)) || {}) });
    const isHidden = value => value === true || value === 1 || String(value).toLowerCase() === 'true';

    try {
      const projs = JSON.parse(localStorage.getItem('quiz_craft_projects_v1') || '[]');
      if (Array.isArray(projs) && projs.length) {
        const lessonSets = JSON.parse(localStorage.getItem(LESSON_SETS_KEY) || '[]');
        let activeSetId = localStorage.getItem(ACTIVE_SET_KEY) || '';
        let activeSet = Array.isArray(lessonSets) ? lessonSets.find(set => String(set.id) === String(activeSetId)) : null;
        if (!activeSet && Array.isArray(lessonSets) && lessonSets.length) {
          activeSet = lessonSets.at(-1); activeSetId = String(activeSet.id);
          try { localStorage.setItem(ACTIVE_SET_KEY, activeSetId); } catch (_) {}
        }
        const activeStageIds = activeSet && Array.isArray(activeSet.stageIds) ? new Set(activeSet.stageIds.map(String)) : null;
        const projectMap = new Map(projs
          .filter(p => p && p.id !== undefined && p.id !== null)
          .map(p => [String(p.id), p]));
        let activeProjs;

        if (teacherConfigs.length) {
          // Khi giáo viên đã chọn thứ tự chặng, chỉ hiển thị các đề được giao theo đúng thứ tự đó.
          const seenTeacherIds = new Set();
          const teacherOrdered = teacherConfigs
            .filter(config => {
              const id = String(config.id);
              if (seenTeacherIds.has(id) || isHidden(config.hidden) || isHidden(studentMap.get(id)?.hidden)) return false;
              if (activeStageIds && !activeStageIds.has(id)) return false;
              seenTeacherIds.add(id);
              return true;
            })
            .map(config => projectMap.get(String(config.id)))
            .filter(Boolean);
          const teacherIds = new Set(teacherConfigs.map(config => String(config.id)));
          const studentExtras = customStages
            .filter(config => !teacherIds.has(String(config.id)) && !isHidden(config.hidden) && (!activeStageIds || activeStageIds.has(String(config.id))))
            .map(config => projectMap.get(String(config.id)))
            .filter(Boolean);
          const includedIds = new Set([...teacherOrdered, ...studentExtras].map(project => String(project.id)));
          const otherImportedProjects = projs.filter(project => project && project.id !== undefined &&
            !teacherIds.has(String(project.id)) && !includedIds.has(String(project.id)) &&
            (!activeStageIds || activeStageIds.has(String(project.id))) &&
            !isHidden(studentMap.get(String(project.id))?.hidden));
          // Hiện cả project/JSON vừa nhập; danh sách giáo viên vẫn được ưu tiên ở đầu lộ trình.
          activeProjs = [...teacherOrdered, ...studentExtras, ...otherImportedProjects];
        } else {
          activeProjs = projs.filter(p => {
            if (!p || p.id === undefined || p.id === null) return false;
            return (!activeStageIds || activeStageIds.has(String(p.id))) && !isHidden(studentMap.get(String(p.id))?.hidden);
          });
        }

        if (activeProjs.length) return activeProjs.map((p, idx) => {
          const idStr = String(p.id);
          const custom = getConfig(idStr);
          const qCount = Array.isArray(p.questions) ? p.questions.length : (Number(custom.questionCount) || 0);
          const rawTitle = String(custom.title || p.name || p.meta?.title || ('Bài luyện tập ' + (idx + 1)));
          const strippedTitle = rawTitle.replace(/^(chặng|thử thách)\s*\d+\s*[:.-]?\s*/i, '');
          const cleanTitle = 'Thử thách ' + (idx + 1) + ': ' + (strippedTitle || rawTitle);
          const autoMinScore = Math.min(8, Number((5 + idx * 0.5).toFixed(1)));
          const autoXp = 50 + idx * 20;
          const configuredMin = custom.minScore !== undefined && custom.minScore !== null && custom.minScore !== ''
            ? Number(custom.minScore) : NaN;
          const configuredXp = custom.xpReward !== undefined && custom.xpReward !== null && custom.xpReward !== ''
            ? Number(custom.xpReward) : NaN;

          return {
            id: idStr,
            step: idx + 1,
            title: cleanTitle,
            minScore: Number.isFinite(configuredMin) ? Math.max(0, Math.min(10, configuredMin)) : autoMinScore,
            xpReward: Number.isFinite(configuredXp) ? Math.max(0, configuredXp) : autoXp,
            questionCount: qCount,
            examUrl: custom.examUrl || ('./exam-shell.html?project=' + encodeURIComponent(idStr) + '&fromStudy=1')
          };
        });
      }
    } catch (_) {}

    // Không dựng chặng demo giả khi người học chưa có đề/lộ trình thực tế.
    const baseStages = teacherConfigs.length ? teacherConfigs.filter(item => !isHidden(item.hidden)) : [];
    const baseIds = new Set(baseStages.map(item => String(item.id)));
    const extraStages = customStages.filter(item => !baseIds.has(String(item.id)) && !isHidden(item.hidden));

    return [...baseStages, ...extraStages].map((item, idx) => ({
      ...item,
      step: idx + 1
    }));
  }

  window.__qcStudyGetStages = getRoadmapStages;

  function getLeagueInfo(xp) {
    if (xp >= 1500) return { name: t('study.leagueDiamond', 'Hạng Kim Cương'), color: '#38bdf8' };
    if (xp >= 700) return { name: t('study.leagueGold', 'Hạng Vàng'), color: '#fbbf24' };
    if (xp >= 250) return { name: t('study.leagueSilver', 'Hạng Bạc'), color: '#cbd5e1' };
    return { name: t('study.leagueBronze', 'Hạng Đồng'), color: '#fb923c' };
  }

  function renderHeader() {
    if (profile.lastStudyDate && profile.lastStudyDate !== todayStr() && profile.lastStudyDate !== yesterdayStr()) profile.streak = 0;
    const hasGoogle = Boolean(profile.email);
    const tag = document.getElementById('stProfileTag');
    if (tag) {
      const base = profile.name || t('study.guest', 'Khách học tập · Chưa nhập tên');
      const cls = profile.className ? ' · ' + t('study.class', 'Lớp {className}', { className: profile.className }) : '';
      tag.textContent = hasGoogle ? base + cls + ' · ' + profile.email : base + cls + ' · ID: ' + profile.id;
    }
    const loginMount = document.getElementById('stGoogleLoginMount');
    const logoutBtn = document.getElementById('stGoogleLogoutBtn');
    if (loginMount) loginMount.hidden = hasGoogle;
    if (logoutBtn) logoutBtn.hidden = !hasGoogle;

    const noteBox = document.getElementById('stSyncNoteBox');
    if (noteBox) {
      noteBox.replaceChildren();
      const heading = document.createElement('strong');
      heading.textContent = t('study.accountTitle', 'Tiến độ học tập trên thiết bị');
      const copy = document.createElement('p');
      copy.textContent = t('study.localNote', 'Tiến độ được lưu trên thiết bị này. Đăng nhập Google xác thực tài khoản, chưa đồng bộ dữ liệu học tập lên đám mây.');
      noteBox.append(heading, copy);
    }

    const streakEl = document.getElementById('stStreakVal');
    const xpEl = document.getElementById('stXpVal');
    const leagueEl = document.getElementById('stLeaguePill');
    if (streakEl) streakEl.textContent = String(profile.streak || 0);
    if (xpEl) xpEl.textContent = String(profile.xp || 0);
    if (leagueEl) {
      const league = getLeagueInfo(profile.xp || 0);
      leagueEl.textContent = league.name;
      leagueEl.style.color = league.color;
    }

    const doneToday = profile.lastStudyDate === todayStr();
    const dailyStatus = document.getElementById('stDailyStatus');
    const dailyBar = document.getElementById('stDailyProgress');
    if (dailyStatus) {
      dailyStatus.textContent = doneToday
        ? t('study.dailyDone', 'Bạn đã hoàn thành mục tiêu hôm nay.')
        : t('study.dailyPending', 'Chưa hoàn thành hôm nay (0/1 bài)');
      dailyStatus.style.color = doneToday ? '#34d399' : 'var(--muted)';
    }
    if (dailyBar) dailyBar.style.width = doneToday ? '100%' : '0%';

    const weekBox = document.getElementById('stWeekStrip');
    if (weekBox) {
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const day = new Date(Date.now() - i * 86400000);
        const iso = localDateStr(day);
        const hit = (profile.historyDates || []).includes(iso);
        days.push('<div class="st-week-day' + (hit ? ' is-hit' : '') + '"><span>' + day.getDate() + '/' + (day.getMonth() + 1) + '</span><i aria-hidden="true">' + (hit ? '•' : '–') + '</i></div>');
      }
      weekBox.innerHTML = days.join('');
    }
  }

  function playRoadmapUnlockSound() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      [523.25, 659.25, 783.99].forEach((freq, index) => {
        const osc = ctx.createOscillator(); const gain = ctx.createGain();
        osc.type = 'sine'; osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, now + index * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.055, now + index * 0.16 + 0.035);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.16 + 0.42);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now + index * 0.16); osc.stop(now + index * 0.16 + 0.44);
      });
      setTimeout(() => ctx.close().catch(() => {}), 1200);
    } catch (_) {}
  }

  function renderMainPane() {
    const pane = document.getElementById('stMainPane');
    if (!pane) return;

    if (activeTab === 'roadmap') {
      const stages = getRoadmapStages();
      if (!stages.length) {
        pane.innerHTML = '<div class="duo-unit-banner"><div><small>LỘ TRÌNH HỌC TẬP</small><strong>Bắt đầu xây dựng lộ trình của bạn.</strong></div><div class="duo-unit-actions"><button type="button" id="stMyLessonsBtn" class="st-btn st-my-lessons">📚 Bài học của tôi</button><button type="button" id="stOpenCreatorBtn" class="st-btn st-create-challenge">Tạo thử thách</button></div></div>' +
          '<section class="st-card st-roadmap-empty" style="margin:18px auto;padding:30px 22px;max-width:620px;text-align:center;border:1px dashed var(--line);border-radius:20px;background:var(--surface)"><div style="font-size:34px;margin-bottom:10px">📚</div><h2 style="margin:0 0 8px;font-size:19px">Chưa có đề thi trong lộ trình</h2><p style="margin:0 auto 16px;max-width:460px;color:var(--muted);line-height:1.6">Bạn vẫn có thể sử dụng trang này bình thường. Hãy nhập đề, tạo thử thách hoặc nhận link lộ trình từ giáo viên để bắt đầu học.</p><button type="button" id="stOpenCreatorEmptyBtn" class="st-btn st-btn-primary">Tạo lộ trình đầu tiên</button></section>';
        const emptyCreate = document.getElementById('stOpenCreatorBtn');
        const emptyCreateAlt = document.getElementById('stOpenCreatorEmptyBtn');
        const openCreator = () => window.__qcOpenStudentCreator?.();
        emptyCreate?.addEventListener('click', openCreator);
        emptyCreateAlt?.addEventListener('click', openCreator);
        document.getElementById('stMyLessonsBtn')?.addEventListener('click', () => window.__qcOpenMyLessons?.());
        return;
      }
      const offsets = [0, -64, -92, -64, 0, 64, 92, 64];
      let firstCurrentFound = false;

      const nodesHtml = stages.map((st, idx) => {
        const prev = idx > 0 ? stages.at(idx - 1) : null;
        const prevRecord = prev ? profile.completedNodes?.[prev.id] : { passed: true };
        const unlocked = idx === 0 || Boolean(prevRecord?.passed);
        const myRecord = profile.completedNodes?.[st.id];
        const isDone = Boolean(myRecord?.passed);
        const isCurrent = unlocked && !isDone && !firstCurrentFound;
        if (isCurrent) firstCurrentFound = true;

        const shiftX = offsets.at(idx % offsets.length);
        const stateClass = isDone ? 'is-done' : (unlocked ? 'is-active' : 'is-locked');
        const iconHtml = isDone ? '✓' : (unlocked ? '★' : '–');
        const bubbleHtml = isCurrent ? '<div class="duo-start-bubble">' + t('study.start', 'BẮT ĐẦU') + '</div>' : '';
        const btnTag = unlocked
          ? '<button type="button" data-launch-idx="' + idx + '" class="duo-circle-btn ' + stateClass + '" title="' + t('study.nodeOpenTitle', 'Chọn để bắt đầu luyện tập') + '">' + iconHtml + '</button>'
          : '<div class="duo-circle-btn is-locked" title="' + t('study.nodeLockedTitle', 'Hoàn thành thử thách trước để mở khóa') + '">–</div>';

        return '<div class="duo-node-item ' + (isCurrent ? 'is-current' : '') + '" data-duo-idx="' + idx + '" data-caption-side="' + (idx % 2 ? 'left' : 'right') + '" data-theme-idx="' + (idx % 5) + '" style="--shift-x:' + shiftX + 'px">' +
          bubbleHtml +
          btnTag +
          '<div class="duo-node-caption">' +
            '<strong>' + escapeHtml(st.title) + '</strong>' +
            '<span>' + (st.questionCount ? st.questionCount + ' câu · ' : '') + '≥ ' + st.minScore + 'đ · +' + st.xpReward + ' XP' + (myRecord ? ' · <b style="color:var(--accent)">' + safeCount(myRecord.bestScore) + 'đ</b>' : '') + '</span>' +
          '</div>' +
        '</div>';
      }).join('');

      const doneTotal = stages.filter(s => profile.completedNodes?.[s.id]?.passed).length;
      pane.innerHTML = '<div class="duo-unit-banner">' +
          '<div><small>' + t('study.roadmapProgress', 'LỘ TRÌNH HỌC · ĐÃ HOÀN THÀNH {done}/{total} THỬ THÁCH', { done: doneTotal, total: stages.length }) + '</small><strong>' + t('study.roadmapHint', 'Học từng bước, luyện tập thường xuyên để mở khóa chặng tiếp theo.') + '</strong></div>' +
          '<div class="duo-unit-actions"><button type="button" id="stMyLessonsBtn" class="st-btn st-my-lessons">📚 Bài học của tôi</button><button type="button" id="stOpenCreatorBtn" class="st-btn st-create-challenge">' + t('study.createChallenge', 'Tạo thử thách') + '</button></div>' +
        '</div>' +
        '<div class="duo-map" id="duoMapContainer">' +
          '<svg class="duo-svg-line" id="duoSvgCurve"></svg>' +
          nodesHtml +
        '</div>';

      requestAnimationFrame(() => {
        const mapEl = document.getElementById('duoMapContainer');
        const svgEl = document.getElementById('duoSvgCurve');
        if (!mapEl || !svgEl) return;
        const items = Array.from(mapEl.querySelectorAll('.duo-node-item'));
        if (items.length < 2) return;
        const mapRect = mapEl.getBoundingClientRect();
        const pts = items.map(item => {
          const btn = item.querySelector('.duo-circle-btn');
          const r = btn.getBoundingClientRect();
          return {
            x: r.left - mapRect.left + r.width / 2,
            y: r.top - mapRect.top + r.height / 2,
            unlocked: !btn.classList.contains('is-locked')
          };
        });
        let pathsHtml = '';
        let celebrationId = '';
        try { celebrationId = localStorage.getItem(PATH_CELEBRATION_KEY) || ''; } catch (_) {}
        const celebrationIndex = celebrationId ? stages.findIndex(stage => String(stage.id) === String(celebrationId)) : -1;
        for (let i = 0; i < pts.length - 1; i++) {
          const p1 = pts.at(i), p2 = pts.at(i + 1);
          const midY = (p1.y + p2.y) / 2;
          const segD = 'M ' + p1.x + ' ' + p1.y + ' C ' + p1.x + ' ' + midY + ', ' + p2.x + ' ' + midY + ', ' + p2.x + ' ' + p2.y;
          if (p1.unlocked && p2.unlocked) {
            pathsHtml += '<path d="' + segD + '" fill="none" stroke="rgba(16, 185, 129, 0.25)" stroke-width="14" stroke-linecap="round" />' +
                         '<path d="' + segD + '" fill="none" stroke="var(--accent)" stroke-width="6" stroke-linecap="round" />';
            if (i === celebrationIndex) pathsHtml += '<path class="duo-path-energy" data-energy-to="' + (i + 1) + '" d="' + segD + '" fill="none" stroke="#e0f2fe" stroke-width="8" stroke-linecap="round" />';
          } else {
            pathsHtml += '<path d="' + segD + '" fill="none" stroke="var(--line)" stroke-width="5" stroke-linecap="round" stroke-dasharray="10 8" />';
          }
        }
        svgEl.innerHTML = pathsHtml;
        const energyPath = svgEl.querySelector('.duo-path-energy');
        if (energyPath) {
          const targetNode = mapEl.querySelector('.duo-node-item[data-duo-idx="' + energyPath.dataset.energyTo + '"]');
          targetNode?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          try {
            const length = energyPath.getTotalLength();
            energyPath.style.setProperty('--qc-energy-length', length + 'px');
            energyPath.style.strokeDasharray = '42 ' + length;
            energyPath.style.strokeDashoffset = String(length);
          } catch (_) {}
          energyPath.addEventListener('animationend', () => {
            const nextNode = mapEl.querySelector('.duo-node-item[data-duo-idx="' + energyPath.dataset.energyTo + '"]');
            if (nextNode) {
              nextNode.classList.add('is-unlock-celebrating');
              nextNode.querySelector('.duo-circle-btn')?.classList.add('is-unlock-star');
              playRoadmapUnlockSound();
              setTimeout(() => { nextNode.classList.remove('is-unlock-celebrating'); nextNode.querySelector('.duo-circle-btn')?.classList.remove('is-unlock-star'); }, 3200);
            }
          }, { once: true });
        }
        if (celebrationIndex >= 0) { try { localStorage.removeItem(PATH_CELEBRATION_KEY); } catch (_) {} }
      });

      document.getElementById('stMyLessonsBtn')?.addEventListener('click', () => window.__qcOpenMyLessons?.());
      document.getElementById('stOpenCreatorBtn')?.addEventListener('click', () => {
        if (typeof window.__qcOpenStudentCreator === 'function') {
          window.__qcOpenStudentCreator();
        }
      });

      pane.querySelectorAll('[data-launch-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const stageObj = stages[Number(btn.dataset.launchIdx)];
          if (!stageObj) return;
          if (typeof window.__qcOpenStageChoice === 'function') {
            window.__qcOpenStageChoice(stageObj);
          } else if (typeof window.__qcStartDuoLesson === 'function') {
            window.__qcStartDuoLesson(stageObj);
          }
        });
      });
    } else if (activeTab === 'leaderboard') {
      const myXp = Number(profile.xp) || 0;
      const myClass = (profile.className || '').trim();
      const mySchool = (profile.school || '').trim();
      const myEntry = {
        id: profile.id,
        name: profile.name || 'Bạn (Học sinh)',
        className: myClass || 'Chưa nhập lớp',
        school: mySchool || 'Chưa chọn trường',
        xp: myXp,
        streak: profile.streak || 0,
        isMe: true
      };

      const peers = loadRealPeers().filter(p => {
        if (!p || typeof p !== 'object') return false;
        if (lbScope === 'class') return myClass && String(p.className || '').toLowerCase() === myClass.toLowerCase();
        if (lbScope === 'school') return mySchool && String(p.school || '').toLowerCase() === mySchool.toLowerCase();
        return true;
      }).map(p => ({
        id: String(p.id || ''),
        name: String(p.name || 'Học sinh Quiz Craft'),
        className: String(p.className || 'Chưa nhập lớp'),
        school: String(p.school || 'Chưa chọn trường'),
        xp: Math.max(0, safeCount(p.xp)),
        streak: Math.max(0, safeCount(p.streak)),
        isMe: false
      }));

      const fullList = [myEntry, ...peers];

      fullList.sort((a, b) => safeCount(b.xp) - safeCount(a.xp));
      const myRank = fullList.findIndex(item => item.isMe) + 1;
      const top100 = fullList.slice(0, 100);
      const xpForTop100 = top100.length >= 100 ? Math.max(0, (top100.at(99)?.xp || 0) - myXp + 10) : 0;

      const rankHtml = top100.map((p, i) => {
        const medal = i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : ('#' + (i + 1))));
        const subInfo = t('study.class', 'Lớp {className}', { className: p.className }) + (lbScope === 'global' ? ' · ' + p.school : '') + ' · ' + t('study.streakDays', '{count} ngày', { count: p.streak });
        return '<div class="st-rank-row ' + (p.isMe ? 'is-me' : '') + '">' +
          '<div style="display:flex;align-items:center;gap:12px">' +
            '<strong style="min-width:36px;text-align:center;font-size:14.5px;color:' + (i < 3 ? 'var(--gold)' : 'var(--muted)') + '">' + medal + '</strong>' +
            '<div>' +
              '<strong style="display:block;font-size:14px">' + escapeHtml(p.name) + (p.isMe ? ' <span style="color:var(--primary)">(' + escapeHtml(t('study.you', 'Bạn')) + ')</span>' : '') + '</strong>' +
              '<small style="color:var(--muted)">' + escapeHtml(subInfo) + '</small>' +
            '</div>' +
          '</div>' +
          '<strong style="color:var(--primary);font-size:14px">' + safeCount(p.xp) + ' XP</strong>' +
        '</div>';
      }).join('');

      const scopeTitle = lbScope === 'class' ? t('study.rankClass', 'Cùng lớp') : (lbScope === 'school' ? t('study.rankSchool', 'Cùng trường') + ' ' + mySchool : t('study.rankGlobal', 'Toàn hệ thống'));
      const stickyRankNote = myRank <= 100
        ? t('study.topRank', 'Bạn đang ở vị trí Top {rank}.', { rank: myRank })
        : t('study.outsideRank', 'Bạn đang ngoài Top 100 · Cần thêm {xp} XP để vào bảng.', { xp: xpForTop100 });

      pane.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">' +
          '<div>' +
            '<h2 style="margin:0;font-size:18px">' + escapeHtml(t('study.leaderboardTitle', 'Bảng xếp hạng · {scope}', { scope: scopeTitle })) + '</h2>' +
            '<span style="font-size:12px;color:var(--muted)">' + t('study.leaderboardSub', 'Tối đa 100 vị trí đầu · {league}', { league: getLeagueInfo(myXp).name }) + '</span>' +
          '</div>' +
          '<div class="st-lb-switch">' +
            '<button type="button" class="st-lb-pill ' + (lbScope === 'class' ? 'is-active' : '') + '" data-lb-scope="class">' + t('study.rankClass', 'Cùng lớp') + '</button>' +
            '<button type="button" class="st-lb-pill ' + (lbScope === 'school' ? 'is-active' : '') + '" data-lb-scope="school">' + t('study.rankSchool', 'Cùng trường') + '</button>' +
            '<button type="button" class="st-lb-pill ' + (lbScope === 'global' ? 'is-active' : '') + '" data-lb-scope="global">' + t('study.rankGlobal', 'Toàn hệ thống') + '</button>' +
          '</div>' +
        '</div>' +
        '<p class="st-rank-sample-note">Bảng xếp hạng chỉ hiển thị thành tích thực tế của người học đã ghi nhận trên hệ thống.</p>' +
        '<div class="st-lb-scroll">' + rankHtml + '</div>' +
        '<div class="st-my-rank-sticky">' +
          '<div style="display:flex;align-items:center;gap:12px">' +
            '<div style="padding:6px 12px;border-radius:11px;background:var(--primary);color:var(--primary-ink);font-weight:900;font-size:14px">' + t('study.rank', 'Hạng #{rank}', { rank: myRank }) + '</div>' +
            '<div>' +
              '<strong style="display:block;font-size:14.5px">' + escapeHtml(myEntry.name) + '</strong>' +
              '<small style="color:var(--muted);font-size:12px">' + stickyRankNote + '</small>' +
            '</div>' +
          '</div>' +
          '<strong style="font-size:16px;color:var(--primary)">' + safeCount(myXp) + ' XP</strong>' +
        '</div>';

      const shareBar = document.createElement('div');
      shareBar.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
      shareBar.innerHTML =
        '<button type="button" id="stDownloadCardBtn" class="st-btn st-btn-primary">🖼️ Tải ảnh thẻ thành tích</button>';
      pane.insertBefore(shareBar, pane.querySelector('.st-lb-scroll'));

      shareBar.querySelector('#stDownloadCardBtn')?.addEventListener('click', downloadAchievementCardPng);
      pane.querySelectorAll('[data-lb-scope]').forEach(btn => {
        btn.addEventListener('click', () => {
          lbScope = btn.dataset.lbScope;
          renderMainPane();
        });
      });
    } else {
      pane.innerHTML = '<h2 class="st-profile-panel-title">' + escapeHtml(t('study.profileCardTitle', 'Hồ sơ học tập và sao lưu')) + '</h2><p class="st-profile-panel-copy">' + escapeHtml(t('study.profileCardCopy', 'Bạn có thể học mà không cần đăng nhập. Tiến độ hiện được lưu trong trình duyệt này. Hãy tạo mã sao lưu trước khi xóa dữ liệu hoặc đổi thiết bị.')) + '</p><div class="st-profile-stats"><div>' + escapeHtml(t('study.studentId', 'Mã học sinh')) + '<strong>' + escapeHtml(profile.id) + '</strong></div><div>' + escapeHtml(t('study.totalXp', 'Tổng điểm kinh nghiệm')) + '<strong>' + safeCount(profile.xp) + ' XP</strong></div><div>' + escapeHtml(t('study.currentStreak', 'Chuỗi ngày hiện tại')) + '<strong>' + safeCount(profile.streak) + ' ' + escapeHtml(t('study.days', 'ngày')) + '</strong></div></div>';
    }
  }

  window.__qcRefreshStudyHub = function () {
    renderHeader();
    renderMainPane();
  };

  window.__qcRecordStudyCompletion = function (projectId, score, maxScore = 10, bonusXp = null) {
    const scoreValue = safeCount(score);
    const maxValue = safeCount(maxScore, 10);
    const normalizedScore = Math.max(0, Math.min(10, maxValue > 0 ? (scoreValue / maxValue) * 10 : scoreValue));
    const today = todayStr();
    if (profile.lastStudyDate !== today) {
      profile.streak = (profile.lastStudyDate === yesterdayStr()) ? (profile.streak + 1) : 1;
      profile.lastStudyDate = today;
      profile.historyDates = Array.from(new Set([...(profile.historyDates || []), today]));
    }
    const gained = Math.max(0, bonusXp !== null ? safeCount(bonusXp) : Math.max(10, Math.round(normalizedScore * 10)));
    profile.xp = Math.max(0, safeCount(profile.xp) + gained);
    if (projectId) {
      const st = getRoadmapStages().find(x => String(x.id) === String(projectId));
      const minPass = st ? Number(st.minScore) : 5;
      const prev = profile.completedNodes?.[projectId] || { bestScore: 0, passed: false };
      profile.completedNodes = profile.completedNodes || {};
      profile.completedNodes[projectId] = {
        bestScore: Math.max(safeCount(prev.bestScore), Math.min(10, Math.max(0, safeCount(normalizedScore)))),
        passed: prev.passed || normalizedScore >= minPass
      };
      if (normalizedScore >= minPass) { try { localStorage.setItem(PATH_CELEBRATION_KEY, String(projectId)); } catch (_) {} }
    }
    saveProfile();
  };

  window.addEventListener('qc:study-language-change', () => {
    const theme = document.documentElement.getAttribute('data-theme') || 'dark';
    const themeButton = document.getElementById('stThemeToggleBtn');
    if (themeButton) {
      themeButton.textContent = ['dark', 'cyber', 'nebula', 'matrix', 'ember'].includes(theme)
        ? t('study.themeLight', 'Giao diện sáng')
        : t('study.themeDark', 'Giao diện tối');
    }
    renderHeader();
    renderMainPane();
    if (!profile.email) setupGoogleSignIn();
  });

  document.addEventListener('DOMContentLoaded', async () => {
    let storedTheme = 'dark';
    try { storedTheme = localStorage.getItem(THEME_KEY) || 'dark'; } catch (_) {}
    applyTheme(window.__qcStudyThemes?.get?.() || storedTheme);
    document.getElementById('stThemeToggleBtn')?.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      const isDark = ['dark', 'cyber', 'nebula', 'matrix', 'ember'].includes(current);
      applyTheme(isDark ? 'mint' : 'dark');
    });
    // Nhận link chia sẻ trước khi chờ khôi phục phiên đăng nhập từ mạng.
    // Lộ trình được lưu cục bộ nên không phụ thuộc trạng thái Google/Supabase.
    absorbIncomingRoadmapFromUrl();
    absorbIncomingPeerFromUrl();
    await restoreGoogleSession();
    setupGoogleSignIn();
    document.getElementById('stGoogleLogoutBtn')?.addEventListener('click', signOutGoogle);
    const nameInp = document.getElementById('stNameInput');
    const classInp = document.getElementById('stClassInput');
    const schoolInp = document.getElementById('stSchoolInput');
    if (nameInp) nameInp.value = profile.name || '';
    if (classInp) classInp.value = profile.className || '';
    if (schoolInp) schoolInp.value = profile.school || '';

    document.getElementById('stSaveProfileBtn')?.addEventListener('click', () => {
      profile.name = (nameInp?.value || '').trim();
      profile.className = (classInp?.value || '').trim();
      profile.school = (schoolInp?.value || '').trim();
      saveProfile();
      renderMainPane();
      showToast(t('study.toastProfileSaved', 'Đã lưu thông tin học tập.'), 'success');
    });

    document.querySelectorAll('[data-st-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.stTab;
        document.querySelectorAll('[data-st-tab]').forEach(b => b.classList.toggle('is-active', b === btn));
        renderMainPane();
        if (activeTab === 'leaderboard') pullGlobalLeaderboardFromAcc7();
      });
    });
    pullGlobalLeaderboardFromAcc7();

    const modal = document.getElementById('stTransferModal');
    const outBox = document.getElementById('stExportCodeOut');
    document.getElementById('stOpenTransferBtn')?.addEventListener('click', () => {
      if (outBox) outBox.value = generateExportCode();
      if (modal) modal.hidden = false;
    });
    const closeModal = () => { if (modal) modal.hidden = true; };
    modal?.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
    document.getElementById('stTransferClose')?.addEventListener('click', closeModal);
    document.getElementById('stCopyExportBtn')?.addEventListener('click', async () => {
      if (!outBox) return;
      let copied = false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(outBox.value);
          copied = true;
        }
      } catch (_) {}
      if (!copied) {
        try {
          outBox.focus(); outBox.select();
          copied = document.execCommand('copy') === true;
        } catch (_) {}
      }
      showToast(copied
        ? t('study.toastCodeCopied', 'Đã sao chép mã. Hãy lưu mã ở nơi an toàn để dùng khi đổi thiết bị.')
        : 'Không thể tự sao chép. Hãy chọn toàn bộ mã và sao chép thủ công.', copied ? 'success' : 'warn');
    });
    document.getElementById('stApplyImportBtn')?.addEventListener('click', () => {
      try {
        restoreFromImportCode(document.getElementById('stImportCodeIn')?.value || '');
        if (nameInp) nameInp.value = profile.name || '';
        if (classInp) classInp.value = profile.className || '';
        renderMainPane();
        closeModal();
        showToast(t('study.toastRestoreSuccess', 'Khôi phục tiến độ thành công.'), 'success');
      } catch (err) {
        showToast(err.message || t('study.importUnknownError', 'Không thể khôi phục mã này.'), 'warn');
      }
    });
    renderHeader();
    renderMainPane();
});
})();