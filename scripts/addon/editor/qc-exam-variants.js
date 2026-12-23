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

    _notify(msg) {
      if (typeof toast === 'function') toast(msg);
      else if (typeof global.toast === 'function') global.toast(msg);
      else alert(msg);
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
      let k = localStorage.getItem('qc_device_owner_key');
      if (!k) {
        k = 'own-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
        localStorage.setItem('qc_device_owner_key', k);
      }
      return k;
    },

    async _syncRemoteCatalog(method = 'GET', payload = null, query = '') {
      const sbUrl = 'https://' + 'hxcyjzjzkjxkaodrxlvm' + '.supabase' + '.co';
      const sbKey = 'sb_publishable_Q6T4cyYP1S00zNjbU-5nEQ_kEePXGyC';
      const endpoint = sbUrl + '/rest/v1/qc_shared_catalog' + query;
      const headers = { 'apikey': sbKey, 'Authorization': 'Bearer ' + sbKey, 'Content-Type': 'application/json' };
      if (method === 'POST' || method === 'PATCH') headers['Prefer'] = 'return=representation';
      const res = await fetch(endpoint, { method, headers, body: payload ? JSON.stringify(payload) : undefined });
      if (!res.ok) {
        console.warn('QC Catalog sync error:', res.status, await res.text());
        return null;
      }
      return method === 'DELETE' ? true : await res.json();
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

    async _storePublicSharePackage(pkg, projectKey) {
      const sb = global.__QC_SB2 || {};
      if (!sb.url || !sb.key) throw new Error('Quiz Craft chưa kết nối được kho chia sẻ công khai.');
      const session = (typeof currentTeacherSession === 'function' ? currentTeacherSession() : null) || global.quizCraftSession || {};
      const teacherId = String(session.teacherId || global.TEACHER_CODE || 'PUBLIC');
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
      for (let attempt = 0; attempt < 6; attempt++) {
        let shortId = '';
        for (let i = 0; i < 5; i++) shortId += chars[Math.floor(Math.random() * chars.length)];
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 12000);
        let response;
        try {
          response = await fetch(sb.url + '/rest/v1/rpc/qc_upsert_stored_exam', {
            method: 'POST',
            headers: { apikey: sb.key, Authorization: 'Bearer ' + sb.key, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              p_short_id: shortId,
              p_exam_id: 'PUBLIC-' + String(projectKey || 'project').slice(0, 48) + '-' + shortId,
              p_teacher_id: teacherId,
              p_project_key: 'PUBLIC-SHARE:' + String(projectKey || 'project').slice(0, 80),
              p_payload: pkg
            }),
            signal: controller.signal
          });
        } catch (error) {
          if (error?.name === 'AbortError') throw new Error('Lưu bản chia sẻ lên máy chủ quá thời gian. Hãy thử lại khi mạng ổn định.');
          throw error;
        } finally { clearTimeout(timer); }
        if (!response.ok) {
          const detail = (await response.text()).slice(0, 240);
          throw new Error('Không lưu được bản chia sẻ công khai (' + response.status + '). ' + detail);
        }
        const result = await response.json();
        if (result?.ok && result.short_id) return String(result.short_id);
        if (!result?.conflict) throw new Error(result?.error || 'Máy chủ không xác nhận bản chia sẻ.');
      }
      throw new Error('Không tạo được mã chia sẻ sau nhiều lần thử.');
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

    async publishExamToGoogleDrive(authorInfo = {}) {
      const qList = this._getQuestions();
      if (!qList.length) throw new Error('Đề thi chưa có câu hỏi nào để chia sẻ!');
      const projKey = String((typeof activeProjectId !== 'undefined' ? activeProjectId : global.activeProjectId) || 'default-proj');
      const pkg = this.buildPublicSharePackage(authorInfo);
      pkg.projectKey = projKey;
      const safeKey = projKey.replace(/[^a-zA-Z0-9_-]/g, '_');
      const fileName = 'QC_PrivateBackup_' + safeKey + '.json';

      // Keep the private-backup map separate from the old public Drive map.
      // This avoids PATCH-updating legacy files that may still have an 'anyone' permission.
      let backupMap = {};
      try { backupMap = JSON.parse(localStorage.getItem('qc_private_share_backup_map_v1') || '{}') || {}; } catch (e) {}
      const oldDriveFileId = String(backupMap[projKey] || '');

      // Require an explicit Google Drive connection when the user clicks Share.
      const token = await this._ensurePublicDriveToken();
      if (!token) throw new Error('Google Drive chưa cấp quyền đăng nhập. Hãy thử lại và chọn tài khoản Google.');

      // Start the private Drive backup and the public Quiz Craft copy together.
      // The student-facing link reads from Supabase; it never needs the teacher's Drive session.
      const driveSaveTask = (async () => {
        const sendMultipart = async (targetId) => {
          const meta = { name: fileName, mimeType: 'application/json' };
          const boundary = 'qc_share_boundary_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
          const bodyStr = '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) + '\r\n--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(pkg) + '\r\n--' + boundary + '--';
          const base = targetId
            ? ['https://www.googleapis', '.com/upload/drive/v3/files/', encodeURIComponent(targetId)].join('')
            : ['https://www.googleapis', '.com/upload/drive/v3/files'].join('');
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 18000);
          try {
            return await fetch(base + '?uploadType=multipart&supportsAllDrives=true&fields=id,modifiedTime,webViewLink', {
              method: targetId ? 'PATCH' : 'POST',
              headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'multipart/related; boundary=' + boundary },
              body: bodyStr,
              signal: controller.signal
            });
          } catch (error) {
            if (error?.name === 'AbortError') throw new Error('Lưu bản sao vào Google Drive quá thời gian. Hãy thử lại khi mạng ổn định.');
            throw error;
          } finally { clearTimeout(timer); }
        };

        let fileId = oldDriveFileId;
        let isUpdated = false;
        let upRes = fileId ? await sendMultipart(fileId) : null;
        if (upRes && upRes.ok) {
          isUpdated = true;
        } else {
          // If an older backup was removed or access revoked, create a fresh private copy.
          fileId = '';
          upRes = await sendMultipart('');
          if (!upRes.ok) {
            let reason = '';
            try { reason = (await upRes.json())?.error?.message || ''; } catch (e) {}
            throw new Error('Không thể lưu bản sao vào Google Drive (' + upRes.status + ').' + (reason ? ' ' + reason : ''));
          }
        }
        const saved = await upRes.json();
        fileId = String(saved.id || fileId || '');
        if (!fileId) throw new Error('Google Drive không trả về File ID sau khi lưu bản sao.');
        return { fileId, isUpdated };
      })();

      const publicSaveTask = this._storePublicSharePackage(pkg, projKey);
      const [driveResult, shortId] = await Promise.all([driveSaveTask, publicSaveTask]);
      const catalogKey = 'QCQR_' + shortId;
      let catalogMap = {};
      try { catalogMap = JSON.parse(localStorage.getItem('qc_public_share_catalog_map_v1') || '{}') || {}; } catch (e) {}
      let legacyPublicMap = {};
      try { legacyPublicMap = JSON.parse(localStorage.getItem('qc_public_share_map_v1') || '{}') || {}; } catch (e) {}
      const previousCatalogKey = String(catalogMap[projKey] || legacyPublicMap[projKey] || '');
      catalogMap[projKey] = catalogKey;
      backupMap[projKey] = driveResult.fileId;
      try {
        localStorage.setItem('qc_private_share_backup_map_v1', JSON.stringify(backupMap));
        localStorage.setItem('qc_public_share_catalog_map_v1', JSON.stringify(catalogMap));
      } catch (e) {}
      // Always generate a deployable public URL. When the teacher is testing via
      // Live Server (127.0.0.1), never leak localhost links to students/other devices.
      const publicBase = global.QUIZ_CRAFT_CONFIG?.publicBaseUrl || 'https://hovsu2009.github.io/quiz-craft/';
      const shareUrl = new URL('index.html', publicBase);
      shareUrl.searchParams.set('sharedId', shortId);
      return { fileId: driveResult.fileId, catalogKey, previousCatalogKey, shortId, isUpdated: driveResult.isUpdated, shareUrl: shareUrl.toString(), pkg };
    },

    _examPkgCache: new Map(),

    async fetchPublicExamFromDrive(fileId) {
      const cleanId = String(fileId || '').trim();
      if (!cleanId) throw new Error('Mã tệp chia sẻ không hợp lệ.');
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

      // New share IDs are served from Quiz Craft's public storage. One RPC only;
      // no Google Drive CORS, Apps Script redirect or third-party proxy chain.
      if (cleanId.startsWith('QCQR_')) {
        const pkg = await this._fetchPublicSharePackage(cleanId.slice(5));
        this._examPkgCache.set(cleanId, pkg);
        try { sessionStorage.setItem('qc_pub_pkg_' + cleanId, JSON.stringify(pkg)); } catch (e) {}
        return pkg;
      }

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

      global.__qcOpenExportSideDrawer('publicDriveShare', '🌐 Chia sẻ đề công khai', 'Lưu bản sao riêng vào Google Drive; liên kết công khai được phục vụ từ kho Quiz Craft để người xem không cần đăng nhập Drive.', (body) => {
        body.replaceChildren();
        const wrap = document.createElement('div'); wrap.style.cssText = 'display:grid;gap:10px';
        const lbl = document.createElement('label'); lbl.className = 'export-check-row'; lbl.style.cssText = 'margin:0;padding:8px 11px;cursor:pointer;border-color:var(--primary)';
        const chk = document.createElement('input'); chk.type = 'checkbox'; chk.checked = !!authorSaved.enabled; chk.style.cssText = 'width:17px;height:17px;margin:0;flex:none;accent-color:var(--primary)';
        const lblSpan = document.createElement('span'); lblSpan.style.cssText = 'font-weight:800;font-size:12.5px'; lblSpan.textContent = 'Hiển thị thông tin liên hệ tác giả đề';
        lbl.append(chk, lblSpan);

        const aBox = document.createElement('div'); aBox.style.cssText = 'display:' + (authorSaved.enabled ? 'grid' : 'none') + ';gap:7px;padding:10px;border-radius:11px;background:var(--surface);border:1px solid var(--line)';
        const nameInp = document.createElement('input'); nameInp.type = 'text'; nameInp.value = authorSaved.name || ''; nameInp.placeholder = 'Tên tác giả (tối đa 25 ký tự)'; nameInp.style.cssText = 'height:36px;padding:0 10px;border-radius:8px;border:1px solid var(--line);background:var(--paper);color:var(--ink)';
        const contactInp = document.createElement('input'); contactInp.type = 'text'; contactInp.value = authorSaved.contact || ''; contactInp.placeholder = 'Zalo / SĐT (tối đa 25 ký tự)'; contactInp.style.cssText = 'height:36px;padding:0 10px;border-radius:8px;border:1px solid var(--line);background:var(--paper);color:var(--ink)';
        aBox.append(this._withCharCounter(nameInp, 25), this._withCharCounter(contactInp, 25));
        chk.onchange = () => { aBox.style.display = chk.checked ? 'grid' : 'none'; };

        const genBtn = document.createElement('button'); genBtn.type = 'button'; genBtn.id = 'qcPublicShareGenerateBtn'; genBtn.className = 'button button-primary'; genBtn.style.cssText = 'width:100%;min-height:42px;font-weight:850'; genBtn.textContent = '☁️ Xuất link chia sẻ công khai';
        const resBox = document.createElement('div'); resBox.style.cssText = 'display:none;gap:8px;padding:10px;border-radius:11px;background:rgba(16,185,129,.1);border:1px solid rgba(16,185,129,.35)';
        const urlOut = document.createElement('input'); urlOut.type = 'text'; urlOut.readOnly = true; urlOut.style.cssText = 'height:36px;padding:0 10px;border-radius:8px;border:1px solid #34d399;background:var(--paper);color:#7dd3fc;font-size:12px;font-weight:700';
        const copyBtn = document.createElement('button'); copyBtn.type = 'button'; copyBtn.className = 'button button-ghost'; copyBtn.style.cssText = 'width:100%;min-height:36px;border-color:#34d399;color:#6ee7b7;font-size:12px;font-weight:800'; copyBtn.textContent = '📋 Sao chép đường dẫn';
        copyBtn.onclick = () => { if (urlOut.value) this._copyText(urlOut.value); };
        resBox.append(urlOut, copyBtn);

        genBtn.onclick = async () => {
          const info = { showContact: chk.checked, name: nameInp.value.trim(), contact: contactInp.value.trim() };
          stg.authorContact = { enabled: chk.checked, name: info.name, contact: info.contact };
          this._persist();
          genBtn.disabled = true; genBtn.textContent = '⏳ Đang lưu bản sao và tạo liên kết...';
          try {
            const { shareUrl } = await this.publishExamToGoogleDrive(info);
            resBox.style.display = 'grid'; urlOut.value = shareUrl;
            this._notify('Đã tạo link chia sẻ công khai!');
          } catch (err) { this._notify(err.message || 'Không thể tạo liên kết chia sẻ.'); }
          finally { genBtn.disabled = false; genBtn.textContent = '☁️ Xuất link chia sẻ công khai'; }
        };

        wrap.append(lbl, aBox, genBtn, resBox);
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
      box.style.cssText = 'width:min(100%,600px);max-height:88vh;display:flex;flex-direction:column;background:#151a27;color:#f8fafc;border:1px solid #38bdf8;border-radius:20px;overflow:hidden;padding:20px';
      box.innerHTML = '<h3 style="margin:0;color:#7dd3fc;text-align:center">⏳ Đang tải đề chia sẻ...<\/h3>';
      ov.append(box); document.body.append(ov);

      try {
        const pkg = await this.fetchPublicExamFromDrive(fileId);
        box.replaceChildren();
        const head = document.createElement('div'); head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:10px';
        const titleEl = document.createElement('h3'); titleEl.style.cssText = 'margin:0;font-size:17px;color:#7dd3fc'; titleEl.textContent = '📥 ' + (pkg.title || 'Đề chia sẻ') + ' (' + pkg.questions.length + ' câu)';
        const closeBtn = document.createElement('button'); closeBtn.type = 'button'; closeBtn.textContent = '×'; closeBtn.style.cssText = 'background:none;border:none;color:#94a3b8;font-size:24px;cursor:pointer';
        closeBtn.onclick = () => ov.remove();
        head.append(titleEl, closeBtn); box.append(head);

        if (pkg.author && (pkg.author.showContact || pkg.author.enabled) && (pkg.author.name || pkg.author.contact)) {
          const au = document.createElement('div'); au.style.cssText = 'margin:0 0 10px;padding:9px 12px;border-radius:10px;background:rgba(56,189,248,.1);border:1px solid rgba(56,189,248,.35);font-size:12.5px;color:#e0f2fe';
          au.textContent = '👤 Tác giả: ' + (pkg.author.name || 'Giáo viên') + (pkg.author.contact ? ' · Liên hệ: ' + pkg.author.contact : '');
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
        // A temporary CORS/network failure is not proof that the author deleted the file.
        box.style.cssText = 'width:min(100%,440px);padding:26px 22px;background:#151a27;color:#f8fafc;border:1.5px solid #f43f5e;border-radius:20px;text-align:center;box-shadow:0 24px 70px rgba(0,0,0,.78),0 0 28px rgba(244,63,94,.22)';
        box.innerHTML = `
          <div style="width:52px;height:52px;margin:0 auto 12px;border-radius:16px;background:rgba(244,63,94,.14);border:1px solid rgba(244,63,94,.35);display:grid;place-items:center;font-size:26px">📭</div>
          <h3 style="margin:0 0 8px;font-size:18.5px;font-weight:850;color:#fda4af">Chưa tải được đề chia sẻ</h3>
          <p style="margin:0 0 18px;color:#cbd5e1;font-size:13.5px;line-height:1.55">
            Có thể kết nối đang chậm hoặc đây là liên kết Drive cũ chưa được cấp quyền xem công khai.<br>
            <span style="color:#94a3b8;font-size:12.5px">Hệ thống không tự xóa đề khi gặp lỗi tải tạm thời. Hãy thử lại hoặc yêu cầu tác giả tạo liên kết mới.</span>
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
        let deadSet = new Set();
        try { deadSet = new Set(JSON.parse(localStorage.getItem('qc_dead_shared_ids') || '[]')); } catch (e) {}
        const savedList = JSON.parse(localStorage.getItem('qc_shared_catalog_cache') || '[]')
          .filter((item) => !deadSet.has(String(item.fileId || '')));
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
              if (!confirm('Bạn có chắc muốn xóa đề "' + item.title + '" khỏi kho chia sẻ và Google Drive không?')) return;
              const tk = this._getDriveToken();
              if (tk && item.fileId && !String(item.fileId).startsWith('QCQR_')) {
                try {
                  const delUrl = ['https://www.googleapis', '.com/drive/v3/files/', encodeURIComponent(item.fileId)].join('');
                  await fetch(delUrl, { method: 'DELETE', headers: { 'Authorization': 'Bearer ' + tk } });
                } catch (e) {}
              }
              const cur = JSON.parse(localStorage.getItem('qc_shared_catalog_cache') || '[]').filter((x) => x.fileId !== item.fileId);
              localStorage.setItem('qc_shared_catalog_cache', JSON.stringify(cur));
              this._syncRemoteCatalog('DELETE', null, '?file_id=eq.' + encodeURIComponent(item.fileId)).catch(() => {});
              this._notify('Đã xóa đề chia sẻ!');
              renderCatalog();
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

      this._syncRemoteCatalog('GET', null, '?select=*&order=created_at.desc&limit=100').then((rows) => {
        if (!Array.isArray(rows)) return;
        const myKey = this._getOwnerDeviceKey();
        let deadSet = new Set();
        try { deadSet = new Set(JSON.parse(localStorage.getItem('qc_dead_shared_ids') || '[]')); } catch (e) {}
        const mapped = rows
          .filter((r) => !deadSet.has(String(r.file_id || '')))
          .map((r) => ({
            fileId: r.file_id, title: r.title, subject: r.subject || 'Khác', grade: r.grade || 'Khác',
            count: r.count || 0, author: r.author || 'Giáo viên Quiz Craft', isOwner: r.owner_key === myKey
          }));
        localStorage.setItem('qc_shared_catalog_cache', JSON.stringify(mapped));
        renderCatalog();

        // Chỉ tải metadata; nội dung chỉ tải khi người dùng mở từng đề.
      }).catch(() => {});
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
      wrap.innerHTML = '<h4 style="margin:0;color:#7dd3fc;font-size:15px">☁️ Chia sẻ đề qua Quiz Craft<\/h4><p style="margin:0;color:#94a3b8;font-size:12px;line-height:1.5">Liên kết công khai được lưu ở kho Quiz Craft; Google Drive chỉ giữ bản sao riêng của bạn.</p>';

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
      const contactInp = document.createElement('input'); contactInp.type = 'text'; contactInp.value = authorSaved.contact || ''; contactInp.placeholder = 'SĐT / Zalo (tối đa 25 ký tự)'; contactInp.style.cssText = 'height:36px;padding:0 10px;border-radius:8px;border:1px solid #475569;background:#0b0d14;color:#fff';
      const aBox = document.createElement('div'); aBox.style.cssText = 'display:' + (authorSaved.enabled ? 'grid' : 'none') + ';gap:7px';
      aBox.append(this._withCharCounter(nameInp, 25), this._withCharCounter(contactInp, 25));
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
        const customTitle = titleInp.value.trim() || defaultTitle;
        const info = { customTitle, showContact: chk.checked, name: nameInp.value.trim(), contact: contactInp.value.trim() };
        stg.authorContact = { enabled: chk.checked, name: info.name, contact: info.contact };
        this._persist();
        genBtn.disabled = true; genBtn.textContent = '⏳ Đang lưu bản sao và tạo liên kết...';
        try {
          const { catalogKey, previousCatalogKey, shareUrl, pkg } = await this.publishExamToGoogleDrive(info);
          outRow.style.display = 'flex'; outInp.value = shareUrl;
          this._copyText(shareUrl, outInp);
          markCopied();
          const newItem = { fileId: catalogKey, title: pkg.title, subject: subjShareSel.value, grade: gradeSel.value, count: pkg.questions.length, author: info.name || 'Giáo viên Quiz Craft', isOwner: true };
          const cache = JSON.parse(localStorage.getItem('qc_shared_catalog_cache') || '[]').filter((x) => x.fileId !== catalogKey && x.fileId !== previousCatalogKey);
          cache.unshift(newItem);
          localStorage.setItem('qc_shared_catalog_cache', JSON.stringify(cache.slice(0, 50)));
          const rowData = {
            file_id: catalogKey, title: pkg.title, subject: subjShareSel.value, grade: gradeSel.value,
            count: pkg.questions.length, author: newItem.author, owner_key: this._getOwnerDeviceKey()
          };
          if (previousCatalogKey) {
            this._syncRemoteCatalog('PATCH', rowData, '?file_id=eq.' + encodeURIComponent(previousCatalogKey)).then(async (res) => {
              if (!Array.isArray(res) || !res.length) {
                await this._syncRemoteCatalog('POST', rowData);
                await this._syncRemoteCatalog('DELETE', null, '?file_id=eq.' + encodeURIComponent(previousCatalogKey));
              }
            }).catch(() => this._syncRemoteCatalog('POST', rowData).catch(() => {}));
            this._notify('🔄 Đã cập nhật liên kết chia sẻ; nội dung được tải từ kho Quiz Craft!');
          } else {
            this._syncRemoteCatalog('POST', rowData).catch(() => {});
            this._notify('✅ Đã tạo liên kết chia sẻ công khai mới!');
          }
        } catch (e) { this._notify(e.message || 'Không thể tạo liên kết chia sẻ.'); }
        finally { genBtn.disabled = false; genBtn.textContent = '🚀 Tạo link chia sẻ công khai'; }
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
