/* Quiz Craft: bộ điều khiển điểm trực tiếp cho hộp Xuất bài tập.
 * Quy tắc Đúng/Sai:
 * - Chỉnh mốc 1/2/3 ý: giữ nguyên các mốc phía trước, tính lại các mốc phía sau theo profile đang chọn.
 * - Chỉnh mốc 4 ý: cập nhật điểm tối đa của loại Đúng/Sai và cân lại các phần phía sau.
 * - Chia đều: mỗi ý đúng đóng góp cùng một phần (25% mỗi ý).
 */
(() => {
  if (window.__qcLiveScoreControllerInstalled) return;
  window.__qcLiveScoreControllerInstalled = true;

  const ORDER = ['multiple', 'truefalse', 'short', 'essay'];
  const IDS = { multiple: 'pointMultiple', truefalse: 'pointTruefalse', short: 'pointShort', essay: 'pointEssay' };
  const TF = ['tfPoint1', 'tfPoint2', 'tfPoint3', 'tfPoint4'];
  const PROFILES = {
    bgd: [0.1, 0.25, 0.5, 1],
    equal: [0.25, 0.5, 0.75, 1]
  };
  const WATCH = new Set(['maxScoreInput', ...Object.values(IDS), ...TF]);
  const $ = (id) => document.getElementById(id);
  const num = (v, fallback = NaN) => {
    const s = String(v ?? '').trim().replace(',', '.');
    const n = s ? Number(s) : fallback;
    return Number.isFinite(n) ? n : fallback;
  };
  const fmt = (v) => String(Math.max(0, Number((Number.isFinite(v) ? v : 0).toFixed(4))));
  const point = (type) => $(IDS[type]);
  const counts = () => {
    let c = {};
    try { c = window.questionCounts?.() || {}; } catch (_) {}
    return Object.fromEntries(ORDER.map(t => [t, Math.max(0, Math.floor(num(c[t], 0)))]));
  };
  const values = () => Object.fromEntries(ORDER.map(t => [t, Math.max(0, num(point(t)?.value, 0))]));
  const total = (c, v) => ORDER.reduce((s, t) => s + c[t] * v[t], 0);
  const write = (t, v) => { if (point(t)) point(t).value = fmt(v); };
  const isLocked = () => Boolean(window.__qcMaxScoreLocked);
  const getLockedCap = () => {
    const cap = num(window.__qcLockedMaxCap, num($('maxScoreInput')?.value, 10));
    return Math.min(1000, Math.max(0.1, cap));
  };
  function maxAllowedFor(type) {
    if (!isLocked()) return Infinity;
    const idx = ORDER.indexOf(type), c = counts(), cap = getLockedCap();
    if (idx < 0 || !c[type]) return cap;
    const v = values();
    const higherFixed = ORDER.slice(0, idx).reduce((s, t) => s + c[t] * v[t], 0);
    return Math.max(0, (cap - higherFixed) / c[type]);
  }

  let tfMode = 'bgd';
  let customRatios = null;

  function monotonicRatios(input) {
    const source = Array.isArray(input) ? input : PROFILES.bgd;
    const result = [];
    let previous = 0;
    for (let i = 0; i < 4; i++) {
      const raw = num(source[i], i === 3 ? 1 : PROFILES.bgd[i]);
      const safe = Math.max(previous, Math.max(0, raw));
      result.push(safe);
      previous = safe;
    }
    const last = result[3];
    if (last <= 0.000001) return PROFILES.bgd.slice();
    return result.map(v => v / last);
  }

  function getTfRatios() {
    if (tfMode === 'equal') return PROFILES.equal;
    if (tfMode === 'custom' && customRatios) return customRatios;
    return PROFILES.bgd;
  }

  function setTfProfile(max) {
    const safeMax = Math.max(0, num(max, 0));
    const ratios = getTfRatios();
    ratios.forEach((ratio, i) => {
      if ($(TF[i])) $(TF[i]).value = fmt(safeMax * ratio);
    });
    updateTfButtons();
  }

  function detectTfProfile() {
    const vals = TF.map(id => Math.max(0, num($(id)?.value, 0)));
    const end = vals[3];
    if (end <= 0.00005) {
      tfMode = 'bgd';
      customRatios = null;
      updateTfButtons();
      return;
    }
    const normalized = monotonicRatios(vals.map(v => v / end));
    const matches = ratios => ratios.every((r, i) => Math.abs(normalized[i] - r) < 0.001);
    if (matches(PROFILES.equal)) {
      tfMode = 'equal';
      customRatios = null;
    } else if (matches(PROFILES.bgd)) {
      tfMode = 'bgd';
      customRatios = null;
    } else {
      tfMode = 'custom';
      customRatios = normalized;
    }
    updateTfButtons();
  }

  function updateTfButtons() {
    const equal = $('qcTfEqualBigBtn'), bgd = $('qcTfBgdBigBtn');
    if (equal) equal.className = 'button ' + (tfMode === 'equal' ? 'button-primary' : 'button-ghost');
    if (bgd) bgd.className = 'button ' + (tfMode === 'bgd' ? 'button-primary' : 'button-ghost');
  }

  function commit() {
    window.__qcResetMultiPointOverrides?.();
    try { window.persistExportModalDraft?.(); }
    catch (error) { console.warn('[Quiz Craft] Lưu điểm thất bại:', error); }
    const drawer = $('qcExportSideDrawerHost');
    if (drawer?.dataset.sourceId === 'defaultSummary') {
      const scroll = drawer.querySelector('.qc-drawer-body')?.scrollTop || 0;
      window.__qcRenderDefaultExportSidePanel?.();
      const body = $('qcExportSideDrawerHost')?.querySelector('.qc-drawer-body');
      if (body) body.scrollTop = scroll;
    }
  }

  function setTotal(value) {
    const input = $('maxScoreInput');
    if (input) input.value = fmt(Math.max(0.1, value));
  }

  // Giữ các phần trước và phần vừa sửa; cân lại các loại câu hỏi phía sau.
  function rebalanceFrom(type, tfAlreadySynced = false) {
    const index = ORDER.indexOf(type), c = counts(), maxInput = $('maxScoreInput');
    if (index < 0 || !maxInput || !c[type]) return commit();

    if (isLocked()) {
      const cap = getLockedCap();
      maxInput.value = fmt(cap);
      const capEach = maxAllowedFor(type);
      let curVal = Math.max(0, num(point(type)?.value, 0));
      if (curVal > capEach + 0.00005) {
        curVal = capEach;
        write(type, curVal);
        tfAlreadySynced = false;
      }
      if (type === 'truefalse' && !tfAlreadySynced) setTfProfile(curVal);
    } else if (type === 'truefalse' && !tfAlreadySynced) {
      setTfProfile(Math.max(0, num(point(type)?.value, 0)));
    }

    const v = values();
    const fixed = ORDER.slice(0, index + 1).reduce((s, t) => s + c[t] * v[t], 0);
    const later = ORDER.slice(index + 1).filter(t => c[t] > 0);
    const max = isLocked() ? getLockedCap() : Math.max(0.1, num(maxInput.value, 10));

    if (isLocked()) {
      maxInput.value = fmt(max);
      if (!later.length) {
        // Phần cuối cùng (ví dụ Tự luận): giữ nguyên các phần trước, chỉ nhận tối đa phần điểm còn lại
        const prevSum = ORDER.slice(0, index).reduce((s, t) => s + c[t] * v[t], 0);
        const maxLast = Math.max(0, (max - prevSum) / c[type]);
        if (v[type] > maxLast + 0.00005) {
          write(type, maxLast);
          if (type === 'truefalse') setTfProfile(maxLast);
        }
      } else {
        const n = later.reduce((s, t) => s + c[t], 0);
        const each = Math.max(0, max - fixed) / n;
        later.forEach(t => { write(t, each); if (t === 'truefalse') setTfProfile(each); });
      }
    } else if (!later.length || fixed > max + 0.00005) {
      later.forEach(t => { write(t, 0); if (t === 'truefalse') setTfProfile(0); });
      setTotal(total(c, values()));
    } else {
      const n = later.reduce((s, t) => s + c[t], 0);
      const each = Math.max(0, max - fixed) / n;
      later.forEach(t => { write(t, each); if (t === 'truefalse') setTfProfile(each); });
    }
    commit();
  }

  // Tổng tăng: ưu tiên phần đầu tiên đang có câu hỏi. Tổng giảm: trừ từ cuối về đầu.
  function changeTotal() {
    const input = $('maxScoreInput');
    if (isLocked()) {
      if (input) input.value = fmt(getLockedCap());
      return;
    }
    const requested = num(input?.value);
    if (!input || !Number.isFinite(requested)) return;
    const target = Math.min(1000, Math.max(0.1, requested));
    if (requested !== target) input.value = String(target);
    const c = counts(), active = ORDER.filter(t => c[t] > 0);
    if (!active.length) return commit();

    const v = values(), current = total(c, v), diff = target - current;
    if (diff > 0.00005) {
      const t = active[0];
      const next = current <= 0.00005 ? target / c[t] : v[t] + diff / c[t];
      write(t, next);
      if (t === 'truefalse') setTfProfile(next);
    } else if (diff < -0.00005) {
      let remove = -diff;
      for (let i = active.length - 1; i >= 0 && remove > 0.00005; i--) {
        const t = active[i], take = Math.min(v[t] * c[t], remove);
        const next = Math.max(0, v[t] - take / c[t]);
        write(t, next);
        if (t === 'truefalse') setTfProfile(next);
        remove -= take;
      }
    }
    commit();
  }

  function writeTfValues(valuesToWrite, editedIndex) {
    valuesToWrite.forEach((value, i) => {
      if (i !== editedIndex && $(TF[i])) $(TF[i]).value = fmt(value);
    });
  }

  /* Khi sửa mốc i:
   * - Không đụng đến các mốc 0..i-1.
   * - Dùng tỷ lệ profile đã chọn để tính lại các mốc i+1..3.
   * - Mốc 4 là điểm tối đa của câu Đúng/Sai nên đồng bộ với pointTruefalse.
   */
  function changeTfDetail(index) {
    const c = counts();
    if (!c.truefalse) return;
    const input = $(TF[index]), typed = num(input?.value);
    if (!input || !Number.isFinite(typed)) return;

    const current = TF.map(id => Math.max(0, num($(id)?.value, 0)));
    const next = current.slice();
    const previousFloor = index > 0 ? current[index - 1] : 0;
    next[index] = Math.max(previousFloor, Math.max(0, typed));
    input.value = fmt(next[index]);

    if (index < 3) {
      const ratios = getTfRatios();
      const anchorRatio = Math.max(0.000001, ratios[index]);
      for (let j = index + 1; j < 4; j++) {
        const relative = Math.max(1, ratios[j] / anchorRatio);
        next[j] = next[index] * relative;
      }
      // Hạn chế sai số số thực và bảo đảm thứ tự không giảm.
      for (let j = index + 1; j < 4; j++) next[j] = Math.max(next[j], next[j - 1]);
      writeTfValues(next, index);
    } else {
      // Mốc 4 không được thấp hơn mốc 3, để 4 ý đúng luôn là mức điểm tối đa.
      next[3] = Math.max(next[3], next[2]);
      input.value = fmt(next[3]);
    }

    const newTfMax = next[3];
    write('truefalse', newTfMax);
    updateTfButtons();
    rebalanceFrom('truefalse', true);
  }

  function changeField(input) {
    if (!input || input.disabled) return;
    let n = num(input.value);
    if (!Number.isFinite(n)) return; // Cho phép đang xóa/gõ dở.
    if (input.id === 'maxScoreInput') return changeTotal();
    if (n < 0) { n = 0; input.value = '0'; }

    const type = ORDER.find(t => IDS[t] === input.id);
    if (type && counts()[type] > 0) {
      if (type === 'truefalse') setTfProfile(n);
      return rebalanceFrom(type, type === 'truefalse');
    }
    const index = TF.indexOf(input.id);
    if (index >= 0) changeTfDetail(index);
  }

  document.addEventListener('wheel', event => {
    const input = event.target instanceof Element ? event.target.closest('input') : null;
    if (!input || !WATCH.has(input.id) || input.disabled || !event.deltaY) return;
    event.preventDefault(); event.stopImmediatePropagation();
    if (input.id === 'maxScoreInput' && isLocked()) return;
    const min = input.id === 'maxScoreInput' ? 1 : 0;
    let max = input.id === 'maxScoreInput' ? 1000 : Infinity;
    if (isLocked()) {
      const type = ORDER.find(t => IDS[t] === input.id);
      if (type) max = maxAllowedFor(type);
      else if (TF.includes(input.id)) max = maxAllowedFor('truefalse');
    }
    const step = event.deltaY < 0 ? 0.01 : -0.01;
    input.value = fmt(Math.min(max, Math.max(min, num(input.value, min) + step)));
    changeField(input);
  }, { capture: true, passive: false });

  document.addEventListener('input', event => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !WATCH.has(input.id)) return;
    event.stopImmediatePropagation();
    changeField(input);
  }, true);

  document.addEventListener('change', event => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !WATCH.has(input.id)) return;
    event.stopImmediatePropagation();
    if (input.value === '') input.value = input.id === 'maxScoreInput' ? '1' : '0';
    changeField(input);
  }, true);

  document.addEventListener('click', event => {
    const button = event.target instanceof Element
      ? event.target.closest('#splitTfEqualBtn, #qcTfEqualBigBtn, #qcTfBgdBigBtn') : null;
    if (!button) return;
    event.preventDefault(); event.stopImmediatePropagation();
    tfMode = button.id === 'qcTfBgdBigBtn' ? 'bgd' : 'equal';
    customRatios = null;
    setTfProfile(Math.max(0, num(point('truefalse')?.value, 0)));
    commit();
  }, true);

  function onModalReady() {
    const savedMode = typeof settings !== 'undefined' ? settings.tfBreakdownMode : null;
    if (savedMode === 'bgd' || savedMode === 'equal') {
      tfMode = savedMode;
      customRatios = null;
      updateTfButtons();
    } else {
      detectTfProfile();
    }
    const c = counts();
    const main = Math.max(0, num(point('truefalse')?.value, 0));
    const last = Math.max(0, num($(TF[3])?.value, 0));
    // Tương thích dữ liệu cũ: nếu mốc 4 chưa khớp điểm Đ/S chính,
    // lấy điểm chính làm chuẩn một lần khi mở modal.
    if (c.truefalse > 0 && Math.abs(main - last) > 0.001) {
      setTfProfile(main);
    }
  }

  window.QCLiveScoreController = { onModalReady, getMode: () => tfMode };
  if (document.readyState !== 'loading') onModalReady();
  else document.addEventListener('DOMContentLoaded', onModalReady, { once: true });
})();
