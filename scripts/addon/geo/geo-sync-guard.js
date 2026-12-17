/* Quiz Craft – Addon chống trùng hình vẽ tự động & tự động cập nhật Live khi gõ đề */
(function (global) {
  'use strict';

  const AUTO_BTN_SELECTOR = '#qcAdd2dBtn, #qcAddGraphBtn, #qcAddIntervalBtn, #qcAddOxyBtn, #qcAddPolyRegBtn';
  let liveUpdateTimer = 0;
  let expectingAutoPreview = false;
  let expectTimer = 0;

  function markExpectingAutoPreview() {
    expectingAutoPreview = true;
    global.clearTimeout(expectTimer);
    expectTimer = global.setTimeout(() => { expectingAutoPreview = false; }, 1500);
  }

  // 1. Luôn giữ ảnh vẽ tự động (Đồ thị / 2D) ở #qcStandaloneGeoCard phía trên & ẩn khỏi khung upload đáy
  function deduplicateMediaPreview() {
    const previewList = document.getElementById('questionMediaListPreview');
    const mediaInp = document.getElementById('questionMediaFile');
    let autoUrl = '';
    if (mediaInp) {
      try {
        const list = JSON.parse(mediaInp.dataset.mediaList || '[]');
        const found = Array.isArray(list) ? list.find(it => it?.qcAutoGeo === true && /^data:image\//i.test(String(it.url || ''))) : null;
        if (found) autoUrl = found.url;
      } catch (_) {}
      if (!autoUrl && global.__qcLastAutoGeoUrl) autoUrl = String(global.__qcLastAutoGeoUrl);
    }

    // Compatibility for diagrams created before qcAutoGeo metadata existed:
    // only match the geometry canvas export sizes, never every uploaded PNG.
    if (!autoUrl && previewList) {
      const legacy = Array.from(previewList.children).map(item => ({ item, img: item.querySelector('img') }))
        .find(entry => {
          const img = entry.img;
          return img && /^data:image\/png;base64,/i.test(img.getAttribute('src') || '') &&
            ((img.naturalWidth === 340 && img.naturalHeight === 210) || (img.naturalWidth === 400 && img.naturalHeight === 250));
        });
      if (legacy) {
        autoUrl = legacy.img.getAttribute('src') || '';
        legacy.item.dataset.qcAutoGeo = '1';
        try {
          const list = JSON.parse(mediaInp?.dataset.mediaList || '[]');
          const match = Array.isArray(list) ? list.find(item => item?.url === autoUrl) : null;
          if (match) { match.qcAutoGeo = true; mediaInp.dataset.mediaList = JSON.stringify(list); }
        } catch (_) {}
      }
    }

    if (previewList) {
      Array.from(previewList.children).forEach(item => {
        if (item.id === 'qcStandaloneGeoCard' || item.dataset.qcUserManual === '1') return;
        const im = item.querySelector('img');
        const src = im ? (im.getAttribute('src') || '') : '';
        if (item.dataset.qcAutoGeo === '1' || (autoUrl && src === autoUrl)) {
          if (item.style.display !== 'none') {
            item.dataset.qcAutoGeo = '1';
            item.style.setProperty('display', 'none', 'important');
          }
        }
      });
    }

    if (!autoUrl) return;
    let standalone = document.getElementById('qcStandaloneGeoCard');
    if (!standalone) {
      const bar = document.getElementById('qcAutoGeoBar') || document.getElementById('questionText');
      if (!bar) return;
      standalone = document.createElement('div');
      standalone.id = 'qcStandaloneGeoCard';
      standalone.className = 'qc-standalone-geo-card';
      standalone.dataset.qcAutoGeo = '1';
      standalone.dataset.qcGeoSource = String(document.getElementById('questionText')?.value || '').trim();
      standalone.style.cssText = 'position:relative;display:inline-flex;align-items:center;justify-content:center;width:210px;height:132px;min-width:210px;min-height:132px;margin:8px 0;border-radius:12px;border:2px solid #38bdf8;background:#fff;overflow:hidden;box-shadow:0 4px 14px rgba(0,0,0,.22)';
      const im = document.createElement('img');
      im.alt = 'Hình vẽ tự động';
      im.src = autoUrl;
      im.style.cssText = 'width:210px;height:132px;object-fit:contain;display:block;background:#fff';
      const del = document.createElement('button');
      del.type = 'button';
      del.textContent = '✕';
      del.style.cssText = 'position:absolute;top:6px;left:6px;z-index:5;width:24px;height:24px;border-radius:50%;border:2px solid #fff;background:#f87171;color:#fff;font-size:12px;font-weight:bold;cursor:pointer;display:flex;align-items:center;justify-content:center';
      del.onclick = () => {
        if (mediaInp) { mediaInp.dataset.mediaList = '[]'; mediaInp.dataset.mediaUrl = ''; }
        if (typeof global.renderQuestionMediaPreview === 'function') global.renderQuestionMediaPreview();
        const f = document.getElementById('questionForm');
        if (f) f.dispatchEvent(new Event('change', { bubbles: true }));
        standalone.remove();
      };
      standalone.append(im, del);
      bar.insertAdjacentElement('afterend', standalone);
    } else {
      const im = standalone.querySelector('img');
      if (im && !global.__qcGraphAnimId && im.src !== autoUrl) im.src = autoUrl;
    }
  }

  // 2. Tự động vẽ lại hình khi người dùng gõ sửa đề bài (khóa chống xóa nhầm khung hình khi đang gõ)
  function triggerLiveRedraw() {
    if (global.__qcGeoLocked) return;
    const standalone = document.getElementById('qcStandaloneGeoCard');
    if (!standalone || standalone.dataset.qcAutoGeo !== '1') return;
    const text = String(document.getElementById('questionText')?.value || '').trim();
    if (!text || text === String(standalone.dataset.qcGeoSource || '')) return;
    standalone.style.setProperty('display', '', 'important');

    const btn = document.querySelector(AUTO_BTN_SELECTOR);
    if (btn && !btn.disabled && !btn.hidden) {
      const image = standalone.querySelector('img');
      global.__qcReplaceCurrentFigure = true;
      global.__qcReplacingAutoGeoOldUrl = image?.getAttribute('src') || '';
      global.__qcAutoGeoLive = true;
      btn.click();
    }
  }

  function bootGuard() {
    const previewList = document.getElementById('questionMediaListPreview');
    if (previewList) {
      let previewSyncTimer = 0;
      const observer = new MutationObserver(() => {
        global.clearTimeout(previewSyncTimer);
        previewSyncTimer = global.setTimeout(() => {
          previewSyncTimer = 0;
          deduplicateMediaPreview();
          // Bind only images newly present in the media preview.
          previewList.querySelectorAll('img:not([data-qc-guard-bound])').forEach(img => {
            img.dataset.qcGuardBound = '1';
            img.addEventListener('load', deduplicateMediaPreview, { once: true });
          });
        }, 55);
      });
      observer.observe(previewList, { childList: true, subtree: true });
    }

    // Gắn cụm nút Xoay/Lật ngay khoảng trống bên phải khung hình + giữ phóng to khi bấm ảnh
    const attachZoomControl = () => {
      const card = document.getElementById('qcStandaloneGeoCard');
      if (!card || card.dataset.qcZoomReady === '1') return;
      card.dataset.qcZoomReady = '1';

      const openZoom = () => {
        if (typeof global.__qcOpenGeoStudio === 'function') {
          global.__qcOpenGeoStudio();
          return;
        }
        const img = card.querySelector('img');
        if (!img || !img.src) return;
        let lb = document.getElementById('qcGeoLightbox');
        if (lb) lb.remove();
        lb = document.createElement('div');
        lb.id = 'qcGeoLightbox';
        lb.innerHTML = `<img src="${img.src}" alt="Phóng to hình vẽ">`;
        lb.onclick = () => lb.remove();
        document.body.appendChild(lb);
      };

      const cardImg = card.querySelector('img');
      if (cardImg) {
        cardImg.draggable = false;
        cardImg.ondragstart = (e) => e.preventDefault();
        cardImg.title = 'Bấm vào ảnh để phóng to & chỉnh sửa';
        cardImg.onclick = openZoom;
      }
    };

    document.addEventListener('dragstart', e => {
      const el = e.target instanceof Element ? e.target : null;
      if (el && (el.closest('#qcStandaloneGeoCard') || el.matches('#questionMediaListPreview img'))) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') document.getElementById('qcGeoLightbox')?.remove();
    });

    // Theo dõi vùng chứa editor để phát hiện ngay khi #qcStandaloneGeoCard xuất hiện
    const editorPanel = document.getElementById('questionForm') || document.getElementById('manualQuestionEditor');
    if (editorPanel) {
      let editorMediaSyncTimer = 0;
      const scheduleEditorMediaSync = () => {
        global.clearTimeout(editorMediaSyncTimer);
        editorMediaSyncTimer = global.setTimeout(() => {
          editorMediaSyncTimer = 0;
          deduplicateMediaPreview();
          attachZoomControl();
        }, 55);
      };
      new MutationObserver(records => {
        const relevant = records.some(record => {
          if (record.target?.id === 'questionMediaListPreview' || record.target?.id === 'qcStandaloneGeoCard') return true;
          return [...record.addedNodes, ...record.removedNodes].some(node => {
            if (!(node instanceof Element)) return false;
            return node.id === 'qcStandaloneGeoCard' || node.id === 'questionMediaListPreview'
              || node.classList?.contains('qc-geo-row-wrap')
              || !!node.querySelector?.('#qcStandaloneGeoCard, #questionMediaListPreview');
          });
        });
        if (relevant) scheduleEditorMediaSync();
      }).observe(editorPanel, { childList: true, subtree: true });
    }

    // Bắt chính xác khoảnh khắc file qc-auto-geo.png được đẩy vào input
    document.addEventListener('change', event => {
      const input = event.target;
      if (input && input.id === 'questionMediaFile' && input.files) {
        const hasAuto = Array.from(input.files).some(f => f.name === 'qc-auto-geo.png');
        if (hasAuto) {
          markExpectingAutoPreview();
          deduplicateMediaPreview();
        } else {
          const previewList = document.getElementById('questionMediaListPreview');
          if (previewList) {
            Array.from(previewList.children).forEach(el => {
              if (el.id !== 'qcStandaloneGeoCard' && el.dataset.qcAutoGeo !== '1') {
                el.dataset.qcUserManual = '1';
              }
            });
          }
        }
      }
    }, true);

    // Bật trạng thái Live khi người dùng chủ động bấm nút vẽ lần đầu
    document.addEventListener('click', event => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      if (target.closest(AUTO_BTN_SELECTOR)) {
        global.__qcAutoGeoLive = true;
        markExpectingAutoPreview();
        if (!target.closest('#qcAddGraphBtn')) {
          global.__qcCurGraphSamples = null;
          global.__qcActiveGraphParsed = null;
        }
        [20, 80, 200, 450].forEach(ms => global.setTimeout(() => {
          deduplicateMediaPreview();
          const bar = document.getElementById('qcAutoGeoBar');
          const card = document.getElementById('qcStandaloneGeoCard');
          const host = card?.parentElement?.classList.contains('qc-geo-row-wrap') ? card.parentElement : card;
          if (bar && host && bar.nextElementSibling !== host) {
            bar.insertAdjacentElement('afterend', host);
          }
        }, ms));
        global.setTimeout(() => {
          if (typeof global.renderQuestionMediaPreview === 'function') global.renderQuestionMediaPreview();
          const form = document.getElementById('questionForm');
          if (form) form.dispatchEvent(new Event('change', { bubbles: true }));
          global.__qcRefreshSingleFigureUI?.();
          global.__qcRefreshEditorLiveMirror?.();
          global.setTimeout(() => {
            if (typeof global.flushEditorAutosave === 'function') global.flushEditorAutosave();
            else if (typeof global.autosaveEditorQuestion === 'function') global.autosaveEditorQuestion();
          }, 50);
        }, 360);
      }

      if (target.closest('#resetFormBtn, #cancelEditBtn, #prevQuestionBtn, #nextQuestionBtn, #saveBtn')) {
        global.__qcAutoGeoLive = false;
        if (!target.closest('#saveBtn')) {
          global.__qcGeoViewTransform = { rot: 0, fx: 1, fy: 1, baseSrc: '' };
        }
      }
    }, true);

    // Tự động cập nhật hình sau khi ngừng gõ 320ms
    document.addEventListener('input', event => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target || target.id !== 'questionText') return;

      global.clearTimeout(liveUpdateTimer);
      liveUpdateTimer = global.setTimeout(triggerLiveRedraw, 320);
    });
  }

  // 3. Nâng cấp nhận diện: Điểm ngoài/trong (Tam giác & Tứ giác) + Tự động nâng cấp 2D -> 3D không gian
  function patchTriangleOutsidePointRule() {
    const qBox = document.getElementById('questionText');
    const bar = document.getElementById('qcAutoGeoBar');
    if (!qBox || !bar) return;

    const txt = qBox.value || '';
    const mExtPt = txt.match(/(?:lấy|cho|chọn|kẻ|vẽ|đặt)\s+(?:1\s+|một\s+)?điểm\s+([A-Z])\s*(?:bất\s*k[ìỳ]\s*)?(?:nằm\s+)?(ngoài|trong)(?:\s+(?:tam\s*giác|tứ\s*giác|hình\s*(?:vuông|chữ\s*nhật|bình\s*hành|thoi|thang)|mặt\s*phẳng|\([A-Z]{3,4}\)))?/i);
    const mTri = txt.match(/tam\s*giác(?:\s+(?:vuông|cân|đều|tù|nhọn))?(?:\s+cân)?(?:\s+([A-Z]{3}))?(?:\s+(?:vuông|cân))?(?:\s+tại\s+([A-Z]))?(?:\s+([A-Z]{3}))?/i);
    const mQuad = txt.match(/(hình\s*(?:vuông|chữ\s*nhật|bình\s*hành|thang(?:\s*vuông|\s*cân)?|thoi)|tứ\s*giác)\s*([A-Z]{4})?/i);

    // (Các khối 3D mở rộng đã tách sang addon độc lập geo-3d-extended.js)
    // Tự động nâng cấp 2D -> 3D nếu có dấu hiệu không gian (ngoài mặt phẳng, ⊥ mặt phẳng, hình chóp...)
    const is3DPromoted = /(?:ngoài|không\s*thuộc)\s+(?:mặt\s*phẳng|mp|\([A-Z]{3,4}\))|vuông\s*góc\s*(?:với\s*)?(?:mặt\s*phẳng|đáy|\([A-Z]{3,4}\))|⊥\s*\([A-Z]{3,4}\)|hình\s*chóp/i.test(txt);
    if (is3DPromoted && (mTri || mQuad) && typeof global.__qcMount3DViewer === 'function') {
      const apex = mExtPt ? mExtPt[1].toUpperCase() : 'S';
      const baseName = mQuad ? (mQuad[2] || 'ABCD').toUpperCase() : (mTri[1] || mTri[3] || 'ABC').toUpperCase();
      const title3D = `Hình chóp ${apex}.${baseName} (Nâng cấp từ mô tả 2D)`;
      const geo3d = { kind: 'pyramid', type: baseName.length >= 4 ? 'pyramid_quad' : 'pyramid_tri', title: title3D, apex, base: baseName, labels: [apex, ...baseName.split('')], rawText: txt };
      bar.style.display = 'flex';
      bar.innerHTML = `<span style="color:#7dd3fc">🧊 Nâng cấp không gian 3D: <b>${title3D}</b></span><button type="button" id="qcAdd3dBtn" class="button button-primary" style="min-height:28px;padding:0 11px;font-size:11.5px">🧊 Gắn mô hình 3D xoay 360°</button>`;
      const btn3d = bar.querySelector('#qcAdd3dBtn');
      if (btn3d) {
        btn3d.onclick = () => {
          global.__qcPendingGeo3D = geo3d;
          let pv = document.getElementById('qcEditor3dPreview');
          if (!pv) { pv = document.createElement('div'); pv.id = 'qcEditor3dPreview'; bar.insertAdjacentElement('afterend', pv); }
          global.__qcMount3DViewer(pv, geo3d);
        };
      }
      return;
    }

    if (!mExtPt || (!mTri && !mQuad)) return;

    // Nhánh 2D cho Tứ giác / Hình vuông có điểm S nằm ngoài/trong
    if (mQuad && !mTri) {
      const qLetters = (mQuad[2] || 'ABCD').toUpperCase();
      const kL = mExtPt[1].toUpperCase();
      const isOutside = /ngoài/i.test(mExtPt[2]);
      const qTitle = mQuad[1][0].toUpperCase() + mQuad[1].slice(1);

      bar.style.display = 'flex';
      bar.innerHTML = `<span style="color:#7dd3fc">📐 Phát hiện tổ hợp: <b>${qTitle} ${qLetters} & điểm ${kL}</b></span><button type="button" id="qcAdd2dBtn" class="button button-primary" style="min-height:28px;padding:0 11px;font-size:11.5px">🎨 Vẽ tổ hợp hình</button>`;

      const btnQ = bar.querySelector('#qcAdd2dBtn');
      if (!btnQ) return;
      btnQ.onclick = () => {
        const cvs = document.createElement('canvas');
        cvs.width = 340; cvs.height = 210;
        const rawCtx = cvs.getContext('2d');
        rawCtx.fillStyle = '#fff'; rawCtx.fillRect(0, 0, 340, 210);
        const ctx = global.QCGeo?.Animator ? global.QCGeo.Animator.createRecorder(rawCtx, 340, 210) : rawCtx;
        ctx.strokeStyle = '#0f172a'; ctx.fillStyle = '#0f172a'; ctx.lineWidth = 2; ctx.font = 'bold 14px Arial';

        const kind = mQuad[1].toLowerCase();
        const isRect = /chữ\s*nhật/.test(kind), isSquare = /vuông/.test(kind) && !/thang/.test(kind);
        const w = isSquare ? 116 : 150, h = isSquare ? 116 : 96, skew = (isRect || isSquare) ? 0 : 24;
        const xL = 145 - w / 2, yT = 112 - h / 2;
        const p = [...qLetters];
        const pts = {
          [p[0]]: new Array(xL + skew / 2, yT),
          [p[1]]: new Array(xL + w + skew / 2, yT),
          [p[2]]: new Array(xL + w - skew / 2, yT + h),
          [p[3]]: new Array(xL - skew / 2, yT + h)
        };

        ctx.beginPath();
        ctx.moveTo(pts[p[0]][0], pts[p[0]][1]);
        ctx.lineTo(pts[p[1]][0], pts[p[1]][1]);
        ctx.lineTo(pts[p[2]][0], pts[p[2]][1]);
        ctx.lineTo(pts[p[3]][0], pts[p[3]][1]);
        ctx.closePath(); ctx.stroke();
        if (isRect || isSquare) ctx.strokeRect(pts[p[3]][0], pts[p[3]][1] - 12, 12, 12);

        if (/đường\s*chéo|giao\s*điểm|tâm\s*O/i.test(txt)) {
          ctx.beginPath(); ctx.moveTo(pts[p[0]][0], pts[p[0]][1]); ctx.lineTo(pts[p[2]][0], pts[p[2]][1]); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(pts[p[1]][0], pts[p[1]][1]); ctx.lineTo(pts[p[3]][0], pts[p[3]][1]); ctx.stroke();
          const mC = txt.match(/(?:tâm|giao\s*điểm)\s*([A-Z])/i);
          if (mC) {
            const cL = mC[1].toUpperCase();
            pts[cL] = new Array((pts[p[0]][0] + pts[p[2]][0]) / 2, (pts[p[0]][1] + pts[p[2]][1]) / 2);
          }
        }

        pts[kL] = isOutside ? new Array(268, 42) : new Array(158, 95);
        for (const jm of txt.matchAll(/(?:nối|kẻ|vẽ|đoạn(?:\s*thẳng)?)\s+([A-Z]{2})/gi)) {
          const a = jm[1][0].toUpperCase(), b = jm[1][1].toUpperCase();
          if (pts[a] && pts[b]) { ctx.beginPath(); ctx.moveTo(pts[a][0], pts[a][1]); ctx.lineTo(pts[b][0], pts[b][1]); ctx.stroke(); }
        }

        Object.entries(pts).forEach(([lbl, pt]) => {
          ctx.beginPath(); ctx.arc(pt[0], pt[1], 2.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillText(lbl, pt[0] - 6, pt[1] < 110 ? pt[1] - 7 : pt[1] + 15);
        });

        if (global.QCGeo?.Media) {
          global.QCGeo.Media.attachGeneratedImageToQuestion(cvs.toDataURL('image/png'), `${qTitle} ${qLetters} & điểm ${kL}`, ctx.__ops);
        }
      };
      return;
    }

    const letters = (mTri[1] || mTri[3] || 'ABC').toUpperCase();
    const rightAt = (mTri[2] || (txt.match(/vuông\s*(?:góc\s*)?(?:tại|ở)\s*([A-Z])/i)?.[1]) || '').toUpperCase();
    const isRight = /vuông/i.test(mTri[0]) || !!rightAt;
    const kL = mExtPt[1].toUpperCase();
    const isOutside = /ngoài/i.test(mExtPt[2]);

    bar.style.display = 'flex';
    bar.innerHTML = `<span style="color:#7dd3fc">📐 Phát hiện tổ hợp: <b>Tam giác ${letters} & điểm ${kL}</b></span><button type="button" id="qcAdd2dBtn" class="button button-primary" style="min-height:28px;padding:0 11px;font-size:11.5px">🎨 Vẽ tổ hợp hình</button>`;

    const btn = bar.querySelector('#qcAdd2dBtn');
    if (!btn) return;
    btn.onclick = () => {
      const cvs = document.createElement('canvas');
      cvs.width = 340; cvs.height = 210;
      const rawCtx = cvs.getContext('2d');
      rawCtx.fillStyle = '#fff';
      rawCtx.fillRect(0, 0, 340, 210);
      const ctx = global.QCGeo?.Animator ? global.QCGeo.Animator.createRecorder(rawCtx, 340, 210) : rawCtx;
      ctx.strokeStyle = '#0f172a'; ctx.fillStyle = '#0f172a'; ctx.lineWidth = 2; ctx.font = 'bold 14px Arial';

      let p = [...letters];
      if (isRight && rightAt && p.includes(rightAt)) p = [rightAt, ...p.filter(c => c !== rightAt)];
      const pts = isRight
        ? { [p[0]]: new Array(95, 165), [p[1]]: new Array(95, 45), [p[2]]: new Array(255, 165) }
        : { [p[0]]: new Array(170, 38), [p[1]]: new Array(95, 168), [p[2]]: new Array(255, 168) };

      const [vA, vB, vC] = [pts[p[0]], pts[p[1]], pts[p[2]]];
      ctx.beginPath(); ctx.moveTo(vA[0], vA[1]); ctx.lineTo(vB[0], vB[1]); ctx.lineTo(vC[0], vC[1]); ctx.closePath(); ctx.stroke();
      if (isRight) ctx.strokeRect(vA[0], vA[1] - 13, 13, 13);

      // Đường cao AH nếu có
      for (const mAlt of txt.matchAll(/đường\s*cao\s*([A-Z])([A-Z])/gi)) {
        const topL = mAlt[1].toUpperCase(), hL = mAlt[2].toUpperCase();
        if (pts[topL]) {
          const others = p.filter(c => c !== topL);
          const A = pts[others[0]], B = pts[others[1]], P = pts[topL];
          const dx = B[0] - A[0], dy = B[1] - A[1], t = ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / (dx * dx + dy * dy || 1);
          const H = [A[0] + t * dx, A[1] + t * dy];
          pts[hL] = H;
          ctx.beginPath(); ctx.moveTo(P[0], P[1]); ctx.lineTo(H[0], H[1]); ctx.stroke();
          ctx.fillText(hL, H[0] + 6, H[1] - 5);
        }
      }

      // Tính vị trí điểm K & độ dài KA = k * CB
      const gx = (vA[0] + vB[0] + vC[0]) / 3, gy = (vA[1] + vB[1] + vC[1]) / 3;
      const mAnchor = txt.match(new RegExp('(?:nối|đoạn)\\s*(?:' + kL + '([A-Z])|([A-Z])' + kL + ')|\\b(?:' + kL + '([A-Z])|([A-Z])' + kL + ')\\s*=', 'i'));
      const anchorL = (mAnchor && (mAnchor[1] || mAnchor[2] || mAnchor[3] || mAnchor[4]) || p[0]).toUpperCase();
      const anchorPt = pts[anchorL] || vA;

      let targetLen = 58;
      const normTxt = txt.replace(/\s*\n\s*/g, '/');
      const mRatio = normTxt.match(new RegExp('\\b(?:' + kL + anchorL + '|' + anchorL + kL + ')\\s*=\\s*(\\d+(?:[.,]\\d+)?)\\s*(?:\\/\\s*(\\d+(?:[.,]\\d+)?))?\\s*([A-Z])([A-Z])\\b', 'i'));
      if (mRatio && pts[mRatio[3].toUpperCase()] && pts[mRatio[4].toUpperCase()]) {
        const kv = parseFloat(mRatio[1].replace(',', '.')) / (mRatio[2] ? parseFloat(mRatio[2].replace(',', '.')) : 1);
        const r1 = pts[mRatio[3].toUpperCase()], r2 = pts[mRatio[4].toUpperCase()];
        targetLen = Math.max(24, Math.min(105, kv * Math.hypot(r2[0] - r1[0], r2[1] - r1[1])));
      }

      if (!isOutside) {
        pts[kL] = [gx + 8, gy + 6];
      } else {
        const ang = Math.atan2(anchorPt[1] - gy, anchorPt[0] - gx) + 0.35;
        pts[kL] = [
          Math.max(24, Math.min(312, anchorPt[0] + Math.cos(ang) * targetLen)),
          Math.max(22, Math.min(192, anchorPt[1] + Math.sin(ang) * targetLen))
        ];
      }

      // Nối các đoạn thẳng (KA...)
      for (const jm of txt.matchAll(/(?:nối|kẻ|vẽ|đoạn(?:\s*thẳng)?)\s+([A-Z]{2})/gi)) {
        const a = jm[1][0].toUpperCase(), b = jm[1][1].toUpperCase();
        if (pts[a] && pts[b]) {
          ctx.beginPath(); ctx.moveTo(pts[a][0], pts[a][1]); ctx.lineTo(pts[b][0], pts[b][1]); ctx.stroke();
        }
      }

      Object.entries(pts).forEach(([lbl, pt]) => {
        if (lbl === kL) { ctx.beginPath(); ctx.arc(pt[0], pt[1], 2.5, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillText(lbl, pt[0] - 14, pt[1] < 105 ? pt[1] - 6 : pt[1] + 14);
      });

      if (global.QCGeo?.Media) {
        global.QCGeo.Media.attachGeneratedImageToQuestion(cvs.toDataURL('image/png'), `Tam giác ${letters} & điểm ${kL}`, ctx.__ops);
      }
    };
  }

  // 3B. Tứ giác linh hoạt: Hình chữ nhật / Hình bình hành tâm bất kỳ, Hình thang có tỷ lệ 2 đáy (DC = 1/2 AB)
  function patchQuadFlexibleRule() {
    const qBox = document.getElementById('questionText');
    if (!qBox) return;

    const txt = qBox.value || '';
    const mQuad = txt.match(/(hình\s*(?:vuông|chữ\s*nhật|bình\s*hành|thang(?:\s*vuông|\s*cân)?|thoi)|tứ\s*giác)\s*([A-Z]{4})?/i);
    if (!mQuad || /tam\s*giác|đường\s*tròn|hình\s*chóp|lăng\s*trụ|tứ\s*diện/i.test(txt)) return;

    const kind = mQuad[1].toLowerCase();
    const letters = (mQuad[2] || 'ABCD').toUpperCase();
    const hasCustomCenter = /tâm\s+([A-Z])/i.test(txt);
    const hasTrapezoidRatio = /thang/.test(kind) && /=/.test(txt);
    const isPara = /bình\s*hành/.test(kind);
    if (!hasCustomCenter && !hasTrapezoidRatio && !isPara) return;

    let bar = document.getElementById('qcAutoGeoBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'qcAutoGeoBar';
      bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:6px 0;padding:7px 11px;border-radius:10px;border:1px dashed #38bdf8;background:rgba(56,189,248,.1);font-size:12px';
      qBox.insertAdjacentElement('afterend', bar);
    }

    const qTitle = mQuad[1][0].toUpperCase() + mQuad[1].slice(1);
    const nextHtml = `<span style="color:#7dd3fc">📐 Tổ hợp: <b>${qTitle} ${letters}</b></span><button type="button" id="qcAdd2dBtn" class="button button-primary" style="min-height:28px;padding:0 11px;font-size:11.5px;white-space:nowrap">🎨 Vẽ tổ hợp hình</button>`;
    bar.style.setProperty('display', 'flex', 'important');
    if (bar.innerHTML !== nextHtml) {
      bar.innerHTML = nextHtml;
    }

    const btn = bar.querySelector('#qcAdd2dBtn');
    if (!btn) return;
    btn.onclick = () => {
      const cvs = document.createElement('canvas');
      cvs.width = 340; cvs.height = 210;
      const ctx = cvs.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 340, 210);
      ctx.strokeStyle = '#0f172a'; ctx.fillStyle = '#0f172a'; ctx.lineWidth = 2; ctx.font = 'bold 14px Arial';

      const p = [...letters];
      let pts = {};
      if (/thang/.test(kind)) {
        const norm = txt.replace(/\s*\n\s*/g, '/');
        const mR = norm.match(/\b([A-Z]{2})\s*=\s*(\d+(?:[.,]\d+)?)\s*(?:\/\s*(\d+(?:[.,]\d+)?))?\s*([A-Z]{2})\b/i);
        let topW = 110, botW = 190;
        if (mR) {
          const kv = parseFloat(mR[2].replace(',', '.')) / (mR[3] ? parseFloat(mR[3].replace(',', '.')) : 1);
          const s1 = mR[1].toUpperCase(), s2 = mR[4].toUpperCase();
          const topSeg = p[0] + p[1], botSeg = p[2] + p[3];
          if ((s1 === botSeg || s1 === p[3] + p[2]) && (s2 === topSeg || s2 === p[1] + p[0])) {
            topW = 180; botW = Math.max(60, Math.min(220, topW * kv));
          } else if ((s1 === topSeg || s1 === p[1] + p[0]) && (s2 === botSeg || s2 === p[3] + p[2])) {
            botW = 190; topW = Math.max(60, Math.min(220, botW * kv));
          }
        }
        const skew = /vuông/.test(kind) ? 0 : (topW - botW) / 2;
        pts = {
          [p[0]]: new Array(170 - topW / 2, 52),
          [p[1]]: new Array(170 + topW / 2, 52),
          [p[2]]: new Array(170 - topW / 2 + skew + botW, 158),
          [p[3]]: new Array(170 - topW / 2 + skew, 158)
        };
      } else {
        const isRect = /chữ\s*nhật/.test(kind), isSq = /vuông/.test(kind);
        const w = isSq ? 116 : 168, h = isSq ? 116 : 98, sk = (isRect || isSq) ? 0 : 34;
        const x0 = 170 - w / 2, y0 = 105 - h / 2;
        pts = {
          [p[0]]: new Array(x0 + sk / 2, y0),
          [p[1]]: new Array(x0 + w + sk / 2, y0),
          [p[2]]: new Array(x0 + w - sk / 2, y0 + h),
          [p[3]]: new Array(x0 - sk / 2, y0 + h)
        };
      }

      ctx.beginPath();
      ctx.moveTo(pts[p[0]][0], pts[p[0]][1]); ctx.lineTo(pts[p[1]][0], pts[p[1]][1]);
      ctx.lineTo(pts[p[2]][0], pts[p[2]][1]); ctx.lineTo(pts[p[3]][0], pts[p[3]][1]);
      ctx.closePath(); ctx.stroke();

      if (/chữ\s*nhật|vuông/.test(kind) && !/thang/.test(kind)) {
        ctx.strokeRect(pts[p[3]][0], pts[p[3]][1] - 12, 12, 12);
      }

      const mCenter = txt.match(/(?:tâm|giao\s*điểm(?:\s*hai\s*đường\s*chéo)?)\s+([A-Z])/i);
      if (mCenter || /đường\s*chéo/i.test(txt)) {
        ctx.beginPath(); ctx.moveTo(pts[p[0]][0], pts[p[0]][1]); ctx.lineTo(pts[p[2]][0], pts[p[2]][1]); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(pts[p[1]][0], pts[p[1]][1]); ctx.lineTo(pts[p[3]][0], pts[p[3]][1]); ctx.stroke();
        if (mCenter) {
          const cL = mCenter[1].toUpperCase();
          const cx = (pts[p[0]][0] + pts[p[2]][0]) / 2, cy = (pts[p[0]][1] + pts[p[2]][1]) / 2;
          ctx.beginPath(); ctx.arc(cx, cy, 2.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillText(cL, cx - 5, cy - 8);
        }
      }

      Object.entries(pts).forEach(([lbl, pt]) => {
        ctx.fillText(lbl, pt[0] - 5, pt[1] < 105 ? pt[1] - 7 : pt[1] + 15);
      });

      if (global.QCGeo?.Media) {
        global.QCGeo.Media.attachGeneratedImageToQuestion(cvs.toDataURL('image/png'), `${qTitle} ${letters}`);
      }
    };
  }

  // 4. Đường tròn tổng hợp linh hoạt: Tiếp tuyến (đơn/cặp cắt nhau), Đường kính xoay góc, Dây cung
  function patchCircleDiameterRule() {
    const qBox = document.getElementById('questionText');
    const bar = document.getElementById('qcAutoGeoBar');
    if (!qBox || !bar) return;

    const txt = qBox.value || '';
    if (!/(?:đường\s*tròn|hình\s*tròn)/i.test(txt)) return;
    if (/tam\s*giác|tứ\s*giác|hình\s*(?:vuông|chữ\s*nhật|thang|thoi|bình\s*hành)/i.test(txt)) return;

    const mO = txt.match(/(?:tâm\s+|đường\s*tròn\s*\(\s*)([A-Z])/i);
    const O = mO ? mO[1].toUpperCase() : 'O';

    const diams = [];
    for (const dm of txt.matchAll(/đường\s*kính\s+((?:[A-Z]{2}(?:\s*(?:,|và|&)\s*)?)+)/gi)) {
      for (const pair of dm[1].matchAll(/([A-Z])([A-Z])/gi)) {
        diams.push([pair[1].toUpperCase(), pair[2].toUpperCase()]);
      }
    }

    const tans = [];
    for (const tm of txt.matchAll(/(?:tiếp\s*tuyến\s+((?:[A-Z]{2}(?:\s*(?:,|và|&)\s*)?)+)|((?:[A-Z]{2}(?:\s*(?:,|và|&)\s*)?)+)\s+là\s+(?:hai\s+|2\s+|các\s+)?tiếp\s*tuyến)/gi)) {
      const grp = tm[1] || tm[2] || '';
      for (const pair of grp.matchAll(/([A-Z])([A-Z])/gi)) {
        tans.push([pair[1].toUpperCase(), pair[2].toUpperCase()]);
      }
    }

    const chords = [];
    for (const cm of txt.matchAll(/dây(?:\s*cung)?\s+((?:[A-Z]{2}(?:\s*(?:,|và|&)\s*)?)+)/gi)) {
      for (const pair of cm[1].matchAll(/([A-Z])([A-Z])/gi)) {
        chords.push([pair[1].toUpperCase(), pair[2].toUpperCase()]);
      }
    }

    if (!diams.length && !tans.length && !chords.length) return;

    const tagParts = [];
    if (tans.length) tagParts.push('Tiếp tuyến ' + tans.map(t => t.join('')).join(', '));
    if (diams.length) tagParts.push('ĐK ' + diams.map(d => d.join('')).join(', '));
    if (chords.length) tagParts.push('Dây ' + chords.map(c => c.join('')).join(', '));

    const nextHtml = `<span style="color:#7dd3fc">📐 Tổ hợp: <b>Đường tròn (${O}) – ${tagParts.join(' · ')}</b></span><button type="button" id="qcAdd2dBtn" class="button button-primary" style="min-height:28px;padding:0 11px;font-size:11.5px;white-space:nowrap">🎨 Vẽ tổ hợp hình</button>`;
    if (bar.innerHTML !== nextHtml) {
      bar.style.display = 'flex';
      bar.innerHTML = nextHtml;
    }

    const btn = bar.querySelector('#qcAdd2dBtn');
    if (!btn) return;
    btn.onclick = () => {
      const mAng = txt.match(/(?:góc|tạo|hợp|bằng|=|là)\s*(?:[A-Z]O[A-Z]\s*=\s*)?(\d+(?:[.,]\d+)?)\s*(?:°|độ)/i)
        || txt.match(/(\d+(?:[.,]\d+)?)\s*(?:°|độ)/i);
      const degVal = mAng ? parseFloat(mAng[1].replace(',', '.')) : NaN;
      const isPerp = /vuông\s*góc|⊥/i.test(txt) || degVal === 90;
      const targetStep = isPerp ? (Math.PI / 2) : (Number.isFinite(degVal) ? (degVal * Math.PI / 180) : (Math.PI / 3));
      const baseAng = /thẳng\s*đứng/i.test(txt) ? (-Math.PI / 2) : Math.PI;

      const cvs = document.createElement('canvas');
      cvs.width = 340; cvs.height = 210;
      const ctx = cvs.getContext('2d');
      const cx = tans.length ? 205 : 170, cy = 105, r = 62;
      const onCir = a => new Array(cx + r * Math.cos(a), cy + r * Math.sin(a));

      const drawRight = (V, p1, p2, s = 9) => {
        const d1 = Math.hypot(p1[0] - V[0], p1[1] - V[1]) || 1, d2 = Math.hypot(p2[0] - V[0], p2[1] - V[1]) || 1;
        const u1x = (p1[0] - V[0]) / d1 * s, u1y = (p1[1] - V[1]) / d1 * s;
        const u2x = (p2[0] - V[0]) / d2 * s, u2y = (p2[1] - V[1]) / d2 * s;
        ctx.beginPath();
        ctx.moveTo(V[0] + u1x, V[1] + u1y);
        ctx.lineTo(V[0] + u1x + u2x, V[1] + u1y + u2y);
        ctx.lineTo(V[0] + u2x, V[1] + u2y);
        ctx.stroke();
      };

      const applyViewTransform = (srcCvs) => {
        const vt = global.__qcGeoViewTransform;
        if (!vt || (vt.rot % 360 === 0 && vt.fx === 1 && vt.fy === 1)) return srcCvs.toDataURL('image/png');
        const outCvs = document.createElement('canvas');
        outCvs.width = 340; outCvs.height = 210;
        const oCtx = outCvs.getContext('2d');
        const rad = (vt.rot * Math.PI) / 180;
        const bw = 340 * Math.abs(Math.cos(rad)) + 210 * Math.abs(Math.sin(rad));
        const bh = 340 * Math.abs(Math.sin(rad)) + 210 * Math.abs(Math.cos(rad));
        const fit = Math.min(1, 340 / bw, 210 / bh);
        oCtx.fillStyle = '#fff'; oCtx.fillRect(0, 0, 340, 210);
        oCtx.translate(170, 105);
        oCtx.rotate(rad);
        oCtx.scale(vt.fx * fit, vt.fy * fit);
        oCtx.drawImage(srcCvs, -170, -105, 340, 210);
        return outCvs.toDataURL('image/png');
      };

      const drawFrame = (curStep, isFinal) => {
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 340, 210);
        ctx.strokeStyle = '#0f172a'; ctx.fillStyle = '#0f172a'; ctx.lineWidth = 2; ctx.font = 'bold 14px Arial';
        const P = { [O]: new Array(cx, cy) };

        // A. Vẽ cặp tiếp tuyến cắt nhau (VD: AB, AC) hoặc 1 tiếp tuyến
        if (tans.length >= 2 && tans[0][0] === tans[1][0]) {
          const extL = tans[0][0], t1L = tans[0][1], t2L = tans[1][1];
          const oaDist = 142;
          P[extL] = new Array(cx - oaDist, cy);
          const phi = Math.acos(r / oaDist);
          P[t1L] = onCir(Math.PI + phi);
          P[t2L] = onCir(Math.PI - phi);

          ctx.beginPath(); ctx.moveTo(P[extL][0], P[extL][1]); ctx.lineTo(P[t1L][0], P[t1L][1]); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(P[extL][0], P[extL][1]); ctx.lineTo(P[t2L][0], P[t2L][1]); ctx.stroke();

          ctx.save(); ctx.setLineDash([4, 4]); ctx.lineWidth = 1.4; ctx.strokeStyle = '#475569';
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(P[t1L][0], P[t1L][1]); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(P[t2L][0], P[t2L][1]); ctx.stroke();
          ctx.restore();

          drawRight(P[t1L], P[extL], P[O], 8);
          drawRight(P[t2L], P[extL], P[O], 8);
        } else if (tans.length === 1) {
          const [p1, p2] = tans[0];
          const mAt = txt.match(/tại\s+([A-Z])/i);
          const touchL = mAt ? mAt[1].toUpperCase() : p2;
          const outL = touchL === p1 ? p2 : p1;
          P[touchL] = onCir(-Math.PI / 4);
          P[outL] = new Array(P[touchL][0] + 62, P[touchL][1] + 62);
          ctx.beginPath(); ctx.moveTo(P[touchL][0] - 45, P[touchL][1] - 45); ctx.lineTo(P[outL][0], P[outL][1]); ctx.stroke();
          ctx.save(); ctx.setLineDash([4, 4]); ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(P[touchL][0], P[touchL][1]); ctx.stroke();
          ctx.restore();
          drawRight(P[touchL], P[outL], P[O], 8);
        }

        // B. Vẽ đường kính xoay góc
        diams.forEach(([a, b], idx) => {
          const ang = baseAng - idx * curStep;
          if (!P[a]) P[a] = onCir(ang);
          if (!P[b]) P[b] = onCir(ang + Math.PI);
          ctx.beginPath(); ctx.moveTo(P[a][0], P[a][1]); ctx.lineTo(P[b][0], P[b][1]); ctx.stroke();
        });

        if (isFinal && diams.length >= 2 && isPerp) {
          drawRight(P[O], P[diams[0][1]], P[diams[1][1]], 10);
        } else if (isFinal && diams.length >= 2 && mAng) {
          const p1 = P[diams[0][1]], p2 = P[diams[1][1]];
          const a1 = Math.atan2(p1[1] - cy, p1[0] - cx), a2 = Math.atan2(p2[1] - cy, p2[0] - cx);
          let diff = a2 - a1;
          while (diff <= -Math.PI) diff += Math.PI * 2;
          while (diff > Math.PI) diff -= Math.PI * 2;
          ctx.save();
          ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(cx, cy, 20, a1, a1 + diff, diff < 0); ctx.stroke();
          const mid = a1 + diff / 2;
          ctx.fillStyle = '#0284c7'; ctx.font = 'bold 11px Arial';
          ctx.fillText(mAng[1].replace(',', '.') + '°', cx + Math.cos(mid) * 33 - 9, cy + Math.sin(mid) * 33 + 4);
          ctx.restore();
        }

        // C. Vẽ dây cung & các đoạn nối thêm (OA, BC...)
        chords.forEach(([u, v], i) => {
          if (!P[u]) P[u] = onCir(Math.PI * (0.72 - i * 0.2));
          if (!P[v]) P[v] = onCir(Math.PI * (0.28 - i * 0.2));
          ctx.beginPath(); ctx.moveTo(P[u][0], P[u][1]); ctx.lineTo(P[v][0], P[v][1]); ctx.stroke();
        });
        for (const jm of txt.matchAll(/(?:nối|đoạn(?:\s*thẳng)?|kẻ|vẽ)\s+((?:[A-Z]{2}(?:\s*(?:,|và|&)\s*)?)+)/gi)) {
          for (const seg of jm[1].matchAll(/([A-Z])([A-Z])/gi)) {
            const u = seg[1].toUpperCase(), v = seg[2].toUpperCase();
            if (P[u] && P[v]) { ctx.beginPath(); ctx.moveTo(P[u][0], P[u][1]); ctx.lineTo(P[v][0], P[v][1]); ctx.stroke(); }
          }
        }

        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        Object.entries(P).forEach(([lbl, pt]) => {
          ctx.beginPath(); ctx.arc(pt[0], pt[1], 2.4, 0, Math.PI * 2); ctx.fill();
          if (lbl === O) { ctx.fillText(lbl, pt[0] + 6, pt[1] + 5); return; }
          const vx = pt[0] - cx, vy = pt[1] - cy, len = Math.hypot(vx, vy) || 1;
          ctx.fillText(lbl, pt[0] + (vx / len) * 13 - 5, pt[1] + (vy / len) * 13 + 5);
        });
        if (isFinal && global.__qcGeoViewTransform) {
          global.__qcGeoViewTransform.baseSrc = cvs.toDataURL('image/png');
        }
        return applyViewTransform(cvs);
      };

      if (global.__qcDiamAnimId) global.cancelAnimationFrame(global.__qcDiamAnimId);
      const startStep = Number.isFinite(global.__qcCurDiamStep) ? global.__qcCurDiamStep : targetStep;
      const imgEl = document.querySelector('#qcStandaloneGeoCard img');

      if (imgEl && diams.length >= 2 && Math.abs(targetStep - startStep) > 0.005) {
        const t0 = performance.now(), dur = 340;
        const tick = (now) => {
          const p = Math.min(1, (now - t0) / dur);
          const ease = 1 - Math.pow(1 - p, 3);
          const cur = startStep + (targetStep - startStep) * ease;
          global.__qcCurDiamStep = cur;
          const url = drawFrame(cur, p >= 1);
          imgEl.src = url;
          imgEl.dataset.qcTransformed = '1';
          if (p < 1) {
            global.__qcDiamAnimId = global.requestAnimationFrame(tick);
          } else {
            global.__qcDiamAnimId = 0;
            if (global.QCGeo?.Media) global.QCGeo.Media.attachGeneratedImageToQuestion(url, 'Hình đã xoay/lật');
          }
        };
        global.__qcDiamAnimId = global.requestAnimationFrame(tick);
      } else {
        global.__qcCurDiamStep = targetStep;
        const url = drawFrame(targetStep, true);
        if (global.QCGeo?.Media) global.QCGeo.Media.attachGeneratedImageToQuestion(url, 'Hình đã xoay/lật');
        if (imgEl) imgEl.dataset.qcTransformed = '1';
      }
    };
  }

  // 5. Hiệu ứng chuyển hình nối tiếp mượt mà từ đúng vị trí đang dừng cho TẤT CẢ các hình 2D
  function installUniversalSmoothMorph() {
    if (!global.QCGeo?.Media?.attachGeneratedImageToQuestion || global.QCGeo.Media.attachGeneratedImageToQuestion.__qcMorphed) return;
    const origAttach = global.QCGeo.Media.attachGeneratedImageToQuestion;

    const morphedAttach = function (dataUrl, label) {
      const imgEl = document.querySelector('#qcStandaloneGeoCard img');
      const prevSrc = imgEl ? imgEl.getAttribute('src') : '';

      // Nếu người dùng đang đặt góc xoay/lật và đề bài vừa vẽ lại hình mới -> giữ nguyên góc xoay/lật đó
      const vt = global.__qcGeoViewTransform;
      if (label !== 'Hình đã xoay/lật' && vt && (vt.rot % 360 !== 0 || vt.fx !== 1 || vt.fy !== 1)) {
        const rawImg = new Image();
        rawImg.onload = () => {
          vt.baseSrc = dataUrl;
          const rad = (vt.rot * Math.PI) / 180;
          const bw = 340 * Math.abs(Math.cos(rad)) + 210 * Math.abs(Math.sin(rad));
          const bh = 340 * Math.abs(Math.sin(rad)) + 210 * Math.abs(Math.cos(rad));
          const fit = Math.min(1, 340 / bw, 210 / bh);
          const cvs = document.createElement('canvas');
          cvs.width = 340; cvs.height = 210;
          const ctx = cvs.getContext('2d');
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 340, 210);
          ctx.translate(170, 105);
          ctx.rotate(rad);
          ctx.scale(vt.fx * fit, vt.fy * fit);
          ctx.drawImage(rawImg, -170, -105, 340, 210);
          const keptUrl = cvs.toDataURL('image/png');
          origAttach.call(this, keptUrl, 'Hình đã xoay/lật');
          const updated = document.querySelector('#qcStandaloneGeoCard img');
          if (updated) updated.dataset.qcTransformed = '1';
        };
        rawImg.src = dataUrl;
        return;
      }

      // Lần vẽ đầu tiên hoặc ảnh xoay/lật -> gắn trực tiếp không hòa trộn bóng mờ
      if (!imgEl || !prevSrc || prevSrc === dataUrl || label === 'Hình đã xoay/lật') {
        if (label !== 'Hình đã xoay/lật' && global.__qcGeoViewTransform) {
          global.__qcGeoViewTransform.baseSrc = dataUrl;
        }
        origAttach.call(this, dataUrl, label);
        return;
      }

      if (global.__qcUniversalAnimId) global.cancelAnimationFrame(global.__qcUniversalAnimId);

      // Chụp lại trạng thái hình ảnh NGAY TẠI ĐIỂM ĐANG DỪNG làm khung xuất phát
      const snapCvs = document.createElement('canvas');
      snapCvs.width = 340; snapCvs.height = 210;
      const snapCtx = snapCvs.getContext('2d');
      snapCtx.fillStyle = '#fff';
      snapCtx.fillRect(0, 0, 340, 210);
      try { snapCtx.drawImage(imgEl, 0, 0, 340, 210); } catch (_) {}

      const nextImg = new Image();
      nextImg.onload = () => {
        const mixCvs = document.createElement('canvas');
        mixCvs.width = 340; mixCvs.height = 210;
        const mixCtx = mixCvs.getContext('2d');
        const t0 = performance.now(), dur = 260;

        const step = (now) => {
          const p = Math.min(1, (now - t0) / dur);
          const ease = 1 - Math.pow(1 - p, 3);

          mixCtx.globalAlpha = 1;
          mixCtx.fillStyle = '#fff';
          mixCtx.fillRect(0, 0, 340, 210);
          mixCtx.drawImage(snapCvs, 0, 0, 340, 210);

          mixCtx.save();
          mixCtx.globalAlpha = ease;
          const sc = 0.985 + 0.015 * ease;
          mixCtx.translate(170 * (1 - sc), 105 * (1 - sc));
          mixCtx.scale(sc, sc);
          mixCtx.drawImage(nextImg, 0, 0, 340, 210);
          mixCtx.restore();

          if (p < 1) {
            imgEl.src = mixCvs.toDataURL('image/png');
            global.__qcUniversalAnimId = global.requestAnimationFrame(step);
          } else {
            global.__qcUniversalAnimId = 0;
            origAttach.call(this, dataUrl, label);
          }
        };
        global.__qcUniversalAnimId = global.requestAnimationFrame(step);
      };
      nextImg.src = dataUrl;
    };

    morphedAttach.__qcMorphed = true;
    global.QCGeo.Media = Object.freeze({ ...global.QCGeo.Media, attachGeneratedImageToQuestion: morphedAttach });
  }

  const origBootGuard = bootGuard;
  function bootAll() {
    origBootGuard();
    installUniversalSmoothMorph();
    const wrapRecognition = () => {
      installUniversalSmoothMorph();
      if (global.QCGeo?.Recognition?.update && !global.QCGeo.Recognition.update.__qcWrapped) {
        const origUpdate = global.QCGeo.Recognition.update;
        const wrapped = function () {
          origUpdate.apply(this, arguments);
          patchTriangleOutsidePointRule();
          patchQuadFlexibleRule();
          patchCircleDiameterRule();
        };
        wrapped.__qcWrapped = true;
        global.QCGeo.Recognition = Object.freeze({ ...global.QCGeo.Recognition, update: wrapped });
      }
    };
    wrapRecognition();
    global.setTimeout(wrapRecognition, 150);
    document.addEventListener('input', event => {
      if (event.target && event.target.id === 'questionText') {
        [10, 60, 180].forEach(ms => global.setTimeout(() => {
          patchTriangleOutsidePointRule();
          patchQuadFlexibleRule();
          patchCircleDiameterRule();
        }, ms));
      }
    });
  }

  // Đảm bảo luôn gắn cụm nút Xoay/Lật vào khoảng trống bên phải #qcStandaloneGeoCard
  function mountGeoSideTools() {
    document.querySelectorAll('.qc-geo-row-wrap').forEach(w => {
      if (!w.querySelector('#qcStandaloneGeoCard')) w.remove();
    });
    const card = document.getElementById('qcStandaloneGeoCard');
    if (!card || card.style.display === 'none') return;
    if (card.parentElement?.classList.contains('qc-geo-row-wrap')) return;

    const wrap = document.createElement('div');
    wrap.className = 'qc-geo-row-wrap';
    card.parentNode.insertBefore(wrap, card);
    wrap.appendChild(card);

    const tools = document.createElement('div');
    tools.className = 'qc-geo-side-tools';
    tools.innerHTML = `
      <button type="button" data-act="rot" title="Xoay 90 độ">↻ Xoay</button>
      <button type="button" data-act="reset" title="Khôi phục gốc">↺ Gốc</button>
      <button type="button" data-act="fx" title="Lật ngang">⇄ Ngang</button>
      <button type="button" data-act="fy" title="Lật dọc">⇅ Dọc</button>
    `;
    wrap.appendChild(tools);

    const vt = global.__qcGeoViewTransform = global.__qcGeoViewTransform || { rot: 0, fx: 1, fy: 1, baseSrc: '' };
    let curRot = vt.rot, curFx = vt.fx, curFy = vt.fy, rafId = 0;

    tools.onclick = (e) => {
      const btn = e.target.closest('button');
      const curImg = card.querySelector('img');
      if (!btn || !curImg || !curImg.src) return;
      if (!vt.baseSrc || curImg.dataset.qcTransformed !== '1') {
        vt.baseSrc = curImg.src;
        vt.rot = curRot = 0; vt.fx = curFx = 1; vt.fy = curFy = 1;
      }

      const act = btn.dataset.act;
      if (act === 'rot') vt.rot += 90;
      else if (act === 'fx') vt.fx *= -1;
      else if (act === 'fy') vt.fy *= -1;
      else if (act === 'reset') { vt.rot = Math.round(curRot / 360) * 360; vt.fx = 1; vt.fy = 1; }
      const targetRot = vt.rot, targetFx = vt.fx, targetFy = vt.fy;

      const srcImg = new Image();
      srcImg.onload = () => {
        if (rafId) global.cancelAnimationFrame(rafId);
        const sRot = curRot, sFx = curFx, sFy = curFy;
        const t0 = performance.now(), dur = 320;
        const cvs = document.createElement('canvas');
        cvs.width = 340; cvs.height = 210;
        const ctx = cvs.getContext('2d');

        const renderStep = (now) => {
          const p = Math.min(1, (now - t0) / dur);
          const ease = 1 - Math.pow(1 - p, 3);
          curRot = sRot + (targetRot - sRot) * ease;
          curFx = sFx + (targetFx - sFx) * ease;
          curFy = sFy + (targetFy - sFy) * ease;

          const rad = (curRot * Math.PI) / 180;
          const bw = 340 * Math.abs(Math.cos(rad)) + 210 * Math.abs(Math.sin(rad));
          const bh = 340 * Math.abs(Math.sin(rad)) + 210 * Math.abs(Math.cos(rad));
          const fit = Math.min(1, 340 / bw, 210 / bh);

          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 340, 210);
          ctx.save();
          ctx.translate(170, 105);
          ctx.rotate(rad);
          ctx.scale(curFx * fit, curFy * fit);
          ctx.drawImage(srcImg, -170, -105, 340, 210);
          ctx.restore();

          const outUrl = cvs.toDataURL('image/png');
          curImg.src = outUrl;
          curImg.dataset.qcTransformed = '1';

          if (p < 1) {
            rafId = global.requestAnimationFrame(renderStep);
          } else {
            rafId = 0;
            if (global.QCGeo?.Media) global.QCGeo.Media.attachGeneratedImageToQuestion(outUrl, 'Hình đã xoay/lật');
          }
        };
        rafId = global.requestAnimationFrame(renderStep);
      };
      srcImg.src = vt.baseSrc;  
    };
  }

  let sideToolsTimer = 0;
  function scheduleMountGeoSideTools() {
    global.clearTimeout(sideToolsTimer);
    sideToolsTimer = global.setTimeout(() => {
      sideToolsTimer = 0;
      if (document.visibilityState !== 'hidden') mountGeoSideTools();
    }, 35);
  }
  global.addEventListener('qc:editor-question-changed', scheduleMountGeoSideTools);
  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('#qcAdd2dBtn, #qcAddGraphBtn, #qcAddIntervalBtn, #qcAddOxyBtn, #qcAddPolyRegBtn, #qcMountFrustumBtn')) {
      global.setTimeout(scheduleMountGeoSideTools, 80);
      global.setTimeout(scheduleMountGeoSideTools, 360);
    }
  }, true);
  const sideToolsEditor = document.getElementById('questionForm') || document.getElementById('manualQuestionEditor');
  if (sideToolsEditor && 'MutationObserver' in global) {
    const sideToolsObserver = new MutationObserver(records => {
      const relevant = records.some(record => [...record.addedNodes, ...record.removedNodes].some(node => {
        if (!(node instanceof Element)) return false;
        return node.id === 'qcStandaloneGeoCard' || node.classList?.contains('qc-geo-row-wrap') || !!node.querySelector?.('#qcStandaloneGeoCard');
      }));
      if (relevant) scheduleMountGeoSideTools();
    });
    sideToolsObserver.observe(sideToolsEditor, { childList: true, subtree: true });
  }
  scheduleMountGeoSideTools();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootAll, { once: true });
  } else {
    bootAll();
  }
})(window);
