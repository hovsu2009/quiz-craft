/* Quiz Craft — one figure per question, with in-place refresh for auto-generated figures. */
(function (global) {
  'use strict';
  const AUTO_BUTTONS = '#qcAdd2dBtn, #qcAddGraphBtn, #qcAddIntervalBtn, #qcAddOxyBtn, #qcAddPolyRegBtn';
  function currentText() { return String(document.getElementById('questionText')?.value || '').trim(); }
  function currentQuestion() {
    try {
      return typeof questions !== 'undefined' && Array.isArray(questions) && typeof editingId !== 'undefined'
        ? questions.find(q => String(q.id) === String(editingId)) || null : null;
    } catch (_) { return null; }
  }
  function autoCard() {
    const card = document.getElementById('qcStandaloneGeoCard');
    return card && card.dataset.qcAutoGeo === '1' && card.querySelector('img[src]') ? card : null;
  }
  function hasFigure() {
    const input = document.getElementById('questionMediaFile');
    if (input) {
      try {
        const items = JSON.parse(input.dataset.mediaList || '[]');
        if (Array.isArray(items) && items.some(item => item && item.type === 'image' && item.url)) return true;
      } catch (_) {}
      if (input.dataset.mediaUrl && /^data:image\//i.test(input.dataset.mediaUrl)) return true;
    }
    if (document.querySelector('#qcStandaloneGeoCard img[src], #qcEditor3dPreview canvas, #qcEditor3dPreview svg')) return true;
    const q = currentQuestion();
    return !!(q && (q.media?.url || (Array.isArray(q.mediaItems) && q.mediaItems.some(x => x?.type === 'image' && x.url)) || q.geo3d));
  }
  function update() {
    const has = hasFigure();
    const card = autoCard();
    const text = currentText();
    if (card && !card.dataset.qcGeoSource) card.dataset.qcGeoSource = text;
    const source = card?.dataset.qcGeoSource || '';
    const canRefresh = !!(has && card && text.length >= 4 && source && text !== source);
    const bar = document.getElementById('qcAutoGeoBar');
    if (bar) {
      const buttons = Array.from(bar.querySelectorAll(AUTO_BUTTONS));
      let shown = false;
      buttons.forEach(button => {
        const allow = !has || (canRefresh && !shown);
        button.hidden = !allow;
        button.disabled = !allow;
        button.setAttribute('aria-hidden', allow ? 'false' : 'true');
        button.style.removeProperty('display');
        if (allow && has) {
          shown = true;
          button.textContent = '↻ Cập nhật hình theo mô tả';
          button.title = 'Thay hình tự động hiện tại bằng hình theo nội dung mới';
          button.classList.add('qc-auto-geo-update');
        } else if (allow) {
          button.classList.remove('qc-auto-geo-update');
        }
      });
      let note = bar.querySelector('.qc-single-figure-note');
      if (has && !canRefresh) {
        if (!note) {
          note = document.createElement('span'); note.className = 'qc-single-figure-note';
          note.style.cssText = 'font-size:11px;font-weight:750;color:#34d399;padding:4px 8px;border-radius:8px;background:rgba(16,185,129,.1)';
          bar.append(note);
        }
        note.textContent = '✓ Câu hỏi đã có một hình minh họa';
      } else if (canRefresh) {
        if (!note) { note = document.createElement('span'); note.className = 'qc-single-figure-note'; bar.append(note); }
        note.textContent = '↻ Mô tả đã thay đổi — có thể cập nhật hình hiện tại';
        note.style.cssText = 'font-size:11px;font-weight:750;color:#7dd3fc;padding:4px 8px;border-radius:8px;background:rgba(56,189,248,.1)';
      } else note?.remove();
    }
    const manual = document.getElementById('qcManualGeo3dAddBtn');
    if (manual) { manual.hidden = has; manual.disabled = has; }
  }
  function init() {
    const card = autoCard();
    if (card && !card.dataset.qcGeoSource) card.dataset.qcGeoSource = currentText();
    update();
    const root = document.getElementById('questionForm') || document.body;
    let updateTimer = 0;
    const scheduleUpdate = (delay = 80) => {
      global.clearTimeout(updateTimer);
      updateTimer = global.setTimeout(() => { updateTimer = 0; update(); }, delay);
    };
    const observer = new MutationObserver(records => {
      const relevant = records.some(record => {
        const target = record.target instanceof Element ? record.target : null;
        if (target?.closest('#questionMediaFile, #questionMediaListPreview, #qcStandaloneGeoCard, #qcAutoGeoBar, #qcEditor3dPreview')) return true;
        if (target?.id === 'questionMediaFile') return true;
        return [...record.addedNodes, ...record.removedNodes].some(node => {
          if (!(node instanceof Element)) return false;
          return ['qcStandaloneGeoCard', 'questionMediaListPreview', 'qcAutoGeoBar', 'qcEditor3dPreview'].includes(node.id)
            || !!node.querySelector?.('#qcStandaloneGeoCard, #questionMediaListPreview, #qcAutoGeoBar, #qcEditor3dPreview');
        });
      });
      if (relevant) scheduleUpdate(60);
    });
    observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-media-list', 'data-media-url', 'src'] });
    document.addEventListener('input', event => {
      if (event.target?.id === 'questionText') scheduleUpdate(180);
    }, true);
    document.addEventListener('change', event => { if (event.target?.id === 'questionMediaFile') scheduleUpdate(20); }, true);
    document.addEventListener('click', event => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      if (target.closest(AUTO_BUTTONS) && canReplaceAuto()) {
        const existing = autoCard()?.querySelector('img');
        global.__qcReplaceCurrentFigure = true;
        global.__qcReplacingAutoGeoOldUrl = existing?.getAttribute('src') || '';
      }
      if (target.closest('#newQuestionBtn, #cancelEditBtn, #prevQuestionBtn, #nextQuestionBtn, .remove-image, #qcStandaloneGeoCard button')) global.setTimeout(update, 0);
    }, true);
    global.addEventListener('qc:editor-question-changed', () => scheduleUpdate(30));
  }
  function canReplaceAuto() {
    const card = autoCard();
    return !!(card && card.dataset.qcGeoSource && currentText() !== card.dataset.qcGeoSource);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
  global.__qcRefreshSingleFigureUI = update;
  global.QCSingleQuestionFigure = Object.freeze({ hasFigure, refresh: update, canReplaceAuto });
  const style = document.createElement('style'); style.textContent = '.qc-single-figure-note{display:inline-flex;align-items:center;gap:4px}.qc-auto-geo-update{display:inline-flex!important;visibility:visible!important}'; document.head.append(style);
})(window);
