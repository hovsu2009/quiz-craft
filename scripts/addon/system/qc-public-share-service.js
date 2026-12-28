/**
 * Quiz Craft — Public Share Service
 *
 * One responsibility: publish/read public community-share packages.
 * Data plane: the author's Google Drive (JSON file, anyone-with-link reader).
 * Control plane: Supabase qc_shared_catalog (small metadata + Drive file ID only).
 *
 * This service is intentionally separate from the exam assignment/QR storage RPCs.
 */
(function (global) {
  'use strict';

  const CATALOG_TABLE = 'qc_shared_catalog';
  const PROJECT_MAP_KEY = 'qc_public_share_project_map_v2';
  const HIDDEN_KEY = 'qc_shared_hidden_today_v1';
  const OWNER_KEY = 'qc_device_owner_key';
  const DRIVE_API = 'https://www.googleapis.com';
  const SELECT_FIELDS = 'file_id,drive_file_id,title,subject,grade,count,author,owner_key,created_at,last_checked_at';
  let midnightTimer = null;

  function getSupabase() {
    const sb = global.__QC_SB2 || {};
    const config = global.QUIZ_CRAFT_CONFIG?.clusters?.acc6 || {};
    const url = String(sb.url || config.url || '').replace(/\/$/, '');
    const key = String(sb.key || config.key || '');
    if (!url || !key) throw new Error('Quiz Craft chưa kết nối được danh mục chia sẻ Supabase.');
    return { url, key };
  }

  async function catalogRequest(method, query, payload) {
    const sb = getSupabase();
    const headers = {
      apikey: sb.key,
      Authorization: 'Bearer ' + sb.key,
      'Content-Type': 'application/json'
    };
    if (method === 'POST' || method === 'PATCH') headers.Prefer = 'return=representation';
    if (method === 'DELETE') headers.Prefer = 'return=minimal';

    const response = await fetch(sb.url + '/rest/v1/' + CATALOG_TABLE + (query || ''), {
      method,
      headers,
      body: payload ? JSON.stringify(payload) : undefined
    });
    const raw = await response.text();
    if (!response.ok) {
      const detail = raw.slice(0, 320);
      if (/drive_file_id|last_checked_at/i.test(detail) && /(column|schema cache|does not exist|could not find)/i.test(detail)) {
        throw new Error('Danh mục Supabase chưa được nâng cấp. Hãy chạy file supabase/migrations/20261223_public_share_drive_catalog.sql rồi tải lại trang.');
      }
      throw new Error('Danh mục chia sẻ phản hồi ' + response.status + (detail ? ': ' + detail : '.'));
    }
    if (!raw) return method === 'DELETE' ? true : [];
    try { return JSON.parse(raw); }
    catch (_) { throw new Error('Supabase trả về dữ liệu danh mục không hợp lệ.'); }
  }

  function ownerDeviceKey() {
    let key = '';
    try { key = localStorage.getItem(OWNER_KEY) || ''; } catch (_) {}
    if (!key) {
      key = 'own-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
      try { localStorage.setItem(OWNER_KEY, key); } catch (_) {}
    }
    return key;
  }

  function readJsonStorage(key, fallback) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || 'null');
      return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch (_) { return fallback; }
  }

  function readProjectMap() {
    const map = readJsonStorage(PROJECT_MAP_KEY, {});
    const legacyCatalogMap = readJsonStorage('qc_public_share_catalog_map_v1', {});
    const legacyMap = readJsonStorage('qc_public_share_map_v1', {});
    const oldDriveMap = readJsonStorage('qc-public-share-map-v1', {});

    Object.keys(legacyCatalogMap).forEach((key) => {
      if (!map[key] && legacyCatalogMap[key]) map[key] = String(legacyCatalogMap[key]);
    });
    Object.keys(legacyMap).forEach((key) => {
      if (!map[key] && legacyMap[key]) {
        const value = String(legacyMap[key]);
        map[key] = value.startsWith('QCQR_') ? value : 'QCQR_' + value;
      }
    });
    Object.keys(oldDriveMap).forEach((key) => {
      const entry = oldDriveMap[key] || {};
      if (!map[key] && entry.sharedId) map[key] = 'QCQR_' + String(entry.sharedId).replace(/^QCQR_/, '');
    });
    return map;
  }

  function saveProjectMap(map) {
    try { localStorage.setItem(PROJECT_MAP_KEY, JSON.stringify(map || {})); } catch (_) {}
  }

  function randomShortId() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    const bytes = new Uint8Array(6);
    let secureRandom = false;
    try {
      if (global.crypto?.getRandomValues) {
        global.crypto.getRandomValues(bytes);
        secureRandom = true;
      }
    } catch (_) {}
    if (!secureRandom) {
      for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(bytes, (byte) => chars[byte % chars.length]).join('');
  }

  async function getCatalogEntry(fileId) {
    const query = '?select=' + encodeURIComponent(SELECT_FIELDS) + '&file_id=eq.' + encodeURIComponent(String(fileId || '')) + '&limit=1';
    const rows = await catalogRequest('GET', query);
    return Array.isArray(rows) ? (rows[0] || null) : null;
  }

  async function listCatalog(limit = 100) {
    const capped = Math.max(1, Math.min(500, Number(limit) || 100));
    const query = '?select=' + encodeURIComponent(SELECT_FIELDS) + '&order=created_at.desc&limit=' + capped;
    const rows = await catalogRequest('GET', query);
    return Array.isArray(rows) ? rows : [];
  }

  function getStoredDriveToken() {
    try {
      const state = JSON.parse(localStorage.getItem('qc-gdrive-state-v1') || '{}') || {};
      if (state.token && (!state.tokenExp || Date.now() < Number(state.tokenExp) - 15000)) return state.token;
    } catch (_) {}
    return global.__qcPublicDriveToken || global.__qcGoogleDriveToken || global.gdriveAccessToken || '';
  }

  async function driveApi(path, options = {}) {
    const response = await fetch(DRIVE_API + path, options);
    if (!response.ok) {
      let detail = '';
      try { detail = (await response.clone().json())?.error?.message || ''; } catch (_) {}
      throw new Error('Google Drive phản hồi ' + response.status + (detail ? ': ' + detail : '.'));
    }
    return response;
  }

  async function ensureAnyoneReader(fileId, token, isNewFile) {
    const encodedId = encodeURIComponent(fileId);
    // Tệp vừa tạo chắc chắn chưa công khai nên không cần hỏi lại
    if (!isNewFile) {
      const response = await driveApi('/drive/v3/files/' + encodedId + '/permissions?supportsAllDrives=true&fields=permissions(id,type,role)', {
        headers: { Authorization: 'Bearer ' + token }
      });
      const data = await response.json();
      const alreadyPublic = Array.isArray(data.permissions) && data.permissions.some((permission) =>
        permission.type === 'anyone' && (permission.role === 'reader' || permission.role === 'commenter' || permission.role === 'writer')
      );
      if (alreadyPublic) return;
    }

    await driveApi('/drive/v3/files/' + encodedId + '/permissions?sendNotificationEmail=false&fields=id,type,role', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'anyone', role: 'reader' })
    });
  }

  async function uploadPublicPackage(pkg, projectKey, oldDriveFileId, token) {
    const safeKey = String(projectKey || 'project').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 90);
    const fileName = 'QuizCraft_Public_' + safeKey + '.json';
    const boundary = 'qc_public_share_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);

    const send = async (targetId) => {
      const metadata = { name: fileName, mimeType: 'application/json' };
      const body = '--' + boundary + '\r\n' +
        'Content-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(metadata) + '\r\n' +
        '--' + boundary + '\r\n' +
        'Content-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(pkg) + '\r\n' +
        '--' + boundary + '--';
      const path = targetId
        ? '/upload/drive/v3/files/' + encodeURIComponent(targetId) + '?uploadType=multipart&supportsAllDrives=true&fields=id,modifiedTime'
        : '/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,modifiedTime';
      return fetch(DRIVE_API + path, {
        method: targetId ? 'PATCH' : 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'multipart/related; boundary=' + boundary },
        body
      });
    };

    let response = null;
    let wasUpdated = false;
    let createdNewFile = false;
    let fileId = String(oldDriveFileId || '');

    if (fileId) {
      response = await send(fileId);
      wasUpdated = !!(response && response.ok);
      // Re-create only when the mapped file is truly gone. Do not silently
      // fork a new public file on auth, permission, rate-limit or server errors.
      if (!wasUpdated && ![404, 410].includes(response?.status)) {
        let detail = '';
        try { detail = (await response.clone().json())?.error?.message || ''; } catch (_) {}
        throw new Error('Không thể cập nhật tệp chia sẻ trên Google Drive (' + response?.status + ').' + (detail ? ' ' + detail : ''));
      }
    }
    if (!wasUpdated) {
      response = await send('');
      if (!response.ok) {
        let detail = '';
        try { detail = (await response.json())?.error?.message || ''; } catch (_) {}
        throw new Error('Không thể lưu đề lên Google Drive (' + response.status + ').' + (detail ? ' ' + detail : ''));
      }
      createdNewFile = true;
    }

    const saved = await response.json();
    fileId = String(saved.id || fileId);
    if (!fileId) throw new Error('Google Drive không trả về mã tệp.');

    try {
      // Always verify the permission, including for files that were updated in place.
      await ensureAnyoneReader(fileId, token, createdNewFile);
    } catch (error) {
      if (createdNewFile) {
        try {
          await fetch(DRIVE_API + '/drive/v3/files/' + encodeURIComponent(fileId), {
            method: 'DELETE', headers: { Authorization: 'Bearer ' + token }
          });
        } catch (_) {}
      }
      throw new Error('Đã lưu tệp nhưng chưa cấp được quyền xem công khai trên Drive. ' + (error?.message || ''));
    }

    return { driveFileId: fileId, isUpdated: wasUpdated, createdNewFile };
  }

  async function upsertCatalogRow(row, existingKey) {
    if (existingKey) {
      const patched = await catalogRequest('PATCH', '?file_id=eq.' + encodeURIComponent(existingKey), row);
      if (Array.isArray(patched) && patched.length) return existingKey;
    }

    for (let attempt = 0; attempt < 8; attempt++) {
      const shortId = randomShortId();
      const fileId = 'QCQR_' + shortId;
      const candidate = { ...row, file_id: fileId };
      try {
        const inserted = await catalogRequest('POST', '', candidate);
        if (Array.isArray(inserted) && inserted.length) return fileId;
        // Some PostgREST configurations return no representation despite Prefer.
        const confirmed = await getCatalogEntry(fileId);
        if (confirmed) return fileId;
      } catch (error) {
        if (/409|duplicate|unique constraint|already exists/i.test(error.message || '')) continue;
        throw error;
      }
    }
    throw new Error('Không tạo được mã chia sẻ mới sau nhiều lần thử.');
  }

  async function publishShare(options = {}) {
    const pkg = options.pkg;
    if (!pkg || !Array.isArray(pkg.questions) || !pkg.questions.length) {
      throw new Error('Đề chưa có dữ liệu câu hỏi hợp lệ để chia sẻ.');
    }
    const token = String(options.token || '');
    if (!token) throw new Error('Google Drive chưa được cấp quyền. Hãy kết nối Drive rồi thử lại.');

    const projectKey = String(options.projectKey || 'default-proj');
    const projectMap = readProjectMap();
    let previousKey = String(projectMap[projectKey] || '');
    const oldDriveMap = readJsonStorage('qc-public-share-map-v1', {});
    const oldDriveEntry = oldDriveMap[projectKey] || {};
    if (!previousKey && oldDriveEntry.sharedId) previousKey = 'QCQR_' + String(oldDriveEntry.sharedId).replace(/^QCQR_/, '');

    let existingEntry = null;
    if (previousKey) {
      try { existingEntry = await getCatalogEntry(previousKey); }
      catch (error) {
        // Surface schema/setup issues instead of silently publishing to a second, unrelated path.
        throw error;
      }
    }
    const oldDriveFileId = String(existingEntry?.drive_file_id || oldDriveEntry.driveFileId || '');
    const driveResult = await uploadPublicPackage(pkg, projectKey, oldDriveFileId, token);

    const meta = options.metadata || {};
    const row = {
      drive_file_id: driveResult.driveFileId,
      title: String(meta.title || pkg.title || 'Đề thi Quiz Craft').slice(0, 120),
      subject: String(meta.subject || 'Khác').slice(0, 40),
      grade: String(meta.grade || 'Khác').slice(0, 20),
      count: pkg.questions.length,
      author: String(meta.author || 'Giáo viên Quiz Craft').slice(0, 60),
      owner_key: String(options.ownerKey || ownerDeviceKey()),
      last_checked_at: null
    };

    let catalogKey = '';
    try {
      catalogKey = await upsertCatalogRow(row, previousKey);
      if (previousKey && catalogKey !== previousKey) {
        // A previous card could not be updated (for example, it was already removed).
        // The new card is confirmed first; only then try to drop the obsolete metadata row.
        await catalogRequest('DELETE', '?file_id=eq.' + encodeURIComponent(previousKey)).catch(() => {});
      }
    } catch (error) {
      // Do not leave a newly-created public Drive file orphaned after a failed catalog publish.
      if (driveResult.createdNewFile) {
        try {
          await fetch(DRIVE_API + '/drive/v3/files/' + encodeURIComponent(driveResult.driveFileId), {
            method: 'DELETE', headers: { Authorization: 'Bearer ' + token }
          });
        } catch (_) {}
      }
      throw error;
    }

    const shortId = catalogKey.replace(/^QCQR_/, '');
    projectMap[projectKey] = catalogKey;
    saveProjectMap(projectMap);

    const publicBase = global.QUIZ_CRAFT_CONFIG?.publicBaseUrl || 'https://hovsu2009.github.io/quiz-craft/';
    const shareUrl = new URL('index.html', publicBase);
    shareUrl.searchParams.set('sharedId', shortId);

    return {
      catalogKey,
      previousCatalogKey: previousKey,
      shortId,
      driveFileId: driveResult.driveFileId,
      isUpdated: driveResult.isUpdated,
      shareUrl: shareUrl.toString()
    };
  }

  function parseDrivePackage(raw) {
    let value = raw;
    if (typeof value === 'string') {
      try { value = JSON.parse(value); }
      catch (_) { throw new Error('Google Drive trả về dữ liệu không phải JSON.'); }
    }
    if (value && typeof value === 'object' && value.ok === false) {
      throw new Error(value.error || value.message || 'Tệp Drive không còn được chia sẻ công khai.');
    }
    // GAS may wrap the file contents as {data: ...} or {payload: ...}; unwrap
    // a few layers defensively before normalizing older `q` package shapes.
    for (let depth = 0; depth < 4; depth++) {
      if (typeof value === 'string') {
        try { value = JSON.parse(value); }
        catch (_) { throw new Error('Nội dung đề trên Drive không đúng định dạng JSON.'); }
      }
      if (value && typeof value === 'object' && value.ok === false) {
        throw new Error(value.error || value.message || 'Tệp Drive không còn được chia sẻ công khai.');
      }
      if (value && typeof value === 'object' && value.payload != null) value = value.payload;
      else if (value && typeof value === 'object' && value.data != null) value = value.data;
      else break;
    }
    if (typeof value === 'string') {
      try { value = JSON.parse(value); }
      catch (_) { throw new Error('Nội dung đề trên Drive không đúng định dạng JSON.'); }
    }
    if (value && Array.isArray(value.questions)) return value;
    // Compatibility with an older community-share payload shape.
    if (value && Array.isArray(value.q)) {
      return {
        ...value,
        title: value.title || value.n || 'Đề chia sẻ',
        questions: value.q,
        author: value.author || null,
        settings: value.settings || {}
      };
    }
    throw new Error('Không tìm thấy danh sách câu hỏi hợp lệ trong tệp Drive.');
  }

  const DRIVE_PKG_CACHE = new Map();

  async function fetchDrivePackage(driveFileId, onProgress) {
    const id = String(driveFileId || '').trim();
    if (!id) throw new Error('Thẻ chia sẻ chưa có mã tệp Google Drive.');
    const report = (pct, label) => {
      if (typeof onProgress === 'function') {
        try { onProgress(Math.min(100, Math.max(0, Math.round(pct))), label || ''); } catch (_) {}
      }
    };

    // 1. Kiểm tra RAM & Cache trình duyệt -> mở tức thì 0.01s nếu đã từng xem
    report(12, 'Đang kiểm tra bộ nhớ đệm...');
    if (DRIVE_PKG_CACHE.has(id)) {
      report(100, 'Hoàn tất!');
      return DRIVE_PKG_CACHE.get(id);
    }
    try {
      const cachedRaw = sessionStorage.getItem('qc_drive_pkg_' + id);
      if (cachedRaw) {
        const cachedPkg = parseDrivePackage(cachedRaw);
        DRIVE_PKG_CACHE.set(id, cachedPkg);
        report(100, 'Hoàn tất!');
        return cachedPkg;
      }
    } catch (_) {}

    const saveCache = (pkg) => {
      DRIVE_PKG_CACHE.set(id, pkg);
      try { sessionStorage.setItem('qc_drive_pkg_' + id, JSON.stringify(pkg)); } catch (_) {}
      return pkg;
    };

    // 2. Chạy song song: Tải trực tiếp từ Google Drive CDN + Cầu nối Apps Script (ai xong trước lấy người đó)
    report(30, 'Đang kết nối máy chủ lưu trữ...');
    // Có googleDriveApiKey trong config.js thì tải thẳng từ Drive API (nhanh hơn Apps Script)
    const apiKey = String(global.QUIZ_CRAFT_CONFIG?.googleDriveApiKey || '');
    const directCandidates = apiKey
      ? [DRIVE_API + '/drive/v3/files/' + encodeURIComponent(id) + '?alt=media&key=' + encodeURIComponent(apiKey)]
      : [];

    const tryDirectFetch = async (url) => {
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 5500);
      try {
        const res = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const text = await res.text();
        if (/^\s*</.test(text)) throw new Error('HTML response');
        return parseDrivePackage(text);
      } finally {
        clearTimeout(tm);
      }
    };

    const tryGasFetch = () => new Promise((resolve, reject) => {
      const gasUrl = global.QUIZ_CRAFT_CONFIG?.clusters?.acc6?.gas || '';
      if (!gasUrl) return reject(new Error('Chưa cấu hình cầu nối Google Drive công khai.'));
      const callbackName = 'qcPublicDrive_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
      const script = document.createElement('script');
      let settled = false;
      const endpoint = new URL(gasUrl);
      endpoint.searchParams.set('action', 'getDriveJson');
      endpoint.searchParams.set('fileId', id);
      endpoint.searchParams.set('callback', callbackName);

      const cleanup = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        delete global[callbackName];
        script.remove();
      };
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error('Cầu nối Google Drive phản hồi quá chậm. Hãy thử lại sau.'));
      }, 14000);

      global[callbackName] = (payload) => {
        try {
          const pkg = parseDrivePackage(payload);
          cleanup();
          resolve(pkg);
        } catch (error) {
          cleanup();
          reject(error);
        }
      };
      script.onerror = () => {
        cleanup();
        reject(new Error('Không kết nối được tệp chia sẻ trên Google Drive.'));
      };
      script.src = endpoint.toString();
      document.head.appendChild(script);
    });

    // Giả lập tiến trình mượt từ 35% -> 88% trong lúc chờ mạng
    let fakePct = 35;
    const progressTimer = setInterval(() => {
      fakePct = Math.min(88, fakePct + (fakePct < 65 ? 7 : 3));
      report(fakePct, 'Đang tải dữ liệu câu hỏi...');
    }, 280);

    try {
      const pkg = await Promise.any([
        ...directCandidates.map(tryDirectFetch),
        tryGasFetch()
      ]);
      clearInterval(progressTimer);
      report(96, 'Đang xử lý cấu trúc đề...');
      saveCache(pkg);
      report(100, 'Hoàn tất!');
      return pkg;
    } catch (aggErr) {
      clearInterval(progressTimer);
      const firstErr = Array.isArray(aggErr?.errors) ? aggErr.errors[aggErr.errors.length - 1] : aggErr;
      throw firstErr || new Error('Không thể tải tệp đề từ Google Drive.');
    }
  }

  async function fetchCommunityPackage(catalogKey, onProgress) {
    const key = String(catalogKey || '');
    if (!key.startsWith('QCQR_')) return null;
    if (typeof onProgress === 'function') onProgress(10, 'Đang tra cứu thông tin đề...');
    const entry = await getCatalogEntry(key);
    if (!entry || !entry.drive_file_id) return null;
    return fetchDrivePackage(entry.drive_file_id, onProgress);
  }

  function localDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function cleanExpiredHiddenState() {
    let state = null;
    try { state = JSON.parse(localStorage.getItem(HIDDEN_KEY) || 'null'); } catch (_) {}
    if (state && state.day !== localDateKey()) {
      try { localStorage.removeItem(HIDDEN_KEY); } catch (_) {}
      return true;
    }
    return false;
  }

  function getHiddenIds() {
    cleanExpiredHiddenState();
    const state = readJsonStorage(HIDDEN_KEY, {});
    return new Set(Array.isArray(state.ids) ? state.ids.map(String) : []);
  }

  function hideForToday(fileId) {
    const key = String(fileId || '');
    if (!key) return;
    cleanExpiredHiddenState();
    const state = readJsonStorage(HIDDEN_KEY, {});
    const ids = new Set(state.day === localDateKey() && Array.isArray(state.ids) ? state.ids.map(String) : []);
    ids.add(key);
    try { localStorage.setItem(HIDDEN_KEY, JSON.stringify({ day: localDateKey(), ids: Array.from(ids) })); } catch (_) {}
  }

  function scheduleMidnightRefresh() {
    if (midnightTimer) clearTimeout(midnightTimer);
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2, 0);
    midnightTimer = setTimeout(() => {
      cleanExpiredHiddenState();
      try { global.dispatchEvent(new CustomEvent('qc:public-share-midnight')); } catch (_) {}
      scheduleMidnightRefresh();
    }, Math.max(1000, next.getTime() - now.getTime()));
  }

  async function deleteShare(catalogKey, driveFileId) {
    const key = String(catalogKey || '');
    if (!key) throw new Error('Thiếu mã thẻ chia sẻ cần xóa.');
    await catalogRequest('DELETE', '?file_id=eq.' + encodeURIComponent(key));

    let driveDeleted = false;
    const token = getStoredDriveToken();
    if (token && driveFileId) {
      try {
        const response = await fetch(DRIVE_API + '/drive/v3/files/' + encodeURIComponent(driveFileId) + '?supportsAllDrives=true', {
          method: 'DELETE', headers: { Authorization: 'Bearer ' + token }
        });
        driveDeleted = response.ok || response.status === 404;
      } catch (_) {}
    }
    return { catalogDeleted: true, driveDeleted };
  }

  const Service = {
    version: '1.0.0',
    getOwnerDeviceKey: ownerDeviceKey,
    getCatalogEntry,
    listCatalog,
    publishShare,
    fetchCommunityPackage,
    fetchDrivePackage,
    hideForToday,
    getHiddenIds,
    deleteShare,
    cleanExpiredHiddenState
  };

  global.QCPublicShareService = Service;
  cleanExpiredHiddenState();
  scheduleMidnightRefresh();
  global.addEventListener?.('focus', cleanExpiredHiddenState);
  global.addEventListener?.('qc:public-share-midnight', () => {
    global.QCExamVariants?._refreshActiveCatalog?.();
  });
})(window);
