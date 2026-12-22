(function () {
  if (window.__qcGlobalDropReady) return;
  window.__qcGlobalDropReady = true;

  const ov = document.createElement('div');
  ov.id = 'qcGlobalFileDropOverlay';
  ov.style.cssText = 'position:fixed;inset:0;z-index:350000;display:none;place-items:center;background:rgba(7,12,24,.78);backdrop-filter:blur(8px);pointer-events:none';
  ov.innerHTML =
    '<div style="width:min(86vw,420px);padding:44px 32px;border-radius:28px;border:1.5px solid rgba(56,189,248,.6);background:linear-gradient(160deg,rgba(14,116,144,.28),rgba(9,14,28,.94));text-align:center;box-shadow:0 32px 90px rgba(0,0,0,.65)">' +
      '<div style="width:68px;height:68px;margin:0 auto 18px;border-radius:20px;display:grid;place-items:center;background:rgba(56,189,248,.18);border:1px solid rgba(56,189,248,.45);color:#38bdf8">' +
        '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>' +
      '</div>' +
      '<h2 style="margin:0;font:800 20px \'Be Vietnam Pro\',sans-serif;color:#f8fafc">Thả tệp đề thi của bạn vào đây</h2>' +
    '</div>';

  const setOverlay = (show) => {
    if (!ov.isConnected && document.body) document.body.append(ov);
    ov.style.display = show ? 'grid' : 'none';
  };

  const isFileDrag = (e) => {
    const dt = e.dataTransfer;
    if (!dt) return false;
    if (dt.files && dt.files.length > 0) return true;
    const types = dt.types ? Array.from(dt.types) : [];
    return types.includes('Files') || types.includes('application/x-moz-file');
  };

  const routeDroppedFile = async (file) => {
    if (!file) return;
    const editorTab = document.querySelector('.tab[data-view="editor"]');
    if (editorTab && !editorTab.classList.contains('is-active')) editorTab.click();
    if (typeof setCreationMode === 'function') setCreationMode('auto');
    else document.getElementById('autoModeBtn')?.click();

    await new Promise((r) => setTimeout(r, 100));

    if (/\.json$/i.test(file.name) || file.type === 'application/json') {
      const jsonTab = document.querySelector('#autoJsonPanel [data-sub="file"]');
      if (jsonTab) jsonTab.click();
      const ta = document.getElementById('jsonImportText');
      if (ta) {
        ta.value = await file.text();
        if (typeof parseJsonImport === 'function') parseJsonImport();
      }
      if (typeof toast === 'function') toast('Đã nạp tệp JSON "' + file.name + '".');
      return;
    }

    if (/\.(pdf|docx|txt)$/i.test(file.name) || file.type === 'application/pdf') {
      const offlineTab = document.getElementById('qcOfflineTabBtn');
      if (offlineTab) offlineTab.click();
      await new Promise((r) => setTimeout(r, 50));

      const dt = new DataTransfer();
      dt.items.add(file);
      const offInput = document.getElementById('qcOfflineFileInput');
      if (offInput) {
        offInput.files = dt.files;
        offInput.dispatchEvent(new Event('change', { bubbles: true }));
        return;
      }
      const offPane = document.getElementById('qcOfflinePane');
      if (offPane) {
        offPane.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
      }
    }
  };

  window.addEventListener('dragenter', (e) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    setOverlay(true);
  }, true);

  window.addEventListener('dragover', (e) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    setOverlay(true);
  }, true);

  window.addEventListener('dragleave', (e) => {
    if (e.relatedTarget === null || e.clientX <= 0 || e.clientY <= 0) setOverlay(false);
  }, true);

  window.addEventListener('drop', async (e) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    setOverlay(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) await routeDroppedFile(file);
  }, true);

  const mountClearButtonUnderImport = () => {
    const panel = document.getElementById('autoJsonPanel');
    if (!panel) return;
    const importBtn = [...panel.querySelectorAll('button')].find(
      (b) => b.id !== 'qcClearPendingImportBtn' && /Nạp các câu đã chọn vào bộ đề/i.test(b.textContent || '')
    );
    const oldBtn = document.getElementById('qcClearPendingImportBtn');
    if (!importBtn) {
      if (oldBtn) oldBtn.remove();
      return;
    }
    if (oldBtn && oldBtn.previousElementSibling === importBtn) return;
    if (oldBtn) oldBtn.remove();

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.id = 'qcClearPendingImportBtn';
    cancelBtn.className = 'button button-ghost button-wide';
    cancelBtn.textContent = 'Xóa';
    cancelBtn.style.cssText = 'margin-top:8px;border-color:rgba(239,68,68,.42);color:#fca5a5';
    cancelBtn.onclick = () => {
      let resultBox = importBtn.parentElement;
      while (resultBox && resultBox.parentElement && resultBox.parentElement !== panel) {
        if (/câu cần kiểm tra|Chọn tất cả/i.test(resultBox.textContent || '') && !resultBox.querySelector('input[type="file"]')) break;
        resultBox = resultBox.parentElement;
      }
      panel.querySelectorAll('input[type="file"]').forEach((inp) => { inp.value = ''; });
      const jsonTa = document.getElementById('jsonImportText');
      if (jsonTa) jsonTa.value = '';
      const preview = document.getElementById('jsonImportPreview');
      if (preview) { preview.textContent = ''; preview.hidden = true; }
      const status = document.getElementById('jsonImportStatus');
      if (status) status.hidden = true;
      const applyBtn = document.getElementById('applyJsonImportBtn');
      if (applyBtn) applyBtn.disabled = true;
      window.__qcLastPdfPages = [];
      window.__qcLastDocxImages = [];
      if (typeof pendingJsonQuestions !== 'undefined') pendingJsonQuestions = [];
      if (typeof pendingJsonProject !== 'undefined') pendingJsonProject = null;
      if (resultBox && resultBox !== panel && !resultBox.querySelector('input[type="file"]')) {
        resultBox.replaceChildren();
        resultBox.hidden = true;
      }
      cancelBtn.remove();
      if (typeof toast === 'function') toast('Đã xóa danh sách câu vừa nhập.');
    };
    importBtn.insertAdjacentElement('afterend', cancelBtn);
  };

  const initClearObserver = () => {
    const panel = document.getElementById('autoJsonPanel');
    if (!panel) return;
    mountClearButtonUnderImport();
    new MutationObserver(mountClearButtonUnderImport).observe(panel, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initClearObserver);
  else initClearObserver();
})();
