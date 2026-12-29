/**
 * Quiz Craft Addon: Tự chia mã đề (4 phần) & Chia sẻ đề công khai qua Drive
 * File: scripts/addon/qc-exam-variants.js
 */
(function (global) {
  'use strict';

  const QCExamVariants = {
    version: '2.0.0',

    defaultConfig: {
      enabled: false,
      counts: { multiple: 0, truefalse: 0, short: 0, essay: 0 },
      shuffleQuestions: true,
      shuffleOptions: true,
      variantPrefix: 'MĐ'
    },

    _getQuestions() {
      if (typeof questions !== 'undefined' && Array.isArray(questions)) return questions;
      return Array.isArray(global.questions) ? global.questions : [];
    },

    _getSettings() {
      if (typeof settings !== 'undefined' && settings && typeof settings === 'object') return settings;
      return (global.settings && typeof global.settings === 'object') ? global.settings : {};
    },

    _getMeta() {
      if (typeof meta !== 'undefined' && meta && typeof meta === 'object') return meta;
      return (global.meta && typeof global.meta === 'object') ? global.meta : {};
    },

    _persist() {
      if (typeof save === 'function') save();
      else if (typeof global.save === 'function') global.save();
    },

    _notify(msg, type = 'auto') {
      const text = String(msg || '').trim();
      if (!text) return;
      const isErr = type === 'error' || (type === 'auto' && /chưa hợp lệ|không thể|lỗi|thất bại|chưa có|sai|thiếu/i.test(text));
      const activeModal = document.querySelector('#qc-sample-hub-overlay > section, #qc-shared-preview-overlay > section, #qcDriveShareLoginOverlay > section');
      if (activeModal) {
        activeModal.querySelectorAll('.qc-modal-inline-toast').forEach((n) => n.remove());
        const banner = document.createElement('div');
        banner.className = 'qc-modal-inline-toast';
        banner.style.cssText = 'margin:10px 18px 0;padding:10px 14px;border-radius:12px;font-size:12.5px;font-weight:750;line-height:1.45;display:flex;align-items:center;gap:8px;animation:qcShareFadeSlide .24s cubic-bezier(.22,1,.36,1) both;' +
          (isErr
            ? 'background:rgba(244,63,94,.14);border:1px solid rgba(251,113,133,.5);color:#fecdd3;box-shadow:0 8px 24px rgba(244,63,94,.18)'
            : 'background:rgba(16,185,129,.14);border:1px solid rgba(52,211,153,.5);color:#a7f3d0;box-shadow:0 8px 24px rgba(16,185,129,.18)');
        banner.innerHTML = '<span style="font-size:15px;flex:none">' + (isErr ? '⚠️' : '✨') + '</span><span style="flex:1">' + this._esc(text) + '</span>';
        const firstChild = activeModal.firstElementChild;
        if (firstChild && firstChild.nextSibling) activeModal.insertBefore(banner, firstChild.nextSibling);
        else activeModal.prepend(banner);
        setTimeout(() => {
          banner.style.transition = 'opacity .25s ease, transform .25s ease';
          banner.style.opacity = '0';
          banner.style.transform = 'translateY(-6px)';
          setTimeout(() => banner.remove(), 260);
        }, 3800);
        return;
      }
      if (typeof toast === 'function') toast(text);
      else if (typeof global.toast === 'function') global.toast(text);
      else alert(text);
    },

    _ensureLoaderStyles() {
      if (document.getElementById('qc-share-loader-anim-css')) return;
      const animSt = document.createElement('style');
      animSt.id = 'qc-share-loader-anim-css';
      animSt.textContent = `
        @keyframes qcShareFloat { 0%,100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-5px) scale(1.05); } }
        @keyframes qcSharePulseGlow { 0%,100% { box-shadow: 0 0 0 0 rgba(99,102,241,.28), 0 0 24px rgba(56,189,248,.22); } 50% { box-shadow: 0 0 0 8px rgba(99,102,241,0), 0 0 34px rgba(52,211,153,.32); } }
        @keyframes qcShareFlow { 0% { background-position: 0% 50%; } 100% { background-position: 200% 50%; } }
        @keyframes qcShareSpin { to { transform: rotate(360deg); } }
        @keyframes qcShareFadeSlide { from { opacity: 0; transform: translateY(-8px) scale(.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
      `;
      document.head.append(animSt);
    },

    _createProgressWidget(titleText = 'Đang xử lý...', compact = false) {
      this._ensureLoaderStyles();
      const wrap = document.createElement('div');
      wrap.style.cssText = compact
        ? 'padding:12px 14px;border-radius:14px;background:rgba(15,23,42,.72);border:1px solid rgba(129,140,248,.35);backdrop-filter:blur(10px);display:grid;gap:9px;animation:qcShareFadeSlide .25s ease both'
        : 'text-align:center;display:grid;gap:14px;padding:6px 2px';

      wrap.innerHTML = compact
        ? `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
            <div style="display:flex;align-items:center;gap:9px;min-width:0">
              <span style="width:18px;height:18px;flex:none;border-radius:50%;border:2.5px solid rgba(129,140,248,.25);border-top-color:#818cf8;border-right-color:#38bdf8;animation:qcShareSpin .85s linear infinite"></span>
              <span data-qc-step style="font-size:12.5px;font-weight:750;color:#e0e7ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${this._esc(titleText)}</span>
            </div>
            <strong data-qc-pct style="font-size:13px;font-weight:900;background:linear-gradient(90deg,#a5b4fc,#38bdf8,#6ee7b7);-webkit-background-clip:text;color:transparent;font-variant-numeric:tabular-nums">8%</strong>
          </div>
          <div style="height:8px;border-radius:999px;background:rgba(2,6,23,.85);overflow:hidden;padding:1px;box-shadow:inset 0 1px 3px rgba(0,0,0,.6)">
            <div data-qc-bar style="width:8%;height:100%;border-radius:999px;background:linear-gradient(90deg,#6366f1,#38bdf8,#34d399,#6366f1);background-size:200% 100%;animation:qcShareFlow 2.2s linear infinite;transition:width .45s cubic-bezier(.16,1,.3,1);box-shadow:0 0 12px rgba(56,189,248,.55)"></div>
          </div>
        `
        : `
          <div style="position:relative;width:64px;height:64px;margin:0 auto;display:grid;place-items:center;border-radius:50%;background:radial-gradient(circle,rgba(99,102,241,.2),rgba(15,23,42,.4));animation:qcSharePulseGlow 2.4s ease-in-out infinite">
            <span style="position:absolute;inset:0;border-radius:50%;border:2.5px solid rgba(148,163,184,.16);border-top-color:#818cf8;border-right-color:#38bdf8;border-bottom-color:#34d399;animation:qcShareSpin 1.1s cubic-bezier(.5,.15,.5,.85) infinite"></span>
            <span style="font-size:26px;animation:qcShareFloat 2s ease-in-out infinite">☁️</span>
          </div>
          <div>
            <h3 style="margin:0 0 4px;font-size:17px;font-weight:850;background:linear-gradient(90deg,#e0e7ff,#7dd3fc,#a7f3d0);-webkit-background-clip:text;color:transparent">${this._esc(titleText)}</h3>
            <p data-qc-step style="margin:0;color:#94a3b8;font-size:12.5px">Đang khởi tạo kết nối...</p>
          </div>
          <div style="display:flex;align-items:center;gap:11px;margin-top:2px">
            <div style="flex:1;height:10px;border-radius:999px;background:rgba(2,6,23,.85);overflow:hidden;padding:1.5px;box-shadow:inset 0 1px 4px rgba(0,0,0,.65)">
              <div data-qc-bar style="width:8%;height:100%;border-radius:999px;background:linear-gradient(90deg,#6366f1,#38bdf8,#34d399,#6366f1);background-size:200% 100%;animation:qcShareFlow 2.2s linear infinite;transition:width .45s cubic-bezier(.16,1,.3,1);box-shadow:0 0 14px rgba(56,189,248,.5)"></div>
            </div>
            <strong data-qc-pct style="min-width:40px;text-align:right;font-size:13.5px;font-weight:900;background:linear-gradient(90deg,#a5b4fc,#38bdf8,#6ee7b7);-webkit-background-clip:text;color:transparent;font-variant-numeric:tabular-nums">8%</strong>
          </div>
        `;

      const barEl = wrap.querySelector('[data-qc-bar]');
      const pctEl = wrap.querySelector('[data-qc-pct]');
      const stepEl = wrap.querySelector('[data-qc-step]');
      let curPct = 8;

      const setProgress = (pct, label) => {
        curPct = Math.max(curPct, Math.min(100, Math.round(pct)));
        if (barEl) barEl.style.width = curPct + '%';
        if (pctEl) pctEl.textContent = curPct + '%';
        if (stepEl && label) stepEl.textContent = label;
      };

      const timer = setInterval(() => {
        if (curPct < 91) {
          const step = curPct < 45 ? 5 : (curPct < 75 ? 3 : 1);
          setProgress(curPct + step);
        }
      }, 260);

      return {
        el: wrap,
        setProgress,
        done: async (doneLabel = 'Hoàn tất!') => {
          clearInterval(timer);
          setProgress(100, doneLabel);
          await new Promise((r) => setTimeout(r, 220));
        },
        stop: () => clearInterval(timer)
      };
    },

    _esc(v) {
      if (typeof escapeHtml === 'function') return escapeHtml(v);
      return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },

    _rich(v) {
      if (typeof renderRichText === 'function') return renderRichText(v);
      return this._esc(v);
    },

    _withCharCounter(inp, maxLen = 25) {
      inp.maxLength = maxLen;
      inp.value = String(inp.value || '').slice(0, maxLen);
      const wrap = document.createElement('div');
      wrap.style.cssText = 'position:relative;display:grid';
      inp.style.paddingRight = '48px';
      const cnt = document.createElement('span');
      cnt.style.cssText = 'position:absolute;right:9px;top:50%;transform:translateY(-50%);font-size:10.5px;font-weight:750;pointer-events:none;font-variant-numeric:tabular-nums';
      const ALLOWED_KEYS = new Set(['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Tab']);
      let lastValid = inp.value;
      const sync = () => {
        const len = inp.value.length;
        cnt.textContent = len + '/' + maxLen;
        cnt.style.color = len >= maxLen ? '#f87171' : (len >= maxLen * 0.8 ? '#fbbf24' : '#94a3b8');
      };
      inp.addEventListener('keydown', (e) => {
        const selLen = (inp.selectionEnd || 0) - (inp.selectionStart || 0);
        if (inp.value.length - selLen < maxLen) return;
        if (ALLOWED_KEYS.has(e.key) || e.ctrlKey || e.metaKey || e.altKey) return;
        e.preventDefault();
        if (e.isComposing || e.key === 'Process') {
          inp.value = lastValid;
          inp.blur();
          requestAnimationFrame(() => { inp.focus(); inp.setSelectionRange(lastValid.length, lastValid.length); });
        }
      });
      inp.addEventListener('input', () => {
        if (inp.value.length > maxLen) {
          inp.value = lastValid;
          inp.blur();
          requestAnimationFrame(() => { inp.focus(); inp.setSelectionRange(lastValid.length, lastValid.length); });
        } else {
          lastValid = inp.value;
        }
        sync();
      });
      inp.addEventListener('paste', (e) => {
        const selLen = (inp.selectionEnd || 0) - (inp.selectionStart || 0);
        if (inp.value.length - selLen >= maxLen) e.preventDefault();
      });
      sync();
      wrap.append(inp, cnt);
      return wrap;
    },

    _getPhoneCountries() {
      const raw = (global.QCPhoneCountries && Array.isArray(global.QCPhoneCountries.list))
        ? global.QCPhoneCountries.list
        : [{ iso: 'VN', name: 'Việt Nam', code: '+84' }];
      const pinned = new Set(['VN', 'US', 'JP', 'KR', 'TW', 'SG', 'AU', 'GB', 'FR', 'DE', 'CN', 'TH', 'LA', 'KH']);
      const top = raw.filter((c) => pinned.has(c.iso));
      const rest = raw.filter((c) => !pinned.has(c.iso));
      return [...top, ...rest];
    },

    _createPhoneField(savedRaw, styleCfg = {}) {
      if (!document.getElementById('qc-num-nospin-css')) {
        const st = document.createElement('style');
        st.id = 'qc-num-nospin-css';
        st.textContent = 'input.qc-phone-num::-webkit-outer-spin-button,input.qc-phone-num::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}input.qc-phone-num{-moz-appearance:textfield}.qc-cc-list::-webkit-scrollbar{width:6px}.qc-cc-list::-webkit-scrollbar-thumb{background:#334155;border-radius:99px}';
        document.head.append(st);
      }
      const countries = this._getPhoneCountries();
      const defaultObj = global.QCPhoneCountries?.detectDefault?.() || countries[0];
      const rawStr = String(savedRaw || '').trim();
      let selected = countries.find((c) => c.iso === (defaultObj.iso || 'VN')) || countries[0];
      let initNum = rawStr.replace(/\D/g, '');

      const sortedByCodeLen = [...countries].sort((a, b) => b.code.length - a.code.length);
      if (rawStr.startsWith('+')) {
        const matched = sortedByCodeLen.find((c) => rawStr.startsWith(c.code));
        if (matched) {
          selected = matched;
          initNum = rawStr.slice(matched.code.length).replace(/\D/g, '');
        }
      }

      const row = document.createElement('div');
      row.style.cssText = 'position:relative;display:grid;grid-template-columns:96px minmax(0,1fr);gap:7px;align-items:center';

      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.style.cssText = (styleCfg.selectCss || 'height:36px;padding:0 9px;border-radius:8px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font-weight:800;font-size:12.5px;cursor:pointer') + ';display:flex;align-items:center;justify-content:space-between;gap:4px;white-space:nowrap';
      const syncTrigger = () => {
        trigger.innerHTML = '<span>' + this._esc(selected.iso + ' ' + selected.code) + '</span><span style="opacity:.65;font-size:10px">▾</span>';
        trigger.title = selected.name + ' (' + selected.code + ')';
      };
      syncTrigger();

      const inp = document.createElement('input');
      inp.type = 'tel';
      inp.inputMode = 'numeric';
      inp.setAttribute('autocomplete', 'off');
      inp.setAttribute('data-no-vn-ime', '1');
      inp.placeholder = 'không bắt buộc';
      inp.value = initNum;
      inp.style.cssText = styleCfg.inputCss || 'height:36px;padding:0 10px;border-radius:8px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font-variant-numeric:tabular-nums';

      inp.addEventListener('input', () => {
        let val = inp.value.replace(/\D/g, '');
        if (/^84[35789]\d{8}$/.test(val)) {
          const vn = countries.find((c) => c.iso === 'VN');
          if (vn) {
            selected = vn;
            syncTrigger();
            val = val.slice(2);
          }
        }
        const maxLen = selected.code === '+84' ? (val.startsWith('84') ? 11 : (val.startsWith('0') ? 10 : 9)) : 12;
        if (val.length > maxLen) val = val.slice(0, maxLen);
        if (inp.value !== val) inp.value = val;
      });

      // Bảng chọn quốc gia siêu nhẹ có tìm kiếm nhanh (không render 170 option nặng của <select>)
      let pop = null;
      const closePop = () => {
        if (!pop) return;
        pop.remove();
        pop = null;
        document.removeEventListener('pointerdown', onOutside);
      };
      const onOutside = (e) => {
        if (pop && !pop.contains(e.target) && !trigger.contains(e.target)) closePop();
      };

      trigger.addEventListener('click', () => {
        if (pop) return closePop();
        pop = document.createElement('div');
        pop.style.cssText = 'position:absolute;left:0;bottom:calc(100% + 6px);width:265px;background:#0f172a;border:1px solid #38bdf8;border-radius:12px;box-shadow:0 16px 40px rgba(0,0,0,.78);z-index:999999;padding:8px;display:grid;gap:6px';
        const qInp = document.createElement('input');
        qInp.type = 'search';
        qInp.placeholder = '🔍 Tìm quốc gia hoặc +84, +81...';
        qInp.style.cssText = 'height:32px;margin:0;padding:0 9px;border-radius:8px;border:1px solid #334155;background:#090d16;color:#f8fafc;font-size:12px';

        const listBox = document.createElement('div');
        listBox.className = 'qc-cc-list';
        listBox.style.cssText = 'max-height:190px;overflow-y:auto;display:grid;gap:2px';

        const renderItems = (kw = '') => {
          listBox.replaceChildren();
          const k = kw.trim().toLowerCase();
          const filtered = !k ? countries : countries.filter((c) =>
            c.name.toLowerCase().includes(k) || c.iso.toLowerCase().includes(k) || c.code.includes(k)
          );
          if (!filtered.length) {
            listBox.innerHTML = '<div style="padding:10px;text-align:center;color:#94a3b8;font-size:12px">Không tìm thấy quốc gia</div>';
            return;
          }
          filtered.slice(0, 60).forEach((c) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            const isAct = c.iso === selected.iso;
            btn.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:6px 9px;border:0;border-radius:7px;background:' + (isAct ? 'rgba(56,189,248,.2)' : 'transparent') + ';color:' + (isAct ? '#7dd3fc' : '#e2e8f0') + ';font-size:12px;text-align:left;cursor:pointer';
            btn.innerHTML = '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b style="color:#94a3b8;margin-right:5px">' + this._esc(c.iso) + '</b>' + this._esc(c.name) + '</span><span style="flex:none;font-weight:800;color:#38bdf8">' + this._esc(c.code) + '</span>';
            btn.onmouseenter = () => { if (!isAct) btn.style.background = 'rgba(148,163,184,.12)'; };
            btn.onmouseleave = () => { if (!isAct) btn.style.background = 'transparent'; };
            btn.onclick = () => {
              selected = c;
              syncTrigger();
              closePop();
              inp.focus();
            };
            listBox.append(btn);
          });
        };

        qInp.oninput = () => renderItems(qInp.value);
        pop.append(qInp, listBox);
        row.append(pop);
        renderItems();
        setTimeout(() => { qInp.focus(); document.addEventListener('pointerdown', onOutside); }, 10);
      });

      row.append(trigger, inp);
      return {
        el: row,
        select: trigger,
        input: inp,
        getRaw: () => ({ dialCode: selected.code, number: String(inp.value || '').trim() })
      };
    },

    _validatePhoneContact(phoneData) {
      const dialCode = String(phoneData?.dialCode || '+84').trim();
      const digits = String(phoneData?.number || '').replace(/\D/g, '');
      if (!digits) return { ok: true, value: '' };
      let core = digits.replace(/^0+/, '');
      if (dialCode === '+84' && /^84[35789]\d{8}$/.test(core)) core = core.slice(2);
      if (dialCode === '+84') {
        if (!/^[35789]\d{8}$/.test(core)) {
          return {
            ok: false,
            error: 'Số không hợp lệ !'
          };
        }
        return { ok: true, value: '+84' + core };
      }
      if (core.length < 7 || core.length > 12) {
        return {
          ok: false,
          error: 'Số điện thoại quốc tế cần từ 7 đến 12 chữ số (không tính mã vùng ' + dialCode + ').'
        };
      }
      return { ok: true, value: dialCode + core };
    },

    _formatPhoneDisplay(raw) {
      const s = String(raw || '').trim();
      if (/^\+84\d{9}$/.test(s)) {
        const local = '0' + s.slice(3);
        return local.slice(0, 4) + ' ' + local.slice(4, 7) + ' ' + local.slice(7);
      }
      if (/^0\d{9}$/.test(s)) return s.slice(0, 4) + ' ' + s.slice(4, 7) + ' ' + s.slice(7);
      const m = s.match(/^(\+\d{1,3})(\d+)$/);
      if (m) return m[1] + ' ' + m[2].replace(/(\d{3})(?=\d)/g, '$1 ');
      return s;
    },

    _copyText(text, inputEl = null) {
      let ok = false;
      try {
        if (inputEl && typeof inputEl.select === 'function') {
          inputEl.focus();
          inputEl.select();
          inputEl.setSelectionRange(0, 99999);
          ok = document.execCommand('copy');
        } else {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.cssText = 'position:fixed;opacity:0';
          document.body.appendChild(ta);
          ta.focus();
          ta.select();
          ok = document.execCommand('copy');
          ta.remove();
        }
      } catch (e) {}
      if (ok) {
        this._notify('Đã sao chép đường dẫn!');
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => this._notify('Đã sao chép đường dẫn!')).catch(() => this._notify('Hãy bôi đen và nhấn Ctrl+C để sao chép!'));
      }
    },

    _createSeededRandom(seedStr) {
      let h = 1779033703 ^ seedStr.length;
      for (let i = 0; i < seedStr.length; i++) {
        h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353);
        h = (h << 13) | (h >>> 19);
      }
      return function () {
        h = Math.imul(h ^ (h >>> 16), 2246822507);
        h = Math.imul(h ^ (h >>> 13), 3266489909);
        return ((h ^= h >>> 16) >>> 0) / 4294967296;
      };
    },

    _shuffleArray(array, rng) {
      const arr = array.slice();
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
      }
      return arr;
    },

    generateVariantCode(prefix = 'MĐ') {
      return prefix + '-' + Math.floor(1000 + Math.random() * 9000);
    },

    _getOwnerDeviceKey() {
      return global.QCPublicShareService?.getOwnerDeviceKey?.() || '';
    },

    _getHiddenSharedIds() {
      return global.QCPublicShareService?.getHiddenIds?.() || new Set();
    },

    _cacheSharedCatalogItem(item, previousKey = '') {
      let cache = [];
      try { cache = JSON.parse(localStorage.getItem('qc_shared_catalog_cache') || '[]'); } catch (_) {}
      if (!Array.isArray(cache)) cache = [];
      cache = cache.filter((entry) => entry.fileId !== item.fileId && (!previousKey || entry.fileId !== previousKey));
      cache.unshift(item);
      try { localStorage.setItem('qc_shared_catalog_cache', JSON.stringify(cache.slice(0, 100))); } catch (_) {}
    },

    _normalizeType(rawType) {
      const t = String(rawType || '').toLowerCase().trim();
      if (t === 'truefalse' || t === 'tf' || t.includes('true_false') || t.includes('đúng')) return 'truefalse';
      if (t === 'short' || t.includes('ngắn') || t.includes('fill')) return 'short';
      if (t === 'essay' || t.includes('tự luận')) return 'essay';
      return 'multiple';
    },
    createVariantPlan(items = [], rawConfig = {}, customCode = null) {
      const config = {
        ...this.defaultConfig,
        ...(rawConfig || {}),
        counts: { ...this.defaultConfig.counts, ...((rawConfig && rawConfig.counts) || {}) }
      };
      const variantCode = customCode || this.generateVariantCode(config.variantPrefix);
      const rng = this._createSeededRandom(variantCode);
      const groups = { multiple: [], truefalse: [], short: [], essay: [] };

      items.forEach((item, idx) => {
        const rawType = item && item.dataset ? item.dataset.type : (item && item.type);
        const normType = this._normalizeType(rawType);
        groups[normType].push({ item, origIndex: idx, type: normType });
      });

      const selectedPlan = [];
      ['multiple', 'truefalse', 'short', 'essay'].forEach((partKey) => {
        let pool = groups[partKey] || [];
        if (!pool.length) return;
        if (config.shuffleQuestions) pool = this._shuffleArray(pool, rng);

        const takeCount = parseInt(config.counts[partKey], 10);
        const chosen = (takeCount > 0 && takeCount < pool.length) ? pool.slice(0, takeCount) : pool;

        chosen.forEach((entry) => {
          let optionOrder = [];
          if (partKey === 'multiple' || partKey === 'truefalse') {
            let optLen = 0;
            if (entry.item && entry.item.querySelectorAll) {
              optLen = entry.item.querySelectorAll(partKey === 'multiple' ? '.choice' : '.tf-st').length;
            } else if (Array.isArray(entry.item.options)) {
              optLen = entry.item.options.length;
            } else if (Array.isArray(entry.item.statements)) {
              optLen = entry.item.statements.filter((s) => s && s.text).length || entry.item.statements.length;
            }
            for (let k = 0; k < optLen; k++) optionOrder.push(k);
            if (config.shuffleOptions && optionOrder.length > 1) optionOrder = this._shuffleArray(optionOrder, rng);
          }
          selectedPlan.push({ q: entry.origIndex, type: partKey, o: optionOrder });
        });
      });

      return { variantCode, plan: selectedPlan };
    },

    applyToExamShellDOM(rawConfig = {}, customCode = null) {
      const pkg = global.__QC_SHELL_PKG || {};
      const stg = this._getSettings();
      const cfg = (rawConfig && Object.keys(rawConfig).length) ? rawConfig : (pkg.variantConfig || stg.variantConfig || {});
      if (!cfg || !cfg.enabled) return null;

      const root = document.querySelector('.questions');
      const nav = document.querySelector('.nav-list');
      if (!root) return null;
      const origCards = Array.from(root.querySelectorAll('[data-card]'));
      if (!origCards.length) return null;

      const examId = pkg.id || (typeof assignmentId !== 'undefined' ? assignmentId : 'default');
      const storageKey = 'qc-variant-state-' + examId;
      let savedState = null;
      try { savedState = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch (e) {}

      let variantData = (savedState && savedState.variantCode && Array.isArray(savedState.plan) && !customCode)
        ? savedState
        : this.createVariantPlan(origCards, cfg, customCode);
      try { localStorage.setItem(storageKey, JSON.stringify(variantData)); } catch (e) {}

      const { variantCode, plan } = variantData;
      const keepSet = new Set(plan.map((p) => p.q));
      origCards.forEach((cardEl, idx) => { if (!keepSet.has(idx)) cardEl.remove(); });

      plan.forEach((step, newIdx) => {
        const f = origCards[step.q];
        if (!f) return;
        f.dataset.index = String(newIdx);
        const leg = f.querySelector('.question-heading');
        if (leg) leg.innerHTML = leg.innerHTML.replace(/^\d+/, String(newIdx + 1));
        const star = f.querySelector('[data-star]');
        if (star) star.dataset.star = String(newIdx);
        const conf = f.querySelector('[data-confirm]');
        if (conf) conf.dataset.confirm = String(newIdx);

        if (f.dataset.type === 'multiple' && Array.isArray(step.o) && step.o.length) {
          const box = f.querySelector('.choices');
          const opts = Array.from(f.querySelectorAll('.choice'));
          let exps = [];
          try { exps = JSON.parse(f.dataset.exp || '[]'); } catch (e) {}
          const oldAns = Number(f.dataset.answer);
          const newExps = [];

          step.o.forEach((oldK, k) => {
            const el = opts[oldK];
            if (!el) return;
            const letter = String.fromCharCode(65 + k);
            const inp = el.querySelector('input');
            if (inp) { inp.name = 'q' + newIdx; inp.value = String(k); }
            const bTag = el.querySelector('.qc-opt-letter');
            if (bTag) bTag.textContent = letter + '.';
            if (oldK === oldAns) f.dataset.answer = String(k);
            newExps.push(exps[oldK] || '');
            if (box) box.appendChild(el);
          });
          f.dataset.exp = JSON.stringify(newExps);
        } else if (f.dataset.type === 'truefalse') {
          const tfBox = f.querySelector('.tf-statements');
          const rows = Array.from(f.querySelectorAll('.tf-st'));
          let oldTfAns = [];
          try { oldTfAns = JSON.parse(f.dataset.answer || '[]'); } catch (e) {}
          const tfOrder = (Array.isArray(step.o) && step.o.length === rows.length) ? step.o : rows.map((_, i2) => i2);
          const newTfAns = [];

          tfOrder.forEach((oldJ, j) => {
            const row = rows[oldJ];
            if (!row) return;
            row.dataset.stIndex = String(j);
            const tag = row.querySelector('.tf-stt');
            if (tag) tag.textContent = String.fromCharCode(97 + j);
            row.querySelectorAll('input').forEach((inp) => { inp.name = 'q' + newIdx + '_s' + j; });
            newTfAns[j] = !!oldTfAns[oldJ];
            if (tfBox) tfBox.appendChild(row);
          });
          f.dataset.answer = JSON.stringify(newTfAns);
        } else {
          const inp2 = f.querySelector('input[type=text], textarea');
          if (inp2) inp2.name = 'q' + newIdx;
        }
        root.appendChild(f);
      });

      if (nav) {
        nav.innerHTML = plan.map((_, idx) => '<button type="button" class="nav-button" data-jump="' + idx + '">' + (idx + 1) + '</button>').join('');
      }
      const statusEl = document.getElementById('status');
      if (statusEl) statusEl.textContent = 'Đã làm 0/' + plan.length + ' câu';

      global.__QC_ACTIVE_VARIANT_CODE = variantCode;
      try { sessionStorage.setItem('qc_active_variant_code', variantCode); } catch (e) {}
      this.renderVariantBadge(variantCode, '.head');
      return { variantCode, totalQuestions: plan.length };
    },

    renderVariantBadge(variantCode, containerSelector = '.head') {
      if (!variantCode) return;
      const old = document.getElementById('qc-student-variant-badge');
      if (old) old.remove();
      const badge = document.createElement('div');
      badge.id = 'qc-student-variant-badge';
      badge.innerHTML = '📋 Mã đề của bạn: <strong>' + this._esc(variantCode) + '</strong>';
      badge.style.cssText = 'display:inline-flex;align-items:center;gap:6px;background:rgba(56,189,248,0.14);color:#7dd3fc;border:1px solid rgba(56,189,248,0.4);padding:5px 13px;border-radius:999px;font-size:13px;font-weight:700;margin:8px 0 2px';
      const note = document.getElementById('studentHeaderNote');
      const target = document.querySelector(containerSelector);
      if (note && note.parentNode) note.parentNode.insertBefore(badge, note);
      else if (target) target.appendChild(badge);
    },

    getActiveVariantCode() {
      if (global.__QC_ACTIVE_VARIANT_CODE) return global.__QC_ACTIVE_VARIANT_CODE;
      try { return sessionStorage.getItem('qc_active_variant_code') || 'MĐ-GỐC'; } catch (e) { return 'MĐ-GỐC'; }
    },
    openConfigSideDrawer() {
      const qList = this._getQuestions();
      const stg = this._getSettings();
      const poolCnt = { multiple: 0, truefalse: 0, short: 0, essay: 0 };
      qList.forEach((q) => { const t = this._normalizeType(q.type); poolCnt[t] = (poolCnt[t] || 0) + 1; });
      const saved = stg.variantConfig || {};
      const cfg = { ...this.defaultConfig, ...saved, counts: { ...this.defaultConfig.counts, ...(saved.counts || {}) } };

      const renderInto = (body) => {
        body.replaceChildren();
        const wrap = document.createElement('div');
        wrap.style.cssText = 'display:grid;gap:7px';

        const topLbl = document.createElement('label');
        topLbl.className = 'export-check-row';
        topLbl.style.cssText = 'margin:0;padding:8px 11px;cursor:pointer;border-color:var(--primary);background:color-mix(in srgb,var(--primary) 12%,var(--paper))';
        const chk = document.createElement('input');
        chk.type = 'checkbox'; chk.id = 'qc-vc-enabled'; chk.checked = !!cfg.enabled;
        chk.style.cssText = 'width:17px;height:17px;margin:0;flex:none;accent-color:var(--primary);cursor:pointer';
        const topTxt = document.createElement('span');
        topTxt.style.cssText = 'font-weight:800;font-size:12.5px';
        topTxt.textContent = 'Bật rút ngẫu nhiên & phát Mã đề riêng';
        topLbl.append(chk, topTxt);

        const sumEl = document.createElement('div');
        sumEl.style.cssText = 'padding:7px 10px;border-radius:9px;background:rgba(56,189,248,.1);border:1px dashed rgba(56,189,248,.4);font-size:11.5px;color:#bae6fd;line-height:1.4';

        const box = document.createElement('div');
        box.style.cssText = 'display:grid;gap:6px';

        const inputs = {};
        [['multiple', 'Phần I · Trắc nghiệm'], ['truefalse', 'Phần II · Đúng / Sai'], ['short', 'Phần III · Trả lời ngắn'], ['essay', 'Phần IV · Tự luận']].forEach(([key, label]) => {
          const maxQ = poolCnt[key];
          const val = cfg.counts[key] > 0 ? Math.min(cfg.counts[key], maxQ) : maxQ;
          const row = document.createElement('div');
          row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-radius:10px;background:var(--surface);border:1px solid var(--line)';
          row.innerHTML = '<div><strong style="display:block;font-size:12.5px;color:var(--ink)">' + label + '<\/strong><span style="font-size:11px;color:var(--muted)">Kho: <b style="color:var(--primary)">' + maxQ + '<\/b> câu<\/span><\/div>';
          const right = document.createElement('div');
          right.style.cssText = 'display:flex;align-items:center;gap:5px;font-size:11px;color:var(--muted)';
          const inp = document.createElement('input');
          inp.type = 'number'; inp.min = '0'; inp.max = String(maxQ); inp.value = String(val);
          inp.style.cssText = 'width:62px;height:32px;margin:0;padding:0 4px;text-align:center;border-radius:8px;border:1px solid var(--primary);background:var(--paper);color:var(--ink);font-weight:850';
          inputs[key] = inp;
          right.append('Lấy', inp, 'câu');
          row.append(right);
          box.append(row);
        });

        const prefRow = document.createElement('div');
        prefRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-radius:10px;background:var(--surface);border:1px solid var(--line)';
        prefRow.innerHTML = '<span style="font-size:12px;color:var(--muted)">Đầu mã đề (VD: <b>MĐ<\/b>-4821)<\/span>';
        const prefInp = document.createElement('input');
        prefInp.type = 'text'; prefInp.maxLength = 6; prefInp.value = cfg.variantPrefix;
        prefInp.style.cssText = 'width:76px;height:30px;margin:0;padding:0 6px;text-align:center;border-radius:8px;border:1px solid var(--line);background:var(--paper);color:var(--primary);font-weight:800';
        prefRow.append(prefInp);

        const drawBtn = document.createElement('button');
        drawBtn.type = 'button'; drawBtn.className = 'button button-ghost';
        drawBtn.style.cssText = 'width:100%;min-height:36px;margin-top:2px;border-color:#34d399;color:#6ee7b7;font-size:12px;font-weight:800';
        drawBtn.textContent = '🎲 Bốc thử 1 mã đề để kiểm tra →';
        drawBtn.onclick = () => this.openTeacherDrawSideDrawer();

        box.append(prefRow, drawBtn);
        wrap.append(topLbl, sumEl, box);
        body.append(wrap);

        const syncSave = () => {
          const en = !!chk.checked;
          box.style.opacity = en ? '1' : '0.45';
          box.style.pointerEvents = en ? 'auto' : 'none';
          const cObj = {
            multiple: Math.max(0, parseInt(inputs.multiple.value, 10) || 0),
            truefalse: Math.max(0, parseInt(inputs.truefalse.value, 10) || 0),
            short: Math.max(0, parseInt(inputs.short.value, 10) || 0),
            essay: Math.max(0, parseInt(inputs.essay.value, 10) || 0)
          };
          const totalTake = ['multiple', 'truefalse', 'short', 'essay'].reduce((s, k) => s + (cObj[k] > 0 ? Math.min(cObj[k], poolCnt[k]) : poolCnt[k]), 0);
          sumEl.innerHTML = en ? '📌 Kho gốc <b>' + qList.length + ' câu<\/b> → Mỗi HS làm <b>' + totalTake + ' câu<\/b> (kèm Mã đề riêng).' : 'ℹ️ Đang tắt: Tất cả học sinh làm chung <b>' + qList.length + ' câu<\/b> của đề gốc.';
          stg.variantConfig = { enabled: en, counts: cObj, shuffleQuestions: true, shuffleOptions: true, variantPrefix: (prefInp.value || '').trim() || 'MĐ' };
          this._persist();
        };
        wrap.addEventListener('input', syncSave);
        wrap.addEventListener('change', syncSave);
        syncSave();
      };

      if (typeof global.__qcOpenExportSideDrawer === 'function') {
        global.__qcOpenExportSideDrawer('variantConfig', '🎲 Rút đề từ kho & Phát mã đề', 'Chọn số câu muốn lấy ở mỗi phần; hệ thống tự rút ngẫu nhiên và cấp mã đề riêng cho từng em.', (body, drawer, closeFn) => {
          renderInto(body);
          const doneBtn = drawer?.querySelector('.qc-drawer-done');
          if (doneBtn) {
            doneBtn.textContent = '✓ Xác nhận & Áp dụng';
            doneBtn.onclick = () => {
              const chkEl = document.getElementById('qc-vc-enabled');
              if (chkEl && !chkEl.checked) {
                chkEl.checked = true;
                chkEl.dispatchEvent(new Event('change', { bubbles: true }));
              }
              this._notify('✅ Đã xác nhận cấu hình rút đề & phát mã đề!');
              closeFn();
            };
          }
        });
      }
    },
    openTeacherDrawSideDrawer() {
      const qList = this._getQuestions();
      if (!qList.length) return this._notify('Đề thi chưa có câu hỏi nào để bốc mã đề!');
      const stg = this._getSettings();
      const activeCfg = { ...this.defaultConfig, ...(stg.variantConfig || {}), enabled: true };

      const buildPreview = (customCode = null) => {
        const { variantCode, plan } = this.createVariantPlan(qList, activeCfg, customCode);
        const drawnQuestions = plan.map((step) => {
          const origQ = JSON.parse(JSON.stringify(qList[step.q]));
          if (step.type === 'multiple' && Array.isArray(origQ.options) && step.o.length) {
            const oldAns = Number(origQ.answer);
            origQ.options = step.o.map((oldIdx, newIdx) => { if (oldIdx === oldAns) origQ.answer = newIdx; return origQ.options[oldIdx]; });
          } else if (step.type === 'truefalse' && Array.isArray(origQ.statements) && step.o.length) {
            origQ.statements = step.o.map((oldIdx) => origQ.statements[oldIdx]);
          }
          return origQ;
        });
        return { variantCode, questions: drawnQuestions };
      };

      let currentPreview = buildPreview();
      const renderList = (previewObj, container) => {
        container.replaceChildren();
        const partLabels = { multiple: 'Phần I · Trắc nghiệm', truefalse: 'Phần II · Đúng / Sai', short: 'Phần III · Trả lời ngắn', essay: 'Phần IV · Tự luận' };
        let lastType = '';
        previewObj.questions.forEach((q, idx) => {
          const t = this._normalizeType(q.type);
          if (t !== lastType) {
            const hd = document.createElement('div');
            hd.style.cssText = 'margin:10px 0 6px;padding:5px 10px;border-radius:8px;background:color-mix(in srgb,var(--primary) 14%,var(--paper));color:var(--primary);font-weight:800;font-size:12px';
            hd.textContent = partLabels[t];
            container.append(hd);
            lastType = t;
          }
          const card = document.createElement('div');
          card.style.cssText = 'padding:8px 10px;border:1px solid var(--line);border-radius:10px;margin-bottom:6px;background:var(--surface);font-size:12.5px';
          card.innerHTML = '<div style="color:var(--ink)"><b>Câu ' + (idx + 1) + ':<\/b> ' + this._rich(q.prompt || q.question || q.text || '(Câu hỏi hình ảnh)') + '<\/div>';
          if (t === 'multiple' && Array.isArray(q.options)) {
            const optBox = document.createElement('div');
            optBox.style.cssText = 'display:grid;gap:4px;margin-top:6px;font-size:12px';
            q.options.forEach((opt, i) => {
              const isR = Number(q.answer) === i;
              const txt = typeof opt === 'object' ? (opt.text || '') : opt;
              const line = document.createElement('div');
              line.style.cssText = 'padding:4px 8px;border-radius:6px;background:' + (isR ? 'var(--success-soft)' : 'var(--paper)') + ';border:1px solid ' + (isR ? 'rgba(52,211,153,.45)' : 'var(--line)') + ';color:' + (isR ? '#6ee7b7' : 'var(--ink)');
              line.innerHTML = '<b>' + String.fromCharCode(65 + i) + '.<\/b> ' + this._rich(txt) + (isR ? ' ✓' : '');
              optBox.append(line);
            });
            card.append(optBox);
          }
          container.append(card);
        });
      };

      if (typeof global.__qcOpenExportSideDrawer === 'function') {
        global.__qcOpenExportSideDrawer('teacherDraw', '🎲 Bốc thử & Tra cứu Mã đề', 'Bấm "Bốc mới" để xem đề rút ngẫu nhiên, hoặc nhập mã đề học sinh để đối chiếu.', (body) => {
          body.replaceChildren();
          const bar = document.createElement('div');
          bar.style.cssText = 'display:flex;gap:6px;align-items:center;margin-bottom:10px;flex-wrap:wrap';
          const backBtn = document.createElement('button'); backBtn.type = 'button'; backBtn.className = 'button button-ghost'; backBtn.textContent = '← Cấu hình'; backBtn.style.cssText = 'min-height:36px;padding:0 9px;font-size:12px';
          const codeInp = document.createElement('input'); codeInp.type = 'text'; codeInp.value = currentPreview.variantCode; codeInp.style.cssText = 'width:98px;height:36px;margin:0;padding:0 6px;border-radius:9px;border:1px solid var(--primary);background:var(--paper);color:var(--primary);font-weight:850;text-align:center';
          const lookBtn = document.createElement('button'); lookBtn.type = 'button'; lookBtn.className = 'button button-ghost'; lookBtn.textContent = '🔍 Tra'; lookBtn.style.cssText = 'min-height:36px;padding:0 9px;font-size:12px';
          const drawBtn = document.createElement('button'); drawBtn.type = 'button'; drawBtn.className = 'button button-primary'; drawBtn.textContent = '🎲 Bốc mới'; drawBtn.style.cssText = 'flex:1;min-height:36px;padding:0 10px;font-size:12px';
          const listEl = document.createElement('div');

          backBtn.onclick = () => this.openConfigSideDrawer();
          drawBtn.onclick = () => { currentPreview = buildPreview(); codeInp.value = currentPreview.variantCode; renderList(currentPreview, listEl); };
          lookBtn.onclick = () => { const c = (codeInp.value || '').trim(); if (c) { currentPreview = buildPreview(c); renderList(currentPreview, listEl); } };

          bar.append(backBtn, codeInp, lookBtn, drawBtn);
          body.append(bar, listEl);
          renderList(currentPreview, listEl);

          const drawerEl = body.closest('.export-side-drawer');
          const doneBtn = drawerEl?.querySelector('.qc-drawer-done');
          if (doneBtn) {
            doneBtn.textContent = '✓ Xác nhận áp dụng rút đề';
            doneBtn.onclick = () => {
              stg.variantConfig = { ...(stg.variantConfig || this.defaultConfig), ...activeCfg, enabled: true };
              this._persist();
              this._notify('✅ Đã bật & xác nhận rút đề từ kho!');
              window.__qcRenderDefaultExportSidePanel?.();
            };
          }
        });
      }
    },

    buildPublicSharePackage(authorInfo = {}) {
      const qList = this._getQuestions();
      const stg = this._getSettings();
      const mt = this._getMeta();
      const title = String(authorInfo.customTitle || mt.title || (typeof projectName !== 'undefined' ? projectName : '') || 'Đề thi Quiz Craft').trim().slice(0, 80);
      return {
        format: 'quiz-craft-public-share',
        version: 1,
        sharedAt: new Date().toISOString(),
        title: title,
        description: String(mt.description || '').slice(0, 200),
        author: { showContact: !!authorInfo.showContact, name: String(authorInfo.name || '').trim().slice(0, 25), contact: String(authorInfo.contact || '').trim().slice(0, 25) },
        settings: { duration: Number(stg.duration) || 0, maxScore: Number(stg.maxScore) || 10, points: { ...(stg.points || {}) }, tfBreakdown: { ...(stg.tfBreakdown || {}) }, variantConfig: stg.variantConfig || null },
        questions: JSON.parse(JSON.stringify(qList))
      };
    },

    _getDriveToken() {
      try {
        const st = JSON.parse(localStorage.getItem('qc-gdrive-state-v1') || '{}') || {};
        if (st.token && (!st.tokenExp || Date.now() < Number(st.tokenExp) - 15000)) return st.token;
      } catch (e) {}
      return global.__qcPublicDriveToken || global.__qcGoogleDriveToken || global.gdriveAccessToken || sessionStorage.getItem('qc_public_drive_token') || localStorage.getItem('qc_gdrive_access_token') || '';
    },

    async _ensurePublicDriveToken() {
      // A valid cached Drive token can be reused without interrupting the user.
      if (typeof global.__qcHasDriveToken === 'function' && global.__qcHasDriveToken()) {
        return global.__qcEnsureDriveToken(false, false);
      }
      if (typeof global.__qcEnsureDriveToken !== 'function') {
        const fallback = this._getDriveToken();
        if (fallback) return fallback;
        throw new Error('Chức năng đăng nhập Google Drive chưa sẵn sàng. Hãy tải lại trang rồi thử lại.');
      }
      if (this._driveLoginPromise) return this._driveLoginPromise;

      // Show a clear in-app login panel first. The OAuth popup is launched directly
      // from the panel button click so browsers do not block it as an unsolicited popup.
      this._driveLoginPromise = new Promise((resolve, reject) => {
        const old = document.getElementById('qcDriveShareLoginOverlay');
        old?.remove();
        const overlay = document.createElement('div');
        overlay.id = 'qcDriveShareLoginOverlay';
        overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:18px;background:rgba(2,6,18,.76);backdrop-filter:blur(8px);font:14px/1.5 Inter,system-ui,sans-serif';
        const card = document.createElement('section');
        card.setAttribute('role', 'dialog');
        card.setAttribute('aria-modal', 'true');
        card.style.cssText = 'width:min(100%,420px);padding:24px;border:1px solid rgba(56,189,248,.48);border-radius:20px;background:#111827;color:#f8fafc;box-shadow:0 24px 80px rgba(0,0,0,.55);text-align:center';
        card.innerHTML = '<div style="width:52px;height:52px;margin:0 auto 12px;border-radius:16px;display:grid;place-items:center;background:rgba(56,189,248,.14);font-size:27px">☁️</div><h3 style="margin:0 0 8px;color:#7dd3fc;font-size:19px">Kết nối Google Drive</h3><p style="margin:0 0 14px;color:#cbd5e1;font-size:13px">Bạn chưa kết nối Google Drive. Hãy đăng nhập để lưu bản sao riêng vào Drive và tiếp tục tạo liên kết chia sẻ công khai.</p>';
        const status = document.createElement('p');
        status.setAttribute('role', 'status');
        status.style.cssText = 'min-height:18px;margin:0 0 14px;color:#fbbf24;font-size:12px;overflow-wrap:anywhere';
        status.textContent = 'Quiz Craft chỉ dùng quyền Drive để lưu bản sao vào tài khoản của bạn.';
        const actions = document.createElement('div');
        actions.style.cssText = 'display:flex;justify-content:center;gap:9px;flex-wrap:wrap';
        const cancel = document.createElement('button');
        cancel.type = 'button'; cancel.textContent = 'Để sau';
        cancel.style.cssText = 'min-height:42px;padding:0 18px;border:1px solid #475569;border-radius:11px;background:transparent;color:#cbd5e1;font-weight:750;cursor:pointer';
        const connect = document.createElement('button');
        connect.type = 'button'; connect.id = 'qcDriveConnectConfirmBtn'; connect.textContent = 'Đăng nhập Google Drive';
        connect.style.cssText = 'min-height:42px;padding:0 18px;border:0;border-radius:11px;background:linear-gradient(135deg,#38bdf8,#0ea5e9);color:#082f49;font-weight:850;cursor:pointer';
        actions.append(cancel, connect);
        card.append(status, actions);
        overlay.append(card);
        document.body.append(overlay);

        let settled = false;
        const cleanup = () => {
          overlay.remove();
          document.removeEventListener('keydown', onKey);
          this._driveLoginPromise = null;
        };
        const finishReject = (error) => {
          if (settled) return;
          settled = true; cleanup(); reject(error instanceof Error ? error : new Error(String(error || 'Đã hủy đăng nhập Google Drive.')));
        };
        const onKey = (event) => { if (event.key === 'Escape') finishReject(new Error('Đã hủy kết nối Google Drive.')); };
        cancel.addEventListener('click', () => finishReject(new Error('Bạn đã hủy đăng nhập Google Drive.')));
        overlay.addEventListener('click', (event) => { if (event.target === overlay) finishReject(new Error('Bạn đã đóng bảng đăng nhập Google Drive.')); });
        document.addEventListener('keydown', onKey);
        connect.addEventListener('click', () => {
          if (settled || connect.disabled) return;
          connect.disabled = true;
          cancel.disabled = true;
          connect.textContent = 'Đang mở Google...';
          status.textContent = 'Hãy chọn tài khoản Google và cấp quyền Drive nếu được hỏi.';
          let authTask;
          try {
            // Call immediately inside the trusted click handler to preserve popup activation.
            authTask = global.__qcEnsureDriveToken(true, false);
          } catch (error) { authTask = Promise.reject(error); }
          Promise.resolve(authTask).then((token) => {
            if (!token) throw new Error('Google chưa cấp quyền truy cập Drive.');
            if (settled) return;
            settled = true; cleanup(); resolve(token);
          }).catch((error) => {
            if (settled) return;
            connect.disabled = false;
            cancel.disabled = false;
            connect.textContent = 'Thử đăng nhập lại';
            status.style.color = '#fca5a5';
            status.textContent = error?.message || 'Đăng nhập Google Drive thất bại.';
          });
        });
        connect.focus();
      });
      return this._driveLoginPromise;
    },

    async publishExamToGoogleDrive(authorInfo = {}, catalogInfo = {}) {
      const qList = this._getQuestions();
      if (!qList.length) throw new Error('Đề thi chưa có câu hỏi nào để chia sẻ!');
      const service = global.QCPublicShareService;
      if (!service?.publishShare) throw new Error('Dịch vụ chia sẻ mới chưa được tải. Hãy tải lại Quiz Craft.');

      const projectKey = String((typeof activeProjectId !== 'undefined' ? activeProjectId : global.activeProjectId) || 'default-proj');
      const pkg = this.buildPublicSharePackage(authorInfo);
      pkg.projectKey = projectKey;
      const token = await this._ensurePublicDriveToken();
      const cleanName = String(authorInfo.name || '').trim();
      const cleanContact = String(authorInfo.contact || '').trim();
      const authorLabel = authorInfo.showContact
        ? ([cleanName || 'Giáo viên Quiz Craft', cleanContact ? 'Zalo/SĐT: ' + cleanContact : ''].filter(Boolean).join(' · '))
        : 'Giáo viên Quiz Craft';

      const result = await service.publishShare({
        pkg,
        projectKey,
        token,
        ownerKey: this._getOwnerDeviceKey(),
        metadata: {
          title: pkg.title,
          subject: catalogInfo.subject || 'Khác',
          grade: catalogInfo.grade || 'Khác',
          author: authorLabel
        }
      });

      this._cacheSharedCatalogItem({
        fileId: result.catalogKey,
        driveFileId: result.driveFileId,
        title: pkg.title,
        subject: catalogInfo.subject || 'Khác',
        grade: catalogInfo.grade || 'Khác',
        count: pkg.questions.length,
        author: authorLabel,
        isOwner: true
      }, result.previousCatalogKey);

      return { ...result, pkg };
    },

    async _fetchPublicSharePackage(shortId) {
      const sb = global.__QC_SB2 || {};
      if (!sb.url || !sb.key) throw new Error('Không kết nối được kho chia sẻ Quiz Craft.');
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      try {
        const response = await fetch(sb.url + '/rest/v1/rpc/qc_get_stored_exam', {
          method: 'POST',
          headers: { apikey: sb.key, Authorization: 'Bearer ' + sb.key, 'Content-Type': 'application/json' },
          body: JSON.stringify({ p_short_id: String(shortId || '') }),
          signal: controller.signal
        });
        if (!response.ok) throw new Error('Máy chủ chia sẻ phản hồi ' + response.status + '.');
        let payload = await response.json();
        if (Array.isArray(payload)) payload = payload[0] || null;
        if (payload?.payload && typeof payload.payload === 'object') payload = payload.payload;
        if (payload?.data && typeof payload.data === 'object' && !Array.isArray(payload.questions)) payload = payload.data;
        if (!payload || !Array.isArray(payload.questions)) throw new Error('Không tìm thấy dữ liệu đề chia sẻ này.');
        return payload;
      } catch (error) {
        if (error?.name === 'AbortError') throw new Error('Máy chủ phản hồi quá chậm. Hãy thử tải lại sau.');
        throw error;
      } finally { clearTimeout(timer); }
    },

    _examPkgCache: new Map(),

    async fetchPublicExamFromDrive(fileId, onProgress) {
      const cleanId = String(fileId || '').trim();
      if (!cleanId) throw new Error('Mã tệp chia sẻ không hợp lệ.');
      const report = (pct, text) => {
        if (typeof onProgress === 'function') {
          try { onProgress(Math.min(100, Math.max(0, Math.round(pct))), text || ''); } catch (_) {}
        }
      };

      report(15, 'Đang kết nối kho chia sẻ...');
      if (cleanId.startsWith('QCQR_')) {
        let pkg = null;
        try { pkg = await global.QCPublicShareService?.fetchCommunityPackage?.(cleanId, report); }
        catch (error) {
          throw error;
        }
        if (!pkg) {
          report(65, 'Đang tải dữ liệu đề dự phòng...');
          pkg = await this._fetchPublicSharePackage(cleanId.slice(5));
        }
        report(100, 'Đã tải xong!');
        return pkg;
      }

      if (this._examPkgCache.has(cleanId)) return this._examPkgCache.get(cleanId);
      try {
        const ssRaw = sessionStorage.getItem('qc_pub_pkg_' + cleanId);
        if (ssRaw) {
          const parsed = JSON.parse(ssRaw);
          if (parsed && Array.isArray(parsed.questions)) {
            this._examPkgCache.set(cleanId, parsed);
            return parsed;
          }
        }
      } catch (e) {}

      const saveCache = (pkg) => {
        this._examPkgCache.set(cleanId, pkg);
        try { sessionStorage.setItem('qc_pub_pkg_' + cleanId, JSON.stringify(pkg)); } catch (e) {}
        return pkg;
      };
      const parsePkg = (raw) => {
        if (raw && Array.isArray(raw.questions)) return raw;
        if (typeof raw === 'string') {
          try { const parsed = JSON.parse(raw); if (parsed && Array.isArray(parsed.questions)) return parsed; } catch (e) {}
        }
        if (raw && raw.ok && raw.data) {
          try { const data = typeof raw.data === 'string' ? JSON.parse(raw.data) : raw.data; if (data && Array.isArray(data.questions)) return data; } catch (e) {}
        }
        return null;
      };
      const timeoutFetch = async (url, options = {}, ms = 4000) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), ms);
        try { return await fetch(url, { ...options, signal: controller.signal }); }
        finally { clearTimeout(timer); }
      };

      // Compatibility for old Drive-only links. Keep the legacy path bounded so
      // one inaccessible link cannot leave the preview spinning for 30–40 seconds.
      const token = this._getDriveToken();
      if (token) {
        try {
          const authUrl = ['https://www.googleapis', '.com/drive/v3/files/', encodeURIComponent(cleanId), '?alt=media&supportsAllDrives=true'].join('');
          const res = await timeoutFetch(authUrl, { headers: { Authorization: 'Bearer ' + token } }, 4000);
          if (res.ok) {
            const pkg = parsePkg(await res.json());
            if (pkg) return saveCache(pkg);
          }
        } catch (e) {}
      }

      try {
        const directUrl = 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(cleanId) + '&confirm=t';
        const res = await timeoutFetch(directUrl, { cache: 'force-cache' }, 3500);
        if (res.ok) {
          const pkg = parsePkg(await res.text());
          if (pkg) return saveCache(pkg);
        }
      } catch (e) {}

      const gasUrl = global.QUIZ_CRAFT_CONFIG?.clusters?.acc6?.gas || 'https://script.google.com/macros/s/AKfycbxdrAzg3UBfot07RpFghNVxpfPmC7jAtw99txEclZTVAcNT3lPwjpkTdz-FzNLPdQVsjQ/exec';
      const endpoint = gasUrl + (gasUrl.includes('?') ? '&' : '?') + 'action=getDriveJson&fileId=' + encodeURIComponent(cleanId);
      try {
        const raw = await new Promise((resolve, reject) => {
          const cb = 'qcPublicDrive_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
          const script = document.createElement('script');
          let finished = false;
          const cleanup = () => { if (finished) return; finished = true; clearTimeout(timer); delete global[cb]; script.remove(); };
          const timer = setTimeout(() => { cleanup(); reject(new Error('Drive bridge timeout')); }, 4500);
          global[cb] = (value) => { cleanup(); resolve(value); };
          script.onerror = () => { cleanup(); reject(new Error('Drive bridge unavailable')); };
          script.src = endpoint + '&callback=' + cb;
          document.head.append(script);
        });
        const pkg = parsePkg(raw);
        if (pkg) return saveCache(pkg);
      } catch (e) {}

      throw new Error('Đây là liên kết Google Drive cũ và không tải được trong thời gian ngắn. Hãy yêu cầu tác giả tạo lại liên kết bằng chức năng Chia sẻ đề phiên bản mới; link mới dùng kho Quiz Craft nên mở được trong tab ẩn danh mà không cần đăng nhập Drive.');
    },

    async importSharedExamToProject(pkg) {
      if (!pkg || !Array.isArray(pkg.questions) || !pkg.questions.length) throw new Error('Dữ liệu đề chia sẻ không hợp lệ.');
      const newTitle = (pkg.title || 'Đề chia sẻ') + ' (Bản sao)';
      if (typeof projects !== 'undefined' && Array.isArray(projects)) {
        const newId = 'proj-' + Date.now().toString(36);
        const clonedQs = typeof normalize === 'function' ? pkg.questions.map((q) => normalize({ ...q, id: 'q-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) })) : JSON.parse(JSON.stringify(pkg.questions));
        projects.unshift({ id: newId, name: newTitle, meta: { title: newTitle, description: pkg.description || '' }, settings: { ...(pkg.settings || {}) }, questions: clonedQs, updatedAt: Date.now() });
        if (typeof switchProject === 'function') await switchProject(newId);
        else { if (typeof activeProjectId !== 'undefined') activeProjectId = newId; if (typeof questions !== 'undefined') questions.splice(0, questions.length, ...clonedQs); this._persist(); if (typeof renderProjects === 'function') renderProjects(); if (typeof renderBank === 'function') renderBank(); }
      }
    },

    openPublicShareSideDrawer() {
      const qList = this._getQuestions();
      if (!qList.length) return this._notify('Đề thi chưa có câu hỏi nào để chia sẻ!');
      const stg = this._getSettings();
      const authorSaved = stg.authorContact || {};
      if (typeof global.__qcOpenExportSideDrawer !== 'function') return;

      global.__qcOpenExportSideDrawer('publicDriveShare', '🌐 Chia sẻ đề công khai', 'Tệp đề được lưu trên Google Drive của bạn ở chế độ chỉ xem công khai; Supabase chỉ lưu thẻ danh mục và mã tệp.', (body) => {
        body.replaceChildren();
        const wrap = document.createElement('div'); wrap.style.cssText = 'display:grid;gap:10px';
        const categoryRow = document.createElement('div');
        categoryRow.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px';
        const subjectSel = document.createElement('select');
        subjectSel.style.cssText = 'height:38px;padding:0 10px;border-radius:9px;border:1px solid var(--line);background:var(--paper);color:var(--ink)';
        ['Toán học', 'Vật lý', 'Hóa học', 'Sinh học', 'Ngữ văn', 'Tiếng Anh', 'Lịch sử', 'Địa lí', 'GDKT & PL', 'Tin học', 'Công nghệ', 'Khác'].forEach((value) => {
          const option = document.createElement('option'); option.value = value; option.textContent = 'Môn: ' + value; subjectSel.append(option);
        });
        const gradeSel = document.createElement('select');
        gradeSel.style.cssText = subjectSel.style.cssText;
        ['Lớp 12', 'Lớp 11', 'Lớp 10', 'Lớp 9', 'Lớp 8', 'Lớp 7', 'Lớp 6', 'Khác'].forEach((value) => {
          const option = document.createElement('option'); option.value = value; option.textContent = 'Khối: ' + value; gradeSel.append(option);
        });
        categoryRow.append(subjectSel, gradeSel);

        const lbl = document.createElement('label'); lbl.className = 'export-check-row'; lbl.style.cssText = 'margin:0;padding:8px 11px;cursor:pointer;border-color:var(--primary)';
        const chk = document.createElement('input'); chk.type = 'checkbox'; chk.checked = !!authorSaved.enabled; chk.style.cssText = 'width:17px;height:17px;margin:0;flex:none;accent-color:var(--primary)';
        const lblSpan = document.createElement('span'); lblSpan.style.cssText = 'font-weight:800;font-size:12.5px'; lblSpan.textContent = 'Hiển thị thông tin liên hệ tác giả đề';
        lbl.append(chk, lblSpan);

        const aBox = document.createElement('div'); aBox.style.cssText = 'display:' + (authorSaved.enabled ? 'grid' : 'none') + ';gap:7px;padding:10px;border-radius:11px;background:var(--surface);border:1px solid var(--line)';
        const nameInp = document.createElement('input'); nameInp.type = 'text'; nameInp.value = authorSaved.name || ''; nameInp.placeholder = 'Tên tác giả (tối đa 25 ký tự)'; nameInp.style.cssText = 'height:36px;padding:0 10px;border-radius:8px;border:1px solid var(--line);background:var(--paper);color:var(--ink)';
        const phoneField = this._createPhoneField(authorSaved.contact || '');
        aBox.append(this._withCharCounter(nameInp, 25), phoneField.el);
        chk.onchange = () => { aBox.style.display = chk.checked ? 'grid' : 'none'; };

        const genBtn = document.createElement('button'); genBtn.type = 'button'; genBtn.id = 'qcPublicShareGenerateBtn'; genBtn.className = 'button button-primary'; genBtn.style.cssText = 'width:100%;min-height:42px;font-weight:850'; genBtn.textContent = '☁️ Xuất link chia sẻ công khai';
        const resBox = document.createElement('div'); resBox.style.cssText = 'display:none;gap:8px;padding:10px;border-radius:11px;background:rgba(16,185,129,.1);border:1px solid rgba(16,185,129,.35)';
        const urlOut = document.createElement('input'); urlOut.type = 'text'; urlOut.readOnly = true; urlOut.style.cssText = 'height:36px;padding:0 10px;border-radius:8px;border:1px solid #34d399;background:var(--paper);color:#7dd3fc;font-size:12px;font-weight:700';
        const copyBtn = document.createElement('button'); copyBtn.type = 'button'; copyBtn.className = 'button button-ghost'; copyBtn.style.cssText = 'width:100%;min-height:36px;border-color:#34d399;color:#6ee7b7;font-size:12px;font-weight:800'; copyBtn.textContent = '📋 Sao chép đường dẫn';
        copyBtn.onclick = () => { if (urlOut.value) this._copyText(urlOut.value); };
        resBox.append(urlOut, copyBtn);

        genBtn.onclick = async () => {
          const phoneCheck = chk.checked ? this._validatePhoneContact(phoneField.getRaw()) : { ok: true, value: '' };
          if (!phoneCheck.ok) {
            phoneField.input.focus();
            return this._notify(phoneCheck.error, 'error');
          }
          const info = { showContact: chk.checked, name: nameInp.value.trim(), contact: phoneCheck.value };
          stg.authorContact = { enabled: chk.checked, name: info.name, contact: info.contact };
          this._persist();
          genBtn.disabled = true; genBtn.textContent = '⏳ Đang tải đề lên Drive và tạo thẻ...';
          try {
            const { shareUrl } = await this.publishExamToGoogleDrive(info, { subject: subjectSel.value, grade: gradeSel.value });
            resBox.style.display = 'grid'; urlOut.value = shareUrl;
            this._notify('Đã tạo link chia sẻ công khai!');
          } catch (err) { this._notify(err.message || 'Không thể tạo liên kết chia sẻ.'); }
          finally { genBtn.disabled = false; genBtn.textContent = '☁️ Xuất link chia sẻ công khai'; }
        };

        wrap.append(categoryRow, lbl, aBox, genBtn, resBox);
        body.append(wrap);
      });
    },
    async openSharedPreviewModal(fileId) {
      if (!fileId) return;
      document.getElementById('qc-shared-preview-overlay')?.remove();
      const ov = document.createElement('div');
      ov.id = 'qc-shared-preview-overlay';
      ov.style.cssText = 'position:fixed;inset:0;z-index:999999;display:grid;place-items:center;padding:16px;background:rgba(3,7,18,.84);backdrop-filter:blur(7px);font:14px/1.5 Inter,system-ui,sans-serif';
      const box = document.createElement('section');
      box.style.cssText = 'width:min(100%,450px);max-height:88vh;display:flex;flex-direction:column;background:linear-gradient(155deg,rgba(21,26,39,.96),rgba(13,19,34,.98));color:#f8fafc;border:1px solid rgba(129,140,248,.38);border-radius:26px;overflow:hidden;padding:28px 26px;backdrop-filter:blur(16px);box-shadow:0 28px 80px rgba(0,0,0,.78),0 0 40px rgba(99,102,241,.16);animation:qcShareFadeSlide .25s ease both';
      const loader = this._createProgressWidget('Đang tải đề chia sẻ', false);
      box.append(loader.el);
      ov.append(box); document.body.append(ov);

      try {
        const pkg = await this.fetchPublicExamFromDrive(fileId, loader.setProgress);
        await loader.done('Hoàn tất! Đang mở xem trước...');
        box.style.cssText = 'width:min(100%,620px);max-height:88vh;display:flex;flex-direction:column;background:#151a27;color:#f8fafc;border:1px solid #38bdf8;border-radius:20px;overflow:hidden;padding:20px;box-shadow:0 24px 70px rgba(0,0,0,.78)';
        box.replaceChildren();
        const head = document.createElement('div'); head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:10px';
        const titleEl = document.createElement('h3'); titleEl.style.cssText = 'margin:0;font-size:17px;color:#7dd3fc'; titleEl.textContent = '📥 ' + (pkg.title || 'Đề chia sẻ') + ' (' + pkg.questions.length + ' câu)';
        const closeBtn = document.createElement('button'); closeBtn.type = 'button'; closeBtn.textContent = '×'; closeBtn.style.cssText = 'background:none;border:none;color:#94a3b8;font-size:24px;cursor:pointer';
        closeBtn.onclick = () => ov.remove();
        head.append(titleEl, closeBtn); box.append(head);

        const auObj = pkg.author || {};
        const auName = String(auObj.name || '').trim();
        const auContactRaw = String(auObj.contact || '').trim();
        const auContactPretty = this._formatPhoneDisplay(auContactRaw);
        if (auName || auContactRaw) {
          const au = document.createElement('div');
          au.style.cssText = 'margin:0 0 10px;padding:9px 13px;border-radius:12px;background:linear-gradient(135deg,rgba(15,23,42,.9),rgba(30,41,59,.75));border:1px solid rgba(56,189,248,.35);font-size:13px;color:#e2e8f0;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px';
          const leftInfo = document.createElement('div');
          leftInfo.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap';
          leftInfo.innerHTML = '<span style="color:#94a3b8">Tác giả:</span> <strong style="color:#f8fafc">' + this._esc(auName || 'Giáo viên Quiz Craft') + '</strong>' +
            (auContactRaw ? '<span style="color:#475569">•</span><span style="display:inline-flex;align-items:center;gap:5px;padding:2px 9px;border-radius:999px;background:rgba(16,185,129,.14);border:1px solid rgba(52,211,153,.35);color:#6ee7b7;font-weight:800;font-variant-numeric:tabular-nums">Zalo: ' + this._esc(auContactPretty) + '</span>' : '');
          au.append(leftInfo);
          if (auContactRaw) {
            const btnGroup = document.createElement('div');
            btnGroup.style.cssText = 'display:inline-flex;align-items:center;gap:6px';
            const cpZalo = document.createElement('button');
            cpZalo.type = 'button';
            cpZalo.textContent = 'Sao chép SĐT';
            cpZalo.style.cssText = 'padding:5px 11px;border-radius:8px;border:1px solid rgba(52,211,153,.45);background:rgba(16,185,129,.12);color:#6ee7b7;font-size:11.5px;font-weight:750;cursor:pointer;transition:all .18s';
            cpZalo.onclick = () => {
              this._copyText(auContactRaw);
              cpZalo.textContent = '✓ Đã chép';
              setTimeout(() => { cpZalo.textContent = 'Sao chép SĐT'; }, 1800);
            };
            btnGroup.append(cpZalo);
            au.append(btnGroup);
          }
          box.append(au);
        }

        const list = document.createElement('div'); list.style.cssText = 'overflow-y:auto;flex:1;display:grid;gap:6px;margin-bottom:12px';
        pkg.questions.slice(0, 15).forEach((q, i) => {
          const row = document.createElement('div'); row.style.cssText = 'padding:8px 10px;border:1px solid #334155;border-radius:9px;background:#0f172a;font-size:13px';
          row.innerHTML = '<b>Câu ' + (i + 1) + ':<\/b> ' + this._rich(q.prompt || q.question || '(Câu hỏi hình ảnh)');
          list.append(row);
        });
        box.append(list);

        const foot = document.createElement('div'); foot.style.cssText = 'display:flex;justify-content:flex-end';
        const impBtn = document.createElement('button'); impBtn.type = 'button'; impBtn.className = 'button button-primary'; impBtn.textContent = '⬇️ Tải bản sao về dự án'; impBtn.style.cssText = 'width:100%;min-height:42px;padding:0 18px;font-weight:850';

        impBtn.onclick = async () => {
          try {
            await this.importSharedExamToProject(pkg);
            ov.remove();
            const u = new URL(location.href); u.searchParams.delete('sharedDrive'); u.searchParams.delete('sharedId'); window.history.replaceState({}, '', u.toString());
            this._notify('Đã nhập bản sao đề thi vào dự án của bạn!');
          } catch (e) { this._notify(e.message || 'Lỗi nhập đề.'); }
        };
        foot.append(impBtn); box.append(foot);
      } catch (err) {
        loader.stop();
        // A failed open hides this card on this device only until local midnight.
        // The shared catalog row and the author's Drive file are never deleted here.
        const isCatalogShare = String(fileId).startsWith('QCQR_');
        if (isCatalogShare) {
          global.QCPublicShareService?.hideForToday?.(fileId);
          this._refreshActiveCatalog?.();
        }
        box.style.cssText = 'width:min(100%,440px);padding:26px 22px;background:#151a27;color:#f8fafc;border:1.5px solid #f43f5e;border-radius:20px;text-align:center;box-shadow:0 24px 70px rgba(0,0,0,.78),0 0 28px rgba(244,63,94,.22)';
        box.innerHTML = `
          <div style="width:52px;height:52px;margin:0 auto 12px;border-radius:16px;background:rgba(244,63,94,.14);border:1px solid rgba(244,63,94,.35);display:grid;place-items:center;font-size:26px">📭</div>
          <h3 style="margin:0 0 8px;font-size:18.5px;font-weight:850;color:#fda4af">Chưa tải được đề chia sẻ</h3>
          <p style="margin:0 0 18px;color:#cbd5e1;font-size:13.5px;line-height:1.55">
            Có thể kết nối đang chậm hoặc tệp Drive không còn được chia sẻ công khai.<br>
            <span style="color:#94a3b8;font-size:12.5px">Đề chỉ bị ẩn khỏi danh sách trên thiết bị này đến 0h đêm. Thẻ Supabase và tệp gốc trên Drive không bị xóa bởi một lần mở lỗi.</span>
          </p>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="qcRetrySharedExamBtn" class="button button-ghost" style="flex:1;min-height:42px;font-weight:800">↻ Thử lại</button><button type="button" id="qcDeadExamCloseBtn" class="button button-primary" style="flex:1;min-height:42px;font-weight:850">📚 Chọn đề khác</button></div>
        `;
        const closeDeadModal = () => {
          ov.remove();
          if (!document.getElementById('qc-sample-hub-overlay')) {
            this.openSampleLibraryModal();
          }
        };
        box.querySelector('#qcRetrySharedExamBtn')?.addEventListener('click', () => this.openSharedPreviewModal(fileId));
        box.querySelector('#qcDeadExamCloseBtn')?.addEventListener('click', closeDeadModal);
        ov.addEventListener('click', (e) => { if (e.target === ov) closeDeadModal(); });
      }
    },


    _extractDriveId(raw) {
      const s = String(raw || '').trim();
      if (!s) return '';
      try {
        if (s.includes('sharedDrive=')) return new URL(s).searchParams.get('sharedDrive') || s;
        if (s.includes('/d/')) return (s.match(/\/d\/([a-zA-Z0-9_-]+)/) || [])[1] || s;
        if (s.includes('id=')) return new URL(s).searchParams.get('id') || s;
      } catch (e) {}
      return s;
    },

    openSampleLibraryModal() {
      document.getElementById('qc-sample-hub-overlay')?.remove();
      const ov = document.createElement('div');
      ov.id = 'qc-sample-hub-overlay';
      ov.style.cssText = 'position:fixed;inset:0;z-index:999999;display:grid;place-items:center;padding:14px;background:rgba(3,7,18,.85);backdrop-filter:blur(7px);font:14px/1.5 Inter,system-ui,sans-serif';

      const card = document.createElement('section');
      card.style.cssText = 'width:min(100%,860px);max-height:90vh;display:flex;flex-direction:column;background:#151a27;color:#f8fafc;border:1px solid #38bdf8;border-radius:20px;overflow:hidden;box-shadow:0 24px 70px rgba(0,0,0,.75)';

      // Header + Nút Chia sẻ đề ngay bên trong
      const head = document.createElement('div');
      head.style.cssText = 'padding:15px 20px;background:#0f172a;border-bottom:1px solid #1e293b;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap';
      const titleBox = document.createElement('div');
      titleBox.innerHTML = '<h3 style="margin:0;font-size:17px;color:#7dd3fc">📚 Kho Đề Mẫu &amp; Chia Sẻ Cộng Đồng<\/h3><span style="font-size:12px;color:#94a3b8">Chọn khối lớp hoặc dán link Google Drive để xem trước &amp; tải bản sao về dự án<\/span>';
      const headRight = document.createElement('div');
      headRight.style.cssText = 'display:flex;align-items:center;gap:8px';
      const shareBtn = document.createElement('button');
      shareBtn.type = 'button'; shareBtn.className = 'button button-primary';
      shareBtn.style.cssText = 'min-height:38px;padding:0 14px;font-size:12.5px;font-weight:850';
      shareBtn.textContent = '☁️ Chia sẻ đề của tôi';
      shareBtn.onclick = () => this.openInlineShareBox(bodyArea);
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button'; closeBtn.textContent = '×';
      closeBtn.style.cssText = 'background:none;border:none;color:#94a3b8;font-size:26px;cursor:pointer;line-height:1;padding:0 4px';
      closeBtn.onclick = () => ov.remove();
      headRight.append(shareBtn, closeBtn);
      head.append(titleBox, headRight);

      // CSS thanh gạt ngang to, bo tròn đẹp & dễ kéo bằng chuột lẫn cảm ứng
      if (!document.getElementById('qc-gradebar-scroll-css')) {
        const st = document.createElement('style');
        st.id = 'qc-gradebar-scroll-css';
        st.textContent = '#qc-grade-scroll-bar::-webkit-scrollbar{height:10px}#qc-grade-scroll-bar::-webkit-scrollbar-track{background:#0f172a;border-radius:99px}#qc-grade-scroll-bar::-webkit-scrollbar-thumb{background:linear-gradient(90deg,#38bdf8,#34d399);border-radius:99px;border:2px solid #0f172a}#qc-grade-scroll-bar::-webkit-scrollbar-thumb:hover{background:#7dd3fc}';
        document.head.append(st);
      }
      const gradeBar = document.createElement('div');
      gradeBar.id = 'qc-grade-scroll-bar';
      gradeBar.style.cssText = 'display:flex;align-items:center;gap:8px;padding:11px 18px 13px;background:#1e293b;border-bottom:1px solid #334155;overflow-x:auto;scrollbar-width:auto;scrollbar-color:#38bdf8 #0f172a';
      const subjects = ['Tất cả môn', 'Toán học', 'Vật lý', 'Hóa học', 'Sinh học', 'Ngữ văn', 'Tiếng Anh', 'Lịch sử', 'Địa lí', 'GDKT & PL', 'Tin học', 'Công nghệ', 'GDQP & AN', 'Âm nhạc', 'Mỹ thuật', 'Thể dục', 'Khác'];
      const grades = ['Lớp 1', 'Lớp 2', 'Lớp 3', 'Lớp 4', 'Lớp 5', 'Lớp 6', 'Lớp 7', 'Lớp 8', 'Lớp 9', 'Lớp 10', 'Lớp 11', 'Lớp 12', 'Khác'];
      let activeSubject = 'Tất cả môn';
      let activeGrade = '';
      let searchKeyword = '';

      const subjSel = document.createElement('select');
      subjSel.style.cssText = 'flex:none;width:auto!important;min-width:128px;max-width:155px;height:30px;margin:0;padding:0 24px 0 10px;border-radius:999px;border:1px solid #38bdf8;background:#0f172a;color:#7dd3fc;font-size:12px;font-weight:800;cursor:pointer';
      subjects.forEach((s) => { const o = document.createElement('option'); o.value = s; o.textContent = (s === 'Tất cả môn' ? '📚 Tất cả môn' : s); subjSel.append(o); });
      subjSel.onchange = () => { activeSubject = subjSel.value; renderCatalog(); };

      const searchToggleBtn = document.createElement('button');
      searchToggleBtn.type = 'button';
      searchToggleBtn.title = 'Tìm kiếm tên đề, tác giả hoặc dán link Drive';
      searchToggleBtn.textContent = '🔍';
      searchToggleBtn.style.cssText = 'flex:none;width:30px;height:30px;border-radius:999px;border:1px solid #38bdf8;background:#0f172a;color:#7dd3fc;font-size:13px;cursor:pointer;display:grid;place-items:center';
      gradeBar.append(searchToggleBtn, subjSel);

      // Thanh tìm kiếm ẩn (chỉ hiện khi bấm nút 🔍)
      const searchRow = document.createElement('div');
      searchRow.style.cssText = 'display:none;padding:9px 18px;background:#0f172a;border-bottom:1px solid #1e293b;gap:8px;align-items:center';
      const searchInp = document.createElement('input');
      searchInp.type = 'search';
      searchInp.placeholder = '🔍 Tìm theo tên đề, tên tác giả, môn, lớp (hoặc dán link Drive)...';
      searchInp.style.cssText = 'flex:1;height:36px;margin:0;padding:0 12px;border-radius:10px;border:1px solid #38bdf8;background:#0b0d14;color:#fff;font-size:13px';
      searchRow.append(searchInp);

      searchToggleBtn.onclick = () => {
        const isHidden = searchRow.style.display === 'none';
        searchRow.style.display = isHidden ? 'flex' : 'none';
        searchToggleBtn.style.background = isHidden ? '#38bdf8' : '#0f172a';
        searchToggleBtn.style.color = isHidden ? '#07111c' : '#7dd3fc';
        if (isHidden) searchInp.focus();
        else { searchKeyword = ''; searchInp.value = ''; renderCatalog(); }
      };

      searchInp.oninput = () => {
        const val = searchInp.value.trim();
        if (val.includes('sharedId=')) {
          try {
            const sid = new URL(val, location.href).searchParams.get('sharedId');
            if (sid) { searchInp.value = ''; return this.openSharedPreviewModal('QCQR_' + sid); }
          } catch (e) {}
        }
        if (val.includes('sharedDrive=') || val.includes('drive.google' + '.com')) {
          const fid = this._extractDriveId(val);
          if (fid) { searchInp.value = ''; return this.openSharedPreviewModal(fid); }
        }
        searchKeyword = val.toLowerCase();
        renderCatalog();
      };

      const bodyArea = document.createElement('div');
      bodyArea.style.cssText = 'padding:14px 18px;overflow-y:auto;flex:1';

      const renderCatalog = () => {
        bodyArea.replaceChildren();
        const hiddenSet = this._getHiddenSharedIds();
        let savedList = [];
        try { savedList = JSON.parse(localStorage.getItem('qc_shared_catalog_cache') || '[]'); } catch (_) {}
        if (!Array.isArray(savedList)) savedList = [];
        savedList = savedList.filter((item) => !hiddenSet.has(String(item.fileId || '')));
        const filtered = savedList.filter((item) => {
          const okSubj = activeSubject === 'Tất cả môn' || (item.subject || 'Khác') === activeSubject;
          const okGrade = !activeGrade || (item.grade || 'Khác') === activeGrade;
          const okKw = !searchKeyword || [item.title, item.author, item.subject, item.grade].some((f) => String(f || '').toLowerCase().includes(searchKeyword));
          return okSubj && okGrade && okKw;
        });

        if (!filtered.length) {
          const labelScope = [activeSubject !== 'Tất cả môn' ? activeSubject : '', activeGrade].filter(Boolean).join(' · ') || 'Kho đề mẫu';
          const empty = document.createElement('div');
          empty.style.cssText = 'padding:32px 16px;text-align:center;border:1px dashed #334155;border-radius:14px;color:#94a3b8';
          empty.innerHTML = '<div style="font-size:32px;margin-bottom:8px">📂<\/div><strong style="display:block;color:#e2e8f0;margin-bottom:4px">Chưa có đề mẫu nào ở mục "' + this._esc(labelScope) + '"<\/strong><span style="font-size:12.5px">Bạn có thể dán link Google Drive ở ô phía trên hoặc bấm <b>"☁️ Chia sẻ đề của tôi"<\/b> để đóng góp đề lên kho.<\/span>';
          bodyArea.append(empty);
          return;
        }

        const grid = document.createElement('div');
        grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px';
        filtered.forEach((item) => {
          const itemCard = document.createElement('div');
          itemCard.style.cssText = 'padding:12px;border:1px solid #334155;border-radius:12px;background:#0f172a;display:grid;gap:6px';
          const tagText = [item.subject, item.grade].filter(Boolean).join(' · ') || 'Khác';
          itemCard.innerHTML = '<div style="display:flex;justify-content:space-between;gap:6px"><span style="padding:2px 8px;border-radius:99px;background:rgba(56,189,248,.15);color:#7dd3fc;font-size:11px;font-weight:800">' + this._esc(tagText) + '<\/span><span style="font-size:11px;color:#94a3b8">' + (item.count || 0) + ' câu<\/span><\/div><strong style="font-size:13.5px;color:#f8fafc">' + this._esc(item.title) + '<\/strong><small style="font-size:11.5px;color:#94a3b8">👤 ' + this._esc(item.author || 'Giáo viên Quiz Craft') + '<\/small>';
          const actRow = document.createElement('div');
          actRow.style.cssText = 'display:flex;gap:6px;margin-top:4px';

          const viewBtn = document.createElement('button');
          viewBtn.type = 'button'; viewBtn.className = 'button button-ghost';
          viewBtn.style.cssText = 'flex:1;min-height:34px;padding:0 8px;font-size:12px;border-color:#38bdf8;color:#7dd3fc';
          viewBtn.textContent = '👁️ Xem & Tải';
          viewBtn.onclick = () => this.openSharedPreviewModal(item.fileId);
          actRow.append(viewBtn);

          if (item.isOwner) {
            const delBtn = document.createElement('button');
            delBtn.type = 'button'; delBtn.className = 'button button-ghost';
            delBtn.title = 'Xóa đề chia sẻ này';
            delBtn.style.cssText = 'min-height:34px;padding:0 10px;font-size:12px;border-color:#ef4444;color:#fca5a5';
            delBtn.textContent = '🗑️';
            delBtn.onclick = async () => {
              if (!await window.confirm('Bạn có chắc muốn xóa đề "' + item.title + '" khỏi kho chia sẻ và Google Drive không?')) return;
              try {
                await global.QCPublicShareService.deleteShare(item.fileId, item.driveFileId);
                const cur = JSON.parse(localStorage.getItem('qc_shared_catalog_cache') || '[]').filter((x) => x.fileId !== item.fileId);
                localStorage.setItem('qc_shared_catalog_cache', JSON.stringify(cur));
                this._notify('Đã gỡ thẻ chia sẻ khỏi kho.' + (item.driveFileId ? ' ' + (this._getDriveToken() ? 'Đã gửi yêu cầu xóa tệp Drive.' : 'Tệp Drive vẫn còn trong tài khoản tác giả vì thiết bị chưa có phiên Drive.') : ''));
                renderCatalog();
              } catch (error) {
                this._notify(error.message || 'Không gỡ được thẻ chia sẻ.');
              }
            };
            actRow.append(delBtn);
          }

          itemCard.append(actRow);
          grid.append(itemCard);
        });
        bodyArea.append(grid);
      };

      const gradeBtns = [];
      grades.forEach((g) => {
        const pill = document.createElement('button');
        pill.type = 'button'; pill.textContent = g;
        const updateStyle = () => {
          const isAct = activeGrade === g;
          pill.style.cssText = 'flex:none;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:800;cursor:pointer;border:1px solid ' + (isAct ? '#38bdf8' : '#334155') + ';background:' + (isAct ? '#38bdf8' : '#0f172a') + ';color:' + (isAct ? '#07111c' : '#cbd5e1');
        };
        updateStyle();
        pill.onclick = () => {
          activeGrade = (activeGrade === g) ? '' : g; // Bấm lại lần nữa để bỏ lọc lớp
          gradeBtns.forEach((fn) => fn());
          renderCatalog();
        };
        gradeBtns.push(updateStyle);
        gradeBar.append(pill);
      });

      this._refreshActiveCatalog = () => {
        if (document.getElementById('qc-sample-hub-overlay')) renderCatalog();
      };
      card.append(head, gradeBar, searchRow, bodyArea);
      ov.append(card);
      document.body.append(ov);
      renderCatalog();

      global.QCPublicShareService?.listCatalog?.(100).then((rows) => {
        if (!Array.isArray(rows)) return;
        const myKey = this._getOwnerDeviceKey();
        const mapped = rows.map((row) => ({
          fileId: row.file_id,
          driveFileId: row.drive_file_id || '',
          title: row.title,
          subject: row.subject || 'Khác',
          grade: row.grade || 'Khác',
          count: row.count || 0,
          author: row.author || 'Giáo viên Quiz Craft',
          isOwner: !!myKey && row.owner_key === myKey
        }));
        localStorage.setItem('qc_shared_catalog_cache', JSON.stringify(mapped));
        renderCatalog();
        // Chỉ tải thẻ danh mục; nội dung JSON chỉ tải khi người dùng mở đề.
      }).catch((error) => {
        console.warn('Quiz Craft: không làm mới được kho chia sẻ:', error);
      });
    },

    openInlineShareBox(container) {
      const qList = this._getQuestions();
      if (!qList.length) return this._notify('Đề thi hiện tại của bạn chưa có câu hỏi nào để chia sẻ!');
      const stg = this._getSettings();
      const authorSaved = stg.authorContact || {};
      container.replaceChildren();

      const mt = this._getMeta();
      const defaultTitle = String(mt.title || document.getElementById('quizTitle')?.textContent || 'Đề thi Quiz Craft').trim();

      const wrap = document.createElement('div');
      wrap.style.cssText = 'max-width:480px;margin:0 auto;padding:16px;border:1px solid #38bdf8;border-radius:14px;background:#0f172a;display:grid;gap:10px';
      wrap.innerHTML = '<h4 style="margin:0;color:#7dd3fc;font-size:15px">☁️ Chia sẻ đề qua Quiz Craft<\/h4><p style="margin:0;color:#94a3b8;font-size:12px;line-height:1.5">Tệp câu hỏi nằm trên Google Drive của bạn; Supabase chỉ lưu thẻ danh mục và mã tham chiếu.</p>';

      const titleInp = document.createElement('input');
      titleInp.type = 'text'; titleInp.value = defaultTitle; titleInp.placeholder = 'Đặt tên đề chia sẻ (tối đa 50 ký tự)...';
      titleInp.style.cssText = 'height:38px;margin:0;padding:0 11px;border-radius:9px;border:1px solid #38bdf8;background:#0b0d14;color:#fff;font-size:13px;font-weight:750';
      const titleWrap = this._withCharCounter(titleInp, 50);

      const taxRow = document.createElement('div');
      taxRow.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px';
      const subjShareSel = document.createElement('select');
      subjShareSel.style.cssText = 'height:38px;padding:0 10px;border-radius:9px;border:1px solid #475569;background:#0b0d14;color:#fff';
      ['Toán học', 'Vật lý', 'Hóa học', 'Sinh học', 'Ngữ văn', 'Tiếng Anh', 'Lịch sử', 'Địa lí', 'GDKT & PL', 'Tin học', 'Công nghệ', 'GDQP & AN', 'Âm nhạc', 'Mỹ thuật', 'Thể dục', 'Khác'].forEach((s) => {
        const o = document.createElement('option'); o.value = s; o.textContent = 'Môn: ' + s; subjShareSel.append(o);
      });
      const gradeSel = document.createElement('select');
      gradeSel.style.cssText = 'height:38px;padding:0 10px;border-radius:9px;border:1px solid #475569;background:#0b0d14;color:#fff';
      ['Lớp 12', 'Lớp 11', 'Lớp 10', 'Lớp 9', 'Lớp 8', 'Lớp 7', 'Lớp 6', 'Lớp 5', 'Lớp 4', 'Lớp 3', 'Lớp 2', 'Lớp 1', 'Khác'].forEach((g) => {
        const o = document.createElement('option'); o.value = g; o.textContent = 'Khối: ' + g; gradeSel.append(o);
      });
      taxRow.append(subjShareSel, gradeSel);

      const lbl = document.createElement('label');
      lbl.style.cssText = 'display:flex;align-items:center;gap:8px;font-size:12.5px;cursor:pointer';
      const chk = document.createElement('input'); chk.type = 'checkbox'; chk.checked = !!authorSaved.enabled; chk.style.cssText = 'width:16px;height:16px;margin:0;accent-color:#38bdf8';
      lbl.append(chk, 'Hiển thị thông tin liên hệ tác giả đề');

      const nameInp = document.createElement('input'); nameInp.type = 'text'; nameInp.value = authorSaved.name || ''; nameInp.placeholder = 'Tên tác giả (tối đa 25 ký tự)'; nameInp.style.cssText = 'height:36px;padding:0 10px;border-radius:8px;border:1px solid #475569;background:#0b0d14;color:#fff';
      const phoneField = this._createPhoneField(authorSaved.contact || '', {
        selectCss: 'height:36px;padding:0 8px;border-radius:8px;border:1px solid #475569;background:#0b0d14;color:#fff;font-weight:750;font-size:12px;cursor:pointer',
        inputCss: 'height:36px;padding:0 10px;border-radius:8px;border:1px solid #475569;background:#0b0d14;color:#fff;font-variant-numeric:tabular-nums'
      });
      const aBox = document.createElement('div'); aBox.style.cssText = 'display:' + (authorSaved.enabled ? 'grid' : 'none') + ';gap:7px';
      aBox.append(this._withCharCounter(nameInp, 25), phoneField.el);
      chk.onchange = () => { aBox.style.display = chk.checked ? 'grid' : 'none'; };

      const genBtn = document.createElement('button'); genBtn.type = 'button'; genBtn.id = 'qcInlinePublicShareGenerateBtn'; genBtn.className = 'button button-primary'; genBtn.textContent = '🚀 Tạo link chia sẻ công khai';
      const outRow = document.createElement('div'); outRow.style.cssText = 'display:none;gap:6px;align-items:center';
      const outInp = document.createElement('input'); outInp.type = 'text'; outInp.readOnly = true; outInp.style.cssText = 'flex:1;min-width:0;height:38px;margin:0;padding:0 10px;border-radius:8px;border:1px solid #34d399;background:#0b0d14;color:#6ee7b7;font-size:12px;font-weight:700';
      const copyBtn = document.createElement('button'); copyBtn.type = 'button'; copyBtn.className = 'button button-ghost'; copyBtn.textContent = '📋 Sao chép'; copyBtn.style.cssText = 'flex:none;height:38px;padding:0 12px;border-color:#34d399;color:#6ee7b7;font-size:12px;font-weight:800;transition:all .2s';
      const markCopied = () => {
        copyBtn.textContent = '✅ Đã sao chép!';
        copyBtn.style.background = '#10b981';
        copyBtn.style.color = '#052e16';
        setTimeout(() => { copyBtn.textContent = '📋 Sao chép'; copyBtn.style.background = 'transparent'; copyBtn.style.color = '#6ee7b7'; }, 2200);
      };
      copyBtn.onclick = () => { if (!outInp.value) return; this._copyText(outInp.value, outInp); markCopied(); };
      outRow.append(outInp, copyBtn);

      genBtn.onclick = async () => {
        const phoneCheck = chk.checked ? this._validatePhoneContact(phoneField.getRaw()) : { ok: true, value: '' };
        if (!phoneCheck.ok) {
          phoneField.input.focus();
          return this._notify(phoneCheck.error, 'error');
        }
        const customTitle = titleInp.value.trim() || defaultTitle;
        const info = { customTitle, showContact: chk.checked, name: nameInp.value.trim(), contact: phoneCheck.value };
        stg.authorContact = { enabled: chk.checked, name: info.name, contact: info.contact };
        this._persist();
        genBtn.disabled = true;
        genBtn.style.display = 'none';
        const upLoader = this._createProgressWidget('Đang đóng gói & tải đề lên Drive...', true);
        genBtn.insertAdjacentElement('afterend', upLoader.el);
        setTimeout(() => upLoader.setProgress(32, 'Đang tải tệp lên Google Drive...'), 350);
        setTimeout(() => upLoader.setProgress(68, 'Đang đồng bộ thẻ lên kho cộng đồng...'), 1100);
        try {
          const { shareUrl, isUpdated } = await this.publishExamToGoogleDrive(info, { subject: subjShareSel.value, grade: gradeSel.value });
          await upLoader.done('Đã xuất bản thành công!');
          outRow.style.display = 'flex'; outInp.value = shareUrl;
          this._copyText(shareUrl, outInp);
          markCopied();
          this._notify(isUpdated ? 'Đã cập nhật đề trên Drive; link chia sẻ được giữ nguyên!' : 'Đã tạo link chia sẻ công khai mới!');
        } catch (e) {
          upLoader.stop();
          this._notify(e.message || 'Không thể tạo liên kết chia sẻ.', 'error');
        } finally {
          upLoader.el.remove();
          genBtn.style.display = '';
          genBtn.disabled = false;
          genBtn.textContent = '🚀 Tạo link chia sẻ công khai';
        }
      };

      wrap.append(titleWrap, taxRow, lbl, aBox, genBtn, outRow);
      container.append(wrap);
    },

    bindTeacherButtons() {
      const bind = (id, fn) => { const el = document.getElementById(id); if (el && !el.dataset.bound) { el.dataset.bound = '1'; el.addEventListener('click', fn); } };
      bind('qcOpenVariantConfigBtn', () => this.openConfigSideDrawer());
      bind('qcOpenTeacherDrawBtn', () => this.openTeacherDrawSideDrawer());
      bind('qcOpenPublicShareBtn', async () => {
        if (!this._getQuestions().length) return this._notify('Đề thi chưa có câu hỏi nào để chia sẻ!');
        try {
          // Ask for Drive connection as soon as the teacher chooses Share,
          // then open the share panel only after the connection succeeds.
          await this._ensurePublicDriveToken();
          this.openPublicShareSideDrawer();
        } catch (error) {
          const message = String(error?.message || '');
          if (!/đã hủy|đã đóng|hủy đăng nhập/i.test(message)) this._notify(message || 'Không thể kết nối Google Drive.');
        }
      });
      bind('qcOpenSampleHubBtn', () => this.openSampleLibraryModal());
      const shareParams = new URLSearchParams(location.search);
      const sharedId = shareParams.get('sharedId');
      const legacyDriveId = shareParams.get('sharedDrive');
      if ((sharedId || legacyDriveId) && !this._sharedOpened) {
        this._sharedOpened = true;
        const lookupId = sharedId ? 'QCQR_' + sharedId : legacyDriveId;
        setTimeout(() => this.openSharedPreviewModal(lookupId), 180);
      }
      // Không quét Drive nền trên mỗi lượt mở trang: nội dung tải theo nhu cầu,
      // tránh chậm và tránh xóa nhầm mục khi CORS/mạng lỗi tạm thời.
    },


  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => QCExamVariants.bindTeacherButtons());
  else QCExamVariants.bindTeacherButtons();
  global.QCExamVariants = QCExamVariants;
})(window);
