/* Neko-Orb — bộ nhớ sở thích cục bộ, tách biệt theo tài khoản/khách.
 * Không đồng bộ hồ sơ Neko lên máy chủ và không có chức năng xuất/nhập Passport.
 */
(function (global) {
  'use strict';

  const DB_NAME = 'qc-neko-private-memory';
  const DB_VERSION = 1;
  const STORE = 'profiles';
  const DATA_KIND = 'quiz-craft-neko-memory';
  const LEGACY_KIND = 'quiz-craft-neko-passport';
  let dbPromise = null;

  function fallbackStoreKey(scope) { return `qc-neko-local-v1:${scope}`; }

  function getIdentitySeed() {
    const session = global.quizCraftSession || global.currentUser || {};
    const role = String(session.role || session.vaiTro || '').trim().toUpperCase();
    const accountUuid = session.uuid || session.accountUuid || session.account_id;
    if (accountUuid) return `account:${role || 'USER'}:${String(accountUuid)}`;
    const accountCode = session.accountId || session.userId || session.teacherId || session.studentId || session.memberId;
    if (accountCode && !/^(?:QR-MODE|GUEST|DEMO)$/i.test(String(accountCode))) return `account:${role || 'USER'}:${String(accountCode)}`;
    if (session.guestId) return `guest:${String(session.guestId)}`;
    if (accountCode) return `local:${role || 'USER'}:${String(accountCode)}`;
    if (session.email) return `email:${role}:${String(session.email).trim().toLowerCase()}`;
    try {
      let guest = localStorage.getItem('quiz-craft-guest-id-v1');
      if (!guest) {
        guest = `NEKO-${global.crypto?.randomUUID ? global.crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)}`;
        localStorage.setItem('quiz-craft-guest-id-v1', guest);
      }
      return `guest:${guest}`;
    } catch (_) { return 'device:anonymous-neko'; }
  }

  async function getScope() {
    const seed = getIdentitySeed();
    try {
      if (global.crypto?.subtle && global.TextEncoder) {
        const digest = await global.crypto.subtle.digest('SHA-256', new TextEncoder().encode(seed));
        return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
      }
    } catch (_) {}
    return seed.toLowerCase().replace(/[^a-z0-9_-]/g, '_').slice(0, 72);
  }

  function defaultData(scope) {
    return {
      kind: DATA_KIND,
      schemaVersion: 2,
      scope,
      profile: { communication: 'adaptive', language: 'auto', explanation: 'adaptive' },
      memories: [],
      updatedAt: new Date().toISOString()
    };
  }

  function openDB() {
    if (!('indexedDB' in global)) return Promise.reject(new Error('IndexedDB không khả dụng trên trình duyệt này.'));
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = global.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'scope' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Không mở được bộ nhớ Neko.'));
      req.onblocked = () => reject(new Error('Bộ nhớ Neko đang bị chặn bởi một tab khác.'));
    });
    return dbPromise;
  }

  async function read(scope) {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).get(scope);
        req.onsuccess = () => resolve(req.result?.data || null);
        req.onerror = () => reject(req.error);
      });
    } catch (error) {
      try {
        const raw = global.localStorage.getItem(fallbackStoreKey(scope));
        return raw ? JSON.parse(raw) : null;
      } catch (_) { throw error; }
    }
  }

  async function write(scope, data) {
    const safeData = { ...data, kind: DATA_KIND, schemaVersion: 2, scope, updatedAt: new Date().toISOString() };
    const record = { scope, data: safeData };
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(record);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error || new Error('Không lưu được bộ nhớ Neko.'));
        tx.onabort = () => reject(tx.error || new Error('Đã hủy thao tác lưu bộ nhớ.'));
      });
      return safeData;
    } catch (error) {
      try {
        global.localStorage.setItem(fallbackStoreKey(scope), JSON.stringify(safeData));
        return safeData;
      } catch (_) { throw error; }
    }
  }

  async function getData() {
    const scope = await getScope();
    const stored = await read(scope);
    if (!stored || ![DATA_KIND, LEGACY_KIND].includes(stored.kind)) return write(scope, defaultData(scope));
    // Giữ lại các sở thích cũ khi nâng từ Neko Passport sang bộ nhớ cục bộ thuần.
    const migrated = {
      ...defaultData(scope),
      ...stored,
      kind: DATA_KIND,
      schemaVersion: 2,
      profile: { ...defaultData(scope).profile, ...(stored.profile || {}) },
      memories: Array.isArray(stored.memories) ? stored.memories.filter(m => m && typeof m.text === 'string').slice(-100) : []
    };
    return stored.kind !== DATA_KIND || stored.schemaVersion !== 2 ? write(scope, migrated) : migrated;
  }

  function containsSensitiveData(text) {
    return /(?:mật\s*khẩu|password|\botp\b|access[_ -]?token|refresh[_ -]?token|số\s*điện\s*thoại|địa\s*chỉ\s*nhà|cccd|căn\s*cước|tài\s*khoản\s*ngân\s*hàng)/i.test(text);
  }

  async function rememberPreference(text) {
    const value = String(text || '').trim().replace(/\s+/g, ' ');
    if (!value || value.length > 240) throw new Error('Sở thích ghi nhớ phải có độ dài dưới 240 ký tự.');
    if (containsSensitiveData(value)) throw new Error('Neko chỉ lưu sở thích giao tiếp, không lưu mật khẩu, mã xác thực hoặc dữ liệu riêng tư nhạy cảm.');
    const data = await getData();
    const normalized = value.toLocaleLowerCase('vi-VN');
    const existing = data.memories.find(m => String(m.text || '').toLocaleLowerCase('vi-VN') === normalized);
    if (!existing) {
      data.memories.push({
        id: global.crypto?.randomUUID ? global.crypto.randomUUID() : `mem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        type: 'communication_preference',
        text: value,
        source: 'explicit',
        createdAt: new Date().toISOString()
      });
      data.memories = data.memories.slice(-100);
    }
    return write(data.scope, data);
  }

  async function updateProfile(patch) {
    const data = await getData();
    const allowed = ['communication', 'language', 'explanation', 'verbosity', 'humor', 'emoji'];
    const safePatch = {};
    allowed.forEach(key => {
      if (typeof patch?.[key] === 'string' && patch[key].length <= 48) safePatch[key] = patch[key];
    });
    data.profile = { ...data.profile, ...safePatch };
    return write(data.scope, data);
  }

  async function clearMemories() {
    const data = await getData();
    data.memories = [];
    data.profile = { communication: 'adaptive', language: 'auto', explanation: 'adaptive' };
    return write(data.scope, data);
  }

  global.QCNekoMemory = {
    getScope,
    getData,
    rememberPreference,
    updateProfile,
    clearMemories,
    isSensitivePreference: containsSensitiveData
  };
})(window);
