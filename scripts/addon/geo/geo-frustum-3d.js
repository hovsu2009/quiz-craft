/* Quiz Craft – Addon 3D chuyên biệt: Nón cụt, Trụ cụt, Nón, Trụ, Chóp cụt, Tứ diện, Bát diện */
(function (global) {
  'use strict';

  function mountSolid3D(hostEl, cfg, isBig) {
    hostEl.innerHTML = '';
    const W = isBig ? 340 : 190, H = isBig ? 260 : 145, SC = isBig ? 105 : 58;
    const box = document.createElement('div');
    box.style.cssText = 'margin:6px 0;padding:6px;border-radius:10px;border:1px solid #38bdf8;background:#0b1120;display:inline-block;user-select:none;touch-action:none';
    const cvs = document.createElement('canvas');
    cvs.width = W; cvs.height = H;
    cvs.style.cssText = 'display:block;border-radius:7px;background:#ffffff;cursor:grab';

    const foot = document.createElement('div');
    foot.style.cssText = 'margin-top:4px;display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:10px;font-weight:750;color:#7dd3fc';
    foot.innerHTML = `<span>🧊 ${cfg.title}</span>`;
    if (!isBig) {
      const zBtn = document.createElement('button');
      zBtn.type = 'button'; zBtn.textContent = '🔍 Phóng to';
      zBtn.style.cssText = 'padding:2px 6px;border-radius:6px;border:1px solid #38bdf8;background:#0f172a;color:#7dd3fc;font-size:10px;font-weight:700;cursor:pointer';
      zBtn.onclick = () => {
        const ov = document.createElement('div');
        ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,.84);display:flex;align-items:center;justify-content:center;padding:16px';
        const slot = document.createElement('div');
        ov.onclick = e => { if (e.target === ov) ov.remove(); };
        ov.appendChild(slot); document.body.appendChild(ov);
        mountSolid3D(slot, cfg, true);
      };
      foot.appendChild(zBtn);
    }
    box.append(cvs, foot); hostEl.appendChild(box);

    let yaw = -0.45, pitch = 0.36, zoom = 1, drag = false, lx = 0, ly = 0;
    const applyRot = (dx, dy) => {
      yaw += dx;
      pitch = Math.max(-1.35, Math.min(1.35, pitch + dy));
    };

    const proj = (x, y, z) => {
      const x1 = x * Math.cos(yaw) - z * Math.sin(yaw);
      const z1 = x * Math.sin(yaw) + z * Math.cos(yaw);
      const y2 = y * Math.cos(pitch) - z1 * Math.sin(pitch);
      const z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch);
      return { x: W / 2 + x1 * SC * zoom, y: H / 2 + y2 * SC * zoom, z: z2 };
    };

    const ctx = cvs.getContext('2d');
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = isBig ? 2.1 : 1.7; ctx.strokeStyle = '#0f172a'; ctx.fillStyle = '#0f172a';
      ctx.font = isBig ? 'bold 13.5px Arial' : 'bold 11px Arial';

      const pBotAxis = proj(0, 1, 0), pTopAxis = proj(0, -1, 0);
      const axisDx = pTopAxis.x - pBotAxis.x, axisDy = pTopAxis.y - pBotAxis.y;
      const perpX = -axisDy, perpY = axisDx;

      const drawCircle = (cy, rx, rz, tiltX) => {
        const segs = 64, pts = [];
        for (let i = 0; i < segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          const px = rx * Math.cos(a), pz = rz * Math.sin(a), py = cy + (tiltX ? px * tiltX : 0);
          pts.push(proj(px, py, pz));
        }
        const cPt = proj(0, cy, 0);
        const isFrontFace = (cy < 0 && pTopAxis.z < pBotAxis.z) || (cy > 0 && pBotAxis.z < pTopAxis.z);
        for (let i = 0; i < segs; i++) {
          const p1 = pts[i], p2 = pts[(i + 1) % segs];
          ctx.save();
          if (!isFrontFace && (p1.z + p2.z) / 2 > cPt.z) ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
          ctx.restore();
        }
        let minI = 0, maxI = 0, minD = Infinity, maxD = -Infinity;
        pts.forEach((p, idx) => {
          const d = (p.x - cPt.x) * perpX + (p.y - cPt.y) * perpY;
          if (d < minD) { minD = d; minI = idx; }
          if (d > maxD) { maxD = d; maxI = idx; }
        });
        return { cPt, left: pts[minI], right: pts[maxI], rim: pts[0] };
      };

      const drawPoly = (verts, edges, labels) => {
        const P = verts.map(v => proj(v[0], v[1], v[2]));
        edges.forEach(([a, b]) => {
          ctx.save();
          if ((P[a].z + P[b].z) / 2 > 0.12) ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(P[a].x, P[a].y); ctx.lineTo(P[b].x, P[b].y); ctx.stroke();
          ctx.restore();
        });
        P.forEach((p, i) => { if (labels[i]) ctx.fillText(labels[i], p.x + (p.x < W / 2 ? -13 : 5), p.y + (p.y < H / 2 ? -4 : 11)); });
      };

      if (cfg.kind === 'frustum_cone' || cfg.kind === 'cylinder' || cfg.kind === 'trunc_cyl') {
        const rTop = cfg.kind === 'frustum_cone' ? 0.62 : 1.05;
        const tilt = cfg.kind === 'trunc_cyl' ? -0.35 : 0;
        const bot = drawCircle(1.0, 1.25, 1.25, 0);
        const top = drawCircle(-1.0, rTop, rTop, tilt);
        ctx.beginPath(); ctx.moveTo(bot.left.x, bot.left.y); ctx.lineTo(top.left.x, top.left.y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bot.right.x, bot.right.y); ctx.lineTo(top.right.x, top.right.y); ctx.stroke();
        ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = '#475569';
        ctx.beginPath(); ctx.moveTo(bot.cPt.x, bot.cPt.y); ctx.lineTo(top.cPt.x, top.cPt.y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bot.cPt.x, bot.cPt.y); ctx.lineTo(bot.rim.x, bot.rim.y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(top.cPt.x, top.cPt.y); ctx.lineTo(top.rim.x, top.rim.y); ctx.stroke();
        ctx.restore();
        [bot.cPt, top.cPt, bot.rim, top.rim].forEach(p => { ctx.beginPath(); ctx.arc(p.x, p.y, 2.1, 0, Math.PI * 2); ctx.fill(); });
        ctx.fillText('O', bot.cPt.x - 13, bot.cPt.y + 4); ctx.fillText("O'", top.cPt.x - 15, top.cPt.y + 4);
      } else if (cfg.kind === 'cone') {
        const bot = drawCircle(1.05, 1.25, 1.25, 0);
        const S = proj(0, -1.25, 0);
        ctx.beginPath(); ctx.moveTo(S.x, S.y); ctx.lineTo(bot.left.x, bot.left.y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(S.x, S.y); ctx.lineTo(bot.right.x, bot.right.y); ctx.stroke();
        ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = '#475569';
        ctx.beginPath(); ctx.moveTo(S.x, S.y); ctx.lineTo(bot.cPt.x, bot.cPt.y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bot.cPt.x, bot.cPt.y); ctx.lineTo(bot.rim.x, bot.rim.y); ctx.stroke();
        ctx.restore();
        [S, bot.cPt, bot.rim].forEach(p => { ctx.beginPath(); ctx.arc(p.x, p.y, 2.1, 0, Math.PI * 2); ctx.fill(); });
        ctx.fillText('S', S.x - 4, S.y - 7); ctx.fillText('O', bot.cPt.x - 13, bot.cPt.y + 4);
      } else if (cfg.kind === 'pyramid_tri') {
        drawPoly([[0,-1.25,0],[-1.15,0.95,0.85],[1.15,0.95,0.85],[0.15,0.95,-1.15]], [[0,1],[0,2],[0,3],[1,2],[2,3],[3,1]], cfg.labels);
      } else if (cfg.kind === 'frustum_quad') {
        drawPoly([[-1.15,1,1.15],[1.15,1,1.15],[1.15,1,-1.15],[-1.15,1,-1.15],[-0.62,-1,0.62],[0.62,-1,0.62],[0.62,-1,-0.62],[-0.62,-1,-0.62]], [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]], ['A','B','C','D',"A'","B'","C'","D'"]);
      } else if (cfg.kind === 'frustum_tri') {
        drawPoly([[0,1,1.3],[1.15,1,-0.75],[-1.15,1,-0.75],[0,-1,0.68],[0.6,-1,-0.4],[-0.6,-1,-0.4]], [[0,1],[1,2],[2,0],[3,4],[4,5],[5,3],[0,3],[1,4],[2,5]], ['A','B','C',"A'","B'","C'"]);
      } else if (cfg.kind === 'octahedron') {
        drawPoly([[0,-1.35,0],[-1.1,0,1.1],[1.1,0,1.1],[1.1,0,-1.1],[-1.1,0,-1.1],[0,1.35,0]], [[0,1],[0,2],[0,3],[0,4],[5,1],[5,2],[5,3],[5,4],[1,2],[2,3],[3,4],[4,1]], ['S','A','B','C','D',"S'"]);
      }
    };

    let vx = 0, vy = 0, inertiaId = 0;
    const runInertia = () => {
      if (drag || (Math.abs(vx) < 1e-4 && Math.abs(vy) < 1e-4)) { inertiaId = 0; return; }
      applyRot(vx, vy);
      vx *= 0.88; vy *= 0.88;
      draw();
      inertiaId = global.requestAnimationFrame(runInertia);
    };
    cvs.addEventListener('pointerdown', e => {
      drag = true; vx = 0; vy = 0;
      if (inertiaId) { global.cancelAnimationFrame(inertiaId); inertiaId = 0; }
      lx = e.clientX; ly = e.clientY;
      cvs.style.cursor = 'grabbing';
      cvs.setPointerCapture(e.pointerId);
    });
    cvs.addEventListener('pointermove', e => {
      if (!drag) return;
      vx = (e.clientX - lx) * 0.015;
      vy = (e.clientY - ly) * 0.015;
      applyRot(vx, vy);
      lx = e.clientX; ly = e.clientY;
      draw();
    });
    const endDrag = () => {
      if (!drag) return;
      drag = false;
      cvs.style.cursor = 'grab';
      if (!inertiaId) inertiaId = global.requestAnimationFrame(runInertia);
    };
    cvs.addEventListener('pointerup', endDrag);
    cvs.addEventListener('pointercancel', endDrag);
    cvs.addEventListener('wheel', e => {
      e.preventDefault();
      zoom = Math.max(0.45, Math.min(2.6, zoom * (e.deltaY < 0 ? 1.1 : 0.9)));
      draw();
    }, { passive: false });
    draw();
  }
  function parseSolid3D(raw) {
    const txt = String(raw || '').normalize('NFC');
    if (/(?:hình|khối)?\s*(?:nón|non)\s*(?:cụt|cut)/i.test(txt)) return { kind: 'frustum_cone', title: 'Hình nón cụt (3D)', rawText: txt };
    if (/(?:hình|khối)?\s*(?:trụ|tru)\s*(?:cụt|cut)/i.test(txt)) return { kind: 'trunc_cyl', title: 'Hình trụ cụt (3D)', rawText: txt };
    const mFp = txt.match(/(?:hình|khối)?\s*chóp\s*(?:tứ\s*giác|tam\s*giác)?\s*(?:cụt|cut)/i);
    if (mFp) {
      const tri = /tam\s*giác/i.test(mFp[0]);
      return { kind: tri ? 'frustum_tri' : 'frustum_quad', title: tri ? 'Hình chóp cụt tam giác' : 'Hình chóp cụt tứ giác', rawText: txt };
    }
    const mTet = txt.match(/(?:hình|khối)?\s*tứ\s*diện(?:\s+đều)?(?:\s+([A-Z])\s*\.\s*([A-Z]{3})|\s+([A-Z]{4}))?/i);
    if (mTet) {
      const a = (mTet[1] || (mTet[3] ? mTet[3][0] : 'S')).toUpperCase();
      const b = (mTet[2] || (mTet[3] ? mTet[3].slice(1) : 'ABC')).toUpperCase();
      return { kind: 'pyramid_tri', title: `Hình tứ diện ${mTet[1] ? a + '.' + b : a + b}`, labels: [a, ...b], rawText: txt };
    }
    if (/(?:hình|khối)?\s*bát\s*diện(?:\s+đều)?/i.test(txt)) return { kind: 'octahedron', title: 'Khối bát diện đều', rawText: txt };
    if (/(?:hình|khối)?\s*(?:nón|non)(?:\s*tròn\s*xoay)?/i.test(txt)) return { kind: 'cone', title: 'Hình nón tròn xoay (3D)', rawText: txt };
    if (/(?:hình|khối)?\s*(?:trụ|tru)(?:\s*tròn\s*xoay)?/i.test(txt)) return { kind: 'cylinder', title: 'Hình trụ tròn xoay (3D)', rawText: txt };
    return null;
  }

  function refreshFrustumBar() {
    const qBox = document.getElementById('questionText');
    const ov = document.querySelector('.qc-rich-input-overlay[data-for="questionText"]');
    const txt = (qBox && qBox.value) || (ov && ov.innerText) || '';
    const cfg = parseSolid3D(txt);

    let bar = document.getElementById('qcFrustum3dBar');
    if (!cfg) { if (bar) bar.style.display = 'none'; return; }

    // Ẩn thanh gợi ý 3D cũ nếu đang trùng chỗ để tránh 2 thanh chồng nhau
    const oldBar = document.getElementById('qcAutoGeoBar');
    if (oldBar && /hình\s*không\s*gian/i.test(oldBar.textContent || '')) oldBar.style.display = 'none';

    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'qcFrustum3dBar';
      bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:6px 0;padding:7px 11px;border-radius:10px;border:1px dashed #38bdf8;background:rgba(56,189,248,.12);font-size:12px';
      (oldBar || qBox).insertAdjacentElement('afterend', bar);
    }

    bar.style.display = 'flex';
    const nextHtml = `<span style="color:#7dd3fc">🧊 Khối không gian: <b>${cfg.title}</b></span><button type="button" id="qcMountFrustumBtn" class="button button-primary" style="min-height:28px;padding:0 11px;font-size:11.5px;white-space:nowrap">🧊 Gắn mô hình 3D</button>`;
    if (bar.innerHTML !== nextHtml) bar.innerHTML = nextHtml;

    const btn = bar.querySelector('#qcMountFrustumBtn');
    if (btn) {
      btn.onclick = () => {
        global.__qcPendingGeo3D = cfg;
        let pv = document.getElementById('qcEditor3dPreview');
        if (!pv) { pv = document.createElement('div'); pv.id = 'qcEditor3dPreview'; bar.insertAdjacentElement('afterend', pv); }
        mountSolid3D(pv, cfg, false);
        global.setTimeout(ensure3dCloseBtn, 0);
      };
    }
  }

  function clearCurrentQuestionGeo3D() {
    global.__qcPendingGeo3D = null;
    try { localStorage.removeItem('qc_pending_geo3d'); } catch (_) {}
    const jumpVal = document.getElementById('questionJump')?.value;
    const targetId = (typeof editingId !== 'undefined' && editingId) || jumpVal;
    if (targetId && typeof questions !== 'undefined' && Array.isArray(questions)) {
      const q = questions.find(item => item.id === targetId);
      if (q && (q.geo3d || q.geo3D)) {
        if (global.QCGeo?.Persistence?.removeGeo3DItem) global.QCGeo.Persistence.removeGeo3DItem(q, q.prompt || qText);
        else { delete q.geo3d; delete q.geo3D; }
        if (typeof save === 'function') void save();
        if (typeof renderBank === 'function') renderBank();
      }
    }
  }

  function ensure3dCloseBtn() {
    const qBox = document.getElementById('questionText');
    const editor = qBox ? (qBox.closest('section, .card, .panel, form') || qBox.parentElement?.parentElement) : null;
    if (!editor) return;
    Array.from(editor.querySelectorAll('button')).filter(b => /Phóng to/i.test(b.textContent)).forEach(zBtn => {
      const box = zBtn.parentElement?.parentElement;
      if (!box || box.querySelector('.qc-3d-del-btn')) return;
      if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
      const delBtn = document.createElement('button');
      delBtn.type = 'button'; delBtn.className = 'qc-3d-del-btn'; delBtn.innerHTML = '&#10005;';
      delBtn.title = 'Xóa mô hình 3D';
      delBtn.style.cssText = 'position:absolute;top:11px;right:11px;width:24px;height:24px;padding:0;border-radius:999px;border:1.5px solid rgba(255,255,255,.55);background:linear-gradient(135deg,#f43f5e,#dc2626);color:#fff;font-size:11px;font-weight:900;line-height:1;display:grid;place-items:center;cursor:pointer;box-shadow:0 3px 10px rgba(220,38,38,.45);transition:transform .16s ease,filter .16s ease;z-index:6';
      delBtn.onmouseenter = () => { delBtn.style.transform = 'scale(1.12)'; delBtn.style.filter = 'brightness(1.1)'; };
      delBtn.onmouseleave = () => { delBtn.style.transform = 'scale(1)'; delBtn.style.filter = 'none'; };
      delBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        clearCurrentQuestionGeo3D();
        if (typeof global.__qcClearCurrentGeo3D === 'function') global.__qcClearCurrentGeo3D();
        box.remove();
      };
      box.appendChild(delBtn);
    });
  }

  // Event-driven instead of polling the whole editor five times per second.
  let frustumUiTimer = 0;
  function scheduleFrustumRefresh(delay = 140) {
    global.clearTimeout(frustumUiTimer);
    frustumUiTimer = global.setTimeout(() => {
      frustumUiTimer = 0;
      if (document.visibilityState === 'hidden') return;
      refreshFrustumBar();
      ensure3dCloseBtn();
    }, delay);
  }
  document.addEventListener('input', event => {
    if (event.target?.id === 'questionText') scheduleFrustumRefresh(160);
  }, true);
  document.addEventListener('change', event => {
    if (event.target?.id === 'questionText') scheduleFrustumRefresh(50);
  }, true);
  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('#newQuestionBtn, #cancelEditBtn, #prevQuestionBtn, #nextQuestionBtn')) scheduleFrustumRefresh(80);
    if (target?.closest('#qcMountFrustumBtn')) scheduleFrustumRefresh(0);
  }, true);
  global.addEventListener('qc:editor-question-changed', () => scheduleFrustumRefresh(50));
  scheduleFrustumRefresh(180);
})(window);
