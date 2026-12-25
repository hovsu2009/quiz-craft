(function () {
  if (window.__qcCropProReady) return;
  window.__qcCropProReady = true;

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
    const newMedia = { type: 'image', url: dataUrl };
    let updated = false;

    const patch = (q) => {
      if (!q || String(q.id) !== String(qId)) return false;
      q.media = newMedia;
      q.mediaItems = [newMedia];
      q.needImage = false;
      updated = true;
      return true;
    };

    try { if (typeof questions !== 'undefined' && Array.isArray(questions)) questions.forEach(patch); } catch (e) {}
    if (Array.isArray(window.questions)) window.questions.forEach(patch);
    try {
      if (typeof projects !== 'undefined' && Array.isArray(projects)) {
        projects.forEach((p) => { if (Array.isArray(p?.questions)) p.questions.forEach(patch); });
      }
    } catch (e) {}

    // Nếu câu hỏi đang mở sẵn trong khung soạn thảo bên trái, cập nhật luôn biến nháp & preview
    try {
      if (typeof editingQuestionId !== 'undefined' && String(editingQuestionId) === String(qId)) {
        if (typeof currentQuestionMedia !== 'undefined') currentQuestionMedia = newMedia;
        if (typeof currentQuestionMediaItems !== 'undefined') currentQuestionMediaItems = [newMedia];
        if (typeof renderQuestionMediaPreview === 'function') renderQuestionMediaPreview();
      }
    } catch (e) {}

    if (typeof save === 'function') void save();
    else if (typeof saveProjects === 'function') saveProjects();
    else if (typeof persistState === 'function') persistState();
    else if (typeof saveState === 'function') saveState();

    if (typeof renderBank === 'function') renderBank();
    else if (typeof renderQuestions === 'function') renderQuestions();
    else if (typeof renderQuestionList === 'function') renderQuestionList();

    setTimeout(() => {
      const freshCard = document.querySelector(`.question-item[data-question-id="${CSS.escape(String(qId))}"]`);
      if (freshCard) {
        const editBtn = [...freshCard.querySelectorAll('button')].find((b) => /^Sửa$/i.test((b.textContent || '').trim()));
        if (editBtn) editBtn.click();
        else freshCard.click();
      }
    }, 30);

    if (typeof toast === 'function') {
      toast(updated ? '✅ Đã lưu ảnh vào câu hỏi!' : '⚠️ Không tìm thấy ID câu hỏi để lưu ảnh.');
    }
  }

  function openProCropModal(qId, card) {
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
    let magicMode = true, opMode = 'new', modKeyOp = '';

    const modal = document.createElement('div');
    modal.id = 'qcManualCropModal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:320000;display:flex;align-items:stretch;justify-content:center;gap:12px;padding:12px;box-sizing:border-box;background:rgba(2,6,23,.92)';

    const section = document.createElement('section');
    section.style.cssText = 'position:relative;flex:1 1 auto;min-width:0;max-width:1040px;height:100%;display:flex;flex-direction:column;overflow:hidden;border-radius:20px;border:1px solid rgba(148,163,184,.2);background:linear-gradient(180deg,#0f172a,#090e1a);box-shadow:0 32px 100px rgba(0,0,0,.78),inset 0 1px 0 rgba(255,255,255,.08)';
    section.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:11px 16px;border-bottom:1px solid rgba(148,163,184,.14);background:rgba(15,23,42,.88);backdrop-filter:blur(10px);flex:none">' +
        '<div style="display:flex;align-items:center;gap:10px;min-width:0">' +
          '<span id="qcCropPgBadge" style="padding:4px 11px;border-radius:999px;background:rgba(56,189,248,.14);border:1px solid rgba(56,189,248,.32);color:#7dd3fc;font-size:11.5px;font-weight:800;letter-spacing:.02em;flex:none">Trang 1 / ' + pages.length + '</span>' +
          '<span id="qcCropModeTitle" style="font-size:12px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><kbd style="padding:1px 5px;border-radius:5px;background:rgba(255,255,255,.08);color:#e2e8f0;font-size:10.5px">Ctrl</kbd> Cộng &nbsp;·&nbsp; <kbd style="padding:1px 5px;border-radius:5px;background:rgba(255,255,255,.08);color:#e2e8f0;font-size:10.5px">Alt</kbd> Trừ</span>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex:none">' +
          '<div style="display:inline-flex;align-items:center;gap:3px;padding:3px;border-radius:12px;background:rgba(2,6,23,.55);border:1px solid rgba(148,163,184,.15)">' +
            '<button type="button" id="qcCropMagicBtn" style="height:28px;padding:0 11px;border:1px solid #38bdf8;border-radius:9px;background:linear-gradient(135deg,#0284c7,#7c3aed);color:#fff;font-size:11.5px;font-weight:800;cursor:pointer">✨ Cắt nhanh</button>' +
            '<button type="button" id="qcCropAddBtn" style="height:28px;padding:0 10px;border:1px solid transparent;border-radius:9px;background:transparent;color:#cbd5e1;font-size:11.5px;font-weight:750;cursor:pointer">+ Cộng</button>' +
            '<button type="button" id="qcCropSubBtn" style="height:28px;padding:0 10px;border:1px solid transparent;border-radius:9px;background:transparent;color:#cbd5e1;font-size:11.5px;font-weight:750;cursor:pointer">- Trừ</button>' +
          '</div>' +
          '<div style="display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:12px;background:rgba(2,6,23,.55);border:1px solid rgba(148,163,184,.15)">' +
            '<button type="button" id="qcCropZoomOut" style="width:26px;height:28px;border:0;border-radius:8px;background:transparent;color:#cbd5e1;font-size:13px;font-weight:800;cursor:pointer" title="Thu nhỏ">−</button>' +
            '<span id="qcCropZoomLbl" style="font-size:11px;font-weight:800;color:#e2e8f0;min-width:38px;text-align:center">100%</span>' +
            '<button type="button" id="qcCropZoomIn" style="width:26px;height:28px;border:0;border-radius:8px;background:transparent;color:#cbd5e1;font-size:13px;font-weight:800;cursor:pointer" title="Phóng to">+</button>' +
            '<span style="width:1px;height:14px;background:rgba(148,163,184,.2);margin:0 2px"></span>' +
            '<button type="button" id="qcCropRotate" style="height:28px;padding:0 9px;border:0;border-radius:8px;background:transparent;color:#cbd5e1;font-size:11.5px;font-weight:700;cursor:pointer">↻ Xoay</button>' +
            '<button type="button" id="qcCropReset" style="height:28px;padding:0 9px;border:0;border-radius:8px;background:transparent;color:#94a3b8;font-size:11.5px;font-weight:700;cursor:pointer">Đặt lại</button>' +
          '</div>' +
          '<button type="button" id="qcCropClose" style="width:32px;height:32px;border:1px solid rgba(248,113,113,.3);border-radius:10px;background:rgba(239,68,68,.12);color:#fca5a5;font-size:16px;font-weight:800;line-height:1;cursor:pointer" title="Đóng (Esc)">×</button>' +
        '</div>' +
      '</div>' +
      '<div id="qcCropStage" style="position:relative;flex:1;overflow:auto;padding:22px 18px 40px;background:radial-gradient(circle at 50% 0%,#131c31,#050811 72%);user-select:none;cursor:crosshair">' +
        '<div id="qcCropPaperStack" style="width:100%;max-width:860px;margin:0 auto;display:grid;gap:22px"></div>' +
      '</div>';

    const sidePreview = document.createElement('aside');
    sidePreview.id = 'qcCropConfirmBar';
    sidePreview.hidden = true;
    sidePreview.style.cssText = 'width:260px;flex:none;align-self:flex-end;margin-bottom:2vh;display:flex;flex-direction:column;gap:12px;padding:14px;border-radius:20px;border:1px solid rgba(56,189,248,.42);background:linear-gradient(180deg,rgba(15,23,42,.96),rgba(9,14,26,.98));backdrop-filter:blur(14px);box-shadow:0 24px 64px rgba(0,0,0,.78),inset 0 1px 0 rgba(255,255,255,.08)';
    sidePreview.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px">' +
        '<span style="font-size:12px;font-weight:800;color:#e2e8f0">Xem trước ảnh cắt</span>' +
        '<span style="font-size:10.5px;color:#7dd3fc;font-weight:700">Bấm ảnh để phóng to</span>' +
      '</div>' +
      '<div id="qcCropThumbBox" title="Bấm để xem ảnh phóng to" style="position:relative;padding:8px;border-radius:12px;background:#fff;border:1px solid rgba(148,163,184,.35);display:grid;place-items:center;min-height:110px;max-height:260px;overflow:hidden;cursor:zoom-in">' +
        '<img id="qcCropPreviewThumb" style="display:block;max-width:100%;max-height:240px;border-radius:6px;object-fit:contain">' +
        '<span style="position:absolute;right:7px;bottom:7px;padding:2px 7px;border-radius:7px;background:rgba(15,23,42,.78);color:#fff;font-size:10px;font-weight:750;pointer-events:none">🔍 Phóng to</span>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1.25fr;gap:8px">' +
        '<button type="button" id="qcCropRetryBtn" style="height:34px;border-radius:10px;border:1px solid rgba(148,163,184,.28);background:rgba(255,255,255,.06);color:#cbd5e1;font-size:12px;font-weight:750;cursor:pointer">Cắt lại</button>' +
        '<button type="button" id="qcCropAcceptBtn" style="height:34px;border-radius:10px;border:0;background:linear-gradient(135deg,#0ea5e9,#2563eb);color:#fff;font-size:12px;font-weight:800;box-shadow:0 6px 18px rgba(14,165,233,.4);cursor:pointer">✓ Xác nhận</button>' +
      '</div>';

    modal.append(section, sidePreview);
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
      tag.style.cssText = 'position:absolute;top:8px;right:10px;z-index:4;padding:2px 8px;border-radius:999px;background:rgba(15,23,42,.72);color:#e2e8f0;font-size:10.5px;font-weight:700;pointer-events:none';
      const im = document.createElement('img');
      im.src = url;
      im.draggable = false;
      im.style.cssText = 'display:block;width:100%;height:auto';
      const maskCanvas = document.createElement('canvas');
      maskCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1';
      const hoverBox = document.createElement('div');
      hoverBox.hidden = true;
      hoverBox.style.cssText = 'position:absolute;border:1.5px solid #a855f7;background:rgba(168,85,247,.10);border-radius:5px;pointer-events:none;z-index:2;will-change:left,top,width,height';
      const dragBox = document.createElement('div');
      dragBox.hidden = true;
      dragBox.style.cssText = 'position:absolute;border:2px solid #38bdf8;background:rgba(56,189,248,.16);pointer-events:none;z-index:3';
      sheet.append(tag, im, maskCanvas, hoverBox, dragBox);
      paperStack.append(sheet);
      return { sheet, img: im, maskCanvas, hoverBox, dragBox, mask: null, mw: 0, mh: 0, scanCache: null };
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
        s.hoverBox.hidden = true;
        if (s.mask) s.mask.fill(0);
        s.maskCanvas.getContext('2d').clearRect(0, 0, s.maskCanvas.width, s.maskCanvas.height);
      });
      croppedDataUrl = '';
      confirmBar.hidden = true;
    };

    const extractSheetIslands = (sh) => {
      ensureMask(sh);
      const w = sh.mw, h = sh.mh, m = sh.mask;
      const mctx = sh.maskCanvas.getContext('2d');
      const imgData = mctx.createImageData(w, h);
      const d = imgData.data;
      let hasAny = false;

      for (let y = 0; y < h; y++) {
        const rowOff = y * w;
        for (let x = 0; x < w; x++) {
          const idx = rowOff + x;
          if (!m[idx]) continue;
          hasAny = true;
          const isEdge = x === 0 || y === 0 || x === w - 1 || y === h - 1 || !m[idx - 1] || !m[idx + 1] || !m[idx - w] || !m[idx + w];
          const p = idx * 4;
          if (isEdge) { d[p] = 2; d[p + 1] = 132; d[p + 2] = 199; d[p + 3] = 245; }
          else { d[p] = 56; d[p + 1] = 189; d[p + 2] = 248; d[p + 3] = 48; }
        }
      }
      mctx.putImageData(imgData, 0, 0);
      if (!hasAny) return [];

      // Gom nhóm theo khoảng cách rộng (step = 8, lân cận 4 ô ~ 32px) để giữ trọn sơ đồ & nhãn chú thích thành 1 khối thống nhất
      const step = 8;
      const gw = Math.ceil(w / step), gh = Math.ceil(h / step);
      const grid = new Uint8Array(gw * gh);
      for (let y = 0; y < h; y += step) {
        const gy = (y / step) | 0;
        const rowOff = y * w;
        for (let x = 0; x < w; x += step) {
          if (m[rowOff + x]) grid[gy * gw + ((x / step) | 0)] = 1;
        }
      }

      const visited = new Uint8Array(gw * gh);
      const rawBoxes = [];
      for (let gy = 0; gy < gh; gy++) {
        for (let gx = 0; gx < gw; gx++) {
          const startIdx = gy * gw + gx;
          if (!grid[startIdx] || visited[startIdx]) continue;
          visited[startIdx] = 1;
          const qx = [gx], qy = [gy];
          let minGx = gx, maxGx = gx, minGy = gy, maxGy = gy, head = 0;
          while (head < qx.length) {
            const cx = qx[head], cy = qy[head++];
            if (cx < minGx) minGx = cx;
            if (cx > maxGx) maxGx = cx;
            if (cy < minGy) minGy = cy;
            if (cy > maxGy) maxGy = cy;
            for (let ny = cy - 4; ny <= cy + 4; ny++) {
              if (ny < 0 || ny >= gh) continue;
              for (let nx = cx - 4; nx <= cx + 4; nx++) {
                if (nx < 0 || nx >= gw) continue;
                const nIdx = ny * gw + nx;
                if (!visited[nIdx] && grid[nIdx]) {
                  visited[nIdx] = 1;
                  qx.push(nx); qy.push(ny);
                }
              }
            }
          }
          const sx0 = Math.max(0, minGx * step - step);
          const sy0 = Math.max(0, minGy * step - step);
          const sx1 = Math.min(w - 1, (maxGx + 1) * step + step);
          const sy1 = Math.min(h - 1, (maxGy + 1) * step + step);
          let rx0 = w, rx1 = -1, ry0 = h, ry1 = -1;
          for (let yy = sy0; yy <= sy1; yy++) {
            const rOff = yy * w;
            for (let xx = sx0; xx <= sx1; xx++) {
              if (!m[rOff + xx]) continue;
              if (xx < rx0) rx0 = xx;
              if (xx > rx1) rx1 = xx;
              if (yy < ry0) ry0 = yy;
              if (yy > ry1) ry1 = yy;
            }
          }
          if (rx1 >= rx0 && ry1 >= ry0) rawBoxes.push({ x0: rx0, y0: ry0, x1: rx1, y1: ry1 });
        }
      }

      rawBoxes.sort((a, b) => (Math.abs(a.y0 - b.y0) > 18 ? a.y0 - b.y0 : a.x0 - b.x0));

      return rawBoxes.map((b) => {
        const bw = b.x1 - b.x0 + 1, bh = b.y1 - b.y0 + 1;
        const tmp = document.createElement('canvas');
        tmp.width = bw; tmp.height = bh;
        const tctx = tmp.getContext('2d');
        tctx.fillStyle = '#ffffff';
        tctx.fillRect(0, 0, bw, bh);
        tctx.drawImage(sh.img, b.x0, b.y0, bw, bh, 0, 0, bw, bh);
        return { cvs: tmp, x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 };
      });
    };

    const renderAllSelections = () => {
      const allPieces = [];
      sheets.forEach((sh, pageIdx) => {
        const pieces = extractSheetIslands(sh);
        pieces.forEach((item) => allPieces.push({ ...item, pageIdx }));
      });

      if (!allPieces.length) {
        croppedDataUrl = '';
        confirmBar.hidden = true;
        return;
      }

      const colGap = 24;
      const rowGap = 14;

      // Chỉ gom vào cùng 1 hàng ngang nếu các mảnh nằm cùng trang và có tọa độ dọc y ngang hàng nhau
      const rows = [];
      allPieces.forEach((item) => {
        const lastRow = rows[rows.length - 1];
        const overlapY = lastRow
          ? Math.min(lastRow.y1, item.y1) - Math.max(lastRow.y0, item.y0)
          : -1;
        const minH = lastRow
          ? Math.min(lastRow.y1 - lastRow.y0, item.y1 - item.y0)
          : 0;
        const sameHorizontalLine =
          lastRow &&
          lastRow.pageIdx === item.pageIdx &&
          (Math.abs(lastRow.y0 - item.y0) <= 22 || (minH > 0 && overlapY >= minH * 0.45));

        if (sameHorizontalLine) {
          lastRow.entries.push(item);
          lastRow.y0 = Math.min(lastRow.y0, item.y0);
          lastRow.y1 = Math.max(lastRow.y1, item.y1);
        } else {
          rows.push({
            pageIdx: item.pageIdx,
            y0: item.y0,
            y1: item.y1,
            entries: [item]
          });
        }
      });

      // Sắp xếp từng hàng ngang từ trái sang phải (A -> B -> C -> D) dù chọn theo thứ tự nào
      rows.forEach((row) => {
        row.entries.sort((a, b) => a.x0 - b.x0);
        row.width = row.entries.reduce((sum, e) => sum + e.cvs.width, 0) + colGap * (row.entries.length - 1);
        row.height = Math.max(...row.entries.map((e) => e.cvs.height));
      });

      const totalW = Math.max(...rows.map((r) => r.width));
      const totalH = rows.reduce((sum, r) => sum + r.height, 0) + rowGap * (rows.length - 1);
      const out = document.createElement('canvas');
      out.width = totalW;
      out.height = totalH;
      const octx = out.getContext('2d');
      octx.fillStyle = '#ffffff';
      octx.fillRect(0, 0, totalW, totalH);

      let curY = 0;
      rows.forEach((row, rIdx) => {
        let curX = 0;
        row.entries.forEach((entry) => {
          const piece = entry.cvs;
          const offsetY = Math.round((row.height - piece.height) / 2);
          octx.drawImage(piece, curX, curY + offsetY);
          curX += piece.width + colGap;
        });

        curY += row.height + rowGap;
      });

      croppedDataUrl = out.toDataURL('image/jpeg', 0.92);
      thumb.src = croppedDataUrl;
      confirmBar.hidden = false;
    };

    const applyRectOp = (sh, x0, y0, x1, y1, mode) => {
      if (mode === 'new') clearAllMasks();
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
      renderAllSelections();
    };

    const getScanCache = (sh) => {
      const im = sh.img;
      if (!im.naturalWidth || !im.naturalHeight) return null;
      if (sh.scanCache && sh.scanCache.src === im.src) return sh.scanCache;
      const ratio = 0.35;
      const sw = Math.max(1, Math.round(im.naturalWidth * ratio));
      const shH = Math.max(1, Math.round(im.naturalHeight * ratio));
      const c = document.createElement('canvas');
      c.width = sw; c.height = shH;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(im, 0, 0, sw, shH);
      const data = ctx.getImageData(0, 0, sw, shH).data;
      const ink = new Uint8Array(sw * shH);
      for (let i = 0, p = 0; i < ink.length; i++, p += 4) {
        if (data[p] < 238 || data[p + 1] < 238 || data[p + 2] < 238) ink[i] = 1;
      }
      sh.scanCache = { src: im.src, sw, sh: shH, ratio, ink, visited: new Uint8Array(sw * shH) };
      return sh.scanCache;
    };

    const detectMagicBounds = (sh, clientX, clientY, mode) => {
      const im = sh.img;
      const rect = im.getBoundingClientRect();
      const cache = getScanCache(sh);
      if (!rect.width || !rect.height || !cache) return null;
      const { sw, sh: shH, ratio, ink } = cache;
      const seedX = Math.round(((clientX - rect.left) / rect.width) * sw);
      const seedY = Math.round(((clientY - rect.top) / rect.height) * shH);
      if (seedX < 0 || seedY < 0 || seedX >= sw || seedY >= shH) return null;

      const isInk = (x, y) => x >= 0 && y >= 0 && x < sw && y < shH && ink[y * sw + x] === 1;
      const scanDir = (dx, dy, maxDist) => {
        let hit = -1;
        for (let d = 1; d <= maxDist; d++) {
          const x = seedX + dx * d, y = seedY + dy * d;
          if (x < 0 || y < 0 || x >= sw || y >= shH) break;
          if (isInk(x, y)) hit = d;
          else if (hit > 0 && d - hit >= 2) break;
        }
        return hit;
      };

      let startX = -1, startY = -1;
      const dL = scanDir(-1, 0, Math.round(sw * 0.45));
      const dR = scanDir(1, 0, Math.round(sw * 0.45));
      const dU = scanDir(0, -1, 52);
      const dD = scanDir(0, 1, 52);
      if (mode !== 'sub' && dL > 0 && dR > 0 && dU > 0 && dD > 0 && dU <= 28 && dD <= 28) {
        startX = seedX; startY = seedY - dU;
      } else {
        for (let r = 0; r <= 2 && startX < 0; r++) {
          for (let dy = -r; dy <= r && startX < 0; dy++) {
            for (let dx = -r; dx <= r; dx++) {
              if (isInk(seedX + dx, seedY + dy)) { startX = seedX + dx; startY = seedY + dy; break; }
            }
          }
        }
      }
      if (startX < 0) return null;

      const bridge = mode === 'sub' ? 2 : 4;
      const visited = cache.visited;
      visited.fill(0);
      const qx = [startX], qy = [startY];
      visited[startY * sw + startX] = 1;
      let minX = startX, maxX = startX, minY = startY, maxY = startY, head = 0;

      while (head < qx.length) {
        const gx = qx[head], gy = qy[head++];
        if (gx < minX) minX = gx;
        if (gx > maxX) maxX = gx;
        if (gy < minY) minY = gy;
        if (gy > maxY) maxY = gy;
        if (maxY - minY > shH * 0.45) break;

        for (let ny = gy - bridge; ny <= gy + bridge; ny++) {
          if (ny < 0 || ny >= shH) continue;
          const rowOff = ny * sw;
          for (let nx = gx - bridge; nx <= gx + bridge; nx++) {
            if (nx < 0 || nx >= sw) continue;
            const idx = rowOff + nx;
            if (!visited[idx] && ink[idx]) { visited[idx] = 1; qx.push(nx); qy.push(ny); }
          }
        }
      }

      const pad = 8;
      return { x0: (minX / ratio) - pad, y0: (minY / ratio) - pad, x1: (maxX / ratio) + pad, y1: (maxY / ratio) + pad };
    };

    // Magic Selection kiểu Photoshop: Kéo chuột chạm vào phần tử nào thì tự động lan tỏa & bo trọn phần tử đó
    const detectMagicDragObjects = (sh, x0, y0, x1, y1, mode) => {
      const cache = getScanCache(sh);
      if (!cache) return [{ x0, y0, x1, y1 }];
      const { sw, sh: shH, ratio, ink } = cache;
      const sx0 = Math.max(0, Math.floor(Math.min(x0, x1) * ratio));
      const sx1 = Math.min(sw - 1, Math.ceil(Math.max(x0, x1) * ratio));
      const sy0 = Math.max(0, Math.floor(Math.min(y0, y1) * ratio));
      const sy1 = Math.min(shH - 1, Math.ceil(Math.max(y0, y1) * ratio));

      const visited = cache.visited;
      visited.fill(0);
      const bridgeX = mode === 'sub' ? 2 : 14;
      const bridgeY = 2;
      const objects = [];

      for (let y = sy0; y <= sy1; y++) {
        const rowOff = y * sw;
        for (let x = sx0; x <= sx1; x++) {
          const startIdx = rowOff + x;
          if (!ink[startIdx] || visited[startIdx]) continue;
          visited[startIdx] = 1;

          const qx = [x], qy = [y];
          let minX = x, maxX = x, minY = y, maxY = y, head = 0;

          while (head < qx.length) {
            const cx = qx[head], cy = qy[head++];
            if (cx < minX) minX = cx;
            if (cx > maxX) maxX = cx;
            if (cy < minY) minY = cy;
            if (cy > maxY) maxY = cy;

            for (let ny = cy - bridgeY; ny <= cy + bridgeY; ny++) {
              if (ny < 0 || ny >= shH) continue;
              const nRow = ny * sw;
              for (let nx = cx - bridgeX; nx <= cx + bridgeX; nx++) {
                if (nx < 0 || nx >= sw) continue;
                const nIdx = nRow + nx;
                if (!visited[nIdx] && ink[nIdx]) {
                  visited[nIdx] = 1;
                  qx.push(nx); qy.push(ny);
                }
              }
            }
          }

          const pad = 7;
          objects.push({
            x0: Math.max(0, (minX / ratio) - pad),
            y0: Math.max(0, (minY / ratio) - pad),
            x1: Math.min(sh.img.naturalWidth, (maxX / ratio) + pad),
            y1: Math.min(sh.img.naturalHeight, (maxY / ratio) + pad)
          });
        }
      }
      return objects;
    };

    const resolveEffectiveOp = (e) => {
      if (e.altKey) return 'sub';
      if (e.ctrlKey || e.shiftKey) return 'add';
      return opMode;
    };

    const syncToolbarUi = () => {
      const activeOp = modKeyOp || opMode;
      magicBtn.style.background = magicMode ? 'linear-gradient(135deg,#0284c7,#7c3aed)' : 'transparent';
      magicBtn.style.borderColor = magicMode ? '#38bdf8' : 'transparent';
      magicBtn.style.color = magicMode ? '#ffffff' : '#94a3b8';
      addBtn.style.background = activeOp === 'add' ? 'rgba(16,185,129,.24)' : 'transparent';
      addBtn.style.borderColor = activeOp === 'add' ? '#34d399' : 'transparent';
      addBtn.style.color = activeOp === 'add' ? '#6ee7b7' : '#cbd5e1';
      addBtn.style.boxShadow = activeOp === 'add' ? '0 0 12px rgba(52,211,153,.4)' : 'none';
      subBtn.style.background = activeOp === 'sub' ? 'rgba(239,68,68,.24)' : 'transparent';
      subBtn.style.borderColor = activeOp === 'sub' ? '#f87171' : 'transparent';
      subBtn.style.color = activeOp === 'sub' ? '#fca5a5' : '#cbd5e1';
      subBtn.style.boxShadow = activeOp === 'sub' ? '0 0 12px rgba(248,113,113,.4)' : 'none';
    };

    magicBtn.onclick = () => { magicMode = !magicMode; syncToolbarUi(); };
    addBtn.onclick = () => { opMode = opMode === 'add' ? 'new' : 'add'; syncToolbarUi(); };
    subBtn.onclick = () => { opMode = opMode === 'sub' ? 'new' : 'sub'; syncToolbarUi(); };

    let dragSheet = null, startNormX = 0, startNormY = 0, lastClientX = 0, lastClientY = 0, downX = 0, downY = 0, moved = false, downOp = 'new';
    let hoverRaf = 0, dragRaf = 0;
    const hideAllHoverBoxes = () => sheets.forEach((s) => { s.hoverBox.hidden = true; });

    const paintDragPreview = () => {
      dragRaf = 0;
      if (!dragSheet || !moved) return;
      const rect = dragSheet.img.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const sx = startNormX * rect.width;
      const sy = startNormY * rect.height;
      const cx = Math.max(0, Math.min(rect.width, lastClientX - rect.left));
      const cy = Math.max(0, Math.min(rect.height, lastClientY - rect.top));
      dragSheet.dragBox.style.borderStyle = magicMode ? 'dashed' : 'solid';
      dragSheet.dragBox.style.transform = `translate3d(${Math.min(sx, cx)}px, ${Math.min(sy, cy)}px, 0)`;
      dragSheet.dragBox.style.width = Math.abs(cx - sx) + 'px';
      dragSheet.dragBox.style.height = Math.abs(cy - sy) + 'px';
    };

    sheets.forEach((sh) => {
      sh.dragBox.style.left = '0px';
      sh.dragBox.style.top = '0px';
      sh.dragBox.style.willChange = 'transform, width, height';
      sh.sheet.addEventListener('mousemove', (e) => {
        if (dragSheet || !magicMode) { sh.hoverBox.hidden = true; sh._lastHover = null; return; }
        const clientX = e.clientX, clientY = e.clientY, effOp = resolveEffectiveOp(e);
        if (hoverRaf) return;
        hoverRaf = requestAnimationFrame(() => {
          hoverRaf = 0;
          if (dragSheet || !magicMode) return;
          const rect = sh.img.getBoundingClientRect();
          if (!rect.width || !sh.img.naturalWidth) { sh.hoverBox.hidden = true; return; }
          const natX = ((clientX - rect.left) / rect.width) * sh.img.naturalWidth;
          const natY = ((clientY - rect.top) / rect.height) * sh.img.naturalHeight;

          let b = null;
          if (
            sh._lastHover &&
            sh._lastHover.op === effOp &&
            effOp !== 'sub' &&
            natX >= sh._lastHover.x0 &&
            natX <= sh._lastHover.x1 &&
            natY >= sh._lastHover.y0 &&
            natY <= sh._lastHover.y1
          ) {
            b = sh._lastHover;
          } else {
            const detected = detectMagicBounds(sh, clientX, clientY, effOp);
            if (detected) b = { ...detected, op: effOp };
            sh._lastHover = b;
          }

          if (!b) { sh.hoverBox.hidden = true; return; }
          const scaleX = rect.width / sh.img.naturalWidth;
          const scaleY = rect.height / sh.img.naturalHeight;
          sh.hoverBox.style.borderColor = effOp === 'sub' ? '#f87171' : (effOp === 'add' ? '#34d399' : '#a855f7');
          sh.hoverBox.style.background = effOp === 'sub' ? 'rgba(239,68,68,.14)' : (effOp === 'add' ? 'rgba(16,185,129,.14)' : 'rgba(168,85,247,.12)');
          sh.hoverBox.style.left = Math.max(0, b.x0 * scaleX) + 'px';
          sh.hoverBox.style.top = Math.max(0, b.y0 * scaleY) + 'px';
          sh.hoverBox.style.width = Math.min(rect.width, (b.x1 - b.x0) * scaleX) + 'px';
          sh.hoverBox.style.height = Math.min(rect.height, (b.y1 - b.y0) * scaleY) + 'px';
          sh.hoverBox.hidden = false;
        });
      });
      sh.sheet.addEventListener('mouseleave', () => { sh.hoverBox.hidden = true; sh._lastHover = null; });
      sh.sheet.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        hideAllHoverBoxes();
        const r = sh.img.getBoundingClientRect();
        if (!r.width || !r.height) return;
        dragSheet = sh;
        downX = lastClientX = e.clientX;
        downY = lastClientY = e.clientY;
        moved = false;
        downOp = resolveEffectiveOp(e);
        startNormX = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        startNormY = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
        sh.dragBox.style.borderColor = downOp === 'sub' ? '#f87171' : (downOp === 'add' ? '#34d399' : '#38bdf8');
        sh.dragBox.style.background = downOp === 'sub' ? 'rgba(239,68,68,.18)' : (downOp === 'add' ? 'rgba(16,185,129,.18)' : 'rgba(56,189,248,.16)');
        sh.dragBox.hidden = true;
      });
    });

    const onMove = (e) => {
      if (!dragSheet) return;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      if (!moved && Math.hypot(lastClientX - downX, lastClientY - downY) >= 5) {
        moved = true;
        dragSheet.dragBox.hidden = false;
      }
      if (moved && !dragRaf) dragRaf = requestAnimationFrame(paintDragPreview);
    };

    const onUp = (e) => {
      if (!dragSheet) return;
      const sh = dragSheet;
      dragSheet = null;
      if (dragRaf) { cancelAnimationFrame(dragRaf); dragRaf = 0; }
      sh.dragBox.hidden = true;

      if (e && typeof e.clientX === 'number') {
        lastClientX = e.clientX;
        lastClientY = e.clientY;
      }

      if (!moved) {
        if (magicMode) {
          const b = detectMagicBounds(sh, downX, downY, downOp);
          if (!b) return typeof toast === 'function' && toast('Hãy đưa chuột vào bảng hoặc nét vẽ rồi bấm.');
          applyRectOp(sh, b.x0, b.y0, b.x1, b.y1, downOp);
        }
        return;
      }

      const rect = sh.img.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const endNormX = Math.max(0, Math.min(1, (lastClientX - rect.left) / rect.width));
      const endNormY = Math.max(0, Math.min(1, (lastClientY - rect.top) / rect.height));
      const w = sh.img.naturalWidth || 1;
      const h = sh.img.naturalHeight || 1;
      const x0 = startNormX * w, y0 = startNormY * h;
      const x1 = endNormX * w, y1 = endNormY * h;
      if (Math.abs(x1 - x0) < 8 || Math.abs(y1 - y0) < 8) return;

      // Khi bật ✨ Cắt nhanh: tự động dò và bo trọn mọi phần tử chạm vào vùng kéo chuột
      requestAnimationFrame(() => {
        if (!magicMode) {
          applyRectOp(sh, x0, y0, x1, y1, downOp);
          return;
        }
        const objs = detectMagicDragObjects(sh, x0, y0, x1, y1, downOp);
        if (!objs.length) {
          if (typeof toast === 'function') toast('Không có phần tử nào trong vùng vừa kéo.');
          return;
        }
        if (downOp === 'new') clearAllMasks();
        ensureMask(sh);
        const val = downOp === 'sub' ? 0 : 1;
        // Khi chọn mới hoặc cộng thêm: gộp tất cả phần tử chạm vào thành 1 khung bao thống nhất
        // (không bị chia nhỏ từng dòng và tự động ôm trọn cả dòng ngắn thụt lề bên trong)
        const targetBoxes = downOp === 'sub'
          ? objs
          : [{
              x0: Math.min(...objs.map((b) => b.x0)),
              y0: Math.min(...objs.map((b) => b.y0)),
              x1: Math.max(...objs.map((b) => b.x1)),
              y1: Math.max(...objs.map((b) => b.y1))
            }];
        targetBoxes.forEach((b) => {
          const rx0 = Math.max(0, Math.min(sh.mw - 1, Math.round(b.x0)));
          const rx1 = Math.max(0, Math.min(sh.mw - 1, Math.round(b.x1)));
          const ry0 = Math.max(0, Math.min(sh.mh - 1, Math.round(b.y0)));
          const ry1 = Math.max(0, Math.min(sh.mh - 1, Math.round(b.y1)));
          for (let yy = ry0; yy <= ry1; yy++) {
            const off = yy * sh.mw;
            for (let xx = rx0; xx <= rx1; xx++) sh.mask[off + xx] = val;
          }
        });
        renderAllSelections();
      });
    };

    let activePageIdx = 0;
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'a') {
        e.preventDefault();
        e.stopPropagation();
        const targetSh = dragSheet || sheets[activePageIdx] || sheets[0];
        if (!targetSh) return;
        const w = targetSh.img.naturalWidth || 1;
        const h = targetSh.img.naturalHeight || 1;
        modKeyOp = '';
        syncToolbarUi();
        applyRectOp(targetSh, 0, 0, w, h, 'new');
        if (typeof toast === 'function') toast('Đã chọn toàn bộ Trang ' + (sheets.indexOf(targetSh) + 1));
        return;
      }
      if (e.key === 'Alt') { e.preventDefault(); modKeyOp = 'sub'; syncToolbarUi(); }
      else if (e.key === 'Control' || e.key === 'Shift') { modKeyOp = 'add'; syncToolbarUi(); }
      else if (e.key === 'Escape') {
        if (croppedDataUrl) clearAllMasks();
        else closeModal();
      } else if (e.key === 'Enter' && croppedDataUrl) {
        e.preventDefault();
        closeModal();
        applyImageToQuestion(qId, croppedDataUrl, card);
      }
    };
    const onKeyUp = (e) => {
      if (e.key === 'Alt' || e.key === 'Control' || e.key === 'Shift') {
        modKeyOp = e.altKey ? 'sub' : ((e.ctrlKey || e.shiftKey) ? 'add' : '');
        syncToolbarUi();
      }
    };
    const onWinBlur = () => { if (modKeyOp) { modKeyOp = ''; syncToolbarUi(); } };

    stage.addEventListener('wheel', (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoom = Math.max(60, Math.min(220, zoom + (e.deltaY < 0 ? 15 : -15)));
      paperStack.style.width = zoom + '%';
      zoomLbl.textContent = zoom + '%';
      if (dragSheet && moved && !dragRaf) dragRaf = requestAnimationFrame(paintDragPreview);
    }, { passive: false });

    stage.addEventListener('scroll', () => {
      const mid = stage.getBoundingClientRect().top + stage.clientHeight * 0.4;
      let curPg = 1;
      sheets.forEach((s, idx) => {
        if (s.sheet.getBoundingClientRect().top <= mid) {
          curPg = idx + 1;
          activePageIdx = idx;
        }
      });
      pgBadge.textContent = 'Trang ' + curPg + ' / ' + pages.length;
      // Cập nhật khung chọn mượt theo cuộn chuột khi đang giữ chuột kéo vùng dài qua nửa trang
      if (dragSheet && moved && !dragRaf) dragRaf = requestAnimationFrame(paintDragPreview);
    }, { passive: true });

    const closeModal = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWinBlur);
      modal.remove();
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWinBlur);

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
    modal.querySelector('#qcCropReset').onclick = async () => { zoom = 100; rotateDeg = 0; opMode = 'new'; modKeyOp = ''; syncToolbarUi(); await applyView(); };
    modal.querySelector('#qcCropClose').onclick = closeModal;
    modal.querySelector('#qcCropThumbBox').onclick = () => {
      if (!croppedDataUrl) return;
      const zoomOv = document.createElement('div');
      zoomOv.style.cssText = 'position:fixed;inset:0;z-index:330000;display:grid;place-items:center;padding:24px;background:rgba(2,6,23,.9);backdrop-filter:blur(10px);cursor:zoom-out';
      zoomOv.innerHTML =
        '<div style="position:relative;max-width:92vw;max-height:90vh;padding:12px;border-radius:18px;background:#fff;box-shadow:0 28px 90px rgba(0,0,0,.85)">' +
          '<img src="' + croppedDataUrl + '" style="display:block;max-width:88vw;max-height:84vh;object-fit:contain;border-radius:10px">' +
          '<span style="position:absolute;top:-12px;right:-12px;width:30px;height:30px;border-radius:999px;background:#0f172a;border:1px solid rgba(255,255,255,.25);color:#fff;font-size:16px;font-weight:800;display:grid;place-items:center">×</span>' +
        '</div>';
      zoomOv.onclick = () => zoomOv.remove();
      document.body.append(zoomOv);
    };
    modal.querySelector('#qcCropRetryBtn').onclick = () => clearAllMasks();
    modal.querySelector('#qcCropAcceptBtn').onclick = () => {
      if (!croppedDataUrl) return;
      closeModal();
      applyImageToQuestion(qId, croppedDataUrl, card);
    };

    // Thanh nhắc câu hỏi đang cắt ảnh: to rõ, nổi bật, hiển thị đầy đủ nội dung câu
    let qListArr = [];
    try { if (typeof questions !== 'undefined' && Array.isArray(questions)) qListArr = questions; } catch (e) {}
    if (!qListArr.length && Array.isArray(window.questions)) qListArr = window.questions;
    const targetQ = qListArr.find((item) => String(item.id) === String(qId)) || null;
    const rawPrompt = String(targetQ?.prompt || '').replace(/\s+/g, ' ').trim();
    const labelNum = (card?.querySelector('.question-number')?.textContent || '').trim() || 'Câu hỏi';

    if (rawPrompt) {
      const isLong = rawPrompt.length > 135;
      const targetBanner = document.createElement('div');
      targetBanner.style.cssText = 'padding:9px 16px;background:linear-gradient(90deg,rgba(239,68,68,.22),rgba(153,27,27,.16));border-bottom:1.5px solid rgba(248,113,113,.5);color:#fff;font-size:13.5px;font-weight:650;line-height:1.45;display:flex;align-items:flex-start;gap:10px;flex:none';
      targetBanner.innerHTML =
        '<span style="padding:3px 10px;border-radius:7px;background:#ef4444;color:#fff;font-weight:900;font-size:12px;letter-spacing:.03em;flex:none">' + labelNum + '</span>' +
        '<span id="qcBannerPromptTxt" style="flex:1;min-width:0;color:#fef2f2;word-break:break-word;' + (isLong ? 'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;' : '') + '">' + rawPrompt.replace(/</g, '&lt;') + '</span>' +
        (isLong ? '<button type="button" id="qcBannerToggleBtn" style="flex:none;padding:2px 9px;border-radius:6px;border:1px solid rgba(248,113,113,.55);background:rgba(239,68,68,.25);color:#fecaca;font-size:11px;font-weight:800;cursor:pointer">Xem thêm ▾</button>' : '');
      section.insertBefore(targetBanner, stage);

      const toggleBtn = targetBanner.querySelector('#qcBannerToggleBtn');
      const promptSpan = targetBanner.querySelector('#qcBannerPromptTxt');
      if (toggleBtn && promptSpan) {
        let expanded = false;
        toggleBtn.onclick = () => {
          expanded = !expanded;
          if (expanded) {
            promptSpan.style.display = 'block';
            promptSpan.style.webkitLineClamp = 'unset';
            promptSpan.style.maxHeight = '140px';
            promptSpan.style.overflowY = 'auto';
            toggleBtn.textContent = 'Thu gọn ▴';
          } else {
            promptSpan.style.display = '-webkit-box';
            promptSpan.style.webkitLineClamp = '2';
            promptSpan.style.maxHeight = '';
            promptSpan.style.overflowY = 'hidden';
            toggleBtn.textContent = 'Xem thêm ▾';
          }
        };
      }
    }

    // Kéo lướt trang mượt bằng chuột phải hoặc chuột giữa
    stage.addEventListener('contextmenu', (e) => e.preventDefault());
    stage.addEventListener('mousedown', (e) => {
      if (e.button !== 1 && e.button !== 2) return;
      e.preventDefault();
      const startY = e.clientY, startScroll = stage.scrollTop;
      stage.style.cursor = 'grabbing';
      const panMove = (ev) => { stage.scrollTop = startScroll - (ev.clientY - startY); };
      const panUp = () => {
        stage.style.cursor = 'crosshair';
        window.removeEventListener('mousemove', panMove);
        window.removeEventListener('mouseup', panUp);
      };
      window.addEventListener('mousemove', panMove);
      window.addEventListener('mouseup', panUp);
    });

    // Ghi nhớ chính xác vị trí trang vừa đứng lần trước (tính theo tỷ lệ % để không bị lệch kể cả khi Zoom)
    Promise.all(sheets.map((s) => s.img.complete
      ? Promise.resolve()
      : new Promise((r) => { s.img.onload = r; s.img.onerror = r; })
    )).then(() => {
      if (!stage.isConnected) return;
      const savedRatio = Number(window.__qcLastCropScrollRatio);
      if (savedRatio > 0 && stage.scrollHeight > stage.clientHeight) {
        stage.scrollTop = Math.round(savedRatio * (stage.scrollHeight - stage.clientHeight));
      }
      stage.addEventListener('scroll', () => {
        const maxScroll = stage.scrollHeight - stage.clientHeight;
        if (maxScroll > 0) {
          window.__qcLastCropScrollRatio = stage.scrollTop / maxScroll;
        }
      }, { passive: true });
    });
  }

  function injectProCropButtons() {
    const qList = document.getElementById('questionList');
    if (!qList) return;
    let qArr = [];
    try { if (typeof questions !== 'undefined' && Array.isArray(questions)) qArr = questions; } catch (e) {}
    if (!qArr.length && Array.isArray(window.questions)) qArr = window.questions;
    const byId = new Map(qArr.map((item) => [String(item.id), item]));

    qList.querySelectorAll('.question-item').forEach((card) => {
      card.querySelectorAll('.qc-manual-crop-btn').forEach((b) => b.remove());
      const qObj = byId.get(String(card.dataset.questionId || ''));
      const isMissingImg = Boolean(qObj?.needImage && !qObj?.media?.url && !(qObj?.mediaItems?.length));

      if (isMissingImg) {
        card.style.borderColor = '#ef4444';
        card.style.background = 'rgba(239, 68, 68, 0.09)';
        const numBadge = card.querySelector('.question-number');
        if (numBadge) numBadge.style.color = '#f87171';
      } else {
        card.style.removeProperty('border-color');
        card.style.removeProperty('background');
      }

      if (card.querySelector('.qc-pro-crop-btn')) return;

      const hasAnyPool = Boolean(
        (window.__qcLastPdfPages?.length) ||
        (window.__qcLastDocxImages?.length) ||
        qObj?.media?.url ||
        qObj?.mediaItems?.[0]?.url ||
        qObj?.needImage
      );
      if (!hasAnyPool) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'qc-pro-crop-btn';
      btn.textContent = isMissingImg ? '✂️ Thiếu ảnh · Chọn / Cắt ảnh' : '✂️ Cắt / Sửa ảnh';
      btn.style.cssText = isMissingImg
        ? 'margin-top:8px;padding:5px 11px;border-radius:8px;border:1px solid #ef4444;background:rgba(239,68,68,.2);color:#fca5a5;font-size:11.5px;font-weight:800;cursor:pointer'
        : 'margin-top:8px;padding:4px 10px;border-radius:8px;border:1px solid rgba(56,189,248,.45);background:rgba(56,189,248,.12);color:#7dd3fc;font-size:11.5px;font-weight:750;cursor:pointer';
      card.append(btn);
    });
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.qc-pro-crop-btn');
    if (!btn) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const card = btn.closest('.question-item');
    const qId = card?.dataset?.questionId || '';
    openProCropModal(qId, card);
  }, true);
const boot = () => {
injectProCropButtons();
const qList = document.getElementById('questionList');
if (qList) new MutationObserver(injectProCropButtons).observe(qList, { childList: true, subtree: true });
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
})();