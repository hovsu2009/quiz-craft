/**
 * Quiz Craft Stats Module 5 (Part 1): Student Actions & Attempt Detail Modal
 * File: stats/05-modals-actions.js
 */
async function deleteStudentEverywhere(stu, onlyExamIds = null) {
  const cls = stu.classCode === 'CHƯA RÕ LỚP' ? '' : stu.classCode;
  const targetIds = Array.isArray(onlyExamIds) && onlyExamIds.length
    ? onlyExamIds.map(String)
    : allExams.map(e => String(e.id_de));

  if (session && targetIds.length) {
    const cleanUuid = String(session.uuid || session.sessionToken || '').replace(/^SB-SESS-/, '');
    const res = await sbRpc('qc_delete_student_history', {
      p_uuid: cleanUuid,
      p_id_gv: String(session.teacherId || ''),
      p_ten_hs: stu.name,
      p_ma_lop: cls,
      p_exam_ids: targetIds
    });
    if (!res || !res.ok) throw new Error(res?.error || 'Không xóa được lịch sử trên Supabase.');
    const idSet = new Set(targetIds);
    allHistory = allHistory.filter(h => !(
      idSet.has(String(h.id_de)) &&
      normKey(h.ten_hoc_sinh) === normKey(stu.name) &&
      (!cls || normClass(h.ma_lop) === cls)
    ));
  }

  if (!onlyExamIds) {
    if (classRosters[cls]) {
      classRosters[cls] = classRosters[cls].filter(n => normKey(n) !== normKey(stu.name));
      if (!classRosters[cls].length) delete classRosters[cls];
    }
    delete studentNotes[stu.key];
    delete studentExtras[stu.key];
    selectedStudentKeys.delete(stu.key);
  }
}

$('bulkCompareStudentsBtn')?.addEventListener('click', () => {
  const { examCols, students } = buildMatrixData();
  const pickedList = students.filter(s => selectedStudentKeys.has(s.key));
  if (pickedList.length < 2) return toast('Hãy chọn ít nhất 2 học sinh để so sánh.');

  const metric = $('scoreMetricMode').value;
  const statsList = pickedList.map(stu => {
    let sum = 0, cnt = 0, done = 0, assigned = 0;
    const examScores = {};
    examCols.forEach(col => {
      const atts = stu.cells[col.key] || [];
      if (isExamAssignedToClass(col, stu.classCode) || atts.length > 0) assigned++;
      if (atts.length) {
        done++;
        atts.forEach(a => { sum += a.score; cnt++; });
        const latest = atts[0].score, highest = Math.max(...atts.map(a => a.score)), avg = atts.reduce((s, a) => s + a.score, 0) / atts.length;
        examScores[col.key] = { val: metric === 'highest' ? highest : metric === 'average' ? avg : latest, tries: atts.length };
      } else examScores[col.key] = null;
    });
    const vals = Object.values(examScores).filter(Boolean).map(x => x.val);
    return {
      stu, done, assigned, totalTries: cnt,
      avgAll: cnt ? (sum / cnt) : null,
      maxScore: vals.length ? Math.max(...vals) : null,
      minScore: vals.length ? Math.min(...vals) : null,
      examScores
    };
  });

  const bestAvg = Math.max(...statsList.map(x => x.avgAll ?? -1));
  const bestMax = Math.max(...statsList.map(x => x.maxScore ?? -1));
  document.getElementById('qcCompareStudentsModal')?.remove();
  const ov = document.createElement('div');
  ov.id = 'qcCompareStudentsModal'; ov.className = 'modal'; ov.style.zIndex = '275';

  const headerCols = statsList.map(x => '<th style="min-width:140px;padding:10px;background:var(--surface-elev);border-bottom:1px solid var(--line);text-align:center"><strong style="display:block;font-size:13px;color:var(--primary)">' + x.stu.name + '</strong><small style="color:var(--muted)">Lớp ' + x.stu.classCode + '</small></th>').join('');
  const buildRow = (label, getter, highlightBest) => {
    const cells = statsList.map(x => {
      const res = getter(x);
      const isTop = highlightBest && res.raw !== null && res.raw >= 0 && Math.abs(res.raw - res.best) < 0.001;
      return '<td style="padding:9px 10px;border-bottom:1px solid var(--line);text-align:center;' + (isTop ? 'background:var(--success-soft);color:var(--success);font-weight:750' : '') + '">' + res.text + '</td>';
    }).join('');
    return '<tr><td style="padding:9px 12px;border-bottom:1px solid var(--line);font-weight:650;background:var(--surface);position:sticky;left:0">' + label + '</td>' + cells + '</tr>';
  };

  const summaryRows = [
    buildRow('Điểm TB chung', x => ({ text: x.avgAll !== null ? x.avgAll.toFixed(2) + ' đ' : '—', raw: x.avgAll, best: bestAvg }), true),
    buildRow('Điểm cao nhất', x => ({ text: x.maxScore !== null ? x.maxScore.toFixed(2) + ' đ' : '—', raw: x.maxScore, best: bestMax }), true),
    buildRow('Điểm thấp nhất', x => ({ text: x.minScore !== null ? x.minScore.toFixed(2) + ' đ' : '—', raw: x.minScore, best: -1 }), false),
    buildRow('Tiến độ làm bài', x => ({ text: x.done + ' / ' + x.assigned + ' đề (' + x.totalTries + ' lượt)', raw: x.done, best: -1 }), false)
  ].join('');

  const examRows = examCols.map(col => {
    const colBest = Math.max(...statsList.map(x => x.examScores[col.key]?.val ?? -1));
    return buildRow(col.title, x => {
      const sc = x.examScores[col.key];
      if (!sc) return { text: '<span style="color:var(--muted)">Chưa làm</span>', raw: null, best: colBest };
      return { text: sc.val.toFixed(2) + ' đ <small style="color:var(--muted)">(' + sc.tries + ' lượt)</small>', raw: sc.val, best: colBest };
    }, true);
  }).join('');

  ov.innerHTML = '<div class="modal-card" style="width:min(100%,920px);max-height:88vh;display:flex;flex-direction:column">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><h3 style="margin:0">So sánh ' + pickedList.length + ' học sinh đã chọn</h3><button class="btn btn-compact" id="closeCmpStuModal">×</button></div>' +
    '<div style="flex:1;overflow:auto;border:1px solid var(--line);border-radius:10px"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr><th style="min-width:170px;padding:10px 12px;background:var(--surface-elev);border-bottom:1px solid var(--line);text-align:left;position:sticky;left:0;z-index:2">Tiêu chí / Đề thi</th>' + headerCols + '</tr></thead><tbody>' + summaryRows + examRows + '</tbody></table></div></div>';
  document.body.append(ov);
  ov.querySelector('#closeCmpStuModal').onclick = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
});
$('bulkDeleteStudentsBtn')?.addEventListener('click', () => {
  const { students } = buildMatrixData();
  const targets = students.filter(s => selectedStudentKeys.has(s.key));
  if (!targets.length) return;

  document.getElementById('qcBulkDelStuModal')?.remove();
  const ov = document.createElement('div');
  ov.id = 'qcBulkDelStuModal'; ov.className = 'modal'; ov.style.zIndex = '270';
  ov.innerHTML = '<div class="modal-card" style="max-width:440px">' +
    '<h3 style="margin-top:0;color:var(--danger)">Xóa ' + targets.length + ' học sinh đã chọn?</h3>' +
    '<p style="font-size:12.5px;color:var(--muted)">Toàn bộ học sinh bên dưới sẽ bị xóa khỏi danh sách Excel và xóa sạch lịch sử điểm trên máy chủ Supabase:</p>' +
    '<div style="max-height:180px;overflow-y:auto;padding:10px 12px;border-radius:8px;background:var(--danger-soft);color:var(--danger);font-size:12.5px;margin-bottom:14px">' + targets.map(s => '• ' + s.name + ' (' + s.classCode + ')').join('<br>') + '</div>' +
    '<div style="display:flex;justify-content:flex-end;gap:8px"><button class="btn" id="cancelBulkStuBtn" type="button">Hủy</button><button class="btn btn-primary" id="confirmBulkStuBtn" type="button" style="background:#dc2626!important;border-color:#ef4444!important">Xác nhận xóa (' + targets.length + ')</button></div></div>';
  document.body.append(ov);
  ov.querySelector('#cancelBulkStuBtn').onclick = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  ov.querySelector('#confirmBulkStuBtn').onclick = async () => {
    const btn = ov.querySelector('#confirmBulkStuBtn');
    btn.disabled = true; btn.textContent = 'Đang xóa...';
    let removed = 0; const errors = [];
    for (let i = 0; i < targets.length; i += 8) {
      const batch = targets.slice(i, i + 8);
      const results = await Promise.all(batch.map(async stu => {
        try { await deleteStudentEverywhere(stu); return { ok: true }; }
        catch (err) { return { ok: false, error: err?.message || 'Lỗi máy chủ' }; }
      }));
      results.forEach(r => { if (r.ok) removed++; else errors.push(r.error); });
      btn.textContent = 'Đang xóa… ' + Math.min(i + batch.length, targets.length) + '/' + targets.length;
    }
    saveRosters(); saveNotes(); rebuildClassFilter(); renderMatrixTable(); pushStatsHistory();
    ov.remove();
    toast(removed > 0 ? ('Đã xóa sạch ' + removed + '/' + targets.length + ' học sinh!') : ('Không xóa được: ' + (errors[0] || '')));
  };
});

function showAttemptDetailModal(stu, col, atts, banItem = null) {
  document.getElementById('qcCellDetailModal')?.remove();
  const ov = document.createElement('div');
  ov.id = 'qcCellDetailModal'; ov.className = 'modal';
  const rowsHtml = atts.slice().reverse().map((a, i) => {
    const d = a.submittedAt ? new Date(a.submittedAt).toLocaleString('vi-VN') : '—';
    return '<tr><td style="padding:8px;border-bottom:1px solid var(--line)">Lần ' + (i + 1) + '</td><td style="padding:8px;border-bottom:1px solid var(--line);font-weight:750;color:var(--primary)">' + a.score.toFixed(2) + ' / ' + a.maxScore + '</td><td style="padding:8px;border-bottom:1px solid var(--line)">' + Math.floor(a.duration / 60) + 'p ' + (a.duration % 60) + 's</td><td style="padding:8px;border-bottom:1px solid var(--line)">' + d + '</td></tr>';
  }).join('') + (banItem ? '<tr style="background:var(--danger-soft)"><td style="padding:8px;border-bottom:1px solid var(--line);color:var(--danger);font-weight:750">Lần ' + (atts.length + 1) + '</td><td colspan="3" style="padding:8px;border-bottom:1px solid var(--line);color:var(--danger);font-weight:750">Cấm thi do vi phạm rời tab (Đang chờ mở khóa)</td></tr>' : '');
  const unlockBtnHtml = banItem ? '<button class="btn btn-primary" id="unlockBanInCellBtn" type="button">Mở khóa cho thi tiếp</button>' : '';

  ov.innerHTML = '<div class="modal-card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0">' + stu.name + ' · Lớp ' + stu.classCode + '</h3><button class="btn btn-compact" id="closeCellModal">×</button></div>' +
    '<p style="font-size:12.5px;color:var(--muted);margin-top:0">Đề: <strong>' + col.title + '</strong> (Lưu tối đa 10 lần gần nhất)</p>' +
    '<table style="width:100%;border-collapse:collapse;font-size:12.5px;text-align:left"><thead><tr style="background:var(--surface-elev)"><th style="padding:8px">Lượt</th><th style="padding:8px">Điểm / Trạng thái</th><th style="padding:8px">Thời gian</th><th style="padding:8px">Ngày nộp</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>' +
    '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:16px;padding-top:12px;border-top:1px solid var(--line)">' + unlockBtnHtml + '<button class="btn btn-danger" id="delExamHistoryForStuBtn" type="button" style="margin-left:auto">Xóa lịch sử làm đề này của HS</button></div></div>';
  document.body.append(ov);
  ov.querySelector('#closeCellModal').onclick = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  ov.querySelector('#unlockBanInCellBtn')?.addEventListener('click', async () => {
    const uBtn = ov.querySelector('#unlockBanInCellBtn');
    uBtn.disabled = true; uBtn.textContent = 'Đang mở khóa...';
    try {
      await fetch(SB2_BAN_URL + '/rest/v1/rpc/qc_upsert_stored_exam', {
        method: 'POST',
        headers: { 'apikey': SB2_BAN_KEY, 'Authorization': 'Bearer ' + SB2_BAN_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_short_id: banItem.short_id, p_exam_id: banItem.exam_id || banItem.id, p_teacher_id: String(session.teacherId), p_project_key: banItem.pk || '', p_payload: { ...banItem, banned: false, unlockedAt: Date.now() } })
      });
      activeBannedList = activeBannedList.filter(x => x.short_id !== banItem.short_id);
      if ($('bannedCountPill')) $('bannedCountPill').textContent = String(activeBannedList.length);
      if ($('quickBannedCount')) $('quickBannedCount').textContent = String(activeBannedList.length);
      if ($('quickBannedAlertBtn')) $('quickBannedAlertBtn').hidden = activeBannedList.length === 0;
      renderMatrixTable(); ov.remove();
      toast('Đã mở khóa cho học sinh ' + stu.name + ' thi tiếp!');
    } catch (e) {
      uBtn.disabled = false; uBtn.textContent = 'Mở khóa cho thi tiếp';
      toast('Lỗi mở khóa: ' + (e?.message || 'Lỗi kết nối'));
    }
  });
  ov.querySelector('#delExamHistoryForStuBtn')?.addEventListener('click', async () => {
    const btn = ov.querySelector('#delExamHistoryForStuBtn');
    btn.disabled = true; btn.textContent = 'Đang xóa lịch sử...';
    try {
      await deleteStudentEverywhere(stu, [...col.examIds]);
      renderMatrixTable(); ov.remove();
      toast('Đã xóa sạch lịch sử làm đề "' + col.title + '" của ' + stu.name + '!');
    } catch (err) {
      btn.disabled = false; btn.textContent = 'Xóa lịch sử làm đề này của HS';
      toast(err?.message || 'Không xóa được lịch sử làm đề này.');
    }
  });
}
function openStudentEditModal(stu = null) {
  document.getElementById('qcStuEditModal')?.remove();
  const ov = document.createElement('div');
  ov.id = 'qcStuEditModal'; ov.className = 'modal';
  const curCls = stu ? (stu.classCode === 'CHƯA RÕ LỚP' ? '' : stu.classCode) : normClass($('classFilter').value);
  ov.innerHTML = '<div class="modal-card" style="max-width:420px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0">' + (stu ? 'Sửa thông tin học sinh' : 'Thêm học sinh mới') + '</h3><button class="btn btn-compact" id="closeStuEdit">×</button></div>' +
    '<div style="display:grid;gap:12px"><label class="field">Họ và tên học sinh *<input id="editStuName" type="text" value="' + (stu ? stu.name.replace(/"/g, '&quot;') : '') + '" placeholder="Nguyễn Văn A"/></label>' +
    '<label class="field">Mã lớp (có thể để trống)<input id="editStuClass" type="text" value="' + curCls + '" placeholder="Ví dụ: 12A4"/></label>' +
    '<label class="field">Ghi chú<input id="editStuNote" type="text" value="' + (stu ? (studentNotes[stu.key] || '').replace(/"/g, '&quot;') : '') + '" placeholder="Ví dụ: Thi đợt 2..."/></label>' +
    '<button class="btn btn-primary" id="saveStuEditBtn" type="button">Lưu thông tin</button></div></div>';
  document.body.append(ov);
  ov.querySelector('#closeStuEdit').onclick = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  ov.querySelector('#saveStuEditBtn').onclick = () => {
    const newName = normName(ov.querySelector('#editStuName').value);
    const newCls = normClass(ov.querySelector('#editStuClass').value);
    const newNote = ov.querySelector('#editStuNote').value.trim();
    if (!newName) return toast('Vui lòng nhập họ và tên học sinh.');
    if (stu) {
      const oldCls = stu.classCode === 'CHƯA RÕ LỚP' ? '' : stu.classCode;
      if (classRosters[oldCls]) classRosters[oldCls] = classRosters[oldCls].filter(n => normKey(n) !== normKey(stu.name));
      delete studentNotes[stu.key];
    }
    if (!classRosters[newCls]) classRosters[newCls] = [];
    if (!classRosters[newCls].some(n => normKey(n) === normKey(newName))) classRosters[newCls].push(newName);
    const newKey = normKey(newName) + '|' + (newCls || 'CHƯA RÕ LỚP');
    if (newNote) studentNotes[newKey] = newNote;
    saveRosters(); saveNotes(); rebuildClassFilter(); renderMatrixTable();
    ov.remove(); toast(stu ? 'Đã cập nhật thông tin học sinh.' : 'Đã thêm học sinh mới.');
  };
}

function deleteStudentFromRoster(stu) {
  document.getElementById('qcSingleDelStuModal')?.remove();
  const ov = document.createElement('div');
  ov.id = 'qcSingleDelStuModal'; ov.className = 'modal'; ov.style.zIndex = '270';
  ov.innerHTML = '<div class="modal-card" style="max-width:420px"><h3 style="margin-top:0;color:var(--danger)">Xóa học sinh ' + stu.name + '?</h3>' +
    '<p style="font-size:12.5px;color:var(--muted)">Học sinh <strong>' + stu.name + '</strong> (Lớp ' + stu.classCode + ') sẽ bị xóa khỏi danh sách Excel và xóa toàn bộ lịch sử điểm trên máy chủ.</p>' +
    '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px"><button class="btn" id="cancelSingleDelBtn" type="button">Hủy</button><button class="btn btn-primary" id="confirmSingleDelBtn" type="button" style="background:#dc2626!important;border-color:#ef4444!important">Xóa vĩnh viễn</button></div></div>';
  document.body.append(ov);
  ov.querySelector('#cancelSingleDelBtn').onclick = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  ov.querySelector('#confirmSingleDelBtn').onclick = async () => {
    const btn = ov.querySelector('#confirmSingleDelBtn');
    btn.disabled = true; btn.textContent = 'Đang xóa...';
    try {
      await deleteStudentEverywhere(stu);
      saveRosters(); saveNotes(); rebuildClassFilter(); renderMatrixTable(); pushStatsHistory();
      ov.remove(); toast('Đã xóa ' + stu.name + ' và toàn bộ lịch sử bài thi!');
    } catch (err) {
      btn.disabled = false; btn.textContent = 'Xóa vĩnh viễn';
      toast(err?.message || 'Lỗi khi xóa học sinh trên máy chủ.');
    }
  };
}

function exportMatrixToExcel(onlyClassesSet = null) {
  const prevGrade = $('gradeFilter')?.value || '', prevCls = $('classFilter')?.value || '';
  if (onlyClassesSet) {
    if ($('gradeFilter')) $('gradeFilter').value = '';
    if ($('classFilter')) $('classFilter').value = '';
  }
  const { examCols, students: rawStus } = buildMatrixData(false);
  const students = onlyClassesSet ? rawStus.filter(s => onlyClassesSet.has(s.classCode)) : rawStus;
  if (onlyClassesSet) {
    if ($('gradeFilter')) $('gradeFilter').value = prevGrade;
    if ($('classFilter')) $('classFilter').value = prevCls;
  }
  if (!students.length) return toast('Chưa có dữ liệu để xuất.');

  const metric = $('scoreMetricMode').value;
  const headers = ['STT', 'Họ và tên', 'Lớp', ...extraColHeaders, ...examCols.map(c => c.title + (c.classCode ? ' (' + c.classCode + ')' : '')), 'Số đề đã làm', 'Điểm TB chung', 'Ghi chú', 'Xếp hạng'];
  const calcList = students.map((stu, idx) => {
    let done = 0, assigned = 0, allAttSum = 0, allAttCount = 0;
    const extraVals = extraColHeaders.map(h => (studentExtras[stu.key] && studentExtras[stu.key][h]) || '');
    const examVals = examCols.map(col => {
      const atts = stu.cells[col.key] || [];
      const isAssigned = isExamAssignedToClass(col, stu.classCode) || atts.length > 0;
      if (isAssigned) assigned++;
      if (!atts.length) return isAssigned ? 'Chưa làm' : '—';
      done++;
      atts.forEach(a => { allAttSum += a.score; allAttCount++; });
      const latest = atts[0].score, highest = Math.max(...atts.map(a => a.score)), avg = atts.reduce((s, a) => s + a.score, 0) / atts.length;
      const val = metric === 'highest' ? highest : metric === 'average' ? avg : latest;
      const detail = atts.slice().reverse().map((a, i) => 'L' + (i + 1) + ': ' + a.score.toFixed(2)).join(', ');
      return val.toFixed(2) + ' (' + detail + ')';
    });
    return { stu, idx, done, assigned, extraVals, examVals, avgAll: allAttCount ? (allAttSum / allAttCount) : null, rank: '' };
  });
  const sortedForRank = calcList.filter(x => x.avgAll !== null).slice().sort((a, b) => b.avgAll - a.avgAll);
  sortedForRank.forEach((item, i) => {
    item.rank = (i > 0 && Math.abs(item.avgAll - sortedForRank[i - 1].avgAll) < 0.0001) ? sortedForRank[i - 1].rank : (i + 1);
  });
  const rows = calcList.map(x => [x.idx + 1, x.stu.name, x.stu.classCode, ...x.extraVals, ...x.examVals, x.done + '/' + x.assigned, x.avgAll !== null ? x.avgAll.toFixed(2) : '', studentNotes[x.stu.key] || '', x.rank]);
  const escXml = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const thHtml = headers.map(h => '<th style="background:#176b5a;color:#ffffff;font-weight:bold;border:1px solid #94a3b8;padding:8px">' + escXml(h) + '</th>').join('');
  const trHtml = rows.map(r => '<tr>' + r.map((cell, cIdx) => {
    const isMissing = cell === 'Chưa làm';
    return '<td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:' + (cIdx === 1 ? 'left' : 'center') + ';' + (isMissing ? 'color:#b91c1c;background:#fef2f2;' : '') + '">' + escXml(cell) + '</td>';
  }).join('') + '</tr>').join('');
  const xlsDoc = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://w3.org"><head><meta charset="utf-8"/></head><body><table><thead><tr>' + thHtml + '</tr></thead><tbody>' + trHtml + '</tbody></table></body></html>';
  const blob = new Blob(['\uFEFF' + xlsDoc], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const suffix = onlyClassesSet ? (onlyClassesSet.size === 1 ? ('Lop_' + [...onlyClassesSet][0]) : (onlyClassesSet.size + '_Lop')) : 'Day_Du';
  a.download = 'Quiz_Craft_So_Diem_' + suffix + '.xls';
  a.click();
  toast('Đã xuất file Excel (' + students.length + ' học sinh) thành công!');
}
