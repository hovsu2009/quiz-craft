/* Quiz Craft — Bảng chỉnh điểm riêng từng đề (Remake UI + Khớp điểm tuyệt đối) */
(function initMultiExamPointsTableModal() {
  const TYPES = new Array(
    { key: 'multiple', label: 'Trắc nghiệm', short: 'TN', color: '#38bdf8' },
    { key: 'truefalse', label: 'Đúng / Sai', short: 'ĐS', color: '#a78bfa' },
    { key: 'short', label: 'Trả lời ngắn', short: 'TLN', color: '#fbbf24' },
    { key: 'essay', label: 'Tự luận', short: 'TL', color: '#34d399' }
  );

  const round4 = n => Math.max(0, Math.round((Number(n) || 0) * 10000) / 10000);
  const parseN = v => {
    const n = Number(String(v == null ? '' : v).trim().replace(',', '.'));
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };

  function getSelectedProjectsForTable() {
    const allProjs = (typeof projects !== 'undefined' && Array.isArray(projects)) ? projects : new Array();
    const pane3 = document.querySelector('[data-export-pane="3"]');
    if (!pane3) return allProjs.slice(0, 1);

    const checkedInputs = Array.from(pane3.querySelectorAll('input[type="checkbox"]:checked'))
      .filter(cb => cb.value && cb.value !== 'all' && cb.value !== 'on');
    const selectedIds = new Set(checkedInputs.map(cb => String(cb.value)));

    if (!selectedIds.size) {
      const cur = allProjs.find(p => String(p.id) === String(typeof activeProjectId !== 'undefined' ? activeProjectId : ''));
      return cur ? new Array(cur) : allProjs.slice(0, 1);
    }
    return allProjs.filter(p => selectedIds.has(String(p.id)));
  }

  function countProjQuestions(proj) {
    const qList = (String(proj.id) === String(typeof activeProjectId !== 'undefined' ? activeProjectId : '') && Array.isArray(questions))
      ? questions
      : (Array.isArray(proj.questions) ? proj.questions : new Array());
    const c = { multiple: 0, truefalse: 0, short: 0, essay: 0 };
    qList.forEach(q => { if (c[q.type] !== undefined) c[q.type]++; });
    return c;
  }

  function getBasePoints() {
    const getV = (id, fb) => {
      const el = document.getElementById(id);
      return el ? parseN(el.value) : fb;
    };
    return {
      multiple: getV('pointMultiple', 0.25),
      truefalse: getV('pointTruefalse', 1),
      short: getV('pointShort', 0.5),
      essay: getV('pointEssay', 1)
    };
  }

  function openPointsTableModal() {
    document.getElementById('qcMultiPointsTableModal')?.remove();
    window.__qcCloseExportSideDrawer?.();

    const targetProjects = getSelectedProjectsForTable();
    if (!targetProjects.length) {
      if (typeof toast === 'function') toast('Chưa có đề nào được chọn để chỉnh điểm.');
      return;
    }

    const maxInp = document.getElementById('maxScoreInput');
    const targetMax = Math.max(0.1, parseN(maxInp?.value) || 10);
    const basePts = getBasePoints();
    const overrides = (window.__qcMultiPointOverrides && typeof window.__qcMultiPointOverrides === 'object')
      ? window.__qcMultiPointOverrides
      : (window.__qcMultiPointOverrides = {});

    const draftMap = new Map();
    targetProjects.forEach(p => {
      const pid = String(p.id);
      const ex = overrides[pid] || p.settings?.points || {};
      draftMap.set(pid, {
        multiple: ex.multiple !== undefined ? parseN(ex.multiple) : basePts.multiple,
        truefalse: ex.truefalse !== undefined ? parseN(ex.truefalse) : basePts.truefalse,
        short: ex.short !== undefined ? parseN(ex.short) : basePts.short,
        essay: ex.essay !== undefined ? parseN(ex.essay) : basePts.essay,
        tfBreakdown: Array.isArray(ex.tfBreakdown) ? ex.tfBreakdown.slice(0, 4) : null
      });
    });

    const ov = document.createElement('div');
    ov.id = 'qcMultiPointsTableModal';
    ov.className = 'modal';
    ov.style.zIndex = '296000';
    ov.innerHTML = `
      <div class="modal-backdrop"></div>
      <section class="settings-card" role="dialog" aria-modal="true" style="width:min(100%,1080px);max-height:90vh;display:flex;flex-direction:column;padding:24px 26px;border-radius:22px">
        <button type="button" class="modal-close" aria-label="Đóng">×</button>
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex-wrap:wrap;padding-right:34px">
          <div>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:5px">
              <h2 style="font-family:'Be Vietnam Pro',sans-serif;font-size:21px;margin:0">📊 Bảng chỉnh điểm riêng từng đề</h2>
              <span style="padding:4px 11px;border-radius:99px;background:color-mix(in srgb,var(--primary) 16%,transparent);border:1px solid color-mix(in srgb,var(--primary) 42%,transparent);color:var(--primary);font-size:12px;font-weight:850">Thang chuẩn: ${targetMax} điểm</span>
            </div>
            <p class="auth-intro" style="margin:0;font-size:12.5px">Tự động khử sai số làm tròn để tổng điểm mỗi đề khớp chính xác 100% với thang chuẩn.</p>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <button type="button" id="qcTblEqualAllBtn" class="button button-ghost" style="min-height:35px;padding:0 13px;font-size:12px;font-weight:750">Chia đều tất cả</button>
            <button type="button" id="qcTblBgdAllBtn" class="button button-ghost" style="min-height:35px;padding:0 13px;font-size:12px;font-weight:750">Chia theo BGD tất cả</button>
            <button type="button" id="qcTblBalanceAllBtn" class="button button-primary" style="min-height:35px;padding:0 14px;font-size:12px;font-weight:800">Tự cân bằng đề lệch</button>
          </div>
        </div>

        <div style="flex:1;overflow:auto;margin-top:16px;border:1px solid var(--line);border-radius:16px;background:color-mix(in srgb,var(--paper) 88%,var(--surface))">
          <table style="width:100%;border-collapse:collapse;min-width:940px;font-size:12.5px">
            <thead>
              <tr style="background:color-mix(in srgb,var(--primary) 11%,var(--surface));border-bottom:1.5px solid var(--line);text-align:left">
                <th style="padding:13px 16px;min-width:250px">Đề thi &amp; Cấu trúc</th>
                <th style="padding:13px 12px;width:145px">Trắc nghiệm</th>
                <th style="padding:13px 12px;width:165px">Đúng / Sai</th>
                <th style="padding:13px 12px;width:145px">Trả lời ngắn</th>
                <th style="padding:13px 12px;width:145px">Tự luận</th>
                <th style="padding:13px 14px;width:160px">Tổng điểm</th>
                <th style="padding:13px 12px;width:115px;text-align:center">Thao tác</th>
              </tr>
            </thead>
            <tbody id="qcMultiPointsTbody"></tbody>
          </table>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:16px;padding-top:14px;border-top:1px solid var(--line);flex-wrap:wrap">
          <span id="qcTblSummaryBadge" style="font-size:13px;font-weight:800"></span>
          <div style="display:flex;gap:10px">
            <button type="button" class="button button-ghost" id="qcTblCancelBtn" style="min-height:40px;padding:0 18px">Đóng</button>
            <button type="button" class="button button-primary" id="qcTblApplyBtn" style="min-height:40px;padding:0 22px;font-weight:850">✓ Xong &amp; Áp dụng</button>
          </div>
        </div>
      </section>`;
    document.body.append(ov);
    const tbody = ov.querySelector('#qcMultiPointsTbody');
    const summaryBadge = ov.querySelector('#qcTblSummaryBadge');

    const calcTotalFor = (proj, pts) => {
      const c = countProjQuestions(proj);
      return round4(c.multiple * pts.multiple + c.truefalse * pts.truefalse + c.short * pts.short + c.essay * pts.essay);
    };

    // Khử sai số làm tròn để tổng điểm khớp chính xác targetMax (không bị 1.0015)
    const snapExactRemainder = (c, pts) => {
      const keys = new Array('essay', 'short', 'truefalse', 'multiple');
      const targetKey = keys.find(k => (c[k] || 0) > 0);
      if (!targetKey) return;
      const othersSum = keys.reduce((s, k) => k === targetKey ? s : s + (c[k] || 0) * pts[k], 0);
      const remain = Math.max(0, targetMax - othersSum);
      pts[targetKey] = round4(remain / c[targetKey]);
    };

    const balanceSingleProject = (proj, mode = 'auto') => {
      const pid = String(proj.id);
      const c = countProjQuestions(proj);
      const pts = draftMap.get(pid);
      const totalQ = c.multiple + c.truefalse + c.short + c.essay;
      if (!totalQ) return;

      if (mode === 'equal') {
        const each = round4(targetMax / totalQ);
        pts.multiple = c.multiple ? each : 0;
        pts.truefalse = c.truefalse ? each : 0;
        pts.short = c.short ? each : 0;
        pts.essay = c.essay ? each : 0;
      } else if (mode === 'bgd') {
        const w = c.multiple * 0.25 + c.truefalse * 1.0 + c.short * 0.5 + c.essay * 1.0;
        const sc = w > 0 ? targetMax / w : 1;
        pts.multiple = c.multiple ? round4(0.25 * sc) : 0;
        pts.truefalse = c.truefalse ? round4(1.0 * sc) : 0;
        pts.short = c.short ? round4(0.5 * sc) : 0;
        pts.essay = c.essay ? round4(1.0 * sc) : 0;
      } else {
        const curSum = calcTotalFor(proj, pts);
        if (curSum > 0.0001) {
          const ratio = targetMax / curSum;
          if (c.multiple) pts.multiple = round4(pts.multiple * ratio);
          if (c.truefalse) pts.truefalse = round4(pts.truefalse * ratio);
          if (c.short) pts.short = round4(pts.short * ratio);
          if (c.essay) pts.essay = round4(pts.essay * ratio);
        } else {
          const each = round4(targetMax / totalQ);
          pts.multiple = c.multiple ? each : 0;
          pts.truefalse = c.truefalse ? each : 0;
          pts.short = c.short ? each : 0;
          pts.essay = c.essay ? each : 0;
        }
      }
      snapExactRemainder(c, pts);
      if (pts.truefalse > 0) {
        pts.tfBreakdown = new Array(round4(pts.truefalse * 0.1), round4(pts.truefalse * 0.25), round4(pts.truefalse * 0.5), pts.truefalse);
      }
    };

    const PRIORITY_KEYS = new Array('multiple', 'truefalse', 'short', 'essay');
    const isCapLocked = () => Boolean(window.__qcMaxScoreLocked);

    // Tính mức điểm tối đa cho phép của 1 câu loại typeKey trong đề proj (giữ nguyên các phần đứng trước)
    const getMaxAllowedForProjType = (proj, typeKey) => {
      if (!isCapLocked()) return Infinity;
      const c = countProjQuestions(proj);
      const pts = draftMap.get(String(proj.id));
      const idx = PRIORITY_KEYS.indexOf(typeKey);
      if (idx < 0 || !c[typeKey]) return targetMax;
      const higherSum = PRIORITY_KEYS.slice(0, idx).reduce((s, k) => s + (c[k] || 0) * (pts[k] || 0), 0);
      return Math.max(0, Math.floor((Math.max(0, targetMax - higherSum) / c[typeKey]) * 10000) / 10000);
    };

    // Áp dụng quy tắc ưu tiên TN -> ĐS -> TLN -> TL cho 1 đề khi đang khóa trần
    const applyPriorityToProject = (proj, editedKey) => {
      const c = countProjQuestions(proj);
      const pts = draftMap.get(String(proj.id));
      const idx = PRIORITY_KEYS.indexOf(editedKey);
      if (idx < 0) return;

      if (isCapLocked()) {
        const maxCur = getMaxAllowedForProjType(proj, editedKey);
        if (pts[editedKey] > maxCur + 1e-6) pts[editedKey] = maxCur;
        if (editedKey === 'truefalse') {
          const v = pts.truefalse;
          pts.tfBreakdown = new Array(round4(v * 0.1), round4(v * 0.25), round4(v * 0.5), v);
        }
        const higherAndCur = PRIORITY_KEYS.slice(0, idx + 1).reduce((s, k) => s + (c[k] || 0) * (pts[k] || 0), 0);
        const remPool = Math.max(0, targetMax - higherAndCur);
        const laterKeys = PRIORITY_KEYS.slice(idx + 1);
        const activeLater = laterKeys.filter(k => (c[k] || 0) > 0);
        if (activeLater.length > 0) {
          const totalLaterQ = activeLater.reduce((s, k) => s + (c[k] || 0), 0);
          const eachLater = totalLaterQ > 0 ? round4(remPool / totalLaterQ) : 0;
          laterKeys.forEach(k => {
            pts[k] = (c[k] || 0) > 0 ? eachLater : 0;
            if (k === 'truefalse') {
              const v = pts.truefalse;
              pts.tfBreakdown = new Array(round4(v * 0.1), round4(v * 0.25), round4(v * 0.5), v);
            }
          });
        }
      } else if (editedKey === 'truefalse') {
        const v = pts.truefalse;
        pts.tfBreakdown = new Array(round4(v * 0.1), round4(v * 0.25), round4(v * 0.5), v);
      }
    };

    const openTfDetailPopover = (proj, pts) => {
      document.getElementById('qcTfMiniModal')?.remove();
      // Mức điểm Đúng/Sai hiện tại của đề chính là mức tối đa (MAX) của Đúng 4 ý
      const tfMaxLimit = Math.max(0, parseN(pts.truefalse));
      const curArr = pts.tfBreakdown && Math.abs(parseN(pts.tfBreakdown.at(3)) - tfMaxLimit) <= 1e-6
        ? pts.tfBreakdown
        : new Array(round4(tfMaxLimit * 0.1), round4(tfMaxLimit * 0.25), round4(tfMaxLimit * 0.5), tfMaxLimit);
      let activeRatios = new Array(0.1, 0.25, 0.5, 1);

      const pop = document.createElement('div');
      pop.id = 'qcTfMiniModal';
      pop.className = 'modal';
      pop.style.zIndex = '297000';
      const labels = new Array('Đúng 1 ý', 'Đúng 2 ý', 'Đúng 3 ý', 'Đúng 4 ý (MAX)');
      pop.innerHTML = `
        <div class="modal-backdrop"></div>
        <section class="settings-card" role="dialog" aria-modal="true" style="width:min(100%,470px);padding:22px 24px;border-radius:18px;border:1px solid color-mix(in srgb,var(--primary) 35%,var(--line));box-shadow:0 24px 60px rgba(0,0,0,.68)">
          <button type="button" class="modal-close" id="qcTfMiniX" aria-label="Đóng">×</button>
          <h3 style="margin:0 0 4px;font-size:17px;color:var(--ink)">Chi tiết điểm Đúng / Sai</h3>
          <p class="auth-intro" style="margin:0 0 12px;font-size:12px">Đề: <strong style="color:var(--ink)">${escapeHtml(proj.name || 'Đề thi')}</strong> · Điểm Đúng/Sai tối đa: <strong style="color:var(--primary)">${tfMaxLimit}đ</strong></p>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-bottom:13px">
            <button type="button" id="qcTfPopEqualBtn" class="button button-ghost" style="min-height:38px;padding:0 12px;border-radius:10px;border:1.5px solid var(--primary);background:color-mix(in srgb,var(--primary) 16%,var(--surface));color:var(--primary);font-size:12px;font-weight:850;box-shadow:0 4px 14px color-mix(in srgb,var(--primary) 22%,transparent)">⚖️ Chia đều (25-50-75-100%)</button>
            <button type="button" id="qcTfPopBgdBtn" class="button button-primary" style="min-height:38px;padding:0 12px;border-radius:10px;font-size:12px;font-weight:850;box-shadow:0 4px 14px color-mix(in srgb,var(--primary) 28%,transparent)">🎓 Theo BGD (10-25-50-100%)</button>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            ${labels.map((lbl, i) => `
              <div style="padding:10px 12px;border-radius:12px;border:1px solid ${i === 3 ? 'color-mix(in srgb,var(--primary) 55%,var(--line))' : 'var(--line)'};background:${i === 3 ? 'color-mix(in srgb,var(--primary) 8%,var(--paper))' : 'var(--paper)'}">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
                  <span style="font-size:11.5px;font-weight:800;color:${i === 3 ? 'var(--primary)' : 'var(--ink)'}">${lbl}</span>
                  <span data-tf-pct="${i}" style="font-size:10.5px;font-weight:750;color:var(--muted)"></span>
                </div>
                <input type="number" step="0.01" min="0" max="${tfMaxLimit}" ${i === 3 ? 'readonly' : ''} data-tfi="${i}" value="${curArr.at(i)}" style="width:100%;height:36px;margin:0;padding:0 10px;font-size:13px;font-weight:800;border-radius:9px;background:var(--surface);${i === 3 ? 'opacity:.85;cursor:not-allowed;border-color:var(--primary)' : ''}"/>
              </div>
            `).join('')}
          </div>

          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;padding-top:12px;border-top:1px solid var(--line)">
            <button type="button" class="button button-ghost" id="qcTfMiniClose" style="min-height:36px;padding:0 14px">Hủy</button>
            <button type="button" class="button button-primary" id="qcTfMiniSave" style="min-height:36px;padding:0 18px;font-weight:850">✓ Lưu mức điểm</button>
          </div>
        </section>`;
      document.body.append(pop);

      const tfInputs = Array.from(pop.querySelectorAll('input[data-tfi]'));
      const updatePctLabels = () => {
        tfInputs.forEach((inp, i) => {
          const pctEl = pop.querySelector(`[data-tf-pct="${i}"]`);
          if (!pctEl) return;
          const pct = tfMaxLimit > 0 ? Math.round((parseN(inp.value) / tfMaxLimit) * 100) : 0;
          pctEl.textContent = pct + '%';
        });
      };

      const applyRatioToTf = (ratios, msg) => {
        activeRatios = ratios;
        tfInputs.forEach((inp, i) => {
          inp.value = String(i === 3 ? tfMaxLimit : round4(tfMaxLimit * ratios.at(i)));
        });
        updatePctLabels();
        if (typeof toast === 'function') toast(msg);
      };

      // Khóa cứng Đúng 4 ý = tfMaxLimit, 3 ô trên không được vượt quá tfMaxLimit và giữ thứ tự a <= b <= c <= MAX
      tfInputs.forEach((inp, idx) => {
        if (idx === 3) return;
        inp.addEventListener('wheel', e => {
          e.preventDefault();
          const floor = idx > 0 ? parseN(tfInputs.at(idx - 1).value) : 0;
          const cur = parseN(inp.value);
          const next = Math.min(tfMaxLimit, Math.max(floor, round4(cur + (e.deltaY < 0 ? 0.01 : -0.01))));
          inp.value = String(next);
          inp.dispatchEvent(new Event('change'));
        }, { passive: false });

        inp.addEventListener('input', () => {
          let rawVal = parseN(inp.value);
          if (rawVal > tfMaxLimit) {
            rawVal = tfMaxLimit;
            inp.value = String(rawVal);
          } else if (String(inp.value).length > 1 && /^0+\d/.test(String(inp.value))) {
            inp.value = String(rawVal);
          }
          updatePctLabels();
        });

        inp.addEventListener('change', () => {
          const floor = idx > 0 ? parseN(tfInputs.at(idx - 1).value) : 0;
          const val = Math.min(tfMaxLimit, Math.max(floor, parseN(inp.value)));
          inp.value = String(round4(val));
          const anchor = Math.max(0.0001, activeRatios.at(idx));
          for (let j = idx + 1; j < 3; j++) {
            const prev = parseN(tfInputs.at(j - 1).value);
            const scaled = Math.min(tfMaxLimit, round4(val * (activeRatios.at(j) / anchor)));
            tfInputs.at(j).value = String(Math.max(prev, scaled));
          }
          tfInputs.at(3).value = String(tfMaxLimit);
          updatePctLabels();
        });
      });

      pop.querySelector('#qcTfPopEqualBtn').onclick = () => applyRatioToTf(new Array(0.25, 0.5, 0.75, 1), '⚖️ Đã chia đều 4 mốc ý (25% – 50% – 75% – 100%).');
      pop.querySelector('#qcTfPopBgdBtn').onclick = () => applyRatioToTf(new Array(0.1, 0.25, 0.5, 1), '🎓 Đã chia theo chuẩn BGD (10% – 25% – 50% – 100%).');
      updatePctLabels();

      const closePop = () => pop.remove();
      pop.querySelector('.modal-backdrop').onclick = closePop;
      pop.querySelector('#qcTfMiniX').onclick = closePop;
      pop.querySelector('#qcTfMiniClose').onclick = closePop;
      pop.querySelector('#qcTfMiniSave').onclick = () => {
        const vals = tfInputs.map(el => parseN(el.value));
        pts.tfBreakdown = vals;
        pts.truefalse = vals.at(3);
        closePop();
        renderRows();
      };
    };

    const renderRows = () => {
      let okCount = 0;
      tbody.innerHTML = targetProjects.map((proj, rowIdx) => {
        const pid = String(proj.id);
        const c = countProjQuestions(proj);
        const pts = draftMap.get(pid);
        const sum = calcTotalFor(proj, pts);
        const diff = round4(targetMax - sum);
        const isOk = Math.abs(sum - targetMax) <= 0.0005;
        if (isOk) okCount++;
        const isCur = pid === String(typeof activeProjectId !== 'undefined' ? activeProjectId : '');
        const tags = TYPES.filter(t => c[t.key] > 0).map(t => `${c[t.key]} ${t.short}`).join(' · ');

        const renderCell = (typeObj) => {
          const count = c[typeObj.key];
          if (!count) {
            return `<td style="padding:12px;vertical-align:middle;color:var(--muted);opacity:.4"><div style="padding:8px;border-radius:9px;border:1px dashed var(--line);text-align:center;font-size:11.5px">—</div></td>`;
          }
          const subTotal = round4(count * pts[typeObj.key]);
          const maxCell = getMaxAllowedForProjType(proj, typeObj.key);
          const tfExtra = typeObj.key === 'truefalse'
            ? `<button type="button" data-tf-detail-pid="${escapeHtml(pid)}" style="margin-top:6px;width:100%;min-height:28px;padding:0 10px;border-radius:8px;border:1.5px solid var(--primary);background:color-mix(in srgb,var(--primary) 16%,var(--surface));color:var(--primary);font-size:11.5px;font-weight:800;cursor:pointer;white-space:nowrap;box-shadow:0 3px 10px color-mix(in srgb,var(--primary) 20%,transparent)">Chi tiết ý</button>`
            : '';
          return `<td style="padding:12px;vertical-align:top">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--muted);margin-bottom:5px;white-space:nowrap">
              <span>${count} câu ×</span>
              <strong style="color:var(--ink);font-weight:750">${subTotal}đ</strong>
            </div>
            <input type="number" step="0.01" min="0" ${Number.isFinite(maxCell) ? `max="${maxCell}"` : ''} data-pid="${escapeHtml(pid)}" data-ptype="${typeObj.key}" value="${pts[typeObj.key]}" style="width:100%;height:36px;margin:0;padding:0 10px;font-size:13px;font-weight:800;border-radius:9px;background:var(--surface)"/>
            ${tfExtra}
          </td>`;
        };

        return `<tr style="border-bottom:1px solid var(--line);background:${rowIdx % 2 === 1 ? 'rgba(255,255,255,.015)' : 'transparent'}">
          <td style="padding:14px 16px;vertical-align:top">
            <div style="display:flex;align-items:flex-start;gap:8px">
              <span style="min-width:24px;height:24px;border-radius:7px;display:grid;place-items:center;background:color-mix(in srgb,var(--primary) 16%,transparent);color:var(--primary);font-size:11.5px;font-weight:850;flex:none">#${rowIdx + 1}</span>
              <div style="min-width:0">
                <strong style="display:block;font-size:13.5px;color:var(--ink);line-height:1.38">${escapeHtml(proj.name || proj.meta?.title || 'Đề thi')}</strong>
                <div style="margin-top:4px;font-size:11.5px;font-weight:700;color:var(--muted)">${tags || '0 câu'}</div>
                ${isCur ? `<span style="display:inline-block;margin-top:5px;padding:2px 8px;border-radius:6px;background:var(--success-soft);border:1px solid rgba(52,211,153,.35);color:#34d399;font-size:10.5px;font-weight:800">● Đang mở</span>` : ''}
              </div>
            </div>
          </td>
          ${TYPES.map(t => renderCell(t)).join('')}
          <td style="padding:12px 14px;vertical-align:middle">
            <div style="padding:8px 10px;border-radius:11px;border:1px solid ${isOk ? 'rgba(52,211,153,.45)' : 'rgba(248,113,113,.5)'};background:${isOk ? 'var(--success-soft)' : 'rgba(239,68,68,.14)'};color:${isOk ? '#34d399' : '#fca5a5'};font-weight:850;font-size:12.5px;text-align:center">
              ${sum} / ${targetMax}đ ${isOk ? '✓' : '⚠️'}
            </div>
            ${!isOk ? `<small style="display:block;margin-top:4px;text-align:center;font-size:11px;font-weight:700;color:#fca5a5">${sum < targetMax ? 'Thiếu ' + diff + 'đ' : 'Thừa ' + round4(sum - targetMax) + 'đ'}</small>` : ''}
          </td>
          <td style="padding:12px;text-align:center;vertical-align:middle">
            <button type="button" class="button button-ghost" data-bal-pid="${escapeHtml(pid)}" style="min-height:35px;padding:0 13px;border-radius:9px;font-size:12px;font-weight:750;white-space:nowrap">Cân bằng</button>
          </td>
        </tr>`;
      }).join('');

      summaryBadge.innerHTML = okCount === targetProjects.length
        ? `<span style="color:#34d399">✅ Tất cả ${targetProjects.length} đề đều đã khớp chính xác ${targetMax} điểm!</span>`
        : `<span style="color:#fbbf24">⚠️ Đã khớp ${okCount} / ${targetProjects.length} đề (còn ${targetProjects.length - okCount} đề chưa khớp ${targetMax}đ).</span>`;

      tbody.querySelectorAll('input[data-pid]').forEach(inp => {
        const proj = targetProjects.find(x => String(x.id) === inp.dataset.pid);
        const pts = draftMap.get(inp.dataset.pid);
        if (!proj || !pts) return;

        inp.onwheel = e => {
          e.preventDefault();
          const maxA = getMaxAllowedForProjType(proj, inp.dataset.ptype);
          const cur = parseN(inp.value);
          const next = Math.min(maxA, Math.max(0, round4(cur + (e.deltaY < 0 ? 0.01 : -0.01))));
          pts[inp.dataset.ptype] = next;
          applyPriorityToProject(proj, inp.dataset.ptype);
          renderRows();
        };

        inp.onchange = () => {
          let v = parseN(inp.value);
          const maxA = getMaxAllowedForProjType(proj, inp.dataset.ptype);
          if (v > maxA + 1e-6) v = maxA;
          pts[inp.dataset.ptype] = v;
          applyPriorityToProject(proj, inp.dataset.ptype);
          renderRows();
        };
      });

tbody.querySelectorAll('button[data-bal-pid]').forEach(btn => {
btn.onclick = () => {
const p = targetProjects.find(x => String(x.id) === btn.dataset.balPid);
if (p) { balanceSingleProject(p, 'auto'); renderRows(); }
};
});
tbody.querySelectorAll('button[data-tf-detail-pid]').forEach(btn => {
btn.onclick = () => {
const p = targetProjects.find(x => String(x.id) === btn.dataset.tfDetailPid);
const pts = draftMap.get(btn.dataset.tfDetailPid);
if (p && pts) openTfDetailPopover(p, pts);
};
});
};
renderRows();
ov.querySelector('#qcTblEqualAllBtn').onclick = () => { targetProjects.forEach(p => balanceSingleProject(p, 'equal')); renderRows(); };
ov.querySelector('#qcTblBgdAllBtn').onclick = () => { targetProjects.forEach(p => balanceSingleProject(p, 'bgd')); renderRows(); };
ov.querySelector('#qcTblBalanceAllBtn').onclick = () => {
targetProjects.forEach(p => {
if (Math.abs(calcTotalFor(p, draftMap.get(String(p.id))) - targetMax) > 0.0005) balanceSingleProject(p, 'auto');
});
renderRows();
};
const close = () => ov.remove();
ov.querySelector('.modal-backdrop').onclick = close;
ov.querySelector('.modal-close').onclick = close;
ov.querySelector('#qcTblCancelBtn').onclick = close;
ov.querySelector('#qcTblApplyBtn').onclick = () => {
draftMap.forEach((pts, pid) => {
overrides[pid] = { ...pts };
const proj = targetProjects.find(x => String(x.id) === pid);
if (proj) {
proj.settings = proj.settings || {};
proj.settings.points = { multiple: pts.multiple, truefalse: pts.truefalse, short: pts.short, essay: pts.essay };
if (pts.tfBreakdown) proj.settings.tfPoints = pts.tfBreakdown.slice();
}
if (pid === String(typeof activeProjectId !== 'undefined' ? activeProjectId : '')) {
if (document.getElementById('pointMultiple')) document.getElementById('pointMultiple').value = String(pts.multiple);
if (document.getElementById('pointTruefalse')) document.getElementById('pointTruefalse').value = String(pts.truefalse);
if (document.getElementById('pointShort')) document.getElementById('pointShort').value = String(pts.short);
if (document.getElementById('pointEssay')) document.getElementById('pointEssay').value = String(pts.essay);
}
});
if (typeof save === 'function') save();
if (typeof toast === 'function') toast('✅ Đã lưu bảng điểm riêng cho ' + targetProjects.length + ' đề!');
close();
};
}
document.addEventListener('click', e => {
const btn = e.target.closest('button');
if (!btn) return;
if (/Mở bảng chỉnh sửa/i.test((btn.textContent || '').trim())) {
e.preventDefault();
e.stopImmediatePropagation();
openPointsTableModal();
}
}, true);
})();