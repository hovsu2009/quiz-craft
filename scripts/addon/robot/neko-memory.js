/* Neko-Orb 2.0 — bộ nhớ cục bộ theo từng tài khoản + Neko Passport.
 * Không gửi hồ sơ, sở thích hoặc nội dung hội thoại lên máy chủ.
 */
(function (global) {
  'use strict';

  const DB_NAME = 'qc-neko-private-memory';
  const DB_VERSION = 1;
  const STORE = 'profiles';
  const FILE_KIND = 'quiz-craft-neko-passport';
  const SCHEMA_VERSION = 1;
  let dbPromise = null;

  function fallbackStoreKey(scope) { return `qc-neko-local-v1:${scope}`; }

  function getIdentitySeed() {
    const session = global.quizCraftSession || global.currentUser || {};
    const role = String(session.role || session.vaiTro || '').trim().toUpperCase();
    // UUID của tài khoản là định danh ưu tiên; teacherId/studentId chỉ là fallback.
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
        guest = `NEKO-${global.crypto?.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)}`;
        localStorage.setItem('quiz-craft-guest-id-v1', guest);
      }
      return `guest:${guest}`;
    } catch (_) {
      return 'device:anonymous-neko';
    }
  }

  async function getScope() {
    const seed = getIdentitySeed();
    try {
      if (global.crypto?.subtle && global.TextEncoder) {
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(seed));
        return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
      }
    } catch (_) {}
    return seed.toLowerCase().replace(/[^a-z0-9_-]/g, '_').slice(0, 72);
  }

  function defaultData(scope) {
    return {
      kind: FILE_KIND,
      schemaVersion: SCHEMA_VERSION,
      scope,
      profile: {
        communication: 'adaptive',
        language: 'auto',
        explanation: 'adaptive'
      },
      memories: [],
      updatedAt: new Date().toISOString()
    };
  }

  function openDB() {
    if (!('indexedDB' in global)) return Promise.reject(new Error('IndexedDB không khả dụng trên trình duyệt này.'));
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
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
        const raw = localStorage.getItem(fallbackStoreKey(scope));
        return raw ? JSON.parse(raw) : null;
      } catch (_) { throw error; }
    }
  }

  async function write(scope, data) {
    const record = { scope, data: { ...data, scope, updatedAt: new Date().toISOString() } };
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(record);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error || new Error('Không lưu được bộ nhớ Neko.'));
        tx.onabort = () => reject(tx.error || new Error('Đã hủy thao tác lưu bộ nhớ.'));
      });
      return record.data;
    } catch (error) {
      try {
        localStorage.setItem(fallbackStoreKey(scope), JSON.stringify(record.data));
        return record.data;
      } catch (_) { throw error; }
    }
  }

  async function getData() {
    const scope = await getScope();
    const stored = await read(scope);
    if (!stored || stored.kind !== FILE_KIND) return write(scope, defaultData(scope));
    return stored;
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
        id: global.crypto?.randomUUID ? crypto.randomUUID() : `mem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        type: 'communication_preference',
        text: value,
        source: 'explicit',
        createdAt: new Date().toISOString()
      });
    }
    return write(data.scope, data);
  }

  async function updateProfile(patch) {
    const data = await getData();
    data.profile = { ...data.profile, ...(patch || {}) };
    return write(data.scope, data);
  }

  function bytesToBase64(bytes) {
    let binary = '';
    new Uint8Array(bytes).forEach(b => { binary += String.fromCharCode(b); });
    return btoa(binary);
  }

  function base64ToBytes(value) {
    const binary = atob(String(value || ''));
    return Uint8Array.from(binary, c => c.charCodeAt(0));
  }

  async function deriveKey(passphrase, salt) {
    if (!global.crypto?.subtle) throw new Error('Trình duyệt không hỗ trợ mã hóa an toàn. Hãy dùng Chrome hoặc Edge mới trên HTTPS.');
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' },
      material,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async function exportPassport(passphrase) {
    const password = String(passphrase || '');
    if (password.length > 128) throw new Error('Mật khẩu quá dài.');
    if (password.length < 8) throw new Error('Mật khẩu mã hóa cần ít nhất 8 ký tự.');
    const data = await getData();
    const payload = {
      kind: FILE_KIND,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      profile: data.profile || {},
      memories: (data.memories || []).filter(m => m && m.source === 'explicit').map(m => ({
        id: String(m.id || ''), type: 'communication_preference', text: String(m.text || '').slice(0, 240),
        source: 'explicit', createdAt: m.createdAt || null
      }))
    };
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(password, salt);
    const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(payload)));
    const envelope = {
      kind: FILE_KIND,
      encrypted: true,
      encryption: 'AES-GCM/PBKDF2-SHA256',
      iterations: 250000,
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      data: bytesToBase64(cipher)
    };
    return new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/x-neko-passport+json' });
  }

  function sanitizeImportedProfile(profile) {
    const allowed = ['communication', 'language', 'explanation'];
    const clean = {};
    allowed.forEach(key => {
      const value = profile && profile[key];
      if (typeof value === 'string' && value.length <= 48) clean[key] = value;
    });
    return clean;
  }

  async function importPassport(file, passphrase) {
    if (!file || file.size > 2 * 1024 * 1024) throw new Error('Tệp Neko Passport không hợp lệ hoặc lớn hơn 2 MB.');
    if (String(passphrase || '').length > 128) throw new Error('Mật khẩu quá dài.');
    const envelope = JSON.parse(await file.text());
    if (envelope.kind !== FILE_KIND || envelope.encrypted !== true || envelope.encryption !== 'AES-GCM/PBKDF2-SHA256') {
      throw new Error('Đây không phải tệp Neko Passport được hỗ trợ.');
    }
    let plain;
    try {
      const key = await deriveKey(String(passphrase || ''), base64ToBytes(envelope.salt));
      plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: base64ToBytes(envelope.iv) }, key, base64ToBytes(envelope.data));
    } catch (_) {
      throw new Error('Không giải mã được tệp. Hãy kiểm tra lại mật khẩu.');
    }
    const incoming = JSON.parse(new TextDecoder().decode(plain));
    if (incoming.kind !== FILE_KIND || !Array.isArray(incoming.memories) || !incoming.profile || typeof incoming.profile !== 'object') {
      throw new Error('Cấu trúc Neko Passport không hợp lệ.');
    }
    const current = await getData();
    current.profile = { ...current.profile, ...sanitizeImportedProfile(incoming.profile) };
    const byText = new Map((current.memories || []).map(m => [String(m.text || '').toLocaleLowerCase('vi-VN'), m]));
    incoming.memories.forEach(m => {
      const text = String(m?.text || '').trim().slice(0, 240);
      if (!text || containsSensitiveData(text)) return;
      const key = text.toLocaleLowerCase('vi-VN');
      if (!byText.has(key)) byText.set(key, {
        id: global.crypto?.randomUUID ? crypto.randomUUID() : `mem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        type: 'communication_preference', text, source: 'explicit', createdAt: m.createdAt || new Date().toISOString()
      });
    });
    current.memories = Array.from(byText.values()).slice(-100);
    await write(current.scope, current);
    return { count: current.memories.length, imported: incoming.memories.length };
  }

  async function clearMemories() {
    const data = await getData();
    data.memories = [];
    data.profile = { communication: 'adaptive', language: 'auto', explanation: 'adaptive' };
    return write(data.scope, data);
  }

  global.QCNekoMemory = {
    getScope, getData, rememberPreference, updateProfile,
    exportPassport, importPassport, clearMemories,
    isSensitivePreference: containsSensitiveData
  };
})(window);
