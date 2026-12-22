/* Runtime scripts tách từ index.html */
(function () {
  // 1. Nạp thư viện JSZip & PDF.js cho tính năng đọc Word / PDF
  [
    ['https:/', 'cdn.jsdelivr' + '.net', 'npm', 'jszip@3.10.1', 'dist', 'jszip.min.js'].join('/'),
    ['https:/', 'cdn.jsdelivr' + '.net', 'npm', 'pdfjs-dist@3.11.174', 'build', 'pdf.min.js'].join('/')
  ].forEach(function (src) {
    if (document.querySelector('script[src="' + src + '"]')) return;
    const s = document.createElement('script');
    s.src = src;
    s.async = false;
    document.head.appendChild(s);
  });

  // 2. Chặn gợi ý tự động (autocomplete) ở các ô nhập nhạy cảm
  const liveScoreSelector = '#maxScoreInput, #pointMultiple, #pointTruefalse, #pointShort, #pointEssay, #tfPoint1, #tfPoint2, #tfPoint3, #tfPoint4';
  const isLiveScoreInput = (el) => el instanceof Element && el.matches(liveScoreSelector);
  const isBlockedInput = (el) => el instanceof Element && !isLiveScoreInput(el) && Boolean(
    el.matches('[data-qc-autocomplete="off"]') ||
    el.closest('#authModal, #accountSettingsModal, #exportModal, #qcTeacherNavConfirm')
  );
  ['focusin', 'input', 'keydown', 'keyup'].forEach((evt) => {
    document.addEventListener(evt, (e) => {
      if (isBlockedInput(e.target)) {
        e.stopImmediatePropagation();
        document.querySelectorAll('[class*="ac-"], [class*="suggest"], [id*="autocomplete"]').forEach((box) => {
          if (!box.closest('select, option, #antiCheatTipsBox, #antiCheatGuideModal')) box.style.display = 'none';
        });
      }
    }, true);
  });

  // 3. Chống rò rỉ mô hình 3D sang câu hỏi khác & gắn nút xóa nhanh
  const clearPending3D = () => {
    window.__qcPendingGeo3D = null;
    try { localStorage.removeItem('qc_pending_geo3d'); } catch (_) {}
  };

  document.addEventListener('click', (e) => {
    const el = e.target instanceof Element ? e.target : null;
    if (!el) return;
    if (el.closest('#resetFormBtn, #cancelEditBtn, #prevQuestionBtn, #nextQuestionBtn, #qcAddGraphBtn, #qcAdd2dBtn, #qcAddOxyBtn, #qcAddIntervalBtn, #qcAddPolyRegBtn')) {
      clearPending3D();
    }
    const card = el.closest('#qcStandaloneGeoCard');
    if (card && el.closest('button') && !el.closest('.qc-card-corner-lock')) {
      clearPending3D();
    }
    if (el.closest('#saveBtn')) {
      setTimeout(clearPending3D, 60);
    }
  }, true);

  const deleteModelSelector = '.qc-3d-card, [data-qc-3d-box], .qc-3d-mounted canvas';
  function attach3DDeleteButton(node) {
    if (!(node instanceof Element)) return;
    const box = node.matches('.qc-3d-card, [data-qc-3d-box]')
      ? node
      : (node.closest('.qc-3d-card, [data-qc-3d-box], .qc-3d-mounted') || node.parentElement);
    if (!box || box.closest('#manualQuestionEditor') || box.dataset.qc3dDelReady === '1') return;
    if (!/3D|lập phương|chóp|nón|trụ|tứ diện|bát diện/i.test(box.textContent || '')) return;
    box.dataset.qc3dDelReady = '1';
    if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'qc-3d-delete-btn';
    del.innerHTML = '&#10005;';
    del.title = 'Gỡ mô hình 3D này khỏi câu hỏi';
    del.style.cssText = 'position:absolute;top:11px;right:11px;width:24px;height:24px;padding:0;border-radius:999px;border:1.5px solid rgba(255,255,255,.55);background:linear-gradient(135deg,#f43f5e,#dc2626);color:#fff;font-weight:900;font-size:11px;display:grid;place-items:center;cursor:pointer;box-shadow:0 3px 10px rgba(220,38,38,.45);transition:transform .16s ease;z-index:10;line-height:1';
    del.onmouseenter = () => { del.style.transform = 'scale(1.12)'; };
    del.onmouseleave = () => { del.style.transform = 'scale(1)'; };
    del.onclick = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const qItem = box.closest('.question-item, .quiz-card');
      const qId = qItem?.dataset?.questionId || qItem?.dataset?.id;
      if (qId && typeof questions !== 'undefined' && Array.isArray(questions)) {
        const qObj = questions.find(x => String(x.id) === String(qId));
        if (qObj) {
          if (window.QCGeo?.Persistence?.removeGeo3DItem) window.QCGeo.Persistence.removeGeo3DItem(qObj, qObj.prompt);
          else { delete qObj.geo3d; delete qObj.geo3D; }
          if (typeof editingId !== 'undefined' && String(editingId) === String(qId)) clearPending3D();
          if (typeof save === 'function') void save();
        }
      }
      box.remove();
    };
    box.appendChild(del);
  }

  function scanNew3DNode(root) {
    if (!(root instanceof Element)) return;
    if (root.matches(deleteModelSelector)) attach3DDeleteButton(root);
    root.querySelectorAll(deleteModelSelector).forEach(attach3DDeleteButton);
  }

  const init3DWatcher = () => {
    document.querySelectorAll(deleteModelSelector).forEach(attach3DDeleteButton);
    const modelRoots = [document.getElementById('questionList'), document.getElementById('quizCards')].filter(Boolean);
    if ('MutationObserver' in window) {
      const modelDeleteObserver = new MutationObserver(records => {
        records.forEach(record => record.addedNodes.forEach(scanNew3DNode));
      });
      modelRoots.forEach(root => modelDeleteObserver.observe(root, { childList: true, subtree: true }));
    }
  };

  // 4. CSS Eco-mode & tự động hạ đồ họa khi Xuất đề / Cập nhật link
  const injectEcoStyle = () => {
    if (document.getElementById('qc-eco-mode-style')) return;
    const style = document.createElement('style');
    style.id = 'qc-eco-mode-style';
    style.textContent = [
      'body.qc-export-eco-mode *, body.qc-export-eco-mode *::before, body.qc-export-eco-mode *::after {',
      '  animation-play-state: paused !important; transition: none !important;',
      '  backdrop-filter: none !important; -webkit-backdrop-filter: none !important;',
      '}',
      'body.qc-export-eco-mode canvas:not(.qc-live-graph-cvs) { visibility: hidden !important; }'
    ].join('\n');
    document.head.appendChild(style);
  };

  const initEcoMode = () => {
    injectEcoStyle();
    const expModal = document.getElementById('exportModal');
    const gfxSel = document.getElementById('graphicsSelect');
    let savedGfx = '';

    const setEcoMode = (active) => {
      window.__qcSuspendHeavyWatchers = active;
      document.body.classList.toggle('qc-export-eco-mode', active);
      document.dispatchEvent(new Event('qc-export-eco-mode-change'));
      if (!gfxSel) return;
      if (active) {
        if (!savedGfx && gfxSel.value !== 'low') {
          savedGfx = gfxSel.value;
          gfxSel.value = 'low';
          gfxSel.dispatchEvent(new Event('change', { bubbles: true }));
        }
      } else if (savedGfx) {
        gfxSel.value = savedGfx;
        savedGfx = '';
        gfxSel.dispatchEvent(new Event('change', { bubbles: true }));
      }
    };

    document.addEventListener('click', (e) => {
      const btn = e.target instanceof Element ? e.target.closest('#saveSettingsBtnExport, #copyDirectPlayLinkBtn, #createQuickQrBtn, #exportProjectJsonBtn, #updateExamAccessBtn') : null;
      if (!btn) return;
      setEcoMode(true);
      const restore = () => setEcoMode(false);
      setTimeout(restore, 4500);
      if (expModal) {
        const obs = new MutationObserver(() => {
          if (expModal.hidden) { obs.disconnect(); restore(); }
        });
        obs.observe(expModal, { attributes: true, attributeFilter: ['hidden'] });
      }
    }, true);
  };

  const origFetch = window.fetch;
  window.fetch = async function (input, init) {
    if (init && typeof init.body === 'string' && init.body.length > 350000) {
      await new Promise(r => setTimeout(r, 0));
    }
    return origFetch.apply(this, arguments);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      init3DWatcher();
      initEcoMode();
    });
  } else {
    init3DWatcher();
    initEcoMode();
  }
})();
