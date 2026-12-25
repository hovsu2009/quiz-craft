(function () {
  if (window.__qcCropMemoryReady) return;
  window.__qcCropMemoryReady = true;

  const DB_NAME = 'qc_crop_source_memory_v1';
  const STORE_NAME = 'sources';
  const MAX_PROJECTS = 8;

  let memPdfPages = Array.isArray(window.__qcLastPdfPages) ? window.__qcLastPdfPages : [];
  let memDocxImages = Array.isArray(window.__qcLastDocxImages) ? window.__qcLastDocxImages : [];
  let saveTimer = null;

  function getProjectKey() {
    try {
      if (typeof activeProjectId !== 'undefined' && activeProjectId !== null && String(activeProjectId) !== '') {
        return 'proj_' + String(activeProjectId);
      }
    } catch (e) {}
    const sel = document.getElementById('projectSelect');
    if (sel && sel.value) return 'proj_' + String(sel.value);
    return 'proj_default';
  }

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('No IndexedDB'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function pruneOldEntries(db) {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const allReq = store.getAll();
      allReq.onsuccess = () => {
        const items = (allReq.result || []).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        items.slice(MAX_PROJECTS).forEach((old) => store.delete(old.id));
      };
    } catch (e) {}
  }

  async function persistCurrentSources() {
    const key = getProjectKey();
    try {
      const db = await openDb();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      if (!memPdfPages.length && !memDocxImages.length) {
        store.delete(key);
      } else {
        store.put({
          id: key,
          pdfPages: memPdfPages.slice(),
          docxImages: memDocxImages.slice(),
          updatedAt: Date.now()
        });
        pruneOldEntries(db);
      }
    } catch (e) {}
  }

  function schedulePersist() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persistCurrentSources, 180);
  }

  function refreshCropButtons() {
    const qList = document.getElementById('questionList');
    if (!qList) return;
    // Kích hoạt MutationObserver trên #questionList để gắn lại nút Cắt / Sửa ảnh ngay
    const dummy = document.createElement('span');
    dummy.hidden = true;
    qList.append(dummy);
    dummy.remove();
  }

  async function restoreSourcesForCurrentProject() {
    const key = getProjectKey();
    try {
      const db = await openDb();
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => {
        const rec = req.result;
        if (rec && (rec.pdfPages?.length || rec.docxImages?.length)) {
          memPdfPages = Array.isArray(rec.pdfPages) ? rec.pdfPages : [];
          memDocxImages = Array.isArray(rec.docxImages) ? rec.docxImages : [];
        } else {
          memPdfPages = [];
          memDocxImages = [];
        }
        refreshCropButtons();
      };
    } catch (e) {}
  }

  Object.defineProperty(window, '__qcLastPdfPages', {
    configurable: true,
    get() { return memPdfPages; },
    set(val) {
      memPdfPages = Array.isArray(val) ? val : [];
      schedulePersist();
      refreshCropButtons();
    }
  });

  Object.defineProperty(window, '__qcLastDocxImages', {
    configurable: true,
    get() { return memDocxImages; },
    set(val) {
      memDocxImages = Array.isArray(val) ? val : [];
      schedulePersist();
      refreshCropButtons();
    }
  });

  const bootMemory = () => {
    restoreSourcesForCurrentProject();
    setTimeout(restoreSourcesForCurrentProject, 450);
    document.getElementById('projectSelect')?.addEventListener('change', () => {
      setTimeout(restoreSourcesForCurrentProject, 80);
    });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootMemory);
  else bootMemory();
})();
