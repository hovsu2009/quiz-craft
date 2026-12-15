/* Quiz Craft – Addon cưỡng chế xóa vĩnh viễn mô hình 3D khi bấm X */
(function (global) {
  'use strict';

  const BANNED_STORAGE = 'qc_geo3d_banned_v1';
  function getBannedSet() {
    try {
      const stored = JSON.parse(localStorage.getItem(BANNED_STORAGE) || '[]');
      return new Set(Array.isArray(stored) ? stored.map(value => String(value)) : []);
    } catch (_) { return new Set(); }
  }
  function saveBannedSet(values) {
    try { localStorage.setItem(BANNED_STORAGE, JSON.stringify(Array.from(values || [], value => String(value)))); }
    catch (error) { console.warn('[QCGeo] Không lưu được danh sách mô hình đã gỡ:', error); }
  }

  function purgeQuestion3D(qId) {
    const cleanId = String(qId || '').trim();
    global.__qcPendingGeo3D = null;
    try { localStorage.removeItem('qc_pending_geo3d'); } catch (_) {}

    const qText = document.getElementById('questionText')?.value || '';
    const qList = (typeof questions !== 'undefined' && Array.isArray(questions)) ? questions : [];
    const qObj = cleanId ? qList.find(item => String(item.id) === cleanId) : null;

    if (qObj) {
      const banned = getBannedSet();
      banned.add(cleanId);
      saveBannedSet(banned);
    }
    if (global.QCGeo?.Persistence?.removeGeo3DItem) {
      global.QCGeo.Persistence.removeGeo3DItem(qObj, qObj?.prompt || qText);
    } else if (qObj) {
      delete qObj.geo3d;
      delete qObj.geo3D;
    }
    if (qObj && typeof save === 'function') void save();
  }

  function enforceBanSweep() {
    const banned = getBannedSet();
    if (!banned.size) return;

    // 1. Dọn sạch dữ liệu nếu geo-persistence tự bơm lại vào mảng questions
    if (typeof questions !== 'undefined' && Array.isArray(questions)) {
      let dirty = false;
      questions.forEach(q => {
        if (q && banned.has(String(q.id)) && (q.geo3d || q.geo3D)) {
          if (global.QCGeo?.Persistence?.removeGeo3DItem) global.QCGeo.Persistence.removeGeo3DItem(q, q.prompt);
          else { delete q.geo3d; delete q.geo3D; }
          dirty = true;
        }
      });
      if (dirty && typeof save === 'function') void save();
    }

    // 2. Xóa mọi khung canvas 3D bên cột phải của câu hỏi đã bị bấm X
    document.querySelectorAll('#questionList .question-item').forEach(item => {
      const qId = String(item.dataset.questionId || '');
      if (!banned.has(qId)) return;
      item.querySelectorAll('canvas').forEach(cvs => {
        const box = cvs.closest('.qc-3d-card, [data-qc-3d-box]') || cvs.parentElement;
        if (box && !box.closest('.question-media, .media-list')) box.remove();
      });
    });

    // 3. Nếu đang mở Sửa đúng câu đã bấm X -> xóa luôn khung 3D ở cột trái
    const curId = String((typeof editingId !== 'undefined' && editingId) || document.getElementById('questionJump')?.value || '');
    if (curId && banned.has(curId)) {
      global.__qcPendingGeo3D = null;
      const pv = document.getElementById('qcEditor3dPreview');
      if (pv) pv.innerHTML = '';
    }
  }

  // Mở khóa lại nếu giáo viên chủ động bấm nút Gắn mô hình 3D mới
  document.addEventListener('click', (e) => {
    const el = e.target instanceof Element ? e.target : null;
    if (!el) return;

    if (el.closest('#qcAdd3dBtn, #qcMountFrustumBtn, #qcManualGeo3dAddBtn')) {
      const curId = String((typeof editingId !== 'undefined' && editingId) || document.getElementById('questionJump')?.value || '');
      if (curId) {
        const banned = getBannedSet();
        if (banned.delete(curId)) saveBannedSet(banned);
      }
      return;
    }

    const mountedBox = el.closest('.qc-3d-mounted');
    const isDelBtn = el.closest('.qc-3d-del-btn') || (mountedBox && el.closest('button') && !/Phóng to/i.test(el.textContent || ''));
    if (isDelBtn) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const qItem = el.closest('.question-item, .saved-question-card');
      const targetId = qItem?.dataset?.questionId
        || (typeof editingId !== 'undefined' && editingId)
        || document.getElementById('questionJump')?.value
        || '';
      purgeQuestion3D(targetId);
      if (mountedBox) {
        mountedBox.remove();
        document.getElementById('qcEditor3dPreview')?.replaceChildren();
      } else {
        const box = el.closest('.qc-3d-card, [data-qc-3d-box]') || el.parentElement;
        if (box && box.id !== 'manualQuestionEditor') box.remove();
        if (targetId) {
          document.querySelectorAll(`#questionList [data-question-id="${targetId}"] .qc-3d-mounted`).forEach(n => n.remove());
        }
      }
    }
  }, true);
})(window);
