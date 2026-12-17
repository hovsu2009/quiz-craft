/* Quiz Craft — live mirror of the active editor into the right-side question bank. */
(function (global) {
  'use strict';
  let lastSignature = '';
  let refreshTimer = 0;
  function scheduleRefresh(delay = 100) {
    global.clearTimeout(refreshTimer);
    refreshTimer = global.setTimeout(() => { refreshTimer = 0; refresh(); }, delay);
  }
  function safeGetDraft() {
    try {
      if (typeof buildEditorQuestion !== 'function' || typeof questions === 'undefined') return null;
      const id = (typeof editingId !== 'undefined' && editingId) ? editingId : (global.__qcLiveEditorDraftId || (global.__qcLiveEditorDraftId = 'q-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7)));
      const q = buildEditorQuestion(id);
      const hasText = Boolean(String(q.prompt || '').trim());
      const hasImage = Boolean(q.media?.url || q.geo3d || document.querySelector('#qcStandaloneGeoCard img[src]'));
      return hasText || hasImage ? q : null;
    } catch (_) { return null; }
  }
  function signature(q) {
    if (!q) return '';
    return JSON.stringify({
      id: q.id, type: q.type, prompt: q.prompt, level: q.level,
      answer: q.answer, options: q.options, statements: q.statements,
      media: q.media?.url || '', mediaAuto: q.mediaItems?.[0]?.qcAutoGeo === true, geo3d: q.geo3d?.type || '', geo3dRaw: q.geo3d?.rawText || ''
    });
  }
  function committed(q) {
    try {
      const saved = (typeof questions !== 'undefined' ? questions : []).find(item => String(item.id) === String(q.id));
      if (!saved || !valid(q)) return false;
      return signature(saved) === signature(q);
    } catch (_) { return false; }
  }
  function removeDraft(list) {
    list.querySelector('#qcLiveEditorDraft')?.remove();
    list.querySelectorAll('.qc-live-editor-source-hidden').forEach(node => node.classList.remove('qc-live-editor-source-hidden'));
    lastSignature = '';
  }
  function refresh() {
    const list = document.getElementById('questionList');
    if (!list) return;
    const q = safeGetDraft();
    if (!q || committed(q)) { removeDraft(list); return; }
    const sig = signature(q);
    if (sig === lastSignature && list.querySelector('#qcLiveEditorDraft')) return;
    lastSignature = sig;
    list.querySelector('#qcLiveEditorDraft')?.remove();
    list.querySelectorAll('.qc-live-editor-source-hidden').forEach(node => node.classList.remove('qc-live-editor-source-hidden'));
    const draft = document.createElement('article');
    draft.id = 'qcLiveEditorDraft';
    draft.className = 'question-item qc-live-editor-draft';
    draft.setAttribute('aria-label', 'Bản xem trước câu hỏi đang soạn');
    const top = document.createElement('div'); top.className = 'question-item-top';
    const title = document.createElement('span'); title.className = 'question-number';
    title.textContent = '✎ ĐANG SOẠN · BẢN XEM TRƯỚC';
    const status = document.createElement('span'); status.className = 'type-pill';
    status.textContent = 'Chưa hoàn tất';
    top.append(title, status);
    const prompt = document.createElement('p'); prompt.className = 'question-prompt';
    prompt.textContent = String(q.prompt || 'Câu hỏi đang được soạn…');
    draft.append(top, prompt);
    if (q.media?.url && typeof appendMedia === 'function') appendMedia(draft, q.media);
    else if (document.querySelector('#qcStandaloneGeoCard img[src]')) {
      const img = document.querySelector('#qcStandaloneGeoCard img[src]');
      const copy = document.createElement('img'); copy.className = 'media-preview'; copy.alt = 'Hình minh họa đang soạn'; copy.src = img.src; draft.append(copy);
    }
    if (q.type === 'multiple' && Array.isArray(q.options) && q.options.length) {
      const summary = document.createElement('p'); summary.className = 'answer-preview';
      summary.textContent = 'Đã nhập ' + q.options.length + ' lựa chọn'; draft.append(summary);
    }
    const note = document.createElement('p'); note.className = 'explanation-preview';
    note.textContent = 'Nội dung này tự cập nhật khi bạn nhập. Câu hỏi chỉ được tính vào đề khi đủ điều kiện lưu.';
    draft.append(note);
    list.prepend(draft);
    if (typeof editingId !== 'undefined' && editingId) {
      const savedCard = list.querySelector('.question-item[data-question-id="' + CSS.escape(String(editingId)) + '"]');
      if (savedCard) savedCard.classList.add('qc-live-editor-source-hidden');
    }
  }
  function init() {
    if (global.__qcLiveMirrorInit) return;
    global.__qcLiveMirrorInit = true;
    const form = document.getElementById('questionForm');
    form?.addEventListener('input', () => scheduleRefresh(240), true);
    form?.addEventListener('change', () => scheduleRefresh(100), true);
    global.addEventListener('qc:editor-question-changed', () => scheduleRefresh(60));
    const mediaInput = document.getElementById('questionMediaFile');
    if (mediaInput) new MutationObserver(() => scheduleRefresh(60)).observe(mediaInput, { attributes: true, attributeFilter: ['data-media-list', 'data-media-url'] });
    document.addEventListener('click', event => {
      if (event.target.closest('#newQuestionBtn, #cancelEditBtn, #prevQuestionBtn, #nextQuestionBtn')) scheduleRefresh(30);
    }, true);
    refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
  global.__qcRefreshEditorLiveMirror = refresh;
  global.QCEditorLiveSync = Object.freeze({ refresh });
  if (!document.getElementById('qcLiveMirrorStyle')) {
    const style = document.createElement('style'); style.id = 'qcLiveMirrorStyle';
    style.textContent = '.qc-live-editor-draft{border:1px dashed rgba(56,189,248,.85)!important;background:linear-gradient(145deg,rgba(8,47,73,.62),rgba(15,23,42,.92))!important;box-shadow:0 0 0 1px rgba(56,189,248,.12),0 10px 28px rgba(2,132,199,.12)}.qc-live-editor-draft .question-number{color:#7dd3fc!important;font-size:11px}.qc-live-editor-draft .type-pill{background:rgba(56,189,248,.13);color:#7dd3fc}.qc-live-editor-draft .media-preview{display:block;max-width:min(100%,260px);max-height:170px;object-fit:contain;background:#fff;border-radius:10px;margin-top:8px}.qc-live-editor-draft .explanation-preview{font-size:11px;color:#7dd3fc}.qc-live-editor-source-hidden{display:none!important}';
    document.head.append(style);
  }
})(window);
