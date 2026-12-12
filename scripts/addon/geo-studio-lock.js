/* Quiz Craft – Addon Studio Mở rộng & Khóa hình tự điền đáp án trắc nghiệm */
(function (global) {
  'use strict';

  // 1. Tự điền đáp án đúng & 3 đáp án nhiễu (B, C, D) nếu đang ở chế độ Trắc nghiệm
  function autoFillChoiceFromFormula() {
    const qBox = document.getElementById('questionText');
    if (!qBox) return;
    const raw = (qBox.value || '').trim();
    const m = raw.match(/(?:y|f\s*\(\s*x\s*\))\s*=\s*([^\n]+)/i);
    if (!m) return;

    const cleanRhs = m[1].replace(/[.,;:?!]+$/, '').trim().replace(/\^2/g, '²').replace(/\^3/g, '³');
    const correctAns = `y = ${cleanRhs}`;

    const inputs = ['#choiceA', '#choiceB', '#choiceC', '#choiceD']
      .map(sel => document.querySelector(sel))
      .filter(Boolean);
    if (!inputs.length) return;

    // Tìm ô đang được tích chọn là đáp án đúng (radio/checkbox), nếu chưa chọn thì lấy ô A
    const radios = Array.from(document.querySelectorAll('input[type="radio"][name*="correct"], input[type="radio"][name*="answer"]'));
    let correctIdx = radios.findIndex(r => r.checked);
    if (correctIdx < 0 || correctIdx >= inputs.length) correctIdx = 0;

    inputs[correctIdx].value = correctAns;
    inputs[correctIdx].dispatchEvent(new Event('input', { bubbles: true }));

    // Tạo 3 biến thể nhiễu (đổi dấu hệ số đầu, đổi dấu hằng số cuối, đổi dấu giữa) điền vào các ô còn trống
    const flipFirst = cleanRhs.startsWith('-') ? cleanRhs.slice(1).trim() : ('- ' + cleanRhs).replace('- -', '');
    const flipLast = cleanRhs.replace(/([+-])\s*(\d+)\s*$/, (_, s, n) => `${s === '+' ? '-' : '+'} ${n}`);
    const flipMid = cleanRhs.replace(/([+-])\s*(\d*x)/i, (_, s, t) => `${s === '+' ? '-' : '+'} ${t}`);
    const distractors = [`y = ${flipFirst}`, `y = ${flipLast}`, `y = ${flipMid}`, `y = ${cleanRhs} + 1`]
      .filter((v, i, arr) => v !== correctAns && arr.indexOf(v) === i);

    let dIdx = 0;
    inputs.forEach((inp, idx) => {
      if (idx !== correctIdx && !inp.value.trim() && distractors[dIdx]) {
        inp.value = distractors[dIdx++];
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });

    if (typeof global.toast === 'function') global.toast(`📌 Đã khóa hình & điền "${correctAns}" vào đáp án!`);
  }
  function openStudioModal() {
    if (document.getElementById('qcGeoStudioModal')) return;
    const card = document.getElementById('qcStandaloneGeoCard');
    const qBox = document.getElementById('questionText');
    const img = card ? card.querySelector('img') : null;
    if (!img || !img.src || !qBox) return;

    // Đánh dấu vị trí cũ của #questionText để trả về nguyên trạng khi đóng
    const placeholder = document.createElement('div');
    placeholder.id = 'qcQBoxPlaceholder';
    qBox.parentNode.insertBefore(placeholder, qBox);

    const modal = document.createElement('div');
    modal.id = 'qcGeoStudioModal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:99998;background:rgba(2,6,23,.88);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px';
    modal.innerHTML = `
      <div style="width:min(94vw,620px);background:#0f172a;border:1px solid #38bdf8;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:12px;box-shadow:0 24px 60px rgba(0,0,0,.65)">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;color:#7dd3fc;font-size:13px;font-weight:700">
          <span>🖥️ Chế độ Vẽ & Soạn thảo Mở rộng</span>
          <div style="display:flex;align-items:center;gap:8px">
            <button type="button" id="qcStudioLockBtn" class="button" style="min-height:28px;padding:0 11px;font-size:12px;border:1px solid #38bdf8">${global.__qcGeoLocked ? '🔒 Đã khóa' : '📌 Khóa hình'}</button>
            <button type="button" id="qcCloseStudioBtn" class="button button-primary" style="min-height:28px;padding:0 12px;font-size:12px">✓ Thu gọn</button>
          </div>
        </div>
        <div style="background:#fff;border-radius:12px;padding:10px;display:flex;justify-content:center;align-items:center">
          <img id="qcStudioBigImg" src="${img.src}" style="width:100%;max-width:520px;height:auto;border-radius:8px;user-select:none">
        </div>
        <div id="qcStudioInputSlot" style="display:flex;flex-direction:column;gap:6px">
          <span style="font-size:11.5px;color:#94a3b8">Gõ công thức bên dưới (hỗ trợ lăn chuột phóng to/thu nhỏ trục Oxy):</span>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const slot = modal.querySelector('#qcStudioInputSlot');
    const prevQStyle = qBox.getAttribute('style') || '';
    const richOv = document.querySelector('.qc-rich-input-overlay[data-for="questionText"]');
    const enforcePlainEditable = () => {
      qBox.readOnly = false;
      qBox.disabled = false;
      qBox.style.setProperty('color', '#f8fafc', 'important');
      qBox.style.setProperty('caret-color', '#38bdf8', 'important');
      qBox.style.setProperty('background', '#0b1120', 'important');
      qBox.style.setProperty('pointer-events', 'auto', 'important');
      qBox.style.setProperty('position', 'relative', 'important');
      qBox.style.setProperty('z-index', '5', 'important');
      if (richOv) richOv.style.setProperty('display', 'none', 'important');
    };
    slot.appendChild(qBox);
    enforcePlainEditable();
    qBox.focus();

    // Lọc gợi ý từ (text_fast): trong chế độ Studio chỉ giữ lại gợi ý số & ký hiệu toán, ẩn gợi ý từ vựng chữ
    const acFilterObs = new MutationObserver(() => {
      document.querySelectorAll('#qcAutoCompleteList li, .qc-ac-item, .qc-suggest-item, [id*="autocomplete"] li').forEach(item => {
        const t = (item.textContent || '').trim();
        const isMathOrNum = /^[0-9+\-*/^=().,²³√π\s]+$/.test(t) || /^(?:sin|cos|tan|cot|log|ln|sqrt|abs)\b/i.test(t);
        if (!isMathOrNum) item.style.display = 'none';
      });
    });
    acFilterObs.observe(document.body, { childList: true, subtree: true });

    const sLockBtn = modal.querySelector('#qcStudioLockBtn');
    sLockBtn.onclick = () => toggleGeoLock();

    // Đồng bộ ảnh lớn mỗi khi ảnh gốc trên thẻ thay đổi
    const bigImg = modal.querySelector('#qcStudioBigImg');
    const syncObs = new MutationObserver(() => { if (img.src) bigImg.src = img.src; });
    syncObs.observe(img, { attributes: true, attributeFilter: ['src'] });

    const styleGuard = new MutationObserver(enforcePlainEditable);
    styleGuard.observe(qBox, { attributes: true, attributeFilter: ['style', 'readonly', 'disabled'] });

    const closeStudio = () => {
      styleGuard.disconnect();
      syncObs.disconnect();
      acFilterObs.disconnect();
      qBox.setAttribute('style', prevQStyle);
      if (richOv) richOv.style.removeProperty('display');
      if (placeholder.parentNode) {
        placeholder.parentNode.insertBefore(qBox, placeholder);
        placeholder.remove();
      }
      qBox.dispatchEvent(new Event('input', { bubbles: true }));
      modal.remove();
    };
    modal.querySelector('#qcCloseStudioBtn').onclick = closeStudio;
    modal.onclick = e => { if (e.target === modal) closeStudio(); };
  }
  function installLockHook() {
    if (!global.QCGeo?.Media?.attachGeneratedImageToQuestion || global.QCGeo.Media.attachGeneratedImageToQuestion.__qcLockHooked) return;
    const orig = global.QCGeo.Media.attachGeneratedImageToQuestion;
    const guarded = function (dataUrl, label) {
      if (global.__qcGeoLocked && label !== 'Hình đã xoay/lật') return;
      return orig.apply(this, arguments);
    };
    guarded.__qcLockHooked = true;
    global.QCGeo.Media = Object.freeze({ ...global.QCGeo.Media, attachGeneratedImageToQuestion: guarded });
  }

  global.__qcOpenGeoStudio = openStudioModal;

  function syncLockUI() {
    const card = document.getElementById('qcStandaloneGeoCard');
    const delBtn = card ? Array.from(card.querySelectorAll('button')).find(b => !b.classList.contains('qc-card-corner-lock')) : null;
    const cornerLock = card ? card.querySelector('.qc-card-corner-lock') : null;
    const studioLock = document.getElementById('qcStudioLockBtn');

    if (global.__qcGeoLocked) {
      if (delBtn) delBtn.style.setProperty('display', 'none', 'important');
      if (cornerLock) {
        cornerLock.textContent = '🔒';
        cornerLock.title = 'Đã khóa hình (Bấm để mở khóa)';
        cornerLock.style.background = '#16a34a';
        cornerLock.style.borderColor = '#86efac';
      }
      if (studioLock) studioLock.textContent = '🔒 Đã khóa';
    } else {
      if (delBtn) delBtn.style.removeProperty('display');
      if (cornerLock) {
        cornerLock.textContent = '🔓';
        cornerLock.title = 'Khóa hình & tự điền đáp án';
        cornerLock.style.background = 'rgba(15, 23, 42, 0.85)';
        cornerLock.style.borderColor = '#38bdf8';
      }
      if (studioLock) studioLock.textContent = '📌 Khóa hình';
    }
  }

  function toggleGeoLock() {
    global.__qcGeoLocked = !global.__qcGeoLocked;
    syncLockUI();
    if (global.__qcGeoLocked) autoFillChoiceFromFormula();
  }

  function mountStudioAndLockButtons() {
    if (window.__qcSuspendHeavyWatchers) return;
    installLockHook();
    const card = document.getElementById('qcStandaloneGeoCard');
    if (!card) return;
    if (getComputedStyle(card).position === 'static') card.style.position = 'relative';

    if (!card.querySelector('.qc-card-corner-lock')) {
      const cornerLock = document.createElement('button');
      cornerLock.type = 'button';
      cornerLock.className = 'qc-card-corner-lock';
      cornerLock.style.cssText = 'position:absolute;top:6px;right:6px;width:24px;height:24px;border-radius:999px;border:1px solid #38bdf8;background:rgba(15,23,42,.85);color:#fff;font-size:12px;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:6;padding:0;box-shadow:0 2px 6px rgba(0,0,0,.4)';
      cornerLock.onclick = (e) => { e.stopPropagation(); toggleGeoLock(); };
      card.appendChild(cornerLock);
      syncLockUI();
    }
  }

  function getLockedIframeDoc() {
    const ifr = document.getElementById('qcLockedGeoIframe');
    return ifr ? (ifr.contentDocument || ifr.contentWindow?.document) : null;
  }

  function reindexLockedGallery() {
    const doc = getLockedIframeDoc();
    const list = doc ? doc.getElementById('qcIframeList') : null;
    if (!list) return;
    const total = list.children.length;
    Array.from(list.children).forEach((item, idx) => {
      const badge = item.querySelector('.qc-locked-badge');
      if (badge) badge.textContent = `🔒 Hình ${total - idx}`;
    });
  }

  // Chỉ đồng bộ nhiều hình khi thực sự có từ 2 hình trở lên (có iframe chứa hình đã khóa)
  function syncAllLockedAndActiveMedia() {
    const doc = getLockedIframeDoc();
    const lockedImgs = doc ? Array.from(doc.querySelectorAll('#qcIframeList img')).filter(im => im.src) : [];
    if (!lockedImgs.length) return; // Chỉ có 1 hình hiện tại -> Quiz Craft đã tự lưu rồi, không đẩy trùng!

    const card = document.getElementById('qcStandaloneGeoCard');
    const activeImg = (card && card.style.display !== 'none') ? card.querySelector('img') : null;
    const input = document.getElementById('questionMediaFile');
    if (!input) return;

    const urls = lockedImgs.map(im => im.src);
    if (activeImg && activeImg.src && !urls.includes(activeImg.src)) urls.push(activeImg.src);

    try {
      const dt = new DataTransfer();
      Array.from(input.files || []).forEach(f => {
        if (!/^qc-auto-geo/.test(f.name)) dt.items.add(f);
      });
      urls.forEach((u, idx) => {
        const parts = u.split(',');
        const mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/png';
        const bin = atob(parts[1] || '');
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        dt.items.add(new File([arr], `qc-auto-geo-${idx + 1}.png`, { type: mime }));
      });
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (_) {}
  }

  // Đóng gói hình đang khóa lên khu vực đã chốt để nhường khung vẽ cho đồ thị thứ 2
  function archiveLockedCardForNext() {
    const card = document.getElementById('qcStandaloneGeoCard');
    const curImg = card ? card.querySelector('img') : null;
    if (!card || !curImg || !curImg.src) return;

    const wrap = card.closest('.qc-geo-row-wrap') || card;
    let gallery = document.getElementById('qcLockedGeoGallery');
    if (!gallery) {
      gallery = document.createElement('div');
      gallery.id = 'qcLockedGeoGallery';
      gallery.style.cssText = 'width:100%;margin:8px 0 4px';
      const ifr = document.createElement('iframe');
      ifr.id = 'qcLockedGeoIframe';
      ifr.style.cssText = 'width:100%;height:166px;border:1px solid rgba(56,189,248,.38);border-radius:12px;background:#070d19;display:block';
      gallery.appendChild(ifr);
      wrap.insertAdjacentElement('afterend', gallery);

      const iDoc = ifr.contentDocument || ifr.contentWindow.document;
      iDoc.open();
      iDoc.write(`<!doctype html><html><head><style>
        *{box-sizing:border-box;margin:0;padding:0;font-family:system-ui,sans-serif}
        body{background:#070d19;padding:8px;overflow-x:auto;overflow-y:hidden}
        body::-webkit-scrollbar{height:6px}
        body::-webkit-scrollbar-thumb{background:#1e293b;border-radius:99px}
        #qcIframeList{display:flex;gap:10px;align-items:center;width:max-content}
      </style></head><body><div id="qcIframeList"></div></body></html>`);
      iDoc.close();
    }

    const iDoc = getLockedIframeDoc();
    const list = iDoc.getElementById('qcIframeList');
    const snap = iDoc.createElement('div');
    snap.style.cssText = 'position:relative;padding:5px;border-radius:10px;border:2px solid #22c55e;background:#0b1120;flex:0 0 auto';
    snap.innerHTML = `
      <img src="${curImg.src}" draggable="false" title="Bấm vào ảnh để phóng to" style="width:215px;height:132px;object-fit:contain;background:#fff;border-radius:7px;display:block;cursor:zoom-in;user-select:none">
      <span class="qc-locked-badge" style="position:absolute;bottom:9px;left:9px;background:rgba(22,163,74,.92);color:#fff;font-size:10px;font-weight:700;padding:2px 7px;border-radius:6px">🔒 Hình 1</span>
      <button type="button" title="Xóa hình này" style="position:absolute;top:5px;right:5px;width:21px;height:21px;border-radius:999px;border:none;background:#ef4444;color:#fff;font-size:12px;font-weight:700;cursor:pointer;line-height:1">×</button>
    `;
    snap.querySelector('img').onclick = () => {
      let lb = document.getElementById('qcGeoLightbox');
      if (lb) lb.remove();
      lb = document.createElement('div');
      lb.id = 'qcGeoLightbox';
      lb.innerHTML = `<img src="${curImg.src}" alt="Xem hình đã khóa">`;
      lb.onclick = () => lb.remove();
      document.body.appendChild(lb);
    };
    snap.querySelector('button').onclick = () => {
      snap.remove();
      if (!list.children.length) gallery.remove();
      else reindexLockedGallery();
    };
    list.prepend(snap);
    reindexLockedGallery();

    // Mở khóa cho khung vẽ mới & reset trạng thái để tạo thêm hình thứ 3, 4, 5... không giới hạn
    global.__qcGeoLocked = false;
    global.__qcCurGraphSamples = null;
    global.__qcRenderedGraphExpr = '';
    global.__qcGeoViewTransform = { rot: 0, fx: 1, fy: 1, baseSrc: '' };
    syncLockUI();
  }

  global.__qcArchiveLockedCard = archiveLockedCardForNext;
  global.setInterval(mountStudioAndLockButtons, 300);

  document.addEventListener('pointerdown', e => {
    if (e.target instanceof Element && e.target.closest('#saveBtn, form#questionForm button[type="submit"]')) {
      syncAllLockedAndActiveMedia();
    }
  }, true);

  document.addEventListener('click', e => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;

    // Nếu đang khóa mà bấm bất kỳ nút vẽ nào (Đồ thị, Tam giác, Đường tròn, Oxy...) -> chốt hình cũ lên trên & mở khung vẽ hình mới
    if (global.__qcGeoLocked && target.closest('#qcAddGraphBtn, #qcAdd2dBtn, #qcAddIntervalBtn, #qcAddOxyBtn, #qcAddPolyRegBtn')) {
      archiveLockedCardForNext();
    }

    if (target.closest('#newQuestionBtn, #prevQuestionBtn, #nextQuestionBtn')) {
      global.__qcGeoLocked = false;
      syncLockUI();
      document.getElementById('qcLockedGeoGallery')?.remove();
    }
  }, true);
})(window);
