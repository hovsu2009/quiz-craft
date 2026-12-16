/* Quiz Craft: bộ điều khiển điểm trực tiếp duy nhất cho hộp Xuất bài tập. */
(() => {
  if (window.__qcLiveScoreControllerInstalled) return;
  window.__qcLiveScoreControllerInstalled = true;

  const ORDER = ['multiple', 'truefalse', 'short', 'essay'];
  const IDS = { multiple: 'pointMultiple', truefalse: 'pointTruefalse', short: 'pointShort', essay: 'pointEssay' };
  const TF = ['tfPoint1', 'tfPoint2', 'tfPoint3', 'tfPoint4'];
  const BGD = [0.1, 0.25, 0.5, 1], EQUAL = [0.25, 0.5, 0.75, 1];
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
  let tfMode = 'bgd', lastTfMax = NaN;

  function setTfProfile(max, oldMax = lastTfMax, keep = -1) {
    let ratios = tfMode === 'equal' ? EQUAL : BGD;
    if (tfMode === 'custom' && Number.isFinite(oldMax) && oldMax > 0.00005) {
      ratios = [0, 1, 2].map(i => Math.max(0, num($(TF[i])?.value, 0)) / oldMax).concat(1);
    }
    ratios.forEach((r, i) => { if (i !== keep && $(TF[i])) $(TF[i]).value = fmt(max * r); });
    lastTfMax = max;
    updateTfButtons();
  }

  function detectTfProfile() {
    const end = Math.max(0, num($(TF[3])?.value, 0));
    const vals = TF.map(id => Math.max(0, num($(id)?.value, 0)));
    lastTfMax = end;
    const matches = ratios => end > 0.00005 && ratios.every((r, i) => Math.abs(vals[i] / end - r) < 0.001);
    tfMode = matches(EQUAL) ? 'equal' : matches(BGD) || end <= 0.00005 ? 'bgd' : 'custom';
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
    if (input) input.value = fmt(Math.max(1, value));
  }

  // Sửa một loại: giữ các loại trước đó, chia phần còn lại cho các loại phía sau.
  function rebalanceFrom(type, tfAlreadySynced = false) {
    const index = ORDER.indexOf(type), c = counts(), maxInput = $('maxScoreInput');
    if (index < 0 || !maxInput || !c[type]) return commit();
    if (type === 'truefalse' && !tfAlreadySynced) setTfProfile(Math.max(0, num(point(type).value, 0)));

    const v = values();
    const fixed = ORDER.slice(0, index + 1).reduce((s, t) => s + c[t] * v[t], 0);
    const later = ORDER.slice(index + 1).filter(t => c[t] > 0);
    const max = Math.max(1, num(maxInput.value, 10));
    if (!later.length || fixed > max + 0.00005) {
      later.forEach(t => { write(t, 0); if (t === 'truefalse') setTfProfile(0); });
      setTotal(total(c, values()));
    } else {
      const n = later.reduce((s, t) => s + c[t], 0);
      const each = Math.max(0, max - fixed) / n;
      later.forEach(t => { write(t, each); if (t === 'truefalse') setTfProfile(each); });
    }
    commit();
  }

  // Tăng tổng theo thứ tự ưu tiên; giảm tổng thì trừ ngược từ Tự luận về Trắc nghiệm.
  function changeTotal() {
    const input = $('maxScoreInput'), requested = num(input?.value);
    if (!input || !Number.isFinite(requested)) return;
    const target = Math.min(100, Math.max(1, requested));
    if (requested !== target) input.value = String(target);
    const c = counts(), active = ORDER.filter(t => c[t] > 0);
    if (!active.length) return commit();

    const v = values(), current = total(c, v), diff = target - current;
    if (diff > 0.00005) {
      const n = active.reduce((s, t) => s + c[t], 0);
      if (current <= 0.00005) {
        const each = target / n;
        active.forEach(t => { write(t, each); if (t === 'truefalse') setTfProfile(each); });
      } else {
        const t = active[0], next = v[t] + diff / c[t];
        write(t, next); if (t === 'truefalse') setTfProfile(next);
      }
    } else if (diff < -0.00005) {
      let remove = -diff;
      for (let i = active.length - 1; i >= 0 && remove > 0.00005; i--) {
        const t = active[i], take = Math.min(v[t] * c[t], remove);
        const next = Math.max(0, v[t] - take / c[t]);
        write(t, next); if (t === 'truefalse') setTfProfile(next);
        remove -= take;
      }
    }
    commit();
  }

  // a–d: mặc định BGD; nút Chia đều đổi sang profile đều; sửa tay thì giữ profile tùy chỉnh.
  function changeTfDetail(index) {
    if (!counts().truefalse) return;
    const input = $(TF[index]), typed = num(input?.value);
    if (!input || !Number.isFinite(typed)) return;
    if (index === 3) {
      const old = lastTfMax, next = Math.max(0, typed);
      write('truefalse', next);
      setTfProfile(next, old, 3);
      return rebalanceFrom('truefalse', true);
    }

    tfMode = 'custom';
    const v = TF.map(id => Math.max(0, num($(id)?.value, 0)));
    const old = Number.isFinite(lastTfMax) ? lastTfMax : v[3], next = Math.max(0, typed);
    v[index] = next;
    for (let i = 0; i < index; i++) v[i] = Math.min(v[i], next);
    const end = Math.max(old, v[3], next), span = 3 - index;
    v[3] = end;
    for (let i = index + 1; i < 3; i++) v[i] = next + (end - next) * ((i - index) / span);
    v.forEach((n, i) => { if (i !== index && $(TF[i])) $(TF[i]).value = fmt(n); });
    const oldMain = Math.max(0, num(point('truefalse')?.value, 0));
    lastTfMax = end;
    if (Math.abs(end - oldMain) > 0.00005) {
      write('truefalse', end);
      rebalanceFrom('truefalse', true);
    } else {
      updateTfButtons();
      commit();
    }
  }

  function changeField(input) {
    if (!input || input.disabled) return;
    let n = num(input.value);
    if (!Number.isFinite(n)) return; // Cho phép ô đang được xóa/gõ dở.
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
    const min = input.id === 'maxScoreInput' ? 1 : 0;
    const max = input.id === 'maxScoreInput' ? 100 : Infinity;
    input.value = fmt(Math.min(max, Math.max(min, num(input.value, min) + (event.deltaY < 0 ? 0.01 : -0.01))));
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
    setTfProfile(Math.max(0, num(point('truefalse')?.value, 0)));
    commit();
  }, true);

  function onModalReady() {
    detectTfProfile();
    const main = Math.max(0, num(point('truefalse')?.value, 0));
    if (counts().truefalse > 0 && Math.abs(main - num($(TF[3])?.value, 0)) > 0.001) setTfProfile(main);
  }
  window.QCLiveScoreController = { onModalReady };
  if (document.readyState !== 'loading') onModalReady();
  else document.addEventListener('DOMContentLoaded', onModalReady, { once: true });
})();
