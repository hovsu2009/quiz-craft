/* Quiz Craft – Addon Đồ thị Oxy chuyên sâu: Chia vạch, Vẽ trái->phải, Morph biến dạng & Mở khóa dán */
(function (global) {
  'use strict';

  // 1. Sửa lỗi khóa ô nhập khi dán công thức & hỗ trợ Tab chuyển ô / đóng popup 2 tầng
  function installInputUnlockAndHelpers() {
    document.addEventListener('paste', e => {
      const qBox = document.getElementById('questionText');
      const target = e.target instanceof Element ? e.target : null;
      if (!qBox || (!target?.closest('#questionText') && !target?.closest('.qc-rich-input-overlay'))) return;
      qBox.readOnly = false;
      qBox.disabled = false;
      global.setTimeout(() => {
        qBox.readOnly = false;
        qBox.disabled = false;
        qBox.dispatchEvent(new Event('input', { bubbles: true }));
      }, 20);
    }, true);

    // Chống lỗi bộ gõ / lớp phủ 2 tầng nhân đôi ký tự số sau dấu "/" (1/2 -> 1/22)
    let lastFracSnap = { val: '', time: 0 };
    document.addEventListener('input', e => {
      const qBox = e.target;
      if (!qBox || qBox.id !== 'questionText') return;
      const now = performance.now();
      const cur = qBox.value;
      const pos = qBox.selectionStart ?? cur.length;
      if (now - lastFracSnap.time < 45 && cur.length === lastFracSnap.val.length + 1) {
        const before = cur.slice(0, pos);
        if (/\/\d*(\d)\1$/.test(before)) {
          qBox.value = cur.slice(0, pos - 1) + cur.slice(pos);
          qBox.selectionStart = qBox.selectionEnd = pos - 1;
        }
      }
      lastFracSnap = { val: qBox.value, time: now };
    }, true);

    document.addEventListener('keydown', e => {
      const qBox = document.getElementById('questionText');
      if (!qBox) return;
      if (qBox.readOnly || qBox.disabled) { qBox.readOnly = false; qBox.disabled = false; }
      if (e.target === qBox && e.key === '(') {
        const st = qBox.selectionStart, en = qBox.selectionEnd;
        if (st === en) {
          e.preventDefault();
          qBox.value = qBox.value.slice(0, st) + '()' + qBox.value.slice(en);
          qBox.selectionStart = qBox.selectionEnd = st + 1;
          qBox.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
    }, true);
  }

  // 2. Chuẩn hóa công thức (bắt được cả "cho hàm số y = 2x² + 4x + 3", phân số 2 tầng, mũ ², ³)
  function parseGraphFormula(raw) {
    let txt = String(raw || '').normalize('NFC').replace(/−/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/');
    txt = txt.replace(/²/g, '^2').replace(/³/g, '^3');
    const lines = txt.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    let expr = '';
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/(?:^|\b)(?:y|f\s*\(\s*x\s*\))\s*=\s*(.*)$/i);
      if (m) {
        if (m[1]) {
          expr = m[1];
        } else if (lines[i + 1] && lines[i + 2] && /[x0-9]/.test(lines[i + 1]) && /[x0-9]/.test(lines[i + 2])) {
          const tail = (lines[i + 3] && /^[+\-*xX(]/.test(lines[i + 3])) ? (' ' + lines[i + 3]) : '';
          expr = `(${lines[i + 1]})/(${lines[i + 2]})${tail}`;
        }
        break;
      }
    }
    // Nếu người dùng đang mở bảng Studio hoặc gõ trực tiếp biểu thức hàm số (không gõ "y =") -> tự nhận luôn
    if (!expr && lines.length === 1 && !/tam\s*giác|đường\s*tròn|hình\s*/i.test(lines[0])) {
      const candidate = lines[0].replace(/[.,;:?!]+$/, '').trim();
      const withoutMulX = candidate.replace(/(\d)\s*[xX]\s*(\d)/g, '$1*$2');
      if (/^[0-9xX+\-*/^().\s,sincostanabsqrtlogexpi]+$/i.test(candidate) && /x/i.test(withoutMulX)) {
        expr = candidate;
      }
    }
    if (!expr) return null;
    expr = expr.replace(/[.,;:?!]+$/, '').trim().replace(/(\d)\s+[xX]\s+(?=[0-9(xX])/g, '$1 * ');
    if (!/x/i.test(expr.replace(/(\d)\s*[xX]\s*(\d)/g, '$1*$2'))) return null;

    let js = expr.replace(/(\d)\s*[xX]\s*(\d)/g, '$1*$2')
      .replace(/\^/g, '**')
      .replace(/(\d)([a-zA-Z(])/g, '$1*$2')
      .replace(/(\))(\d|[a-zA-Z(])/g, '$1*$2')
      .replace(/([xX])(\()/g, '$1*$2')
      .replace(/\bln\b/gi, 'Math.log')
      .replace(/\b(sin|cos|tan|cot|abs|sqrt|log|exp)\b/gi, m => 'Math.' + m.toLowerCase())
      .replace(/\bpi\b/gi, 'Math.PI');
    try {
      const fn = new Function('x', `const cot = u => 1 / Math.tan(u); Math.cot = cot; try { return (${js}); } catch(e) { return NaN; }`);
      const test = fn(1);
      if (typeof test !== 'number') return null;
      return { expr, fn };
    } catch (_) { return null; }
  }
  function drawOxyFrame(ctx, W, H, samples, progress, labelExpr) {
    const cx = W / 2, cy = H / 2, unit = global.__qcGraphUnit || 32;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // Lưới tọa độ mờ
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    for (let x = cx % unit; x < W; x += unit) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = cy % unit; y < H; y += unit) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // Trục Ox, Oy + mũi tên
    ctx.strokeStyle = '#334155'; ctx.fillStyle = '#334155'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(10, cy); ctx.lineTo(W - 10, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W - 16, cy - 4); ctx.lineTo(W - 9, cy); ctx.lineTo(W - 16, cy + 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, H - 8); ctx.lineTo(cx, 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 4, 16); ctx.lineTo(cx, 9); ctx.lineTo(cx + 4, 16); ctx.stroke();

    // Chia vạch & đánh số đơn vị trên Ox, Oy
    ctx.font = '10px Arial';
    ctx.fillText('O', cx - 11, cy + 12);
    ctx.font = 'bold 11.5px Arial';
    ctx.fillText('x', W - 15, cy - 8);
    ctx.fillText('y', cx + 8, 16);

    ctx.font = '9.5px Arial';
    const step = unit < 20 ? 2 : (unit > 54 ? 0.5 : 1);
    const maxI = Math.floor((cx - 18) / unit);
    for (let v = -maxI; v <= maxI; v += step) {
      if (Math.abs(v) < 1e-6) continue;
      const tx = cx + v * unit;
      ctx.beginPath(); ctx.moveTo(tx, cy - 3); ctx.lineTo(tx, cy + 3); ctx.stroke();
      const lbl = Number.isInteger(v) ? String(v) : v.toFixed(1);
      ctx.fillText(lbl, tx - (v < 0 ? 6 : 3), cy + 13);
    }
    const maxJ = Math.floor((cy - 14) / unit);
    for (let v = -maxJ; v <= maxJ; v += step) {
      if (Math.abs(v) < 1e-6) continue;
      const ty = cy - v * unit;
      ctx.beginPath(); ctx.moveTo(cx - 3, ty); ctx.lineTo(cx + 3, ty); ctx.stroke();
      const lbl = Number.isInteger(v) ? String(v) : v.toFixed(1);
      ctx.fillText(lbl, cx - (v < 0 ? 16 : 13), ty + 3);
    }

    // Vẽ đường cong từ trái qua phải theo tỷ lệ progress (0..1)
    const maxIdx = Math.max(1, Math.floor((samples.length - 1) * progress));
    ctx.save();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    let penDown = false;
    for (let i = 0; i <= maxIdx; i++) {
      const pt = samples[i];
      if (!pt || !Number.isFinite(pt.y) || Math.abs(pt.y) > 7.5) { penDown = false; continue; }
      const px = cx + pt.x * unit, py = cy - pt.y * unit;
      const prev = i > 0 ? samples[i - 1] : null;
      if (penDown && prev && Number.isFinite(prev.y) && Math.abs(pt.y - prev.y) > 4.5) {
        // Vẽ tiệm cận đứng nét đứt tại điểm gián đoạn
        ctx.stroke();
        ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(px, 8); ctx.lineTo(px, H - 8); ctx.stroke();
        ctx.restore();
        ctx.beginPath(); penDown = false;
      }
      if (!penDown) { ctx.moveTo(px, py); penDown = true; }
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#0f172a'; ctx.font = 'bold 11px Arial';
    ctx.fillText('y = ' + labelExpr, 14, 18);
  }
  function buildGraphSamples(parsed) {
    const unit = global.__qcGraphUnit || 32;
    const spanX = Math.max(5.5, (170 / unit) + 0.5);
    const N = 200;
    return Array.from({ length: N + 1 }, (_, i) => {
      const x = -spanX + (i / N) * (spanX * 2);
      return { x, y: parsed.fn(x) };
    });
  }

  function getLiveAnimCanvas(card, imgEl, W, H) {
    if (!card || !imgEl) return null;
    let liveCvs = card.querySelector('canvas.qc-live-graph-cvs');
    if (!liveCvs) {
      liveCvs = document.createElement('canvas');
      liveCvs.className = 'qc-live-graph-cvs';
      liveCvs.width = W; liveCvs.height = H;
      liveCvs.style.cssText = 'position:absolute;pointer-events:none;border-radius:6px;z-index:2';
      if (getComputedStyle(card).position === 'static') card.style.position = 'relative';
      card.appendChild(liveCvs);
    }
    liveCvs.style.left = imgEl.offsetLeft + 'px';
    liveCvs.style.top = imgEl.offsetTop + 'px';
    liveCvs.style.width = imgEl.offsetWidth + 'px';
    liveCvs.style.height = imgEl.offsetHeight + 'px';
    liveCvs.style.display = 'block';

    // Đồng bộ khung hình động sang ảnh lớn trong Studio Modal nếu đang mở
    const bigImg = document.getElementById('qcStudioBigImg');
    if (bigImg) {
      let bigCvs = bigImg.parentElement?.querySelector('canvas.qc-studio-live-cvs');
      if (!bigCvs && bigImg.parentElement) {
        bigCvs = document.createElement('canvas');
        bigCvs.className = 'qc-studio-live-cvs';
        bigCvs.width = W; bigCvs.height = H;
        bigCvs.style.cssText = 'position:absolute;pointer-events:none;border-radius:8px;z-index:2';
        if (getComputedStyle(bigImg.parentElement).position === 'static') bigImg.parentElement.style.position = 'relative';
        bigImg.parentElement.appendChild(bigCvs);
      }
      if (bigCvs) {
        bigCvs.style.left = bigImg.offsetLeft + 'px';
        bigCvs.style.top = bigImg.offsetTop + 'px';
        bigCvs.style.width = bigImg.offsetWidth + 'px';
        bigCvs.style.height = bigImg.offsetHeight + 'px';
        bigCvs.style.display = 'block';
        liveCvs.__mirrorCtx = bigCvs.getContext('2d');
        liveCvs.__mirrorEl = bigCvs;
      }
    }
    return liveCvs;
  }

  function renderAnimatedGraph(parsed, instantZoom) {
    if (global.__qcGeoLocked && !instantZoom) return;
    const W = 340, H = 210;
    const nextSamples = buildGraphSamples(parsed);
    global.__qcActiveGraphParsed = parsed;

    if (global.__qcGraphAnimId) global.cancelAnimationFrame(global.__qcGraphAnimId);
    let card = document.getElementById('qcStandaloneGeoCard');
    let imgEl = card ? card.querySelector('img') : null;

    if (!imgEl) {
      const initCvs = document.createElement('canvas');
      initCvs.width = W; initCvs.height = H;
      drawOxyFrame(initCvs.getContext('2d'), W, H, nextSamples, 1, parsed.expr);
      if (global.QCGeo?.Media) global.QCGeo.Media.attachGeneratedImageToQuestion(initCvs.toDataURL('image/png'), 'Đồ thị y = ' + parsed.expr);
      card = document.getElementById('qcStandaloneGeoCard');
      imgEl = card ? card.querySelector('img') : null;
    }

    const liveCvs = getLiveAnimCanvas(card, imgEl, W, H);
    const ctx = liveCvs ? liveCvs.getContext('2d') : null;
    const prevSamples = global.__qcCurGraphSamples;
    const isMorph = !!(prevSamples && prevSamples.length === nextSamples.length);

    const finalize = () => {
      global.__qcCurGraphSamples = nextSamples.map(pt => ({ x: pt.x, y: pt.y }));
      if (ctx) drawOxyFrame(ctx, W, H, nextSamples, 1, parsed.expr);
      if (liveCvs) {
        if (liveCvs.__mirrorCtx) liveCvs.__mirrorCtx.drawImage(liveCvs, 0, 0);
        const finalUrl = liveCvs.toDataURL('image/png');
        if (imgEl) imgEl.src = finalUrl;
        const bigImg = document.getElementById('qcStudioBigImg');
        if (bigImg) bigImg.src = finalUrl;
        if (global.QCGeo?.Media) global.QCGeo.Media.attachGeneratedImageToQuestion(finalUrl, 'Hình đã xoay/lật');
        global.setTimeout(() => {
          liveCvs.style.display = 'none';
          if (liveCvs.__mirrorEl) liveCvs.__mirrorEl.style.display = 'none';
        }, 45);
      }
    };

    if (instantZoom && ctx) {
      drawOxyFrame(ctx, W, H, nextSamples, 1, parsed.expr);
      if (liveCvs?.__mirrorCtx) liveCvs.__mirrorCtx.drawImage(liveCvs, 0, 0);
      global.__qcCurGraphSamples = nextSamples.map(pt => ({ x: pt.x, y: pt.y }));
      global.clearTimeout(global.__qcZoomSaveTimer);
      global.__qcZoomSaveTimer = global.setTimeout(finalize, 180);
      return;
    }
    if (!ctx) { finalize(); return; }

    // Kiểm tra xem đồ thị đích có phải đường thẳng không (đạo hàm cấp 2 xấp xỉ 0)
    const isTargetLine = (() => {
      let maxCurv = 0, validCnt = 0;
      for (let i = 2; i < nextSamples.length - 2; i++) {
        const y0 = nextSamples[i - 1].y, y1 = nextSamples[i].y, y2 = nextSamples[i + 1].y;
        if (Number.isFinite(y0) && Number.isFinite(y1) && Number.isFinite(y2) && Math.abs(y1) < 12) {
          maxCurv = Math.max(maxCurv, Math.abs(y2 - 2 * y1 + y0));
          validCnt++;
        }
      }
      return validCnt > 10 && maxCurv < 1e-4;
    })();

    const clampY = v => Math.max(-24, Math.min(24, v));
    const t0 = performance.now(), dur = 1500;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      if (isMorph) {
        const midIdx = (nextSamples.length - 1) / 2;
        const cur = nextSamples.map((ns, idx) => {
          const py = prevSamples[idx].y;
          const hasJump = Number.isFinite(py) && Number.isFinite(ns.y) && Math.abs(ns.y - py) > 22 && py * ns.y < 0;
          if (!Number.isFinite(py) || !Number.isFinite(ns.y) || hasJump) return { x: ns.x, y: ns.y };

          // Khoảng cách chuẩn hóa từ tâm ra 2 biên (0 -> 1)
          const distRatio = Math.abs(idx - midIdx) / (midIdx || 1);
          // Nếu duỗi thẳng: kéo căng nhanh từ giữa ra 2 đầu; nếu tự uốn: uốn mềm từ tâm lan ra 2 cánh
          const localP = isTargetLine
            ? Math.min(1, p * (1.18 - 0.18 * distRatio))
            : Math.max(0, Math.min(1, (p - distRatio * 0.16) / 0.84));
          const ease = isTargetLine
            ? (1 - Math.pow(1 - localP, 3))
            : (localP < 0.5 ? 2 * localP * localP : 1 - Math.pow(-2 * localP + 2, 2) / 2);

          const yStart = clampY(py), yEnd = clampY(ns.y);
          return { x: ns.x, y: yStart + (yEnd - yStart) * ease };
        });
        global.__qcCurGraphSamples = cur;
        drawOxyFrame(ctx, W, H, cur, 1, parsed.expr);
      } else {
        const ease = 1 - Math.pow(1 - p, 3);
        const cut = Math.floor((nextSamples.length - 1) * ease);
        global.__qcCurGraphSamples = nextSamples.map((ns, idx) => ({ x: ns.x, y: idx <= cut ? ns.y : NaN }));
        drawOxyFrame(ctx, W, H, nextSamples, ease, parsed.expr);
      }
      if (liveCvs?.__mirrorCtx) liveCvs.__mirrorCtx.drawImage(liveCvs, 0, 0);
      if (p < 1) global.__qcGraphAnimId = global.requestAnimationFrame(tick);
      else { global.__qcGraphAnimId = 0; finalize(); }
    };
    global.__qcGraphAnimId = global.requestAnimationFrame(tick);
  }

  function refreshGraphBar() {
    if (window.__qcSuspendHeavyWatchers) return;
    const qBox = document.getElementById('questionText');
    if (!qBox) return;
    const parsed = parseGraphFormula(qBox.value);
    if (!parsed) return;

    let bar = document.getElementById('qcAutoGeoBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'qcAutoGeoBar';
      bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:6px 0;padding:7px 11px;border-radius:10px;border:1px dashed #38bdf8;background:rgba(56,189,248,.1);font-size:12px';
      qBox.insertAdjacentElement('afterend', bar);
    }
    bar.style.setProperty('display', 'flex', 'important');
    const hasProBtn = !!bar.querySelector('#qcAddGraphBtn[data-pro="1"]');
    if (!hasProBtn || bar.dataset.qcGraphExpr !== parsed.expr) {
      bar.dataset.qcGraphExpr = parsed.expr;
      bar.innerHTML = `<span style="color:#7dd3fc">📈 Hàm số: <b>y = ${parsed.expr}</b></span><button type="button" id="qcAddGraphBtn" data-pro="1" class="button button-primary" style="min-height:28px;padding:0 11px;font-size:11.5px;white-space:nowrap">📈 Vẽ & đính kèm đồ thị</button>`;
    }

    if (global.__qcQueuedGraphExpr !== parsed.expr) {
      global.__qcQueuedGraphExpr = parsed.expr;
      const standalone = document.getElementById('qcStandaloneGeoCard');
      if (standalone && standalone.style.display !== 'none' && global.__qcCurGraphSamples) {
        global.clearTimeout(global.__qcGraphDebounce);
        global.__qcGraphDebounce = global.setTimeout(() => {
          global.__qcRenderedGraphExpr = parsed.expr;
          renderAnimatedGraph(parsed, false);
        }, 280);
      }
    }
  }

  // Chặn click trên nút đồ thị ở pha capture để luôn chạy bộ vẽ Pro 1.5s (bỏ qua click tự động trùng biểu thức)
  document.addEventListener('click', e => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;
    if (target.closest('#qcAddGraphBtn')) {
      const qBox = document.getElementById('questionText');
      const parsed = parseGraphFormula(qBox ? qBox.value : '');
      if (parsed) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.isTrusted && global.__qcRenderedGraphExpr === parsed.expr) return;
        if (global.__qcGeoLocked && typeof global.__qcArchiveLockedCard === 'function') {
          global.__qcArchiveLockedCard();
        }
        global.__qcRenderedGraphExpr = parsed.expr;
        renderAnimatedGraph(parsed, false);
      }
    }
    if (target.closest('#newQuestionBtn, #prevQuestionBtn, #nextQuestionBtn')) {
      global.__qcCurGraphSamples = null;
      global.__qcActiveGraphParsed = null;
      global.__qcQueuedGraphExpr = '';
      global.__qcRenderedGraphExpr = '';
    }
  }, true);

  // Lăn con lăn chuột trực tiếp trên ảnh đồ thị (thẻ nhỏ hoặc bảng Mở rộng) để phóng to / thu nhỏ Oxy
  document.addEventListener('wheel', e => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target || (!target.closest('#qcStandaloneGeoCard') && !target.closest('#qcStudioBigImg'))) return;
    if (!global.__qcActiveGraphParsed) return;
    e.preventDefault();
    const cur = global.__qcGraphUnit || 32;
    global.__qcGraphUnit = Math.max(14, Math.min(80, cur * (e.deltaY < 0 ? 1.12 : 0.89)));
    renderAnimatedGraph(global.__qcActiveGraphParsed, true);
  }, { passive: false });

  installInputUnlockAndHelpers();
  global.setInterval(refreshGraphBar, 220);
})(window);
