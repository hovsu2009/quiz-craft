(function () {
  function rotateDataUrl(srcUrl, deg) {
    return new Promise((res) => {
      if (!deg) return res(srcUrl);
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas');
        const swap = deg % 180 !== 0;
        c.width = swap ? im.height : im.width;
        c.height = swap ? im.width : im.height;
        const ctx = c.getContext('2d');
        ctx.translate(c.width / 2, c.height / 2);
        ctx.rotate((deg * Math.PI) / 180);
        ctx.drawImage(im, -im.width / 2, -im.height / 2);
        res(c.toDataURL('image/jpeg', 0.92));
      };
      im.src = srcUrl;
    });
  }

  function applyImageToQuestion(qId, dataUrl, card) {
    const patch = (q) => {
      if (!q || String(q.id) !== String(qId)) return false;
      q.media = { type: 'image', url: dataUrl };
      q.mediaItems = [{ type: 'image', url: dataUrl }];
      q.needImage = false;
      return true;
    };
    try { if (typeof questions !== 'undefined' && Array.isArray(questions)) questions.forEach(patch); } catch (e) {}
    if (Array.isArray(window.questions)) window.questions.forEach(patch);
    try {
      if (typeof activeProjectId !== 'undefined' && typeof projects !== 'undefined') {
        const proj = projects.find((p) => String(p.id) === String(activeProjectId));
        if (proj && Array.isArray(proj.questions)) proj.questions.forEach(patch);
      }
    } catch (e) {}
    if (typeof renderBank === 'function') renderBank();
    else if (typeof renderQuestions === 'function') renderQuestions();
    else if (typeof renderQuestionList === 'function') renderQuestionList();
    card?.click();
    if (typeof saveProjects === 'function') saveProjects();
    else if (typeof persistState === 'function') persistState();
    else if (typeof saveState === 'function') saveState();
    if (typeof toast === 'function') toast('Đã cập nhật ảnh cho câu hỏi!');
  }

  function openPaperCropModal(qId, card) {
    let qMediaUrl = '';
    try {
      const list = (typeof questions !== 'undefined' && Array.isArray(questions)) ? questions : (window.questions || []);
      const hit = list.find((item) => String(item.id) === String(qId));
      qMediaUrl = hit?.media?.url || hit?.mediaItems?.[0]?.url || '';
    } catch (e) {}
    const pages = (window.__qcLastPdfPages?.length)
      ? window.__qcLastPdfPages
      : ((window.__qcLastDocxImages?.length) ? window.__qcLastDocxImages : (qMediaUrl ? [qMediaUrl] : []));
    if (!pages.length) return typeof toast === 'function' && toast('Chưa có ảnh từ PDF hoặc Word để cắt.');
    document.getElementById('qcManualCropModal')?.remove();

    let zoom = 100, rotateDeg = 0, croppedDataUrl = '';
    let magicMode = true; // true: Magic 1 chạm + kéo tự do | false: chỉ kéo thủ công
    let opMode = 'new';   // 'new' | 'add' | 'sub'
    let activeSheet = null;

    const modal = document.createElement('div');
    modal.id = 'qcManualCropModal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:310000;display:grid;place-items:center;padding:14px;background:rgba(2,6,23,.86);backdrop-filter:blur(8px)';

    const section = document.createElement('section');
    section.style.cssText = 'width:min(96vw,920px);max-height:94vh;display:flex;flex-direction:column;gap:10px;padding:16px 18px;border-radius:20px;border:1px solid color-mix(in srgb,var(--primary) 35%,var(--line));background:var(--surface);box-shadow:0 28px 90px rgba(0,0,0,.72)';
    section.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<span id="qcCropPgBadge" style="padding:3px 9px;border-radius:999px;background:color-mix(in srgb,var(--primary) 16%,transparent);color:var(--primary);font-size:11.5px;font-weight:800">Trang 1 / ' + pages.length + '</span>' +
          '<strong id="qcCropModeTitle" style="font-size:13px;color:var(--ink)">Bấm 1 chạm hoặc kéo chuột · Shift: Cộng · Alt: Trừ</strong>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap">' +
          '<button type="button" class="button button-ghost" id="qcCropMagicBtn" style="padding:5px 11px;font-size:12px;font-weight:800;border-radius:10px;border-color:#38bdf8;background:linear-gradient(135deg,#0284c7,#7c3aed);color:#fff">Cắt nhanh</button>' +
          '<button type="button" class="button button-ghost" id="qcCropAddBtn" style="padding:5px 9px;font-size:12px;font-weight:750;border-radius:10px" title="Giữ Shift + Bấm/Kéo">➕ Cộng</button>' +
          '<button type="button" class="button button-ghost" id="qcCropSubBtn" style="padding:5px 9px;font-size:12px;font-weight:750;border-radius:10px" title="Giữ Alt + Bấm/Kéo">➖ Trừ</button>' +
          '<button type="button" class="button button-ghost" id="qcCropZoomOut" style="padding:4px 8px;font-size:12px;border-radius:9px">-</button>' +
          '<span id="qcCropZoomLbl" style="font-size:11.5px;font-weight:750;min-width:38px;text-align:center">100%</span>' +
          '<button type="button" class="button button-ghost" id="qcCropZoomIn" style="padding:4px 8px;font-size:12px;border-radius:9px">+</button>' +
          '<button type="button" class="button button-ghost" id="qcCropRotate" style="padding:4px 8px;font-size:12px;border-radius:9px">Xoay</button>' +
          '<button type="button" class="button button-ghost" id="qcCropReset" style="padding:4px 8px;font-size:12px;border-radius:9px">Mặc định</button>' +
          '<button type="button" class="button button-ghost" id="qcCropClose" style="padding:4px 9px;font-size:12px;border-radius:9px;color:#fca5a5">Đóng</button>' +
        '</div>' +
      '</div>' +
      '<div id="qcCropStage" style="position:relative;overflow:auto;max-height:72vh;padding:18px 14px;border:1px solid var(--line);border-radius:14px;background:radial-gradient(circle at top,#111827,#060913);user-select:none;cursor:crosshair">' +
        '<div id="qcCropPaperStack" style="width:100%;margin:0 auto;display:grid;gap:18px"></div>' +
      '</div>' +
      '<div id="qcCropConfirmBar" hidden style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border-radius:14px;border:1px solid color-mix(in srgb,var(--primary) 35%,var(--line));background:var(--paper);flex-wrap:wrap">' +
        '<div style="display:flex;align-items:center;gap:12px">' +
          '<img id="qcCropPreviewThumb" style="max-height:66px;max-width:210px;border-radius:8px;border:1px solid var(--line);background:#fff">' +
          '<div><div style="font-size:12.5px;font-weight:750;color:var(--ink)">Xem trước vùng đã chọn</div><div style="font-size:11.5px;color:var(--muted)">Shift + Bấm/Kéo để cộng thêm · Alt + Bấm/Kéo để trừ bớt</div></div>' +
        '</div>' +
        '<div style="display:flex;gap:8px">' +
          '<button type="button" class="button button-ghost" id="qcCropRetryBtn" style="border-radius:10px">Cắt lại</button>' +
          '<button type="button" class="button button-primary" id="qcCropAcceptBtn" style="border-radius:10px;padding:0 18px">Xác nhận</button>' +
        '</div>' +
      '</div>';

    modal.append(section);
    document.body.append(modal);
    const stage = modal.querySelector('#qcCropStage');
    const paperStack = modal.querySelector('#qcCropPaperStack');
    const pgBadge = modal.querySelector('#qcCropPgBadge');
    const zoomLbl = modal.querySelector('#qcCropZoomLbl');
    const confirmBar = modal.querySelector('#qcCropConfirmBar');
    const thumb = modal.querySelector('#qcCropPreviewThumb');
    const magicBtn = modal.querySelector('#qcCropMagicBtn');
    const addBtn = modal.querySelector('#qcCropAddBtn');
    const subBtn = modal.querySelector('#qcCropSubBtn');
    const modeTitle = modal.querySelector('#qcCropModeTitle');

    const sheets = pages.map((url, idx) => {
      const sheet = document.createElement('div');
      sheet.style.cssText = 'position:relative;background:#fff;border-radius:6px;box-shadow:0 14px 38px rgba(0,0,0,.55);overflow:hidden';
      const tag = document.createElement('span');
      tag.textContent = 'Trang ' + (idx + 1);
      tag.style.cssText = 'position:absolute;top:8px;right:10px;z-index:3;padding:2px 8px;border-radius:999px;background:rgba(15,23,42,.72);color:#e2e8f0;font-size:10.5px;font-weight:700;pointer-events:none';
      const im = document.createElement('img');
      im.src = url;
      im.draggable = false;
      im.style.cssText = 'display:block;width:100%;height:auto';
      const maskCanvas = document.createElement('canvas');
      maskCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1';
      const dragBox = document.createElement('div');
      dragBox.hidden = true;
      dragBox.style.cssText = 'position:absolute;border:2px dashed #38bdf8;background:rgba(56,189,248,.16);pointer-events:none;z-index:2';
      sheet.append(tag, im, maskCanvas, dragBox);
      paperStack.append(sheet);
      return { sheet, img: im, maskCanvas, dragBox, mask: null, mw: 0, mh: 0 };
    });

    const ensureMask = (sh) => {
      const w = sh.img.naturalWidth || 1, h = sh.img.naturalHeight || 1;
      if (!sh.mask || sh.mw !== w || sh.mh !== h) {
        sh.mw = w; sh.mh = h;
        sh.mask = new Uint8Array(w * h);
        sh.maskCanvas.width = w;
        sh.maskCanvas.height = h;
      }
    };

    const clearAllMasks = () => {
      sheets.forEach((s) => {
        s.dragBox.hidden = true;
        if (s.mask) s.mask.fill(0);
        s.maskCanvas.getContext('2d').clearRect(0, 0, s.maskCanvas.width, s.maskCanvas.height);
      });
      activeSheet = null;
      croppedDataUrl = '';
      confirmBar.hidden = true;
    };

    const renderSheetSelection = (sh) => {
      ensureMask(sh);
      const w = sh.mw, h = sh.mh, m = sh.mask;
      const mctx = sh.maskCanvas.getContext('2d');
      const imgData = mctx.createImageData(w, h);
      const d = imgData.data;
      let minX = w, maxX = -1, minY = h, maxY = -1;

      for (let y = 0; y < h; y++) {
        const rowOff = y * w;
        for (let x = 0; x < w; x++) {
          const idx = rowOff + x;
          if (!m[idx]) continue;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          const isEdge = x === 0 || y === 0 || x === w - 1 || y === h - 1 || !m[idx - 1] || !m[idx + 1] || !m[idx - w] || !m[idx + w];
          const p = idx * 4;
          if (isEdge) { d[p] = 2; d[p + 1] = 132; d[p + 2] = 199; d[p + 3] = 245; }
          else { d[p] = 56; d[p + 1] = 189; d[p + 2] = 248; d[p + 3] = 48; }
        }
      }
      mctx.putImageData(imgData, 0, 0);

      if (maxX < minX || maxY < minY) {
        croppedDataUrl = '';
        confirmBar.hidden = true;
        return;
      }

      const bw = maxX - minX + 1, bh = maxY - minY + 1;
      const out = document.createElement('canvas');
      out.width = bw; out.height = bh;
      const octx = out.getContext('2d');
      octx.fillStyle = '#ffffff';
      octx.fillRect(0, 0, bw, bh);

      const tmp = document.createElement('canvas');
      tmp.width = bw; tmp.height = bh;
      const tctx = tmp.getContext('2d');
      tctx.drawImage(sh.img, minX, minY, bw, bh, 0, 0, bw, bh);
      const cropData = tctx.getImageData(0, 0, bw, bh);
      const cd = cropData.data;
      for (let yy = 0; yy < bh; yy++) {
        const srcRow = (minY + yy) * w + minX;
        const dstRow = yy * bw;
        for (let xx = 0; xx < bw; xx++) {
          if (!m[srcRow + xx]) {
            const p = (dstRow + xx) * 4;
            cd[p] = 255; cd[p + 1] = 255; cd[p + 2] = 255; cd[p + 3] = 255;
          }
        }
      }
      tctx.putImageData(cropData, 0, 0);
      octx.drawImage(tmp, 0, 0);

      croppedDataUrl = out.toDataURL('image/jpeg', 0.92);
      thumb.src = croppedDataUrl;
      confirmBar.hidden = false;
    };

    const applyRectOp = (sh, x0, y0, x1, y1, mode) => {
      if (mode === 'new' || activeSheet !== sh) clearAllMasks();
      activeSheet = sh;
      ensureMask(sh);
      const w = sh.mw, h = sh.mh, m = sh.mask;
      const rx0 = Math.max(0, Math.min(w - 1, Math.round(Math.min(x0, x1))));
      const rx1 = Math.max(0, Math.min(w - 1, Math.round(Math.max(x0, x1))));
      const ry0 = Math.max(0, Math.min(h - 1, Math.round(Math.min(y0, y1))));
      const ry1 = Math.max(0, Math.min(h - 1, Math.round(Math.max(y0, y1))));
      const val = mode === 'sub' ? 0 : 1;
      for (let y = ry0; y <= ry1; y++) {
        const off = y * w;
        for (let x = rx0; x <= rx1; x++) m[off + x] = val;
      }
      renderSheetSelection(sh);
    };

    const runMagicDetectAt = (sh, clientX, clientY, mode) => {
      const im = sh.img;
      const rect = im.getBoundingClientRect();
      if (!rect.width || !rect.height || !im.naturalWidth) return;
      const scaleX = im.naturalWidth / rect.width, scaleY = im.naturalHeight / rect.height;
      const seedX = Math.round((clientX - rect.left) * scaleX);
      const seedY = Math.round((clientY - rect.top) * scaleY);

      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = im.naturalWidth; srcCanvas.height = im.naturalHeight;
      const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
      sctx.drawImage(im, 0, 0);
      const w = srcCanvas.width, h = srcCanvas.height;
      const data = sctx.getImageData(0, 0, w, h).data;

      const isInk = (x, y) => {
        if (x < 0 || y < 0 || x >= w || y >= h) return false;
        const i = (y * w + x) * 4;
        return data[i] < 236 || data[i + 1] < 236 || data[i + 2] < 236;
      };
      const scanDir = (dx, dy, maxDist) => {
        let hit = -1;
        for (let d = 2; d <= maxDist; d++) {
          const x = seedX + dx * d, y = seedY + dy * d;
          if (x < 0 || y < 0 || x >= w || y >= h) break;
          if (isInk(x, y)) hit = d;
          else if (hit > 0 && d - hit >= 3) break;
        }
        return hit;
      };

      let startX = -1, startY = -1;
      const dL = scanDir(-1, 0, Math.round(w * 0.45));
      const dR = scanDir(1, 0, Math.round(w * 0.45));
      const dU = scanDir(0, -1, 140);
      const dD = scanDir(0, 1, 140);
      if (dL > 0 && dR > 0 && dU > 0 && dD > 0) {
        startX = seedX; startY = seedY - dU;
      } else {
        for (let r = 0; r <= 32 && startX < 0; r += 2) {
          for (let dy = -r; dy <= r && startX < 0; dy += 2) {
            for (let dx = -r; dx <= r; dx += 2) {
              if (isInk(seedX + dx, seedY + dy)) { startX = seedX + dx; startY = seedY + dy; break; }
            }
          }
        }
      }
      if (startX < 0) return typeof toast === 'function' && toast('Hãy bấm vào bên trong bảng hoặc chạm vào nét vẽ.');

      const step = 3, bridge = 11;
      const gw = Math.ceil(w / step), gh = Math.ceil(h / step);
      const visited = new Uint8Array(gw * gh);
      const qx = [Math.floor(startX / step)], qy = [Math.floor(startY / step)];
      visited[qy[0] * gw + qx[0]] = 1;
      let minX = startX, maxX = startX, minY = startY, maxY = startY, head = 0;

      while (head < qx.length) {
        const gx = qx[head], gy = qy[head++];
        const px = gx * step, py = gy * step;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
        if (maxY - minY > h * 0.45) break;
        const rCells = Math.ceil(bridge / step);
        for (let ny = gy - rCells; ny <= gy + rCells; ny++) {
          if (ny < 0 || ny >= gh) continue;
          for (let nx = gx - rCells; nx <= gx + rCells; nx++) {
            if (nx < 0 || nx >= gw) continue;
            const idx = ny * gw + nx;
            if (!visited[idx] && isInk(nx * step, ny * step)) { visited[idx] = 1; qx.push(nx); qy.push(ny); }
          }
        }
      }

      const pad = 8;
      applyRectOp(sh, minX - pad, minY - pad, maxX + pad, maxY + pad, mode);
    };
    const resolveEffectiveOp = (e) => {
      if (e.altKey) return 'sub';
      if (e.shiftKey) return 'add';
      return opMode;
    };

    const syncToolbarUi = () => {
      magicBtn.style.background = magicMode ? 'linear-gradient(135deg,#0284c7,#7c3aed)' : 'rgba(255,255,255,.04)';
      magicBtn.style.borderColor = magicMode ? '#38bdf8' : 'var(--line)';
      addBtn.style.background = opMode === 'add' ? 'rgba(16,185,129,.22)' : 'rgba(255,255,255,.04)';
      addBtn.style.borderColor = opMode === 'add' ? '#34d399' : 'var(--line)';
      addBtn.style.color = opMode === 'add' ? '#6ee7b7' : 'var(--ink)';
      subBtn.style.background = opMode === 'sub' ? 'rgba(239,68,68,.22)' : 'rgba(255,255,255,.04)';
      subBtn.style.borderColor = opMode === 'sub' ? '#f87171' : 'var(--line)';
      subBtn.style.color = opMode === 'sub' ? '#fca5a5' : 'var(--ink)';
      modeTitle.textContent = magicMode
        ? 'Bấm 1 chạm hoặc kéo chuột · Shift: Cộng · Alt: Trừ'
        : 'Kéo chuột khoanh vùng · Shift: Cộng · Alt: Trừ';
    };

    magicBtn.onclick = () => { magicMode = !magicMode; syncToolbarUi(); };
    addBtn.onclick = () => { opMode = opMode === 'add' ? 'new' : 'add'; syncToolbarUi(); };
    subBtn.onclick = () => { opMode = opMode === 'sub' ? 'new' : 'sub'; syncToolbarUi(); };

    let dragSheet = null, sx = 0, sy = 0, downX = 0, downY = 0, moved = false, downOp = 'new';

    sheets.forEach((sh) => {
      sh.sheet.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        const rect = sh.img.getBoundingClientRect();
        dragSheet = sh;
        downX = e.clientX;
        downY = e.clientY;
        moved = false;
        downOp = resolveEffectiveOp(e);
        sx = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
        sy = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
        sh.dragBox.style.borderColor = downOp === 'sub' ? '#f87171' : (downOp === 'add' ? '#34d399' : '#38bdf8');
        sh.dragBox.style.background = downOp === 'sub' ? 'rgba(239,68,68,.18)' : (downOp === 'add' ? 'rgba(16,185,129,.18)' : 'rgba(56,189,248,.16)');
        sh.dragBox.style.left = sx + 'px';
        sh.dragBox.style.top = sy + 'px';
        sh.dragBox.style.width = '0px';
        sh.dragBox.style.height = '0px';
        sh.dragBox.hidden = true;
      });
    });

    const onMove = (e) => {
      if (!dragSheet) return;
      if (!moved && Math.hypot(e.clientX - downX, e.clientY - downY) >= 6) {
        moved = true;
        dragSheet.dragBox.hidden = false;
      }
      if (!moved) return;
      const rect = dragSheet.img.getBoundingClientRect();
      const cx = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
      const cy = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
      dragSheet.dragBox.style.left = Math.min(sx, cx) + 'px';
      dragSheet.dragBox.style.top = Math.min(sy, cy) + 'px';
      dragSheet.dragBox.style.width = Math.abs(cx - sx) + 'px';
      dragSheet.dragBox.style.height = Math.abs(cy - sy) + 'px';
    };

    const onUp = (e) => {
      if (!dragSheet) return;
      const sh = dragSheet;
      dragSheet = null;
      sh.dragBox.hidden = true;

      if (!moved) {
        if (magicMode) runMagicDetectAt(sh, downX, downY, downOp);
        return;
      }

      const rect = sh.img.getBoundingClientRect();
      const bx = parseFloat(sh.dragBox.style.left);
      const by = parseFloat(sh.dragBox.style.top);
      const bw = parseFloat(sh.dragBox.style.width);
      const bh = parseFloat(sh.dragBox.style.height);
      if (bw < 10 || bh < 10 || !rect.width || !rect.height) return;
      const scaleX = sh.img.naturalWidth / rect.width;
      const scaleY = sh.img.naturalHeight / rect.height;
      applyRectOp(sh, bx * scaleX, by * scaleY, (bx + bw) * scaleX, (by + bh) * scaleY, downOp);
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (croppedDataUrl) clearAllMasks();
        else closeModal();
      } else if (e.key === 'Enter' && croppedDataUrl) {
        e.preventDefault();
        closeModal();
        applyImageToQuestion(qId, croppedDataUrl, card);
      }
    };

    stage.addEventListener('wheel', (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoom = Math.max(60, Math.min(220, zoom + (e.deltaY < 0 ? 15 : -15)));
      paperStack.style.width = zoom + '%';
      zoomLbl.textContent = zoom + '%';
    }, { passive: false });

    stage.addEventListener('scroll', () => {
      const mid = stage.getBoundingClientRect().top + stage.clientHeight * 0.4;
      let curPg = 1;
      sheets.forEach((s, idx) => {
        if (s.sheet.getBoundingClientRect().top <= mid) curPg = idx + 1;
      });
      pgBadge.textContent = 'Trang ' + curPg + ' / ' + pages.length;
    });

    const closeModal = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('keydown', onKeyDown);
      modal.remove();
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('keydown', onKeyDown);

    const applyView = async () => {
      paperStack.style.width = zoom + '%';
      zoomLbl.textContent = zoom + '%';
      clearAllMasks();
      for (let i = 0; i < sheets.length; i++) {
        sheets[i].img.src = await rotateDataUrl(pages[i], rotateDeg);
      }
    };

    modal.querySelector('#qcCropZoomIn').onclick = () => { zoom = Math.min(220, zoom + 25); paperStack.style.width = zoom + '%'; zoomLbl.textContent = zoom + '%'; };
    modal.querySelector('#qcCropZoomOut').onclick = () => { zoom = Math.max(60, zoom - 25); paperStack.style.width = zoom + '%'; zoomLbl.textContent = zoom + '%'; };
    modal.querySelector('#qcCropRotate').onclick = async () => {
      rotateDeg = (rotateDeg + 90) % 360;
      if (!confirmBar.hidden && croppedDataUrl) {
        croppedDataUrl = await rotateDataUrl(croppedDataUrl, 90);
        thumb.src = croppedDataUrl;
      } else {
        await applyView();
      }
    };
    modal.querySelector('#qcCropReset').onclick = async () => { zoom = 100; rotateDeg = 0; opMode = 'new'; syncToolbarUi(); await applyView(); };
    modal.querySelector('#qcCropClose').onclick = closeModal;
    modal.querySelector('#qcCropRetryBtn').onclick = () => clearAllMasks();
    modal.querySelector('#qcCropAcceptBtn').onclick = () => {
      if (!croppedDataUrl) return;
      closeModal();
      applyImageToQuestion(qId, croppedDataUrl, card);
    };
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.qc-manual-crop-btn');
    if (!btn) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const card = btn.closest('.question-item');
    const qId = card?.dataset?.questionId || '';
    openPaperCropModal(qId, card);
  }, true);
})();
