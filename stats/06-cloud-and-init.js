/**
 * Quiz Craft Stats Module 6: Cloud Sync, Modals & App Init
 * File: stats/06-cloud-and-init.js
 */
function openExportClassPickerModal() {
  const { students } = buildMatrixData(true);
  if (!students.length) return toast('Chưa có dữ liệu học sinh để xuất.');
  const allClasses = [...new Set(students.map(s => s.classCode))].sort((a, b) => a.localeCompare(b, 'vi'));
  if (allClasses.length <= 1) { exportMatrixToExcel(null); return; }

  document.getElementById('qcExportClsModal')?.remove();
  const ov = document.createElement('div');
  ov.id = 'qcExportClsModal'; ov.className = 'modal'; ov.style.zIndex = '270';
  const curCls = normClass($('classFilter')?.value || '');
  const picked = new Set(curCls && allClasses.includes(curCls) ? [curCls] : allClasses);

  ov.innerHTML = '<div class="modal-card" style="max-width:460px">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><h3 style="margin:0">Chọn lớp muốn xuất file Excel</h3><button class="btn btn-compact" id="closeExpCls">×</button></div>' +
    '<div style="display:flex;gap:8px;margin-bottom:10px"><button class="btn btn-compact" id="expClsAllBtn" type="button">Chọn tất cả</button><button class="btn btn-compact" id="expClsNoneBtn" type="button">Bỏ chọn hết</button></div>' +
    '<div id="expClsList" style="max-height:260px;overflow-y:auto;display:grid;gap:7px;margin-bottom:14px"></div>' +
    '<div style="display:flex;justify-content:flex-end;gap:8px"><button class="btn" id="cancelExpClsBtn" type="button">Hủy</button><button class="btn btn-primary" id="confirmExpClsBtn" type="button">Xuất file Excel</button></div></div>';
  document.body.append(ov);

  const listEl = ov.querySelector('#expClsList'), okBtn = ov.querySelector('#confirmExpClsBtn');
  const renderList = () => {
    listEl.replaceChildren();
    const totalHs = students.filter(s => picked.has(s.classCode)).length;
    okBtn.disabled = picked.size === 0;
    okBtn.textContent = picked.size === allClasses.length ? ('Xuất tất cả (' + totalHs + ' HS)') : ('Xuất ' + picked.size + ' lớp (' + totalHs + ' HS)');
    allClasses.forEach(c => {
      const cnt = students.filter(s => s.classCode === c).length;
      const lbl = document.createElement('label');
      lbl.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border:1px solid ' + (picked.has(c) ? 'var(--primary)' : 'var(--line)') + ';border-radius:8px;background:var(--paper);cursor:pointer';
      const left = document.createElement('span'); left.style.cssText = 'display:flex;align-items:center;gap:8px';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = picked.has(c); cb.style.accentColor = 'var(--primary-solid)';
      cb.onchange = () => { if (cb.checked) picked.add(c); else picked.delete(c); renderList(); };
      left.append(cb, Object.assign(document.createElement('strong'), { textContent: c === 'CHƯA RÕ LỚP' ? 'Chưa rõ lớp' : ('Lớp ' + c) }));
      const pill = document.createElement('span'); pill.className = 'pill'; pill.textContent = cnt + ' HS';
      lbl.append(left, pill); listEl.append(lbl);
    });
  };
  renderList();
  ov.querySelector('#expClsAllBtn').onclick = () => { allClasses.forEach(c => picked.add(c)); renderList(); };
  ov.querySelector('#expClsNoneBtn').onclick = () => { picked.clear(); renderList(); };
  ov.querySelector('#closeExpCls').onclick = () => ov.remove();
  ov.querySelector('#cancelExpClsBtn').onclick = () => ov.remove();
  okBtn.onclick = () => { exportMatrixToExcel(picked); ov.remove(); };
}
function openRosterManagerModal() {
  document.getElementById('qcRosterModal')?.remove();
  const ov = document.createElement('div');
  ov.id = 'qcRosterModal'; ov.className = 'modal';
  const classes = Object.keys(classRosters).sort((a, b) => a.localeCompare(b, 'vi'));
  const picked = new Set();

  ov.innerHTML = '<div class="modal-card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><h3 style="margin:0">Quản lý &amp; Xóa danh sách lớp</h3><button class="btn btn-compact" id="closeRosterModal">×</button></div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><input id="rosterSearchInp" type="search" placeholder="Tìm nhanh tên lớp..." style="flex:1;min-width:180px"/><button class="btn btn-compact" id="rosterSelectAllBtn" type="button">Chọn tất cả</button></div>' +
    '<div id="rosterListHost" style="display:grid;gap:8px;max-height:280px;overflow-y:auto;margin:10px 0"></div>' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:14px;padding-top:12px;border-top:1px solid var(--line)"><span class="pill" id="rosterPickedCount">Đã chọn: 0 / ' + classes.length + ' lớp</span><button class="btn btn-danger" id="delPickedClassesBtn" type="button" disabled>Xóa các lớp đã chọn</button></div></div>';
  document.body.append(ov);

  const host = ov.querySelector('#rosterListHost'), delBtn = ov.querySelector('#delPickedClassesBtn'), searchInp = ov.querySelector('#rosterSearchInp'), cntPill = ov.querySelector('#rosterPickedCount'), selAllBtn = ov.querySelector('#rosterSelectAllBtn');
  const getFiltered = () => { const kw = normKey(searchInp?.value || ''); return classes.filter(c => !kw || normKey(c ? ('lop ' + c) : 'chua gan lop').includes(kw)); };
  const renderClasses = () => {
    const vis = getFiltered(); host.replaceChildren();
    delBtn.disabled = !picked.size;
    if (cntPill) cntPill.textContent = 'Đã chọn: ' + picked.size + ' / ' + classes.length + ' lớp';
    const allOn = vis.length > 0 && vis.every(c => picked.has(c));
    if (selAllBtn) selAllBtn.textContent = allOn ? 'Bỏ chọn tất cả' : ('Chọn tất cả (' + vis.length + ')');
    if (!vis.length) { host.innerHTML = '<p style="font-size:12.5px;color:var(--muted)">Không có danh sách lớp phù hợp.</p>'; return; }
    vis.forEach(c => {
      const lbl = document.createElement('label');
      lbl.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid ' + (picked.has(c) ? 'var(--primary)' : 'var(--line)') + ';border-radius:8px;background:var(--paper);cursor:pointer';
      const left = document.createElement('span'); left.style.cssText = 'display:flex;align-items:center;gap:10px';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = picked.has(c); cb.style.accentColor = 'var(--primary-solid)';
      cb.onchange = () => { if (cb.checked) picked.add(c); else picked.delete(c); renderClasses(); };
      left.append(cb, Object.assign(document.createElement('strong'), { textContent: c ? ('Lớp ' + c) : 'Danh sách chưa gắn lớp' }));
      const right = document.createElement('span'); right.className = 'pill'; right.textContent = classRosters[c].length + ' HS';
      lbl.append(left, right); host.append(lbl);
    });
  };
  renderClasses();
  searchInp?.addEventListener('input', renderClasses);
  selAllBtn?.addEventListener('click', () => { const vis = getFiltered(), allOn = vis.length > 0 && vis.every(c => picked.has(c)); vis.forEach(c => allOn ? picked.delete(c) : picked.add(c)); renderClasses(); });
  delBtn.onclick = () => {
    if (!picked.size) return;
    picked.forEach(c => delete classRosters[c]);
    saveRosters(); rebuildClassFilter(); renderMatrixTable(); ov.remove();
    toast('Đã xóa ' + picked.size + ' danh sách lớp.');
  };
  ov.querySelector('#closeRosterModal').onclick = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}
function getAllExamColumnGroups() {
  const m = new Map();
  allExams.forEach(e => {
    const cls = normClass(e.ma_lop);
    const key = (e.project_key ? 'P:' + e.project_key : 'E:' + e.id_de) + '|' + cls;
    if (!m.has(key)) m.set(key, { key, title: e.ten_de || 'Đề chưa đặt tên', classCode: cls, createdAt: e.ngay_tao || '' });
  });
  return [...m.values()].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

function updateExamFilterBtnLabel() {
  const lbl = $('examFilterBtnLabel'); if (!lbl) return;
  const all = getAllExamColumnGroups();
  lbl.textContent = (!selectedExamColKeys || selectedExamColKeys.size === all.length)
    ? ('Tất cả các đề (' + all.length + ')')
    : ('Đang hiện ' + selectedExamColKeys.size + ' / ' + all.length + ' đề');
}

function openExamFilterModal() {
  const all = getAllExamColumnGroups();
  if (!all.length) return toast('Chưa có đề nào để lọc.');
  document.getElementById('qcStatsExamFilterModal')?.remove();
  const ov = document.createElement('div');
  ov.id = 'qcStatsExamFilterModal'; ov.className = 'modal';
  const draft = new Set(selectedExamColKeys ? [...selectedExamColKeys] : all.map(x => x.key));
  ov.innerHTML = '<div class="modal-card" style="width:min(100%,640px)"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><h3 style="margin:0">Chọn đề hiển thị &amp; xuất Excel</h3><button class="btn btn-compact" id="closeExFlt">×</button></div>' +
    '<div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap"><input id="exFltSearch" type="search" placeholder="Tìm tên đề hoặc lớp..." style="flex:1;min-width:200px"/><button class="btn btn-compact" id="exFltToggleAll" type="button">Chọn / Bỏ chọn tất cả</button></div>' +
    '<div id="exFltList" style="max-height:310px;overflow-y:auto;display:grid;gap:7px;margin-bottom:14px"></div>' +
    '<div style="display:flex;justify-content:flex-end"><button class="btn btn-primary" id="exFltApplyBtn" type="button">Áp dụng</button></div></div>';
  document.body.append(ov);

  const sInp = ov.querySelector('#exFltSearch'), listHost = ov.querySelector('#exFltList');
  const renderList = () => {
    const kw = normKey(sInp.value);
    const vis = all.filter(x => !kw || normKey(x.title + ' ' + x.classCode).includes(kw));
    listHost.replaceChildren();
    vis.forEach(x => {
      const lbl = document.createElement('label');
      lbl.style.cssText = 'display:flex;align-items:center;gap:10px;padding:9px 12px;border:1px solid ' + (draft.has(x.key) ? 'var(--primary)' : 'var(--line)') + ';border-radius:8px;background:var(--paper);cursor:pointer';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = draft.has(x.key); cb.style.accentColor = 'var(--primary-solid)';
      cb.onchange = () => { if (cb.checked) draft.add(x.key); else draft.delete(x.key); renderList(); };
      lbl.append(cb, Object.assign(document.createElement('span'), { textContent: x.title + (x.classCode ? ' · Lớp ' + x.classCode : '') }));
      listHost.append(lbl);
    });
  };
  renderList();
  sInp.oninput = renderList;
  ov.querySelector('#exFltToggleAll').onclick = () => { const allOn = all.every(x => draft.has(x.key)); all.forEach(x => allOn ? draft.delete(x.key) : draft.add(x.key)); renderList(); };
  ov.querySelector('#closeExFlt').onclick = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  ov.querySelector('#exFltApplyBtn').onclick = () => { selectedExamColKeys = draft; updateExamFilterBtnLabel(); renderMatrixTable(); ov.remove(); };
}
function openDeleteExamsModal() {
  if (!session) return toast('Hãy đăng nhập giáo viên trước.');
  const groupsMap = new Map();
  allExams.forEach(e => {
    const key = e.project_key ? 'P:' + e.project_key : 'E:' + e.id_de;
    if (!groupsMap.has(key)) groupsMap.set(key, { key, projectKey: String(e.project_key || ''), title: e.ten_de || 'Đề chưa đặt tên', classCode: normClass(e.ma_lop), examIds: [] });
    groupsMap.get(key).examIds.push(String(e.id_de));
  });
  const allGroups = [...groupsMap.values()];
  if (!allGroups.length) return toast('Tài khoản này chưa có đề nào trên máy chủ.');

  document.getElementById('qcStatsDeleteExamsModal')?.remove();
  const ov = document.createElement('div');
  ov.id = 'qcStatsDeleteExamsModal'; ov.className = 'modal'; ov.style.zIndex = '240';
  const picked = new Set();

  ov.innerHTML = '<div class="modal-card" style="width:min(100%,620px)"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><h3 style="margin:0;color:var(--danger)">Xóa đề &amp; Lịch sử bài làm</h3><button class="btn btn-compact" id="closeDelExModal">×</button></div>' +
    '<div id="delExList" style="max-height:310px;overflow-y:auto;display:grid;gap:7px;margin-bottom:14px"></div>' +
    '<div style="display:flex;justify-content:flex-end;gap:8px"><button class="btn" id="cancelDelExBtn" type="button">Hủy</button><button class="btn btn-primary" id="confirmDelExBtn" type="button" disabled style="background:#dc2626!important;border-color:#ef4444!important">Xóa đã chọn</button></div></div>';
  document.body.append(ov);

  const listHost = ov.querySelector('#delExList'), okBtn = ov.querySelector('#confirmDelExBtn');
  const renderList = () => {
    okBtn.disabled = picked.size === 0;
    okBtn.textContent = picked.size ? ('Xóa ' + picked.size + ' đề') : 'Xóa đã chọn';
    listHost.replaceChildren();
    allGroups.forEach(g => {
      const lbl = document.createElement('label');
      lbl.style.cssText = 'display:flex;align-items:center;gap:10px;padding:9px 12px;border:1px solid ' + (picked.has(g.key) ? '#ef4444' : 'var(--line)') + ';border-radius:8px;background:var(--paper);cursor:pointer';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = picked.has(g.key); cb.style.accentColor = '#ef4444';
      cb.onchange = () => { if (cb.checked) picked.add(g.key); else picked.delete(g.key); renderList(); };
      lbl.append(cb, Object.assign(document.createElement('span'), { textContent: g.title + (g.classCode ? ' · Lớp ' + g.classCode : '') }));
      listHost.append(lbl);
    });
  };
  renderList();
  ov.querySelector('#closeDelExModal').onclick = () => ov.remove();
  ov.querySelector('#cancelDelExBtn').onclick = () => ov.remove();
  okBtn.onclick = async () => {
    okBtn.disabled = true; okBtn.textContent = 'Đang xóa...';
    const cleanUuid = String(session.uuid || session.sessionToken || '').replace(/^SB-SESS-/, '');
    for (const g of allGroups.filter(x => picked.has(x.key))) {
      await sbRpc('qc_delete_project', { p_uuid: cleanUuid, p_id_gv: String(session.teacherId || ''), p_id_de: g.examIds[0] || '', p_project_key: g.projectKey || '' }).catch(() => {});
    }
    ov.remove();
    await fetchTeacherDashboard();
    toast('Đã xóa các đề đã chọn!');
  };
}

function showStudentProfileModal(stu, examCols, overallAvg, rank) {
  document.getElementById('qcStuProfileModal')?.remove();
  const ov = document.createElement('div'); ov.id = 'qcStuProfileModal'; ov.className = 'modal';
  const metric = $('scoreMetricMode').value;
  let allScores = [], totalTries = 0;
  const assignedCols = examCols.filter(col => isExamAssignedToClass(col, stu.classCode) || (stu.cells[col.key]?.length));
  const barsHtml = assignedCols.map(col => {
    const atts = stu.cells[col.key] || [];
    totalTries += atts.length;
    if (!atts.length) return '<div style="display:grid;grid-template-columns:minmax(130px,1fr) 2fr 70px;gap:10px;align-items:center;font-size:12px"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + col.title + '</span><div style="height:10px;border-radius:99px;background:var(--paper);border:1px solid var(--line)"></div><span style="color:var(--danger);text-align:right;font-weight:650">Chưa làm</span></div>';
    const latest = atts[0].score, highest = Math.max(...atts.map(a => a.score)), avg = atts.reduce((s, a) => s + a.score, 0) / atts.length;
    const val = metric === 'highest' ? highest : metric === 'average' ? avg : latest;
    allScores.push(val);
    const pct = Math.min(100, Math.max(4, (val / (atts[0].maxScore || 10)) * 100));
    return '<div style="display:grid;grid-template-columns:minmax(130px,1fr) 2fr 70px;gap:10px;align-items:center;font-size:12px"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + col.title + '</span><div style="height:10px;border-radius:99px;background:var(--paper);overflow:hidden;border:1px solid var(--line)"><div style="width:' + pct + '%;height:100%;background:var(--primary-solid);border-radius:99px"></div></div><strong style="color:var(--primary);text-align:right">' + val.toFixed(2) + ' đ</strong></div>';
  }).join('');
  const maxS = allScores.length ? Math.max(...allScores).toFixed(2) : '—';
  const minS = allScores.length ? Math.min(...allScores).toFixed(2) : '—';
  const extrasHtml = extraColHeaders.map(h => '<span class="pill">' + h + ': ' + ((studentExtras[stu.key] && studentExtras[stu.key][h]) || '—') + '</span>').join(' ');
  ov.innerHTML = '<div class="modal-card" style="width:min(100%,660px)"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><h3 style="margin:0">Hồ sơ học tập: ' + stu.name + '</h3><button class="btn btn-compact" id="closeStuProf">×</button></div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px"><span class="pill">Lớp ' + stu.classCode + '</span>' + (rank ? ('<span class="pill" style="color:var(--warn)">Xếp hạng #' + rank + '</span>') : '') + ' ' + extrasHtml + '</div>' +
    '<div class="kpi-row" style="grid-template-columns:repeat(4,minmax(0,1fr));margin:0 0 14px"><div class="kpi-card"><span>Điểm TB chung</span><strong>' + (overallAvg !== null ? overallAvg.toFixed(2) : '—') + '</strong></div><div class="kpi-card is-success"><span>Cao nhất</span><strong>' + maxS + '</strong></div><div class="kpi-card"><span>Thấp nhất</span><strong>' + minS + '</strong></div><div class="kpi-card is-primary"><span>Tổng lượt nộp</span><strong>' + totalTries + '</strong></div></div>' +
    '<div style="display:grid;gap:9px;padding:12px;border:1px solid var(--line);border-radius:10px;background:var(--paper)">' + (barsHtml || '<p style="margin:0;font-size:12px;color:var(--muted)">Chưa có đề nào.</p>') + '</div></div>';
  document.body.append(ov);
  ov.querySelector('#closeStuProf').onclick = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

function formatAndValidateDob(rawVal) {
  const txt = normName(rawVal);
  if (!txt) return { ok: true, val: '' };

  const digits = txt.replace(/\D/g, '');
  let d = 0, m = 0, y = 0;

  if (/^\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4}$/.test(txt)) {
    const parts = txt.split(/[\/\-\.]/);
    d = Number(parts[0]);
    m = Number(parts[1]);
    y = Number(parts[2]);
  } else if (digits.length === 8) {
    d = Number(digits.slice(0, 2));
    m = Number(digits.slice(2, 4));
    y = Number(digits.slice(4, 8));
  } else {
    return { ok: false, msg: 'Vui lòng nhập đủ ngày/tháng/năm sinh (VD: 12/08/2009).' };
  }

  if (m < 1 || m > 12 || d < 1 || d > 31) {
    return { ok: false, msg: 'Ngày hoặc tháng sinh không tồn tại.' };
  }

  const dobDate = new Date(y, m - 1, d);
  if (dobDate.getFullYear() !== y || dobDate.getMonth() !== m - 1 || dobDate.getDate() !== d) {
    return { ok: false, msg: 'Ngày ' + d + '/' + m + '/' + y + ' không có thật trên lịch.' };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (dobDate > today) {
    return { ok: false, msg: 'Ngày sinh không được ở tương lai.' };
  }

  const minDate = new Date(today.getFullYear() - 100, today.getMonth(), today.getDate());
  if (dobDate < minDate) {
    return { ok: false, msg: 'Ngày sinh không được vượt quá 100 tuổi.' };
  }

  return { ok: true, val: String(d).padStart(2, '0') + '/' + String(m).padStart(2, '0') + '/' + y };
}

function showExtraFieldDetailModal(stu, fieldName, curVal) {
  document.getElementById('qcExtraFieldModal')?.remove();
  const ov = document.createElement('div'); ov.id = 'qcExtraFieldModal'; ov.className = 'modal';
  const isDob = /sinh|birth|dob/i.test(fieldName);
  let extraInsight = '';
  if (isDob && curVal) {
    const m = String(curVal).match(/(\d{4})/);
    if (m) extraInsight = '<p style="font-size:12px;color:var(--primary);margin:6px 0">Năm sinh: <strong>' + m[1] + '</strong> (Ước tính ' + (new Date().getFullYear() - Number(m[1])) + ' tuổi)</p>';
  }
  ov.innerHTML = '<div class="modal-card" style="max-width:410px">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><h3 style="margin:0">Chi tiết: ' + fieldName + '</h3><button class="btn btn-compact" id="closeExField">×</button></div>' +
    '<p style="font-size:12.5px;color:var(--muted);margin:0 0 8px">Học sinh: <strong>' + stu.name + '</strong> · Lớp ' + stu.classCode + '</p>' + extraInsight +
    '<label class="field" style="margin-top:10px">Giá trị "' + fieldName + '"<input id="exFieldEditInp" type="text" ' + (isDob ? 'placeholder="VD: 11/09/2009" maxlength="10"' : '') + ' value="' + String(curVal || '').replace(/"/g, '&quot;') + '"/></label>' +
    '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn btn-primary" id="saveExFieldBtn" type="button">Lưu thay đổi</button></div></div>';
  document.body.append(ov);

  const inp = ov.querySelector('#exFieldEditInp');
  if (isDob && inp) {
    inp.addEventListener('input', () => {
      const nums = inp.value.replace(/\D/g, '').slice(0, 8);
      if (nums.length <= 2) inp.value = nums;
      else if (nums.length <= 4) inp.value = nums.slice(0, 2) + '/' + nums.slice(2);
      else inp.value = nums.slice(0, 2) + '/' + nums.slice(2, 4) + '/' + nums.slice(4);
    });
  }

  ov.querySelector('#closeExField').onclick = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  ov.querySelector('#saveExFieldBtn').onclick = () => {
    let finalVal = normName(inp.value);
    if (isDob) {
      const check = formatAndValidateDob(finalVal);
      if (!check.ok) { inp.focus(); return toast(check.msg); }
      finalVal = check.val;
    }
    if (!studentExtras[stu.key]) studentExtras[stu.key] = {};
    studentExtras[stu.key][fieldName] = finalVal;
    saveNotes(); renderMatrixTable(); ov.remove();
    toast('Đã cập nhật ' + fieldName + ' cho ' + stu.name + '.');
  };
}


function syncFullscreenControls() {
  const panel = $('matrixPanel');
  if (!panel) return;
  const isFull = panel.classList.contains('is-fullscreen');
  const fsGrade = $('fullscreenGradeFilter'), fsCls = $('fullscreenClassFilter'), fsSearch = $('fullscreenStudentSearch'), fsExp = $('fullscreenExportBtn');
  if (fsGrade && $('gradeFilter')) { fsGrade.innerHTML = $('gradeFilter').innerHTML; fsGrade.value = $('gradeFilter').value; fsGrade.hidden = !isFull; }
  if (fsCls && $('classFilter')) { fsCls.innerHTML = $('classFilter').innerHTML; fsCls.value = $('classFilter').value; fsCls.hidden = !isFull; }
  if (fsSearch && $('studentSearch')) { fsSearch.value = $('studentSearch').value; fsSearch.hidden = !isFull; }
  if (fsExp) fsExp.hidden = !isFull;
}

$('toggleMatrixExpandBtn')?.addEventListener('click', () => {
  const p = $('matrixPanel'), b = $('toggleMatrixExpandBtn');
  if (!p || !b) return;
  const full = p.classList.toggle('is-fullscreen');
  b.textContent = full ? 'Thu nhỏ bảng' : 'Mở rộng bảng';
  syncFullscreenControls();
});
$('fullscreenGradeFilter')?.addEventListener('change', e => { if ($('gradeFilter')) $('gradeFilter').value = e.target.value; rebuildClassFilter(); syncFullscreenControls(); renderMatrixTable(); });
$('fullscreenClassFilter')?.addEventListener('change', e => { if ($('classFilter')) $('classFilter').value = e.target.value; renderMatrixTable(); });
$('fullscreenStudentSearch')?.addEventListener('input', e => { if ($('studentSearch')) $('studentSearch').value = e.target.value; renderMatrixTable(); });
$('fullscreenExportBtn')?.addEventListener('click', openExportClassPickerModal);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('matrixPanel')?.classList.contains('is-fullscreen')) {
    $('matrixPanel').classList.remove('is-fullscreen');
    if ($('toggleMatrixExpandBtn')) $('toggleMatrixExpandBtn').textContent = 'Mở rộng bảng';
    syncFullscreenControls();
  }
});
document.addEventListener('mousedown', e => {
  const wrap = e.target.closest('.excel-wrap');
  if (!wrap || e.button !== 0 || e.target.closest('thead,th,input,button,select,label,.col-resizer,.cell-score,.cell-clickable')) return;
  wrap.classList.add('is-dragging');
  const startX = e.pageX, startY = e.pageY, sl = wrap.scrollLeft, st = wrap.scrollTop;
  const onMove = ev => { if (!(ev.buttons & 1)) { onUp(); return; } wrap.scrollLeft = sl - (ev.pageX - startX); wrap.scrollTop = st - (ev.pageY - startY); };
  const onUp = () => { wrap.classList.remove('is-dragging'); window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
});

function openColContextMenu(x, y, colDef) {
  document.getElementById('qcColCtxMenu')?.remove();
  const menu = document.createElement('div'); menu.id = 'qcColCtxMenu';
  menu.style.cssText = 'position:fixed;left:' + Math.min(x, window.innerWidth - 195) + 'px;top:' + Math.min(y, window.innerHeight - 130) + 'px;z-index:260;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:6px;box-shadow:var(--shadow);display:grid;gap:3px;min-width:175px';
  const mkItem = (txt, fn, danger = false) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn';
    b.style.cssText = 'min-height:31px;justify-content:flex-start;border:0;background:transparent;font-size:12px;' + (danger ? 'color:var(--danger)' : '');
    b.textContent = txt; b.onclick = () => { menu.remove(); fn(); };
    menu.append(b);
  };
  mkItem('Di chuyển sang trái', () => moveColumnByDelta(colDef.id, -1));
  mkItem('Di chuyển sang phải', () => moveColumnByDelta(colDef.id, 1));
  if (colDef.id !== 'name') mkItem('Ẩn cột này', () => { hiddenCols.add(colDef.id); renderMatrixTable(); pushStatsHistory(); });
  if (colDef.isExtra) {
    mkItem('Xóa cột "' + colDef.extraName + '"', () => {
      extraColHeaders = extraColHeaders.filter(h => h !== colDef.extraName);
      Object.values(studentExtras).forEach(obj => { if (obj) delete obj[colDef.extraName]; });
      saveNotes(); renderMatrixTable(); pushStatsHistory();
    }, true);
  }
  document.body.append(menu);
  setTimeout(() => document.addEventListener('click', () => menu.remove(), { once: true }), 0);
}

async function fetchBannedStudents(silent = true) {
  if (!session?.teacherId) return;
  try {
    const res = await fetch(SB2_BAN_URL + '/rest/v1/rpc/qc_list_teacher_stored_exams', {
      method: 'POST',
      headers: { 'apikey': SB2_BAN_KEY, 'Authorization': 'Bearer ' + SB2_BAN_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_teacher_id: String(session.teacherId) })
    });
    if (!res.ok) return;
    const data = await res.json();
    const items = Array.isArray(data?.items) ? data.items : [];
    activeBannedList = items.filter(it => it.payload && it.payload.banned === true).map(it => ({ short_id: it.short_id, exam_id: it.exam_id, ...it.payload }));
    if ($('bannedCountPill')) $('bannedCountPill').textContent = String(activeBannedList.length);
    if ($('quickBannedCount')) $('quickBannedCount').textContent = String(activeBannedList.length);
    if ($('quickBannedAlertBtn')) $('quickBannedAlertBtn').hidden = activeBannedList.length === 0;
    if (silent && typeof renderMatrixTable === 'function' && allExams.length) renderMatrixTable();
    return activeBannedList;
  } catch (e) { return; }
}

async function openBannedStudentsModal() {
  await fetchBannedStudents(false);
  document.getElementById('qcBannedModal')?.remove();
  const ov = document.createElement('div'); ov.id = 'qcBannedModal'; ov.className = 'modal'; ov.style.zIndex = '275';
  const listHtml = activeBannedList.length
    ? activeBannedList.map((b, idx) => '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:var(--paper)"><div><strong>' + (b.stu || 'Học sinh') + ' · Lớp ' + (b.c || '—') + '</strong><br><small style="color:var(--muted)">Đề: ' + (b.n || 'Đề thi') + '</small></div><button type="button" class="btn btn-primary btn-compact" data-unban-idx="' + idx + '">Mở khóa</button></div>').join('')
    : '<p style="font-size:13px;color:var(--muted);text-align:center;padding:14px 0">Không có học sinh nào bị cấm thi.</p>';
  ov.innerHTML = '<div class="modal-card" style="max-width:500px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0;color:var(--danger)">Danh sách học sinh cấm thi</h3><button class="btn btn-compact" id="closeBanModal">×</button></div><div style="display:grid;gap:8px;max-height:300px;overflow-y:auto">' + listHtml + '</div></div>';
  document.body.append(ov);
  ov.querySelector('#closeBanModal').onclick = () => ov.remove();
  ov.querySelectorAll('[data-unban-idx]').forEach(btn => {
    btn.onclick = async () => {
      const item = activeBannedList[Number(btn.dataset.unbanIdx)];
      if (!item) return;
      btn.disabled = true; btn.textContent = 'Đang mở...';
      await fetch(SB2_BAN_URL + '/rest/v1/rpc/qc_upsert_stored_exam', {
        method: 'POST',
        headers: { 'apikey': SB2_BAN_KEY, 'Authorization': 'Bearer ' + SB2_BAN_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_short_id: item.short_id, p_exam_id: item.exam_id || item.id, p_teacher_id: String(session.teacherId), p_project_key: item.pk || '', p_payload: { ...item, banned: false, unlockedAt: Date.now() } })
      }).catch(() => {});
      await fetchBannedStudents(true); ov.remove();
      toast('Đã mở khóa cho ' + item.stu + '!');
    };
  });
}

function openQuickStatsModal() {
  document.getElementById('qcQuickStatsModal')?.remove();
  const overlay = document.createElement('div');
  overlay.id = 'qcQuickStatsModal'; overlay.className = 'modal'; overlay.style.zIndex = '260';
  overlay.innerHTML = '<div class="modal-card quick-stats-card"><div class="quick-stats-head"><div><h3>Thống kê nhanh</h3><p>Phân tích trực tiếp từ dữ liệu hiện tại</p></div><button type="button" class="btn btn-compact" id="closeQuickStatsBtn">×</button></div><div class="quick-stats-body" id="quickStatsBody"></div></div>';
  document.body.append(overlay);
  const body = overlay.querySelector('#quickStatsBody');
  const rows = allHistory.map(r => ({ row: r, score: Number(r?.diem_toi_da) > 0 ? (Number(r?.diem) / Number(r?.diem_toi_da)) * 10 : Number(r?.diem) })).filter(x => Number.isFinite(x.score));
  if (!rows.length) {
    body.innerHTML = '<p class="quick-stats-empty">Chưa có lượt nộp hợp lệ để thống kê phổ điểm.</p>';
  } else {
    const avg = (rows.reduce((s, x) => s + x.score, 0) / rows.length).toFixed(2);
    const bands = [
      { label: 'Giỏi (8.0 – 10)', cnt: rows.filter(x => x.score >= 8).length },
      { label: 'Khá (6.5 – < 8.0)', cnt: rows.filter(x => x.score >= 6.5 && x.score < 8).length },
      { label: 'Trung bình (5.0 – < 6.5)', cnt: rows.filter(x => x.score >= 5 && x.score < 6.5).length },
      { label: 'Yếu (Dưới 5.0)', cnt: rows.filter(x => x.score < 5).length }
    ];
    body.innerHTML = '<div class="quick-stats-summary"><strong>' + rows.length + '</strong><span>lượt nộp</span><strong>' + avg + ' / 10</strong><span>điểm trung bình</span></div><h4>Phân bố phổ điểm</h4><div class="quick-bars">' +
      bands.map(b => '<div class="quick-bar-row"><span>' + b.label + '</span><div class="quick-bar-track"><i style="width:' + (b.cnt / rows.length * 100).toFixed(1) + '%"></i></div><strong>' + b.cnt + ' (' + (b.cnt / rows.length * 100).toFixed(1) + '%)</strong></div>').join('') + '</div>';
  }
  overlay.querySelector('#closeQuickStatsBtn').onclick = () => overlay.remove();
  overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };
}
const GDRIVE_SCOPE = atob('aHR0cHM6Ly93d3cuZ29vZ2xlYXBpcy5jb20vYXV0aC9kcml2ZS5maWxl');
const GDRIVE_API_FILES = atob('aHR0cHM6Ly93d3cuZ29vZ2xlYXBpcy5jb20vZHJpdmUvdjMvZmlsZXM=');
const GDRIVE_UPLOAD_FILES = atob('aHR0cHM6Ly93d3cuZ29vZ2xlYXBpcy5jb20vdXBsb2FkL2RyaXZlL3YzL2ZpbGVz');
const GDRIVE_CLIENT_ID = atob('MTAyMjc0MzY5MzE1MC1pcWJ1Ymk2MXZmZ3R0cTQwZGNuYTgyMGRjM2p0Z21sdC5hcHBzLmdvb2dsZXVzZXJjb250ZW50LmNvbQ==');

let gdriveToken = sessionStorage.getItem('qc_gdrive_token') || '';
let cloudSaveTimer = 0, cloudBusy = false;

function setCloudStatus(text) { if ($('cloudSyncPill')) $('cloudSyncPill').textContent = text; }

function ensureDriveToken(interactive = true) {
  if (gdriveToken) return Promise.resolve(gdriveToken);
  if (!window.google?.accounts?.oauth2) return Promise.reject(new Error('Thư viện Google chưa sẵn sàng.'));
  return new Promise((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: GDRIVE_CLIENT_ID, scope: GDRIVE_SCOPE,
      callback: resp => {
        if (resp.error) return reject(new Error(resp.error));
        gdriveToken = resp.access_token;
        sessionStorage.setItem('qc_gdrive_token', gdriveToken);
        resolve(gdriveToken);
      }
    });
    client.requestAccessToken({ prompt: interactive ? 'select_account' : '' });
  });
}

async function findDriveBackupFile(token) {
  const q = encodeURIComponent("name='QuizCraft_SoDiem_" + (session?.teacherId || 'GV') + ".json' and trashed=false");
  const res = await fetch(GDRIVE_API_FILES + '?q=' + q + '&fields=files(id,name)', { headers: { Authorization: 'Bearer ' + token } });
  const json = await res.json();
  return json.files?.[0] || null;
}

async function pushGradebookToCloud(silent = false) {
  if (cloudBusy || (!gdriveToken && silent)) return;
  cloudBusy = true; setCloudStatus('Đang lưu Drive...');
  try {
    const token = await ensureDriveToken(!silent);
    const existing = await findDriveBackupFile(token);
    const payload = JSON.stringify({ kind: 'qc_stats_gradebook_v1', teacherId: session?.teacherId || '', classRosters, studentNotes, extraColHeaders, studentExtras, customColOrder, hiddenCols: [...hiddenCols], updatedAt: Date.now() });
    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify({ name: 'QuizCraft_SoDiem_' + (session?.teacherId || 'GV') + '.json', mimeType: 'application/json' })], { type: 'application/json' }));
    form.append('file', new Blob([payload], { type: 'application/json' }));
    const url = existing ? (GDRIVE_UPLOAD_FILES + '/' + existing.id + '?uploadType=multipart') : (GDRIVE_UPLOAD_FILES + '?uploadType=multipart');
    const res = await fetch(url, { method: existing ? 'PATCH' : 'POST', headers: { Authorization: 'Bearer ' + token }, body: form });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    setCloudStatus('Đã lưu Drive');
    if (!silent) toast('Đã lưu sổ điểm lên Google Drive!');
  } catch (err) {
    setCloudStatus('Lỗi lưu Drive');
    if (!silent) toast('Lưu Drive thất bại: ' + (err?.message || 'Lỗi kết nối'));
  } finally { cloudBusy = false; }
}

function scheduleCloudAutoSave() {
  if (!gdriveToken) return;
  clearTimeout(cloudSaveTimer);
  cloudSaveTimer = setTimeout(() => pushGradebookToCloud(true), 1500);
}

async function pullGradebookFromCloud(silent = false) {
  if (!gdriveToken && silent) return;
  setCloudStatus('Đang tải Drive...');
  try {
    const token = await ensureDriveToken(!silent);
    const file = await findDriveBackupFile(token);
    if (!file) { setCloudStatus('Đã nối Drive'); return; }
    const res = await fetch(GDRIVE_API_FILES + '/' + file.id + '?alt=media', { headers: { Authorization: 'Bearer ' + token } });
    const data = await res.json();
    if (data && data.kind === 'qc_stats_gradebook_v1') {
      if (data.classRosters) Object.entries(data.classRosters).forEach(([cls, list]) => {
        if (!classRosters[cls]) classRosters[cls] = [];
        (list || []).forEach(n => { if (!classRosters[cls].some(x => normKey(x) === normKey(n))) classRosters[cls].push(n); });
      });
      if (Array.isArray(data.extraColHeaders)) data.extraColHeaders.forEach(h => { if (!extraColHeaders.includes(h)) extraColHeaders.push(h); });
      if (data.studentExtras) studentExtras = { ...data.studentExtras, ...studentExtras };
      if (data.studentNotes) studentNotes = { ...data.studentNotes, ...studentNotes };
      saveRosters(); saveNotes(); rebuildClassFilter(); renderMatrixTable();
      setCloudStatus('Đã đồng bộ Drive');
      if (!silent) toast('Đã tải sổ điểm từ Google Drive!');
    }
  } catch (err) {
    setCloudStatus('Lỗi tải Drive');
    if (!silent) toast('Không thể tải từ Drive: ' + (err?.message || 'Lỗi kết nối'));
  }
}

async function fetchTeacherDashboard() {
  if (!session) return;
  $('tableStatusPill').textContent = 'Đang đồng bộ dữ liệu...';
  try {
    const cleanUuid = String(session.uuid || session.sessionToken || '').replace(/^SB-SESS-/, '');
    const data = await sbRpc('qc_teacher_data', { p_uuid: cleanUuid, p_id_gv: String(session.teacherId || '') });
    if (!data || !data.ok) throw new Error(data?.error || 'Không tải được dữ liệu.');
    allExams = Array.isArray(data.exams) ? data.exams : [];
    allHistory = Array.isArray(data.history) ? data.history : [];
    rebuildClassFilter(); updateExamFilterBtnLabel(); renderMatrixTable();
    if (!statsHistoryStack.length) pushStatsHistory();
  } catch (err) {
    toast(err?.message || 'Lỗi tải dữ liệu từ máy chủ.');
    $('tableStatusPill').textContent = 'Lỗi tải dữ liệu';
  }
}

async function init() {
  session = await readSavedSession();
  if (session && session.sessionToken) {
    document.body.classList.remove('is-guest');
    $('loginPanel').hidden = true; $('dashboardArea').hidden = false; $('logoutBtn').hidden = false;
    $('teacherBadge').textContent = (session.name || session.email) + ' · ' + (session.teacherId || '');
    loadRosters(); loadNotes(); await fetchTeacherDashboard();
  } else {
    document.body.classList.add('is-guest');
    $('teacherBadge').textContent = 'Chưa đăng nhập'; $('loginPanel').hidden = false; $('dashboardArea').hidden = true;
  }
}

$('statsLoginForm')?.addEventListener('submit', async e => {
  e.preventDefault();
  try {
    const res = await sbRpc('qc_login_account', { p_email: $('loginEmail').value.trim().toLowerCase(), p_pass: $('loginPass').value });
    if (!res || !res.ok) throw new Error(res?.error || 'Sai email hoặc mật khẩu.');
    const u = res.user;
    session = { uuid: u.uuid, email: u.gmail, name: u.ten_hien_thi || u.gmail, role: u.vai_tro || 'GIAOVIEN', teacherId: u.id_gv || '', sessionToken: 'SB-SESS-' + u.uuid };
    localStorage.setItem(SKEY, JSON.stringify(session)); init();
  } catch (err) { toast(err.message || 'Đăng nhập thất bại.'); }
});

$('logoutBtn')?.addEventListener('click', () => { localStorage.removeItem(SKEY); session = null; location.reload(); });
$('themeToggleBtn')?.addEventListener('click', () => { document.body.dataset.theme = document.body.dataset.theme === 'mint' ? 'dark' : 'mint'; });
$('toggleAdvFilterBtn')?.addEventListener('click', () => { const box = $('advFilterDrawer'); if (box) { box.hidden = !box.hidden; $('toggleAdvFilterBtn').textContent = box.hidden ? 'Bộ lọc & Hiển thị ▾' : 'Bộ lọc & Hiển thị ▴'; } });
$('excelRosterInput')?.addEventListener('change', e => { handleExcelUpload(e.target.files?.[0]); e.target.value = ''; });
$('openManageMenuBtn')?.addEventListener('click', e => { e.stopPropagation(); const m = $('manageDropdownMenu'); if (m) m.hidden = !m.hidden; });
document.addEventListener('click', e => { const m = $('manageDropdownMenu'); if (m && !m.hidden && !e.target.closest('#manageDropdownWrap')) m.hidden = true; });
$('manageDropdownMenu')?.addEventListener('click', () => { const m = $('manageDropdownMenu'); if (m) m.hidden = true; });

$('bannedStudentsBtn')?.addEventListener('click', openBannedStudentsModal);
$('quickBannedAlertBtn')?.addEventListener('click', openBannedStudentsModal);
$('manageRosterBtn')?.addEventListener('click', openRosterManagerModal);
$('exportExcelBtn')?.addEventListener('click', openExportClassPickerModal);
$('reloadDataBtn')?.addEventListener('click', fetchTeacherDashboard);
$('gradeFilter')?.addEventListener('change', () => { rebuildClassFilter(); renderMatrixTable(); });
['classFilter', 'surnameFilter', 'genderFilter', 'scoreMetricMode', 'statusFilter', 'sortOrderFilter'].forEach(id => $(id)?.addEventListener('change', renderMatrixTable));
$('studentSearch')?.addEventListener('input', renderMatrixTable);
$('deleteExamsBtn')?.addEventListener('click', openDeleteExamsModal);
$('openExamFilterBtn')?.addEventListener('click', openExamFilterModal);
$('rePickExcelColBtn')?.addEventListener('click', () => openExcelColumnPickerModal(lastExcelMatrix));
$('addStudentBtn')?.addEventListener('click', () => openStudentEditModal(null));
$('quickStatsBtn')?.addEventListener('click', openQuickStatsModal);
$('cloudPullBtn')?.addEventListener('click', () => pullGradebookFromCloud(false));
$('cloudPushBtn')?.addEventListener('click', () => pushGradebookToCloud(false));
$('statsUndoBtn')?.addEventListener('click', undoStatsAction);
$('statsRedoBtn')?.addEventListener('click', redoStatsAction);
$('showHiddenColsBtn')?.addEventListener('click', () => { hiddenCols.clear(); renderMatrixTable(); pushStatsHistory(); });
$('addCustomColBtn')?.addEventListener('click', () => {
  document.getElementById('qcAddColModal')?.remove();
  const ov = document.createElement('div');
  ov.id = 'qcAddColModal';
  ov.className = 'modal';
  ov.style.zIndex = '270';
  ov.innerHTML =
    '<div class="modal-card" style="max-width:420px">' +
    '  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
    '    <h3 style="margin:0">Thêm cột dữ liệu mới</h3>' +
    '    <button class="btn btn-compact" id="closeAddColBtn" type="button">×</button>' +
    '  </div>' +
    '  <p style="font-size:12.5px;color:var(--muted);margin:0 0 12px">Nhập tên cột bạn muốn thêm vào bảng sổ điểm (hoặc chọn nhanh gợi ý bên dưới):</p>' +
    '  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">' +
    '    <button class="btn btn-compact" type="button" data-col-preset="SBD">SBD</button>' +
    '    <button class="btn btn-compact" type="button" data-col-preset="Ngày sinh">Ngày sinh</button>' +
    '    <button class="btn btn-compact" type="button" data-col-preset="Số điện thoại">Số điện thoại</button>' +
    '    <button class="btn btn-compact" type="button" data-col-preset="Điểm cộng">Điểm cộng</button>' +
    '  </div>' +
    '  <label class="field">Tên cột mới' +
    '    <input id="newCustomColInput" type="text" maxlength="50" placeholder="Ví dụ: SBD, Điểm cộng, Hạnh kiểm..."/>' +
    '  </label>' +
    '  <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px">' +
    '    <button class="btn" id="cancelAddColBtn" type="button">Hủy</button>' +
    '    <button class="btn btn-primary" id="confirmAddColBtn" type="button">Thêm cột</button>' +
    '  </div>' +
    '</div>';
  document.body.append(ov);

  const inp = ov.querySelector('#newCustomColInput');
  const close = () => ov.remove();
  const submit = () => {
    const name = normName(inp.value);
    if (!name) { inp.focus(); return toast('Vui lòng nhập tên cột.'); }
    if (extraColHeaders.includes(name)) { inp.focus(); return toast('Cột này đã tồn tại trên bảng.'); }
    extraColHeaders.push(name);
    saveNotes();
    renderMatrixTable();
    pushStatsHistory();
    close();
    toast('Đã thêm cột "' + name + '". Bấm vào từng ô để nhập dữ liệu!');
  };

  ov.querySelectorAll('[data-col-preset]').forEach(btn => {
    btn.onclick = () => { inp.value = btn.dataset.colPreset; inp.focus(); };
  });
  ov.querySelector('#closeAddColBtn').onclick = close;
  ov.querySelector('#cancelAddColBtn').onclick = close;
  ov.querySelector('#confirmAddColBtn').onclick = submit;
  ov.onclick = e => { if (e.target === ov) close(); };
  inp.onkeydown = e => {
    if (e.key === 'Enter') { e.preventDefault(); submit(); }
    else if (e.key === 'Escape') close();
  };
  setTimeout(() => inp.focus(), 30);
});

init().then(() => {
  if (session) {
    pullGradebookFromCloud(true);
    fetchBannedStudents(true);
    setInterval(() => fetchBannedStudents(true), 15000);
  }
});
