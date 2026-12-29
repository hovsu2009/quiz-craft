(function () {
  'use strict';

  const MC_LETTERS = ['A', 'B', 'C', 'D'];
  const TF_CHARS = ['a', 'b', 'c', 'd'];

  function injectStyles() {
    if (document.getElementById('qcQaEditStyles')) return;
    const st = document.createElement('style');
    st.id = 'qcQaEditStyles';
    st.textContent = `
      @keyframes qaePop{0%{transform:scale(.88)}55%{transform:scale(1.06)}100%{transform:scale(1)}}
      @keyframes qaeCellOpen{0%{opacity:.45;transform:scaleX(.55) scaleY(.88)}70%{opacity:1;transform:scaleX(1.02) scaleY(1.01)}100%{opacity:1;transform:scale(1)}}
      @keyframes qaeCellClose{0%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scaleX(.5) scaleY(.85)}}
      .qae-cell.is-closing-edit{animation:qaeCellClose .17s cubic-bezier(.4,0,1,1) forwards !important;pointer-events:none}
      @keyframes qaeModalBackdropIn{from{opacity:0}to{opacity:1}}
      @keyframes qaeModalCardIn{from{opacity:0;transform:translateY(22px) scale(.94)}to{opacity:1;transform:translateY(0) scale(1)}}
      @keyframes qaeModalCardOut{from{opacity:1;transform:translateY(0) scale(1)}to{opacity:0;transform:translateY(14px) scale(.96)}}
      #qcQuickAnswerEditModal:not([hidden]) .modal-backdrop{animation:qaeModalBackdropIn .24s ease-out both}
      #qcQuickAnswerEditModal:not([hidden]) .settings-card{animation:qaeModalCardIn .32s cubic-bezier(.16,1,.3,1) both}
      #qcQuickAnswerEditModal.is-closing .modal-backdrop{opacity:0;transition:opacity .2s ease}
      #qcQuickAnswerEditModal.is-closing .settings-card{animation:qaeModalCardOut .2s ease-in both}
      .qae-sec{margin-top:14px;border:1px solid var(--line);border-radius:14px;padding:12px;background:rgba(15,23,42,.38)}
      .qae-sec-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:13px;font-weight:800;color:var(--ink);margin-bottom:10px}
      .qae-grid{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:6px}
      @media(max-width:640px){.qae-grid{grid-template-columns:repeat(5,minmax(0,1fr))}}
      .qae-cell{border:1px solid rgba(148,163,184,.22);border-radius:10px;background:var(--surface);overflow:hidden;text-align:center;cursor:pointer;transition:transform .16s cubic-bezier(.2,.8,.2,1),border-color .16s,box-shadow .16s,background .16s;user-select:none}
      .qae-cell:hover{transform:translateY(-2px);border-color:var(--primary);box-shadow:0 6px 14px rgba(0,0,0,.22)}
      .qae-cell:active{transform:scale(.95)}
      .qae-cell.is-just-updated{animation:qaePop .28s cubic-bezier(.16,1,.3,1)}
      .qae-cell.is-editing{grid-column:span 3;border-color:#38bdf8;background:linear-gradient(145deg,rgba(14,165,233,.18),var(--surface));box-shadow:0 8px 22px rgba(2,132,199,.25),0 0 0 2px rgba(56,189,248,.4);cursor:default;z-index:3;transition:background .2s ease,border-color .2s ease,box-shadow .2s ease}
      .qae-cell.is-editing.is-opening{animation:qaeCellOpen .22s cubic-bezier(.16,1,.3,1)}
      .qae-cell.is-editing.is-glide-target{border-color:rgba(56,189,248,.35);background:var(--surface);box-shadow:none}
      .qae-glider{position:absolute;pointer-events:none;z-index:4;border-radius:10px;border:1.5px solid #38bdf8;background:linear-gradient(145deg,rgba(14,165,233,.26),rgba(56,189,248,.1));box-shadow:0 8px 24px rgba(2,132,199,.32),0 0 0 2px rgba(56,189,248,.35);transition:left .26s cubic-bezier(.16,1,.3,1),top .26s cubic-bezier(.16,1,.3,1),width .26s cubic-bezier(.16,1,.3,1),height .26s cubic-bezier(.16,1,.3,1),opacity .18s ease}
      .qae-cell.is-tf-editing{grid-column:span 4}
      .qae-num{font-size:10.5px;font-weight:700;color:var(--muted);padding:3px 4px;background:rgba(148,163,184,.07);border-bottom:1px solid rgba(148,163,184,.14)}
      .qae-val{padding:7px 3px;font-size:13.5px;font-weight:800;min-height:36px;display:flex;align-items:center;justify-content:center;gap:1.5px;word-break:break-all}
      .qae-val.is-empty{color:#94a3b8;opacity:.55}
      .qae-c-A{color:#7dd3fc}.qae-c-B{color:#38bdf8}.qae-c-C{color:#a5f3fc}.qae-c-D{color:#93c5fd}
      @keyframes qaeRedPulse{0%{transform:scale(.94);box-shadow:0 0 0 0 rgba(250,204,21,.55)}60%{transform:scale(1.04);box-shadow:0 0 16px 2px rgba(250,204,21,.35)}100%{transform:scale(1);box-shadow:0 0 10px rgba(239,68,68,.18)}}
      .qae-cell{transition:transform .2s cubic-bezier(.2,.8,.2,1),border-color .28s ease,background-color .28s ease,box-shadow .28s ease}
      .qae-cell .qae-val span{display:inline-block;transition:color .26s ease,transform .26s cubic-bezier(.16,1,.3,1),text-shadow .26s ease}
      .qae-cell.is-highlighted{border-color:rgba(250,204,21,.8);background:rgba(250,204,21,.13);box-shadow:0 0 10px rgba(250,204,21,.2)}
      .qae-cell.is-highlighted .qae-val span{color:#fde047 !important;text-shadow:0 0 12px rgba(250,204,21,.55);transform:scale(1.16)}
      .qae-sticky{position:sticky;top:-2px;z-index:8;display:flex;gap:8px;flex-wrap:wrap;margin:6px -8px;padding:8px;border-radius:12px;background:var(--surface,#111c2e);box-shadow:0 6px 16px rgba(0,0,0,.35)}
      #qaeBody.qae-hide-done .qae-cell:not(.is-missing):not(.is-editing):not(.is-just-updated){display:none}
      #qaeBody.qae-hide-done .qae-sec:not(:has(.qae-cell.is-missing)) .qae-grid::after{content:'✔ Phần này đã đủ đáp án';grid-column:1/-1;color:#34d399;font-weight:800;font-size:12.5px}
      .qae-cell.is-missing{border:1.5px solid #ef4444!important;background:rgba(239,68,68,.28)!important}
      .qae-cell.is-missing .qae-val{color:#fecaca;opacity:1}
      #qaeBody.qae-locked{opacity:.88}
      #qaeBody.qae-locked .qae-tool-strip{pointer-events:none;opacity:.45}
      #qaeBody.qae-locked .qae-cell{cursor:default}
      .qae-cell.is-red-pulse{animation:qaeRedPulse .34s cubic-bezier(.16,1,.3,1)}
      .qae-tf-d{color:#34d399}.qae-tf-s{color:#f87171}
      .qae-edit-box{position:relative;display:flex;gap:5px;padding:7px;justify-content:center;align-items:center;flex-wrap:wrap}
      .qae-opt-btn{position:relative;z-index:1;flex:1;min-width:28px;height:31px;border:1px solid var(--line);border-radius:7px;background:var(--paper);color:var(--ink);font-size:12.5px;font-weight:800;cursor:pointer;transition:transform .12s,color .18s,border-color .18s,background .18s}
      .qae-opt-btn:hover{transform:translateY(-1px);border-color:var(--primary)}
      .qae-opt-btn.is-active{background:transparent;color:#fff;border-color:#38bdf8}
      .qae-opt-slider{position:absolute;z-index:0;border-radius:7px;background:#0369a1;box-shadow:0 2px 10px rgba(2,132,199,.45);pointer-events:none;transition:left .22s cubic-bezier(.16,1,.3,1),top .22s cubic-bezier(.16,1,.3,1),width .22s cubic-bezier(.16,1,.3,1),height .22s cubic-bezier(.16,1,.3,1),opacity .15s ease}
      .qae-tf-btn{padding:0 8px;height:31px;border:1px solid transparent;border-radius:7px;font-size:11.5px;font-weight:800;cursor:pointer;transition:transform .12s,filter .15s}
      .qae-tf-btn:hover{filter:brightness(1.1);transform:translateY(-1px)}
      .qae-tf-btn.is-ok{background:rgba(16,185,129,.22);color:#6ee7b7;border-color:rgba(16,185,129,.45)}
      .qae-tf-btn.is-no{background:rgba(239,68,68,.22);color:#fca5a5;border-color:rgba(239,68,68,.45)}
      .qae-tf-btn.is-sub-focus{outline:2px solid #38bdf8;outline-offset:1px;transform:translateY(-1px)}
      .qae-short-input{width:100%;height:33px;padding:0 8px;border:1.5px solid #38bdf8;border-radius:7px;background:var(--paper);color:var(--ink);font-size:13.5px;font-weight:800;text-align:center}
      .qae-tool-strip{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:7px 11px;border-radius:11px;background:rgba(15,23,42,.65);border:1px solid rgba(148,163,184,.25)}
      .qae-tool-btn{height:33px;min-width:36px;padding:0 13px;border:1px solid rgba(148,163,184,.28);border-radius:8px;background:var(--surface);color:var(--ink);font-size:13px;font-weight:800;cursor:pointer;transition:all .15s}
      .qae-tool-btn:hover{border-color:#38bdf8}
      .qae-tool-btn.is-active{background:#0369a1;color:#fff;border-color:#38bdf8;box-shadow:0 2px 8px rgba(2,132,199,.35)}
      .qae-tool-btn.is-neg.is-active{background:#ef4444;border-color:#ef4444}
      .qae-tool-btn.is-pos.is-active{background:#10b981;border-color:#10b981}
      .qae-drag-active .qae-grid{touch-action:none;cursor:crosshair}
      .qae-drag-active .qae-cell{cursor:crosshair}
    `;
    document.head.appendChild(st);
  }

  function getProjectQuestions() {
    try { if (typeof questions !== 'undefined' && Array.isArray(questions)) return questions; } catch (e) {}
    return [];
  }

  async function persistChanges() {
    try {
      if (typeof save === 'function') await save();
      if (typeof renderBank === 'function') renderBank();
      if (typeof syncNavigator === 'function') syncNavigator();
    } catch (e) { console.warn('[QC QuickAnswerEdit]', e); }
  }

  function getValidMcIndices(q) {
    const valid = [];
    for (let i = 0; i < 4; i++) {
      const txt = String(q.options?.[i] || '').trim();
      const med = q.optionMedia?.[i];
      if (txt || (med && typeof med === 'object' ? med.url : med)) valid.push(i);
    }
    return valid;
  }

  function formatCellHtml(q) {
    if (q.missingAnswer) return { html: '—', empty: true };
    if (q.type === 'multiple') {
      const ltr = MC_LETTERS[Number(q.answer)];
      return ltr ? { html: `<span class="qae-c-${ltr}">${ltr}</span>`, empty: false } : { html: '—', empty: true };
    }
    if (q.type === 'truefalse') {
      const spans = (q.statements || []).map(s => {
        if (!s || !s.text) return '';
        return s.correct ? `<span class="qae-tf-d">Đ</span>` : `<span class="qae-tf-s">S</span>`;
      }).join('');
      return spans ? { html: spans, empty: false } : { html: '—', empty: true };
    }
    if (q.type === 'short') {
      const ans = String(q.answer ?? '').trim();
      if (!ans) return { html: '—', empty: true };
      const isNeg = ans.startsWith('-');
      return { html: `<span style="color:${isNeg ? '#fca5a5' : '#7dd3fc'}">${ans.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`, empty: false };
    }
    return { html: 'TL', empty: true };
  }

  function buildSectionHtml(title, toolbarHtml, items, editingIdx, flashIdx, activeMc = -1) {
    if (!items.length) return '';
    let cells = '';
    items.forEach(({ q, idx }, order) => {
      const isEdit = editingIdx === idx;
      const flashCls = flashIdx === idx ? 'is-just-updated' : '';
      const hlCls = (q.type === 'multiple' && !q.missingAnswer && activeMc >= 0 && Number(q.answer) === activeMc) ? 'is-highlighted' : '';
      const disp = formatCellHtml(q);

      if (!isEdit) {
        cells += `
          <div class="qae-cell ${flashCls} ${hlCls} ${disp.empty ? 'is-missing' : ''}" data-qidx="${idx}" title="Bấm để sửa hoặc áp dụng cọ quét">
            <div class="qae-num">${idx + 1}</div>
            <div class="qae-val ${disp.empty ? 'is-empty' : ''}">${disp.html}</div>
          </div>`;
        return;
      }

      let editorHtml = '';
      let extraClass = 'is-editing';
      if (q.type === 'multiple') {
        const valid = getValidMcIndices(q);
        editorHtml = valid.length
          ? valid.map(i => `<button type="button" class="qae-opt-btn ${!q.missingAnswer && Number(q.answer) === i ? 'is-active' : ''}" data-action="mc" data-qidx="${idx}" data-val="${i}">${MC_LETTERS[i]}</button>`).join('')
          : `<span style="font-size:11px;color:#f87171">Trống</span>`;
      } else if (q.type === 'truefalse') {
        extraClass += ' is-tf-editing';
        const curSub = Number(document.getElementById('qcQuickAnswerEditModal')?.dataset.tfSub ?? 0);
        const btns = (q.statements || []).map((s, sIdx) => {
          if (!s || !String(s.text || '').trim()) return '';
          const ok = s.correct !== false;
          const focusCls = curSub === sIdx ? 'is-sub-focus' : '';
          return `<button type="button" class="qae-tf-btn ${ok ? 'is-ok' : 'is-no'} ${focusCls}" data-action="tf" data-qidx="${idx}" data-sidx="${sIdx}">${TF_CHARS[sIdx]}:${ok ? 'Đ' : 'S'}</button>`;
        }).join('');
        editorHtml = btns || `<span style="font-size:11px;color:#f87171">Trống</span>`;
      } else if (q.type === 'short') {
        const safeVal = String(q.answer ?? '').replace(/"/g, '&quot;');
        editorHtml = `<input type="text" class="qae-short-input" data-qidx="${idx}" value="${safeVal}" placeholder="Nhập số..."/>`;
      }

      cells += `
        <div class="qae-cell ${extraClass}" data-qidx="${idx}">
          <div class="qae-num">Câu ${idx + 1}</div>
          <div class="qae-edit-box">${editorHtml}</div>
        </div>`;
    });

    return `
      <div class="qae-sec">
        <div class="qae-sec-head">
          <span>${title} (${items.length} câu)</span>
          ${toolbarHtml}
        </div>
        <div class="qae-grid">${cells}</div>
      </div>`;
  }

  function initQuickAnswerEditor() {
    injectStyles();
    const refBtn = document.getElementById('quickAnswerBtn');
    if (!refBtn || document.getElementById('quickAnswerEditBtn')) return;

    let editingIdx = -1;
    let flashIdx = -1;
    let mcBrush = -1; // -1: tắt, 0..3: A..D
    let tfBrushOn = false;
    let tfPattern = [true, true, false, false];
    let shortSignBrush = 'none'; // 'none' | 'neg' | 'pos'
    let dragModeOn = false;
    let ctrlHoldDrag = false;
    let isDragging = false;
    let dragDirty = false;
    const paintedInStroke = new Set();
    const undoStack = [];
    const redoStack = [];
    const isDragEnabled = () => dragModeOn || ctrlHoldDrag;

    function takeAnswerSnapshot() {
      return getProjectQuestions().map(q => ({
        answer: q.answer,
        missingAnswer: Boolean(q.missingAnswer),
        statements: Array.isArray(q.statements) ? q.statements.map(s => (s ? { correct: s.correct } : null)) : null
      }));
    }

    function pushHistory(snap) {
      undoStack.push(snap);
      if (undoStack.length > 40) undoStack.shift();
      redoStack.length = 0;
    }

    async function applySnapshot(snap) {
      const qs = getProjectQuestions();
      snap.forEach((item, i) => {
        if (!qs[i] || !item) return;
        qs[i].answer = item.answer;
        qs[i].missingAnswer = item.missingAnswer;
        if (item.statements && Array.isArray(qs[i].statements)) {
          item.statements.forEach((st, sIdx) => {
            if (st && item.statements[sIdx]) st.correct = item.statements[sIdx].correct;
          });
        }
      });
      editingIdx = -1;
      render();
      await persistChanges();
    }

    function collapseEditingCell(withFlash = false) {
      if (editingIdx < 0) return;
      const closingId = editingIdx;
      const activeCard = bodyEl.querySelector('.qae-cell.is-editing');
      editingIdx = -1;
      if (activeCard) {
        activeCard.classList.add('is-closing-edit');
        setTimeout(() => {
          if (withFlash) flashIdx = closingId;
          render();
        }, 160);
      } else {
        if (withFlash) flashIdx = closingId;
        render();
      }
    }

    let glideTimer = null;
    function getBoxInCard(el, card) {
      const c = card.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return {
        left: r.left - c.left + card.scrollLeft,
        top: r.top - c.top + card.scrollTop,
        width: r.width,
        height: r.height
      };
    }

    function getValidTfIndices(q) {
      const res = [];
      (q?.statements || []).forEach((s, i) => {
        if (s && String(s.text || '').trim()) res.push(i);
      });
      return res;
    }

    function glideEditingCell(nextIdx) {
      const qs = getProjectQuestions();
      const firstTf = getValidTfIndices(qs[nextIdx])[0] ?? 0;
      modal.dataset.tfSub = String(firstTf);
      const card = modal.querySelector('.settings-card');
      if (card && getComputedStyle(card).position === 'static') card.style.position = 'relative';

      const prevEl = bodyEl.querySelector('.qae-cell.is-editing');
      const fromBox = (prevEl && card) ? getBoxInCard(prevEl, card) : null;

      editingIdx = nextIdx;
      if (qs[nextIdx]?.type === 'short') pushHistory(takeAnswerSnapshot());
      render();

      const nextEl = bodyEl.querySelector('.qae-cell.is-editing');
      if (!nextEl) return;

      if (!fromBox || !card) {
        nextEl.classList.add('is-opening');
        nextEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        return;
      }

      const toBox = getBoxInCard(nextEl, card);
      nextEl.classList.add('is-glide-target');

      let glider = card.querySelector('.qae-glider');
      if (!glider) {
        glider = document.createElement('div');
        glider.className = 'qae-glider';
        card.appendChild(glider);
      }

      clearTimeout(glideTimer);
      glider.style.transition = 'none';
      glider.style.opacity = '1';
      glider.style.left = `${fromBox.left}px`;
      glider.style.top = `${fromBox.top}px`;
      glider.style.width = `${fromBox.width}px`;
      glider.style.height = `${fromBox.height}px`;
      void glider.offsetWidth;

      glider.style.transition = '';
      glider.style.left = `${toBox.left}px`;
      glider.style.top = `${toBox.top}px`;
      glider.style.width = `${toBox.width}px`;
      glider.style.height = `${toBox.height}px`;

      glideTimer = setTimeout(() => {
        nextEl.classList.remove('is-glide-target');
        glider.style.opacity = '0';
      }, 250);

      nextEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    function moveEditingCell(step = 1) {
      const qs = getProjectQuestions();
      if (!qs.length || editingIdx < 0) return;
      let nextIdx = editingIdx + step;
      while (nextIdx >= 0 && nextIdx < qs.length && qs[nextIdx]?.type === 'essay') {
        nextIdx += step;
      }
      if (nextIdx < 0 || nextIdx >= qs.length) {
        collapseEditingCell(true);
        return;
      }
      glideEditingCell(nextIdx);
    }

    const modal = document.createElement('div');
    modal.id = 'qcQuickAnswerEditModal';
    modal.className = 'modal';
    modal.hidden = true;
    modal.innerHTML = `
      <div class="modal-backdrop" data-close-qae></div>
      <div class="settings-card" style="width:min(100%,820px);max-height:88vh;overflow-y:auto;">
        <button aria-label="Đóng" class="modal-close" id="closeQaeBtn" type="button">×</button>
        <h2 style="font-family:'Be Vietnam Pro',sans-serif;margin-bottom:4px;">⚡ Bảng đáp án nhanh</h2>
        <div class="qae-sticky">
          <button type="button" class="qae-tool-btn" id="qaeLockBtn">🔒 Đang khóa · bấm để sửa</button>
          <button type="button" class="qae-tool-btn" id="qaeHideDoneBtn" aria-pressed="false">🙈 Ẩn câu có đáp án</button>
        </div>
        <p class="auth-intro">Ô <b style="color:#f87171">đỏ</b> là câu chưa có đáp án. Mở khóa rồi bật <b>Chấm nhanh</b> ở từng phần để điền chỉ với 1 chạm, hoặc bấm trực tiếp vào từng ô để sửa chi tiết.</p>
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <div id="qaeSummaryBar" style="display:flex;gap:14px;flex-wrap:wrap;font-size:12px;font-weight:750;color:var(--muted);padding-top:6px;"></div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">
            <button type="button" class="qae-tool-btn" id="qaeDragToggleBtn">🖱️ Kéo chuột: Tắt</button>
            <span style="font-size:11px;color:var(--muted);font-style:italic;">💡 Mẹo: Giữ phím <b>Ctrl</b> để kéo tô nhanh mà không cần bật nút.</span>
          </div>
        </div>
        <div id="qaeBody"></div>
      </div>
    `;
    document.body.appendChild(modal);

    const summaryEl = modal.querySelector('#qaeSummaryBar');
    const bodyEl = modal.querySelector('#qaeBody');
        const dragBtn = modal.querySelector('#qaeDragToggleBtn');

    // Ổ khóa: mặc định chỉ xem, phải mở khóa mới sửa được
    let locked = true;
    const lockBtn = modal.querySelector('#qaeLockBtn');
    function setLocked(next) {
      locked = next;
      editingIdx = -1;
      lockBtn.textContent = locked ? '🔒 Đang khóa · bấm để sửa' : '🔓 Đang sửa · bấm để khóa';
      lockBtn.classList.toggle('is-active', !locked);
      bodyEl.classList.toggle('qae-locked', locked);
    }
    lockBtn.addEventListener('click', () => { setLocked(!locked); render(); });

    const hideBtn = modal.querySelector('#qaeHideDoneBtn');
    hideBtn.addEventListener('click', () => {
      const on = bodyEl.classList.toggle('qae-hide-done');
      hideBtn.classList.toggle('is-active', on);
      hideBtn.setAttribute('aria-pressed', String(on));
      hideBtn.textContent = on ? '👁️ Hiện tất cả câu' : '🙈 Ẩn câu có đáp án';
    });
    ['click', 'pointerdown', 'input', 'change'].forEach((type) => {
      bodyEl.addEventListener(type, (e) => {
        if (!locked) return;
        e.preventDefault();
        e.stopImmediatePropagation();
      }, true);
    });

    function hasAnyBrush() {
      return mcBrush >= 0 || tfBrushOn || shortSignBrush !== 'none';
    }

    function applyBrushDirect(cell) {
      const idx = Number(cell.dataset.qidx);
      if (paintedInStroke.has(idx)) return false;
      const qs = getProjectQuestions();
      const q = qs[idx];
      if (!q) return false;

      if (q.type === 'multiple' && mcBrush >= 0) {
        if (!getValidMcIndices(q).includes(mcBrush)) return false;
        q.answer = mcBrush;
        q.missingAnswer = false;
      } else if (q.type === 'truefalse' && tfBrushOn) {
        (q.statements || []).forEach((s, sIdx) => {
          if (s && String(s.text || '').trim()) s.correct = tfPattern[sIdx];
        });
        q.missingAnswer = false;
      } else if (q.type === 'short' && shortSignBrush !== 'none') {
        const raw = String(q.answer ?? '').trim();
        if (!raw) return false;
        const unsigned = raw.replace(/^[+-]+/, '');
        q.answer = shortSignBrush === 'neg' ? ('-' + unsigned) : unsigned;
        q.missingAnswer = false;
      } else {
        return false;
      }

      paintedInStroke.add(idx);
      const disp = formatCellHtml(q);
      const valEl = cell.querySelector('.qae-val');
      if (valEl) { valEl.innerHTML = disp.html; valEl.classList.toggle('is-empty', disp.empty); }
      cell.classList.toggle('is-missing', disp.empty);
      if (q.type === 'multiple') cell.classList.add('is-highlighted');
      cell.classList.remove('is-just-updated');
      void cell.offsetWidth;
      cell.classList.add('is-just-updated');
      return true;
    }

    function syncDragUi() {
      const active = isDragEnabled();
      dragBtn.textContent = ctrlHoldDrag && !dragModeOn ? '🖱️ Kéo chuột: Giữ Ctrl' : `🖱️ Kéo chuột: ${dragModeOn ? 'BẬT' : 'Tắt'}`;
      dragBtn.classList.toggle('is-active', active);
      bodyEl.classList.toggle('qae-drag-active', active);
    }

    dragBtn.addEventListener('click', () => {
      dragModeOn = !dragModeOn;
      syncDragUi();
      if (dragModeOn && !hasAnyBrush() && typeof toast === 'function') {
        toast('Hãy chọn thêm một cọ Chấm nhanh (A/B/C/D, Đ/S hoặc Âm/Dương) để kéo!');
      }
    });

    let strokeStartSnap = null;
    bodyEl.addEventListener('pointerdown', (e) => {
      if (!isDragEnabled() || !hasAnyBrush() || editingIdx >= 0) return;
      const cell = e.target.closest('.qae-cell');
      if (!cell) return;
      e.preventDefault();
      isDragging = true;
      dragDirty = false;
      strokeStartSnap = takeAnswerSnapshot();
      paintedInStroke.clear();
      if (applyBrushDirect(cell)) dragDirty = true;
    });

    bodyEl.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const target = document.elementFromPoint(e.clientX, e.clientY);
      const cell = target?.closest?.('.qae-cell');
      if (cell && applyBrushDirect(cell)) dragDirty = true;
    });

    window.addEventListener('pointerup', async () => {
      if (!isDragging) return;
      isDragging = false;
      paintedInStroke.clear();
      if (dragDirty) {
        dragDirty = false;
        if (strokeStartSnap) pushHistory(strokeStartSnap);
        render();
        await persistChanges();
      }
      strokeStartSnap = null;
    });


    function render() {
      const qs = getProjectQuestions();
      if (!qs.length) {
        summaryEl.innerHTML = '';
        bodyEl.innerHTML = '<p class="field-help" style="text-align:center;padding:24px;">Dự án hiện chưa có câu hỏi nào.</p>';
        return;
      }

      const mc = [], tf = [], sh = [];
      qs.forEach((q, idx) => {
        if (q.type === 'multiple') mc.push({ q, idx });
        else if (q.type === 'truefalse') tf.push({ q, idx });
        else if (q.type === 'short') sh.push({ q, idx });
      });

      summaryEl.innerHTML = `
        <span>● Trắc nghiệm: <b style="color:var(--ink)">${mc.length}</b></span>
        <span>● Đúng / Sai: <b style="color:var(--ink)">${tf.length}</b></span>
        <span>● Trả lời ngắn: <b style="color:var(--ink)">${sh.length}</b></span>
      `;

      const mcCounts = new Array(4).fill(0);
      mc.forEach(({ q }) => {
        const a = Number(q.answer);
        if (!q.missingAnswer && a >= 0 && a <= 3) mcCounts[a]++;
      });

      const historyBtnsHtml = `
        <button type="button" class="qae-tool-btn" data-qae-undo ${undoStack.length ? '' : 'disabled style="opacity:.45;cursor:not-allowed"'}>↩ Hoàn tác</button>
        <button type="button" class="qae-tool-btn" data-qae-redo ${redoStack.length ? '' : 'disabled style="opacity:.45;cursor:not-allowed"'}>↪ Làm lại</button>
      `;

      const mcToolbar = `
        <div class="qae-tool-strip">
          <span style="font-size:11px;color:var(--muted)">🖌️ Chấm nhanh:</span>
          <button type="button" class="qae-tool-btn ${mcBrush === -1 ? 'is-active' : ''}" data-mc-brush="-1">Tắt</button>
          ${MC_LETTERS.map((l, i) => `<button type="button" class="qae-tool-btn ${mcBrush === i ? 'is-active' : ''}" data-mc-brush="${i}">${l} (${mcCounts[i]})</button>`).join('')}
          ${historyBtnsHtml}
        </div>`;

      const tfToolbar = `
        <div class="qae-tool-strip">
          <button type="button" class="qae-tool-btn ${tfBrushOn ? 'is-active' : ''}" data-tf-brush-toggle>🖌️ Chấm nhanh: ${tfBrushOn ? 'BẬT' : 'Tắt'}</button>
          ${TF_CHARS.map((c, i) => `<button type="button" class="qae-tf-btn ${tfPattern[i] ? 'is-ok' : 'is-no'}" style="height:33px;padding:0 11px;font-size:12.5px" data-tf-pat="${i}">${c}:${tfPattern[i] ? 'Đ' : 'S'}</button>`).join('')}
          ${historyBtnsHtml}
        </div>`;

      const shortToolbar = `
        <div class="qae-tool-strip">
          <span style="font-size:11px;color:var(--muted)">🖌️ Đổi dấu nhanh:</span>
          <button type="button" class="qae-tool-btn ${shortSignBrush === 'none' ? 'is-active' : ''}" data-short-brush="none">Tắt</button>
          <button type="button" class="qae-tool-btn is-neg ${shortSignBrush === 'neg' ? 'is-active' : ''}" data-short-brush="neg">− Âm</button>
          <button type="button" class="qae-tool-btn is-pos ${shortSignBrush === 'pos' ? 'is-active' : ''}" data-short-brush="pos">+ Dương</button>
          ${historyBtnsHtml}
        </div>`;

      bodyEl.innerHTML =
        buildSectionHtml('Phần I · Trắc nghiệm nhiều lựa chọn', mcToolbar, mc, editingIdx, flashIdx, mcBrush) +
        buildSectionHtml('Phần II · Câu hỏi Đúng / Sai', tfToolbar, tf, editingIdx, flashIdx) +
        buildSectionHtml('Phần III · Trả lời ngắn', shortToolbar, sh, editingIdx, flashIdx);

      flashIdx = -1;
      if (editingIdx >= 0) {
        const activeBox = bodyEl.querySelector('.qae-cell.is-editing .qae-edit-box');
        if (activeBox) syncOptSlider(activeBox, false);
        const inp = bodyEl.querySelector('.qae-short-input');
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      }
    }

    function syncOptSlider(box, animate = true) {
      if (!box) return;
      const activeBtn = box.querySelector('.qae-opt-btn.is-active');
      let slider = box.querySelector('.qae-opt-slider');
      if (!activeBtn) {
        if (slider) slider.style.opacity = '0';
        return;
      }
      if (!slider) {
        slider = document.createElement('div');
        slider.className = 'qae-opt-slider';
        box.prepend(slider);
      }
      if (!animate) slider.style.transition = 'none';
      slider.style.opacity = '1';
      slider.style.left = `${activeBtn.offsetLeft}px`;
      slider.style.top = `${activeBtn.offsetTop}px`;
      slider.style.width = `${activeBtn.offsetWidth}px`;
      slider.style.height = `${activeBtn.offsetHeight}px`;
      if (!animate) {
        void slider.offsetWidth;
        slider.style.transition = '';
      }
    }

    bodyEl.addEventListener('click', async (e) => {
      const qs = getProjectQuestions();

      // Nút Hoàn tác & Làm lại thủ công trên từng phần
      if (e.target.closest('[data-qae-undo]')) {
        if (!undoStack.length) return;
        redoStack.push(takeAnswerSnapshot());
        await applySnapshot(undoStack.pop());
        if (typeof toast === 'function') toast('↩ Đã hoàn tác');
        return;
      }
      if (e.target.closest('[data-qae-redo]')) {
        if (!redoStack.length) return;
        undoStack.push(takeAnswerSnapshot());
        await applySnapshot(redoStack.pop());
        if (typeof toast === 'function') toast('↪ Đã làm lại');
        return;
      }

      // Thanh cọ Trắc nghiệm
      const mcB = e.target.closest('[data-mc-brush]');
      if (mcB) {
        mcBrush = Number(mcB.dataset.mcBrush);
        if (editingIdx >= 0) { editingIdx = -1; render(); }
        bodyEl.querySelectorAll('[data-mc-brush]').forEach(b => b.classList.toggle('is-active', Number(b.dataset.mcBrush) === mcBrush));
        const qsList = getProjectQuestions();
        bodyEl.querySelectorAll('.qae-cell').forEach(c => {
          const qItem = qsList[Number(c.dataset.qidx)];
          const match = Boolean(qItem && qItem.type === 'multiple' && !qItem.missingAnswer && mcBrush >= 0 && Number(qItem.answer) === mcBrush);
          c.classList.toggle('is-highlighted', match);
          c.classList.remove('is-red-pulse');
          if (match) { void c.offsetWidth; c.classList.add('is-red-pulse'); }
        });
        return;
      }

      // Thanh cọ Đúng/Sai
      if (e.target.closest('[data-tf-brush-toggle]')) { tfBrushOn = !tfBrushOn; editingIdx = -1; render(); return; }
      const tfPat = e.target.closest('[data-tf-pat]');
      if (tfPat) {
        const i = Number(tfPat.dataset.tfPat);
        tfPattern[i] = !tfPattern[i];
        tfBrushOn = true;
        editingIdx = -1;
        render();
        return;
      }

      // Thanh cọ Âm/Dương Trả lời ngắn
      const shB = e.target.closest('[data-short-brush]');
      if (shB) { shortSignBrush = shB.dataset.shortBrush; editingIdx = -1; render(); return; }

      // Chọn đáp án trong ô đang mở sửa (Trắc nghiệm)
      const mcBtn = e.target.closest('[data-action="mc"]');
      if (mcBtn) {
        e.stopPropagation();
        const idx = Number(mcBtn.dataset.qidx);
        if (qs[idx]) {
          pushHistory(takeAnswerSnapshot());
          qs[idx].answer = Number(mcBtn.dataset.val);
          qs[idx].missingAnswer = false;
          const box = mcBtn.closest('.qae-edit-box');
          box?.querySelectorAll('.qae-opt-btn').forEach(b => b.classList.toggle('is-active', b === mcBtn));
          syncOptSlider(box, true);
          await persistChanges();
          setTimeout(() => collapseEditingCell(true), 170);
        }
        return;
      }

      // Chọn đáp án trong ô đang mở sửa (Đúng/Sai)
      const tfBtn = e.target.closest('[data-action="tf"]');
      if (tfBtn) {
        e.stopPropagation();
        const idx = Number(tfBtn.dataset.qidx);
        const st = qs[idx]?.statements?.[Number(tfBtn.dataset.sidx)];
        if (st) {
          pushHistory(takeAnswerSnapshot());
          const nextVal = st.correct === false ? true : false;
          if (e.shiftKey) {
            (qs[idx].statements || []).forEach(item => {
              if (item && String(item.text || '').trim()) item.correct = nextVal;
            });
          } else {
            st.correct = nextVal;
          }
          qs[idx].missingAnswer = false;
          render(); await persistChanges();
        }
        return;
      }

      // Bấm vào ô câu hỏi
      const cell = e.target.closest('.qae-cell');
      if (cell && !cell.classList.contains('is-editing')) {
        if (isDragEnabled() && hasAnyBrush()) return;
        const idx = Number(cell.dataset.qidx);
        const q = qs[idx];
        if (!q) return;

        // 1. Áp dụng cọ Trắc nghiệm
        if (q.type === 'multiple' && mcBrush >= 0) {
          if (!getValidMcIndices(q).includes(mcBrush)) {
            if (typeof toast === 'function') toast(`Câu này không có đáp án ${MC_LETTERS[mcBrush]}!`);
            return;
          }
          pushHistory(takeAnswerSnapshot());
          q.answer = mcBrush; q.missingAnswer = false; flashIdx = idx;
          render(); await persistChanges(); return;
        }

        // 2. Áp dụng cọ Đúng/Sai
        if (q.type === 'truefalse' && tfBrushOn) {
          pushHistory(takeAnswerSnapshot());
          (q.statements || []).forEach((s, sIdx) => {
            if (s && String(s.text || '').trim()) s.correct = tfPattern[sIdx];
          });
          q.missingAnswer = false; flashIdx = idx;
          render(); await persistChanges(); return;
        }

        // 3. Áp dụng cọ đổi dấu Âm / Dương cho Trả lời ngắn
        if (q.type === 'short' && shortSignBrush !== 'none') {
          const raw = String(q.answer ?? '').trim();
          if (!raw) {
            if (typeof toast === 'function') toast('Câu này chưa có số để đổi dấu!');
            return;
          }
          pushHistory(takeAnswerSnapshot());
          const unsigned = raw.replace(/^[+-]+/, '');
          q.answer = shortSignBrush === 'neg' ? ('-' + unsigned) : unsigned;
          q.missingAnswer = false; flashIdx = idx;
          render(); await persistChanges(); return;
        }

        glideEditingCell(idx, false);
      }
    });

    // Nhập số Trả lời ngắn (chỉ nhận 0-9, -, ., ,)
    bodyEl.addEventListener('input', async (e) => {
      const inp = e.target.closest('.qae-short-input');
      if (!inp) return;
      const filtered = inp.value.replace(/[^0-9\-.,]/g, '');
      if (inp.value !== filtered) inp.value = filtered;
      const qs = getProjectQuestions();
      const idx = Number(inp.dataset.qidx);
      if (qs[idx]) {
        qs[idx].answer = filtered;
        qs[idx].missingAnswer = !filtered.trim();
        await persistChanges();
      }
    });

    bodyEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.classList.contains('qae-short-input')) {
        e.preventDefault();
        moveEditingCell(e.shiftKey ? -1 : 1);
      }
    });

    modal.querySelector('.settings-card').addEventListener('click', (e) => {
      if (editingIdx >= 0 && !e.target.closest('.qae-cell')) {
        collapseEditingCell(false);
      }
    });

    const closeQaeModal = () => {
      if (modal.hidden || modal.classList.contains('is-closing')) return;
      editingIdx = -1;
      modal.classList.add('is-closing');
      setTimeout(() => {
        modal.classList.remove('is-closing');
        modal.hidden = true;
      }, 190);
    };

    modal.querySelectorAll('[data-close-qae], #closeQaeBtn').forEach(el => {
      el.addEventListener('click', closeQaeModal);
    });
        window.addEventListener('keyup', (e) => {
      if (e.key === 'Control' && ctrlHoldDrag) {
        ctrlHoldDrag = false;
        syncDragUi();
      }
    }, true);

    window.addEventListener('blur', () => {
      if (ctrlHoldDrag) {
        ctrlHoldDrag = false;
        syncDragUi();
      }
    });

    window.addEventListener('keydown', async (e) => {
      if (modal.hidden || locked) return;
      if (e.target && e.target.classList.contains('qae-short-input')) return;
      if (e.key === 'Control' && !ctrlHoldDrag) {
        ctrlHoldDrag = true;
        syncDragUi();
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      const keyToMc = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };

      // Chế độ nhập kiểu Excel khi đang mở sửa 1 ô câu hỏi
      if (editingIdx >= 0 && !mod && !e.altKey) {
        if (k === 'enter' || e.key === 'ArrowRight') {
          e.preventDefault();
          moveEditingCell(e.shiftKey ? -1 : 1);
          return;
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          moveEditingCell(-1);
          return;
        }
        if (k === 'escape') {
          e.preventDefault();
          collapseEditingCell(false);
          return;
        }
        const activeQ = getProjectQuestions()[editingIdx];
        const isOneKey = k === '1' || e.code === 'Digit1' || e.code === 'Numpad1' || k === 'đ' || k === 'd';
        const isTwoKey = k === '2' || e.code === 'Digit2' || e.code === 'Numpad2' || k === 's';
        if (activeQ?.type === 'truefalse' && (isOneKey || isTwoKey)) {
          e.preventDefault();
          const validSubs = getValidTfIndices(activeQ);
          if (!validSubs.length) return;

          const isTrueVal = isOneKey;
          pushHistory(takeAnswerSnapshot());

          if (e.shiftKey) {
            validSubs.forEach(i => { activeQ.statements[i].correct = isTrueVal; });
            modal.dataset.tfSub = String(validSubs[0]);
          } else {
            let subIdx = Number(modal.dataset.tfSub ?? validSubs[0]);
            if (!validSubs.includes(subIdx)) subIdx = validSubs[0];
            activeQ.statements[subIdx].correct = isTrueVal;
            const pos = validSubs.indexOf(subIdx);
            const nextSub = pos + 1 < validSubs.length ? validSubs[pos + 1] : validSubs[0];
            modal.dataset.tfSub = String(nextSub);
          }

          activeQ.missingAnswer = false;
          render();
          await persistChanges();
          return;
        }

        if (k in keyToMc) {
          e.preventDefault();
          const targetIdx = keyToMc[k];
          const qsList = getProjectQuestions();
          const curQ = qsList[editingIdx];
          if (curQ?.type === 'multiple') {
            if (!getValidMcIndices(curQ).includes(targetIdx)) {
              if (typeof toast === 'function') toast(`Câu này không có đáp án ${MC_LETTERS[targetIdx]}!`);
              return;
            }
            pushHistory(takeAnswerSnapshot());
            curQ.answer = targetIdx;
            curQ.missingAnswer = false;
            const box = bodyEl.querySelector('.qae-cell.is-editing .qae-edit-box');
            if (box) {
              box.querySelectorAll('.qae-opt-btn').forEach(b => b.classList.toggle('is-active', Number(b.dataset.val) === targetIdx));
              syncOptSlider(box, true);
              const counts = new Array(4).fill(0);
              qsList.forEach(item => { if (item.type === 'multiple' && !item.missingAnswer && item.answer >= 0 && item.answer <= 3) counts[item.answer]++; });
              bodyEl.querySelectorAll('[data-mc-brush]').forEach(b => {
                const bi = Number(b.dataset.mcBrush);
                if (bi >= 0 && bi <= 3) b.textContent = `${MC_LETTERS[bi]} (${counts[bi]})`;
              });
            } else {
              render();
            }
            await persistChanges();
          }
          return;
        }
      }
      if (!e.altKey && (k in keyToMc)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const targetIdx = keyToMc[k];
        mcBrush = (mcBrush === targetIdx) ? -1 : targetIdx;
        if (editingIdx >= 0) { editingIdx = -1; render(); }
        bodyEl.querySelectorAll('[data-mc-brush]').forEach(b => b.classList.toggle('is-active', Number(b.dataset.mcBrush) === mcBrush));
        const qsList = getProjectQuestions();
        bodyEl.querySelectorAll('.qae-cell').forEach(c => {
          const qItem = qsList[Number(c.dataset.qidx)];
          const match = Boolean(qItem && qItem.type === 'multiple' && !qItem.missingAnswer && mcBrush >= 0 && Number(qItem.answer) === mcBrush);
          c.classList.toggle('is-highlighted', match);
          c.classList.remove('is-red-pulse');
          if (match) { void c.offsetWidth; c.classList.add('is-red-pulse'); }
        });
        return;
      }

      if (!mod && !e.altKey) {
        if (k === '0' || k === 'escape') {
          if (editingIdx >= 0) { collapseEditingCell(false); return; }
          if (mcBrush !== -1) {
            mcBrush = -1;
            bodyEl.querySelectorAll('[data-mc-brush]').forEach(b => b.classList.toggle('is-active', Number(b.dataset.mcBrush) === -1));
            bodyEl.querySelectorAll('.qae-cell').forEach(c => c.classList.remove('is-highlighted', 'is-red-pulse'));
          }
          return;
        }
        if (k === '-' || k === '_' || k === '=' || k === '+') {
          e.preventDefault();
          const nextSign = (k === '-' || k === '_') ? 'neg' : 'pos';
          shortSignBrush = (shortSignBrush === nextSign) ? 'none' : nextSign;
          editingIdx = -1;
          render();
          return;
        }
        return;
      }
      if (!mod) return;

      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        if (!undoStack.length) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        redoStack.push(takeAnswerSnapshot());
        await applySnapshot(undoStack.pop());
        if (typeof toast === 'function') toast('↩ Đã hoàn tác (Undo)');
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        if (!redoStack.length) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        undoStack.push(takeAnswerSnapshot());
        await applySnapshot(redoStack.pop());
        if (typeof toast === 'function') toast('↪ Đã làm lại (Redo)');
      }
    }, true);



    const btn = document.createElement('button');
    btn.id = 'quickAnswerEditBtn';
    btn.type = 'button';
    btn.className = 'bank-collapse-btn';
    btn.textContent = '⚡ Đáp án nhanh';
    btn.style.borderColor = 'var(--primary)';
    btn.style.color = 'var(--primary)';
    btn.addEventListener('click', () => {
      modal.classList.remove('is-closing');
      setLocked(true);
      render();
      modal.hidden = false;
    });

    refBtn.parentNode.insertBefore(btn, refBtn);
    refBtn.remove();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initQuickAnswerEditor);
  else initQuickAnswerEditor();
})();

