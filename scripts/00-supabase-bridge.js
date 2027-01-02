(function() {
  const CLUSTERS = (window.QUIZ_CRAFT_CONFIG && window.QUIZ_CRAFT_CONFIG.clusters) || {
    acc1: { url: 'https://' + 'txqwxixrwjjygmqptwdx' + '.supabase.co', key: 'sb_publishable_DnFpnLBXuLgPomrtBlpSVw_s4b0EALw' },
    acc2: { url: 'https://' + 'dcltyrzlvtmyvrqccnys' + '.supabase.co', key: 'sb_publishable_GO7Vr6Jf9RBi83796BgAQQ_H3GIPZvM' },
    acc3: { url: 'https://' + 'wfduvtnvgmklnwoqofgn' + '.supabase.co', key: 'sb_publishable_YaGmnSytCJj_a7jkWrivmQ_EZ8FjC_x' },
    acc4: { url: 'https://' + 'bxdeafjozovyzotckqnj' + '.supabase.co', key: 'sb_publishable_0TYrZE6yob5m33ISyT1LIw_bYDyGgfu' },
    acc5: { url: 'https://' + 'wtzwkrawvqtisegxypbs' + '.supabase.co', key: 'sb_publishable__I9TJl9tCy8hx4U_9hZbDA_8xkjQmwT' },
    acc6: { url: 'https://' + 'hxcyjzjzkjxkaodrxlvm' + '.supabase.co', key: 'sb_publishable_Q6T4cyYP1S00zNjbU-5nEQ_kEePXGyC' }
  };
  const MAIN_KEYS = ['acc1', 'acc2', 'acc3', 'acc4', 'acc5'];
  function hashClusterKey(str) {
    var s = String(str || 'default').toLowerCase().trim(), h = 0;
    for (var i = 0; i < s.length; i++) { h = ((h << 5) - h) + s.charCodeAt(i); h |= 0; }
    return Math.abs(h);
  }
  const SB2_URL = CLUSTERS.acc6.url;
  const SB2_KEY = CLUSTERS.acc6.key;
  window.__QC_SB2 = { url: SB2_URL, key: SB2_KEY };
  function getActiveCluster(params) {
    if (params?.cluster && CLUSTERS[params.cluster]) return CLUSTERS[params.cluster];
    const key = params?.teacherId || params?.email || (typeof teacherId !== 'undefined' ? teacherId : '') || window.quizCraftSession?.teacherId || window.quizCraftSession?.email || 'default';
    return CLUSTERS[MAIN_KEYS[hashClusterKey(key) % 5]] || CLUSTERS.acc1;
  }
  const QC_OTP_STORAGE_KEY = 'qc-otp-store-v1';
  const QC_GLOBAL_OTP_CD_KEY = 'qc-global-otp-cooldown-until';
  function readOtpStore() {
    try { return JSON.parse(localStorage.getItem(QC_OTP_STORAGE_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function writeOtpStore(data) {
    try { localStorage.setItem(QC_OTP_STORAGE_KEY, JSON.stringify(data || {})); } catch (e) {}
  }
  window.__qcOtpStore = new Proxy(readOtpStore(), {
    get(target, prop) { const fresh = readOtpStore(); return fresh[prop]; },
    set(target, prop, val) { const fresh = readOtpStore(); fresh[prop] = val; writeOtpStore(fresh); return true; },
    deleteProperty(target, prop) { const fresh = readOtpStore(); delete fresh[prop]; writeOtpStore(fresh); return true; }
  });

  const encName = (s) => (window.QC_CODEC ? window.QC_CODEC.encodeName(s) : String(s || ''));
  const decName = (s) => (window.QC_CODEC ? window.QC_CODEC.decodeName(s) : String(s || ''));
  const encTitle = (s) => (window.QC_CODEC ? window.QC_CODEC.encodeExamTitle(s) : String(s || ''));
  const decTitle = (s) => (window.QC_CODEC ? window.QC_CODEC.decodeExamTitle(s) : String(s || ''));

  function currentTeacherUuid(params) {
    const token = String(params.sessionToken || window.quizCraftSession?.sessionToken || '');
    return token.replace(/^SB-SESS-/, '') || String(window.quizCraftSession?.uuid || '');
  }

  async function sbRpc(fnName, body = {}, cluster = null) {
    const cl = cluster || getActiveCluster();
    const res = await fetch(cl.url + '/rest/v1/rpc/' + fnName, {
      method: 'POST',
      headers: {
        'apikey': cl.key,
        'Authorization': 'Bearer ' + cl.key,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error('Lỗi Supabase (' + res.status + '): ' + errText);
    }
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  async function sbFetch(path, options = {}, cluster = null) {
    const cl = cluster || getActiveCluster();
    const res = await fetch(cl.url + '/rest/v1/' + path, {
      ...options,
      headers: {
        'apikey': cl.key,
        'Authorization': 'Bearer ' + cl.key,
        'Content-Type': 'application/json',
        'Prefer': options.prefer || 'return=representation',
        ...(options.headers || {})
      }
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error('Lỗi Supabase (' + res.status + '): ' + errText);
    }
    const text = await res.text();
    return text ? JSON.parse(text) : [];
  }

  async function sbFetchAll(path, pageSize = 1000) {
    const all = [];
    for (let offset = 0; ; offset += pageSize) {
      const page = await sbFetch(path, { headers: { 'Range-Unit': 'items', 'Range': offset + '-' + (offset + pageSize - 1) } });
      if (Array.isArray(page)) all.push(...page);
      if (!Array.isArray(page) || page.length < pageSize) break;
    }
    return all;
  }

  window.__qcSupabaseBridge = async function(params) {
    const action = String(params.action || '');
    const _cl = getActiveCluster(params);
    const _sbRpc = (fn, body) => sbRpc(fn, body, _cl);
    const _sbFetch = (path, opt) => sbFetch(path, opt, _cl);

    if (action === 'registerExam') {
      const lockMode = String(params.lockMode || 'UNLOCKED').toUpperCase();
      const lockAt = params.lockAt ? new Date(params.lockAt) : null;
      if (lockMode === 'LOCKED' && (!lockAt || Number.isNaN(lockAt.getTime()) || lockAt.getTime() <= Date.now())) {
        return { ok: false, error: 'Thời điểm khóa đề không hợp lệ hoặc không còn ở tương lai.' };
      }
      const accessMode = String(params.accessMode || 'PUBLIC').toUpperCase() === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC';
      const status = lockMode === 'LOCKED_NOW' ? 'LOCKED' : 'ACTIVE';
      const cfgStr = window.QC_CODEC?.packCfg
        ? window.QC_CODEC.packCfg({
            maxScore: params.maxScore,
            emailRequired: params.emailRequired,
            antiCopy: params.antiCopy,
            antiScreenshot: params.antiScreenshot,
            accessMode,
            status
          })
        : 'FFFPA';

      const res = await sbRpc('qc_register_exam', {
        p_uuid: currentTeacherUuid(params),
        p_id_de: String(params.examId || ''),
        p_id_gv: String(params.teacherId || ''),
        p_ten_de: encTitle(params.examTitle || ''),
        p_ma_lop: String(params.classCode || ''),
        p_so_cau: Number(params.questionCount || 0),
        p_cfg: cfgStr,
        p_khoa_den: lockMode === 'LOCKED' && lockAt ? lockAt.toISOString() : null,
        p_project_key: String(params.projectKey || ''),
        p_update_only: !!(params.updateOnly === true || String(params.updateOnly).toLowerCase() === 'true')
      });
      if (!res || !res.ok) return { ok: false, error: res?.error || 'Không thể đăng ký đề.' };
      return {
        ok: true,
        examId: res.examId || String(params.examId),
        projectKey: res.projectKey || String(params.projectKey || ''),
        updated: true,
        updatedExamCount: 1,
        accessMode: String(params.accessMode || 'PUBLIC').toUpperCase() === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC',
        lockMode: lockMode,
        lockedUntil: lockMode === 'LOCKED' && lockAt ? lockAt.toISOString() : ''
      };
    }

    if (action === 'findProjectExam') {
      const data = await sbRpc('qc_teacher_data', {
        p_uuid: currentTeacherUuid(params),
        p_id_gv: String(params.teacherId || '')
      });
      if (!data || !data.ok) return { ok: false, found: false, error: data?.error || 'Không xác thực được giáo viên.' };
      const exams = Array.isArray(data.exams) ? data.exams : [];
      const examId = String(params.examId || '').trim();
      const projectKey = String(params.projectKey || '').trim();
      const found = exams.find(e => (examId && String(e.id_de) === examId) || (projectKey && String(e.project_key) === projectKey));
      if (!found) return { ok: true, found: false };
      const unpacked = found.cfg && window.QC_CODEC?.unpackCfg ? window.QC_CODEC.unpackCfg(found.cfg) : found;
      return {
        ok: true, found: true,
        examId: String(found.id_de || ''),
        teacherId: String(found.id_gv || ''),
        projectKey: String(found.project_key || projectKey),
        status: String(unpacked.trang_thai || 'ACTIVE'),
        accessMode: String(unpacked.che_do_truy_cap || 'PUBLIC'),
        lockedUntil: found.khoa_den || ''
      };
    }

    if (action === 'deleteProject') {
      const tid = String(params.teacherId || '');
      const eid = String(params.examId || '');
      const pkey = String(params.projectKey || '');
      const res = await sbRpc('qc_delete_project', {
        p_uuid: currentTeacherUuid(params),
        p_id_gv: tid,
        p_id_de: eid,
        p_project_key: pkey
      });
      if (!res || !res.ok) return { ok: false, error: res?.error || 'Không xóa được đề.' };
      if (eid || pkey) {
        ['acc1', 'acc2', 'acc3', 'acc4', 'acc5', 'acc6'].forEach((cname) => {
          const cl = CLUSTERS[cname];
          if (cl?.url?.startsWith('https://')) {
            fetch(cl.url + '/rest/v1/rpc/qc_delete_stored_exam', {
              method: 'POST',
              headers: { 'apikey': cl.key, 'Authorization': 'Bearer ' + cl.key, 'Content-Type': 'application/json' },
              body: JSON.stringify({ p_teacher_id: tid, p_exam_id: eid, p_project_key: pkey })
            }).catch(() => {});
          }
        });
      }
      return { ok: true, deleted: true };
    }

    if (action === 'examAccess') {
      const access = await _sbFetch('rpc/qc_begin_exam', {
        method: 'POST',
        body: JSON.stringify({
          p_teacher_id: String(params.teacherId || ''),
          p_exam_id: String(params.examId || ''),
          p_student_id: String(params.studentId || ''),
          p_class_code: String(params.classCode || ''),
          p_entry_token: String(params.entryToken || '')
        })
      });
      const result = Array.isArray(access) ? access[0] : access;
      if (result && result.ok && result.allowed && params.guestId) {
        try {
          const guestPayload = {
            guest_id: String(params.guestId),
            last_activity_at: new Date().toISOString()
          };
          if (params.studentName) guestPayload.ten_hoc_sinh = encName(params.studentName);
          if (params.classCode) guestPayload.ma_lop = String(params.classCode);
          _sbFetch('qc_guest_accounts?on_conflict=guest_id', {
            method: 'POST',
            prefer: 'resolution=merge-duplicates,return=minimal',
            body: JSON.stringify(guestPayload)
          }).catch(function(){});
        } catch (guestTouchError) { console.warn('Quiz Craft: không cập nhật được hoạt động khách:', guestTouchError); }
      }
      return result || { ok: false, error: 'Máy chủ không trả về trạng thái vào đề.' };
    }

    if (action === 'save') {
      const fullSaveBody = {
        p_entry_token: String(params.entryToken || ''),
        p_teacher_id: String(params.teacherId || ''),
        p_exam_id: String(params.examId || ''),
        p_student_id: String(params.studentId || ''),
        p_student_name: encName(params.studentName || ''),
        p_class_code: String(params.classCode || ''),
        p_attempt_id: String(params.attemptId || ''),
        p_score: Number(params.score || 0),
        p_max_score: Number(params.maxScore || 10),
        p_elapsed_seconds: Math.max(0, Math.round(Number(params.elapsedSeconds || 0))),
        p_student_email: String(params.studentEmail || ''),
        p_guest_id: String(params.guestId || '')
      };
      let saved;
      try {
        saved = await _sbFetch('rpc/qc_submit_exam', { method: 'POST', body: JSON.stringify(fullSaveBody) });
      } catch (err) {
        if (String(err && err.message || '').includes('PGRST202')) {
          try {
            saved = await _sbFetch('rpc/qc_submit_exam', {
              method: 'POST',
              body: JSON.stringify({
                p_teacher_id: fullSaveBody.p_teacher_id,
                p_exam_id: fullSaveBody.p_exam_id,
                p_student_id: fullSaveBody.p_student_id,
                p_student_name: fullSaveBody.p_student_name,
                p_class_code: fullSaveBody.p_class_code,
                p_score: fullSaveBody.p_score,
                p_max_score: fullSaveBody.p_max_score,
                p_elapsed_seconds: fullSaveBody.p_elapsed_seconds
              })
            });
          } catch (err2) {
            if (!String(err2 && err2.message || '').includes('PGRST202')) throw err2;
            await sbFetch('lich_su', {
              method: 'POST',
              body: JSON.stringify({
                id_de: fullSaveBody.p_exam_id,
                id_gv: fullSaveBody.p_teacher_id,
                id_hs: fullSaveBody.p_student_id || fullSaveBody.p_guest_id || ('HS-' + Date.now()),
                ten_hoc_sinh: fullSaveBody.p_student_name,
                ma_lop: fullSaveBody.p_class_code,
                diem: fullSaveBody.p_score,
                diem_toi_da: fullSaveBody.p_max_score,
                thoi_luong_giay: fullSaveBody.p_elapsed_seconds,
                email_hs: fullSaveBody.p_student_email || null,
                guest_id: fullSaveBody.p_guest_id || null,
                thoi_gian_nop: new Date().toISOString()
              })
            });
            saved = { ok: true, fallback: true };
          }
        } else {
          throw err;
        }
      }
      const finalSaved = Array.isArray(saved) ? (saved[0] || { ok: false, error: 'Máy chủ không trả về kết quả lưu.' }) : saved;
      if (finalSaved && finalSaved.ok && params.guestId) {
        try {
          await sbFetch('qc_guest_accounts?on_conflict=guest_id', {
            method: 'POST',
            prefer: 'resolution=merge-duplicates,return=minimal',
            body: JSON.stringify({
              guest_id: String(params.guestId),
              ten_hoc_sinh: encName(params.studentName || ''),
              ma_lop: String(params.classCode || ''),
              last_activity_at: new Date().toISOString()
            })
          });
        } catch (e) {}
      }
      return finalSaved;
    }

    if (action === 'list') {
      const res = await sbRpc('qc_student_leaderboard', {
        p_id_gv: String(params.teacherId || ''),
        p_id_de: String(params.examId || ''),
        p_ma_lop: String(params.classCode || '')
      });
      if (!res || !res.ok) return res || { ok: false, error: 'Không tải được bảng xếp hạng.' };
      const rows = Array.isArray(res.rows) ? res.rows : [];
      const byStudent = {};
      rows.forEach(r => {
        if (!byStudent[r.id_hs]) byStudent[r.id_hs] = { studentName: decName(r.ten_hoc_sinh), classCode: r.ma_lop, score: Number(r.diem), total: 0, count: 0, highestScore: Number(r.diem), lowestScore: Number(r.diem), fastestTimeSeconds: Number(r.thoi_luong_giay), slowestTimeSeconds: Number(r.thoi_luong_giay), elapsedSeconds: Number(r.thoi_luong_giay), submittedAt: r.thoi_gian_nop, id: r.id_hs };
        const item = byStudent[r.id_hs], score = Number(r.diem), duration = Number(r.thoi_luong_giay);
        item.total += score; item.count++;
        item.highestScore = Math.max(item.highestScore, score); item.lowestScore = Math.min(item.lowestScore, score);
        item.fastestTimeSeconds = Math.min(item.fastestTimeSeconds, duration); item.slowestTimeSeconds = Math.max(item.slowestTimeSeconds, duration);
      });
      const list = Object.values(byStudent).map(s => ({ ...s, averageScore: s.total / s.count }));
      list.sort((a, b) => b.score - a.score || a.elapsedSeconds - b.elapsedSeconds);
      const scores = list.map(x => x.score);
      const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
      const rankIdx = list.findIndex(x => x.id === params.studentId);
      return {
        ok: true,
        rows: list.slice(0, 100),
        stats: { studentCount: list.length, attemptCount: rows.length, average: avg, highest: scores.length ? Math.max(...scores) : 0, lowest: scores.length ? Math.min(...scores) : 0 },
        studentRank: rankIdx >= 0 ? rankIdx + 1 : null
      };
    }

    if (action === 'catalog') {
      const data = await sbRpc('qc_teacher_data', { p_uuid: currentTeacherUuid(params), p_id_gv: String(params.teacherId || '') });
      if (!data || !data.ok) return { ok: false, error: data?.error || 'Không tải được danh sách đề.' };
      const exams = Array.isArray(data.exams) ? data.exams : [];
      const history = Array.isArray(data.history) ? data.history : [];
      const byProject = {};
      exams.forEach(e => {
        const key = e.project_key ? 'P:' + e.project_key : 'E:' + e.id_de;
        if (!byProject[key]) byProject[key] = { groupKey: key, projectKey: e.project_key || '', title: decTitle(e.ten_de) || 'Đề chưa đặt tên', classCode: e.ma_lop || '', examIds: [], examId: e.id_de, createdAt: e.ngay_tao, takenClasses: [] };
        byProject[key].examIds.push(e.id_de);
      });
      // Đếm lượt nộp và số học sinh duy nhất theo từng đề/dự án.
      const historyAvailable = Array.isArray(data.history);
      Object.values(byProject).forEach(group => {
        const ids = new Set((group.examIds || []).map(String));
        const matched = history.filter(h => ids.has(String(h.id_de || '')));
        const uniqueStudents = new Set(matched.map((h, index) => {
          const identity = String(h.id_hs || h.guest_id || h.email_hs || '').trim().toLowerCase();
          if (identity) return identity;
          const namedKey = String(h.ten_hoc_sinh || '').trim().toLowerCase() + '|' + String(h.ma_lop || '').trim().toLowerCase();
          return namedKey !== '|' ? namedKey : 'row:' + index;
        }));
        group.attemptCount = matched.length;
        group.studentCount = uniqueStudents.size;
        group.attemptDataAvailable = historyAvailable;
      });
      const requested = params.examIds ? JSON.parse(params.examIds) : [];
      const classMap = {};
      history.filter(h => !requested.length || requested.includes(h.id_de)).forEach(h => {
        if (!h.ma_lop) return;
        if (!classMap[h.ma_lop]) classMap[h.ma_lop] = { classCode: h.ma_lop, className: h.ma_lop, submissionCount: 0 };
        classMap[h.ma_lop].submissionCount++;
      });
      return { ok: true, teacherId: params.teacherId, examCount: Object.keys(byProject).length, exams: Object.values(byProject), classes: Object.values(classMap) };
    }

    if (action === 'stats') {
      const examIds = params.examIds ? JSON.parse(params.examIds) : [];
      const classCodes = params.classCodes ? JSON.parse(params.classCodes) : [];
      const data = await sbRpc('qc_teacher_data', { p_uuid: currentTeacherUuid(params), p_id_gv: String(params.teacherId || '') });
      if (!data || !data.ok) return { ok: false, error: data?.error || 'Không tải được thống kê.' };
      const exams = Array.isArray(data.exams) ? data.exams : [];
      const titleMap = {}; exams.forEach(e => titleMap[e.id_de] = decTitle(e.ten_de) || e.id_de);
      let raw = Array.isArray(data.history) ? data.history.slice() : [];
      if (examIds.length) raw = raw.filter(r => examIds.includes(r.id_de));
      if (classCodes.length) raw = raw.filter(r => classCodes.includes(r.ma_lop));

      const map = {};
      // Sort explicitly so the first record for each student/exam is always the latest (tối đa 10 lượt/HS/đề).
      raw.sort((a,b)=>new Date(b.thoi_gian_nop||0).getTime()-new Date(a.thoi_gian_nop||0).getTime());
      const attemptCapMap = {};
      raw = raw.filter((r, index) => {
        const sKey = String(r.id_hs || r.guest_id || r.email_hs || r.ten_hoc_sinh || index).trim();
        const capKey = sKey + '|' + String(r.id_de || '');
        attemptCapMap[capKey] = (attemptCapMap[capKey] || 0) + 1;
        return attemptCapMap[capKey] <= 10;
      });
      raw.forEach((r, index) => {
        const studentKey = String(r.id_hs || r.guest_id || r.email_hs || r.ten_hoc_sinh || ('attempt-' + (r.id_luot_lam || index))).trim();
        const k = studentKey + '|' + String(r.id_de||'') + '|' + String(r.ma_lop||'');
        const parsedScore = Number(r.diem), score = Number.isFinite(parsedScore) ? parsedScore : 0;
        const parsedDuration = Number(r.thoi_luong_giay), duration = Number.isFinite(parsedDuration) ? parsedDuration : 0;
        if (!map[k]) map[k] = { studentId: studentKey, studentName: decName(r.ten_hoc_sinh) || 'Học sinh chưa có tên', classCode: r.ma_lop||'', examId: r.id_de, examTitle: titleMap[r.id_de] || r.id_de, score, latestScore: score, maxScore: Number(r.diem_toi_da)||10, total: 0, attemptCount: 0, highestScore: score, lowestScore: score, fastestTimeSeconds: duration, slowestTimeSeconds: duration, elapsedSeconds: duration, submittedAt: r.thoi_gian_nop, attemptHistory: [] };
        const item = map[k];
        item.total += score; item.attemptCount++;
        item.maxScore = Math.max(Number(item.maxScore)||10, Number(r.diem_toi_da)||10);
        item.attemptHistory.push({score, maxScore:Number(r.diem_toi_da)||Number(item.maxScore)||10, durationSeconds:duration, submittedAt:r.thoi_gian_nop, attemptId:r.id_luot_lam||'', examId:r.id_de||'', examTitle:titleMap[r.id_de]||r.id_de||''});
        item.highestScore = Math.max(item.highestScore, score); item.lowestScore = Math.min(item.lowestScore, score);
        item.fastestTimeSeconds = Math.min(item.fastestTimeSeconds, duration); item.slowestTimeSeconds = Math.max(item.slowestTimeSeconds, duration);
      });
      const rows = Object.values(map).map(x => ({ ...x, averageScore: x.total / x.attemptCount }));
      const scores = rows.map(x => x.score);
      const count = scores.length;
      const avg = count ? scores.reduce((a, b) => a + b, 0) / count : 0;
      const bands = [
        { name: 'Yếu', min: 0, max: 5 }, { name: 'Trung bình', min: 5, max: 6.5 },
        { name: 'Khá', min: 6.5, max: 8 }, { name: 'Giỏi', min: 8, max: 9 }, { name: 'Xuất sắc', min: 9, max: 10.1 }
      ].map(b => {
        const n = scores.filter(s => s >= b.min && s < b.max).length;
        return { name: b.name, count: n, percent: count ? (n / count) * 100 : 0 };
      });
      return {
        ok: true,
        summary: { studentCount: count, average: avg, highest: count ? Math.max(...scores) : 0, lowest: count ? Math.min(...scores) : 0, gradeBands: bands },
        byClass: [], byExam: [], rows, totalRows: rows.length, rawAttempts: raw.length }; } if (action === 'requestOtp') {
      const email = String(params.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Email không hợp lệ.');
       const cdUntil = Number(localStorage.getItem(QC_GLOBAL_OTP_CD_KEY) || 0);
      if (Date.now() < cdUntil) {
        const waitSec = Math.ceil((cdUntil - Date.now()) / 1000);
        throw new Error('Vui lòng chờ ' + waitSec + ' giây nữa mới được gửi lại mã OTP.');
      }
      const purpose = ['reset_password', 'change_password'].includes(params.purpose) ? params.purpose : 'register';
      const exists = await sbFetch('rpc/qc_check_email', { method: 'POST', body: JSON.stringify({ p_email: email }) });
      if (purpose === 'register' && exists) throw new Error('Email này đã được đăng ký. Hãy chuyển sang Đăng nhập.');
      if (purpose !== 'register' && !exists) throw new Error('Email này chưa có tài khoản.');

      const random = new Uint32Array(1);
      if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(random);
      else random[0] = Math.floor(Math.random() * 0xFFFFFFFF);
      const code = String(100000 + (random[0] % 900000));
      const otpId = 'OTP-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
      const exp = Date.now() + 5 * 60 * 1000;
      const timeStr = new Date(exp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      const cfToken = String(window.__qcHumanToken || '');
      if (!cfToken) throw new Error('Vui lòng tích chọn "Tôi không phải là người máy" trước khi gửi mã OTP.');
      const gasCandidates = (window.QC_ROUTER?.getGasList?.() || [appsScriptUrl]).filter(u => u && !u.includes('YOUR_GAS'));
      if (!gasCandidates.length) gasCandidates.push(appsScriptUrl);
      let otpSent = false, lastOtpErr = null;
      for (const gasUrl of gasCandidates) {
        try {
          const ep = new URL(gasUrl);
          ep.searchParams.set('action', 'sendSupabaseOtp');
          ep.searchParams.set('email', email);
          ep.searchParams.set('passcode', code);
          ep.searchParams.set('time', timeStr);
          ep.searchParams.set('purpose', purpose);
          ep.searchParams.set('cfToken', cfToken);
          const ctrl = new AbortController();
          const tm = setTimeout(() => ctrl.abort(), 14000);
          const res = await fetch(ep.toString(), { method: 'GET', redirect: 'follow', signal: ctrl.signal });
          clearTimeout(tm);
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const data = await res.json();
          if (!data || !data.ok) throw new Error(data?.error || 'Lỗi trạm OTP.');
          otpSent = true;
          break;
        } catch (err) {
          lastOtpErr = err;
        }
      }
      if (!otpSent) throw lastOtpErr || new Error('Tất cả trạm gửi OTP đều đang bận. Vui lòng thử lại sau.');
      window.__qcOtpStore[email] = { code, exp, otpId, purpose };
      if (window.__qcResetHumanCaptcha) window.__qcResetHumanCaptcha();
      try { localStorage.setItem(QC_GLOBAL_OTP_CD_KEY, String(Date.now() + 120000)); } catch (e) {}
      return { ok: true, otpId };
    }

    if (action === 'verifyOtp') {
      const email = String(params.email || '').trim().toLowerCase();
      const inputOtp = String(params.otp || '').trim();
      const saved = window.__qcOtpStore[email];
      if (!saved || saved.exp <= Date.now() || saved.code !== inputOtp || saved.otpId !== String(params.otpId || '')) {
        throw new Error('Mã OTP không đúng hoặc đã hết hạn.');
      }
      if (saved.purpose !== (params.purpose === 'reset_password' ? 'reset_password' : 'register')) {
        throw new Error('Mã OTP không khớp với thao tác hiện tại. Hãy gửi mã mới.');
      }

      const pass = String(params.password || '');
      const name = String(params.displayName || email.split('@')[0]);
      const role = params.role === 'HOCSINH' ? 'HOCSINH' : 'GIAOVIEN';
      if (pass.length < 8 || pass.length > 128) throw new Error('Mật khẩu phải có từ 8 đến 128 ký tự.');

      if (saved.purpose === 'reset_password') {
        const res = await sbFetch('rpc/qc_reset_password', { method: 'POST', body: JSON.stringify({ p_email: email, p_new_pass: pass }) });
        if (!res || !res.ok) throw new Error(res?.error || 'Không thể đặt lại mật khẩu.');
        delete window.__qcOtpStore[email];
        return { ok: true, passwordReset: true };
      }

      const uuid = 'USR-' + Date.now().toString(36).toUpperCase();
      const teacherId = role === 'GIAOVIEN' ? 'GV-' + Math.random().toString(36).slice(2, 10).toUpperCase() : '';
      const reg = await sbFetch('rpc/qc_register_account', {
        method: 'POST', body: JSON.stringify({ p_uuid: uuid, p_email: email, p_name: encName(name), p_pass: pass, p_role: role, p_id_gv: teacherId })
      });
      if (!reg || !reg.ok) throw new Error(reg?.error || 'Email này đã được đăng ký.');
      delete window.__qcOtpStore[email];
      const session = { uuid, email, name, role, teacherId, guestId: params.guestId || '' };
      return { ok: true, sessionToken: 'SB-SESS-' + uuid, session };
    }

    if (action === 'googleLogin') {
      const idToken = String(params.idToken || '').trim();
      const parts = idToken.split('.');
      if (parts.length < 2) throw new Error('Token Google không hợp lệ.');
      let payload;
      try {
        const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const jsonStr = decodeURIComponent(atob(base64).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''));
        payload = JSON.parse(jsonStr);
      } catch (e) {
        throw new Error('Không giải mã được thông tin từ Google.');
      }
      const email = String(payload?.email || '').trim().toLowerCase();
      const name = String(payload?.name || email.split('@')[0]).trim();
      const role = params.role === 'HOCSINH' ? 'HOCSINH' : 'GIAOVIEN';
      if (!email) throw new Error('Tài khoản Google không cung cấp Email.');

      const res = await sbFetch('rpc/qc_google_login', {
        method: 'POST',
        body: JSON.stringify({ p_email: email, p_name: encName(name), p_role: role })
      });
      if (!res || !res.ok) throw new Error(res?.error || 'Đăng nhập Google thất bại.');
      const u = res.user;
      const session = {
        uuid: u.uuid,
        email: u.gmail,
        name: decName(u.ten_hien_thi) || name,
        role: u.vai_tro || role,
        teacherId: u.id_gv || '',
        guestId: params.guestId || ''
      };
      return { ok: true, sessionToken: 'SB-SESS-' + u.uuid, session };
    }

    if (action === 'login') {
      const email = String(params.email || '').trim().toLowerCase();
      const pass = String(params.password || '');
      const res = await sbFetch('rpc/qc_login_account', { method: 'POST', body: JSON.stringify({ p_email: email, p_pass: pass }) });
      if (!res || !res.ok) throw new Error(res?.error || 'Email hoặc mật khẩu chưa đúng.');
      const u = res.user;
      const session = { uuid: u.uuid, email: u.gmail, name: decName(u.ten_hien_thi) || u.gmail, role: u.vai_tro || 'GIAOVIEN', teacherId: u.id_gv || '', guestId: params.guestId || '' };
      return { ok: true, sessionToken: 'SB-SESS-' + u.uuid, session };
    }
    if (action === 'session') {
      const uuid = String(params.sessionToken || '').replace('SB-SESS-', '');
      const res = await sbFetch('rpc/qc_get_session', { method: 'POST', body: JSON.stringify({ p_uuid: uuid }) });
      if (!res || !res.ok) return { ok: true, authenticated: false };
      const u = res.user;
      return { ok: true, authenticated: true, session: { uuid: u.uuid, email: u.gmail, name: decName(u.ten_hien_thi) || u.gmail, role: u.vai_tro || 'GIAOVIEN', teacherId: u.id_gv || '' } };
    }
    if (action === 'logout') { return { ok: true }; }
    if (action === 'updateAccount') {
      const uuid = String(params.uuid || '').trim();
      const newName = String(params.newName || '').trim();
      const oldPassword = String(params.oldPassword || '');
      const newPassword = String(params.newPassword || '');
      const email = String(window.quizCraftSession?.email || '').trim().toLowerCase();
      if (newPassword) {
        if (newPassword.length < 8 || newPassword.length > 128) throw new Error('Mật khẩu mới phải từ 8 đến 128 ký tự.');
        const savedOtp = window.__qcOtpStore[email];
        if (!savedOtp || savedOtp.purpose !== 'change_password' || savedOtp.exp <= Date.now() || savedOtp.code !== String(params.otp || '').trim() || savedOtp.otpId !== String(params.otpId || '')) {
          throw new Error('Mã OTP xác nhận Email không đúng hoặc đã hết hạn.');
        }
      }
      const res = await sbFetch('rpc/qc_update_account', {
        method: 'POST', body: JSON.stringify({ p_uuid: uuid, p_new_name: encName(newName), p_old_pass: oldPassword, p_new_pass: newPassword })
      });
      if (!res || !res.ok) throw new Error(res?.error || 'Không thể cập nhật tài khoản.');
      if (newPassword && email) delete window.__qcOtpStore[email];
      return { ok: true, name: decName(res.name) };
    }
    if (action === 'deleteAccountDomino') {
      const uuid = String(params.uuid || '').trim();
      const email = String(window.quizCraftSession?.email || '').trim().toLowerCase();
      const tid = String(window.quizCraftSession?.teacherId || '').trim();
      if (!uuid && !email) throw new Error('Không xác định được tài khoản cần xóa.');

      // Chạy xóa song song toàn bộ 5 cụm + Acc 6 ở chế độ nền (không bắt người dùng chờ)
      const bgCleanup = Promise.all(MAIN_KEYS.map(async (key) => {
        const cl = CLUSTERS[key];
        if (!cl) return;
        try {
          const rpcRes = await sbRpc('qc_delete_account', { p_uuid: uuid }, cl);
          if (rpcRes && rpcRes.ok) return;
        } catch (_) {}
        try {
          if (tid) {
            await Promise.all([
              sbFetch(`lich_su?id_gv=eq.${encodeURIComponent(tid)}`, { method: 'DELETE', prefer: 'return=minimal' }, cl).catch(() => {}),
              sbFetch(`de_thi?id_gv=eq.${encodeURIComponent(tid)}`, { method: 'DELETE', prefer: 'return=minimal' }, cl).catch(() => {})
            ]);
          }
          if (uuid) await sbFetch(`tai_khoan?uuid=eq.${encodeURIComponent(uuid)}`, { method: 'DELETE', prefer: 'return=minimal' }, cl).catch(() => {});
          else if (email) await sbFetch(`tai_khoan?gmail=eq.${encodeURIComponent(email)}`, { method: 'DELETE', prefer: 'return=minimal' }, cl).catch(() => {});
        } catch (_) {}
      }));

      if (tid) {
        ['acc1', 'acc2', 'acc3', 'acc4', 'acc5', 'acc6'].forEach((cname) => {
          const cl = CLUSTERS[cname];
          if (cl?.url?.startsWith('https://')) {
            fetch(cl.url + '/rest/v1/rpc/qc_delete_stored_exam', {
              method: 'POST',
              headers: { 'apikey': cl.key, 'Authorization': 'Bearer ' + cl.key, 'Content-Type': 'application/json' },
              body: JSON.stringify({ p_teacher_id: tid, p_exam_id: '', p_project_key: '' })
            }).catch(() => {});
          }
        });
      }

      bgCleanup.catch(() => {});
      return { ok: true, background: true };
    }
    return null;
  };
})();
