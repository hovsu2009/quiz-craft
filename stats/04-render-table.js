/**
 * Quiz Craft Stats Module 4: Render Excel Matrix Table
 * File: stats/04-render-table.js
 */
function renderMatrixTable() {
  const { examCols, students, totalAttempts } = buildMatrixData();
  const metric = $('scoreMetricMode').value;
  const thead = $('matrixHead'), tbody = $('matrixBody');
  thead.replaceChildren();
  tbody.replaceChildren();
  updateHiddenColsBtn();

  const isDobHeader = h => /ngày\s*sinh|năm\s*sinh|birth|dob/i.test(String(h || ''));
  const dobHeaders = extraColHeaders.filter(isDobHeader);
  const otherExtraHeaders = extraColHeaders.filter(h => !isDobHeader(h));
  const mapExtraCol = h => ({ id: 'extra:' + h, label: h, defaultW: Math.max(138, h.length * 9 + 42), isExtra: true, extraName: h });

  const baseCols = [
    { id: 'stt', label: 'STT', defaultW: 82, stickyIdx: 0 },
    { id: 'name', label: 'Họ và tên học sinh', defaultW: 215, stickyIdx: 1 },
    ...dobHeaders.map(mapExtraCol),
    { id: 'class', label: 'Lớp', defaultW: 92, stickyIdx: 2 },
    { id: 'done', label: 'Số đề đã làm', defaultW: 132 },
    { id: 'avg', label: 'Điểm TB chung', defaultW: 142 },
    ...otherExtraHeaders.map(mapExtraCol),
    ...examCols.map(c => ({ id: 'exam:' + c.key, label: c.title, sub: c.classCode ? 'Lớp ' + c.classCode : '', defaultW: 185, isExam: true, examObj: c })),
    { id: 'note', label: 'Ghi chú', defaultW: 185 },
    { id: 'rank', label: 'Xếp hạng', defaultW: 108 },
    { id: 'act', label: 'Thao tác', defaultW: 128 }
  ];
  const baseIds = baseCols.map(c => c.id);
  customColOrder = customColOrder.filter(id => baseIds.includes(id));
  baseIds.forEach(id => {
    if (!customColOrder.includes(id)) {
      if (id.startsWith('extra:') && isDobHeader(id.slice(6))) {
        const namePos = customColOrder.indexOf('name');
        if (namePos >= 0) customColOrder.splice(namePos + 1, 0, id);
        else customColOrder.push(id);
      } else {
        customColOrder.push(id);
      }
    }
  });
  const colMap = new Map(baseCols.map(c => [c.id, c]));
  const allCols = customColOrder.map(id => colMap.get(id));
  const visibleCols = allCols.filter(c => !hiddenCols.has(c.id));

  const syncStickyOffsets = () => {
    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    let leftAcc = 0;
    visibleCols.forEach(c => {
      if (c.stickyIdx !== undefined) {
        const w = matrixColWidths[c.id] || c.defaultW;
        document.querySelectorAll('[data-col-id="' + c.id + '"]').forEach(el => {
          el.style.left = isMobile ? (c.id === 'name' ? '0px' : '') : (leftAcc + 'px');
          el.style.width = w + 'px'; el.style.minWidth = w + 'px'; el.style.maxWidth = w + 'px';
        });
        if (!isMobile || c.id === 'name') leftAcc += w;
      }
    });
  };

  const trH = document.createElement('tr');
  visibleCols.forEach(colDef => {
    const th = document.createElement('th');
    th.dataset.colId = colDef.id;
    th.style.position = colDef.stickyIdx !== undefined ? 'sticky' : 'relative';
    if (colDef.stickyIdx !== undefined) th.className = 'sticky-col-' + (colDef.stickyIdx + 1);
    const w = matrixColWidths[colDef.id] || colDef.defaultW;
    th.style.width = w + 'px'; th.style.minWidth = w + 'px'; th.style.maxWidth = w + 'px';

    if (colDef.id === 'stt') {
      const wrap = document.createElement('label');
      wrap.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;margin:0;width:100%;height:100%;padding:6px 4px;user-select:none';
      const allCb = document.createElement('input');
      allCb.type = 'checkbox';
      allCb.id = 'selectAllStudentsCb';
      allCb.style.cssText = 'width:16px;height:16px;accent-color:var(--primary-solid);cursor:pointer;margin:0;flex:none';
      wrap.append(allCb, document.createTextNode('STT'));
      th.append(wrap);
    } else if (colDef.isExam) {
      th.innerHTML = '<div style="white-space:normal;line-height:1.3">' + colDef.label + '</div>' + (colDef.sub ? '<small style="color:var(--primary);font-weight:700">' + colDef.sub + '</small>' : '');
    } else {
      th.textContent = colDef.label;
    }

    const mBtn = document.createElement('button');
    mBtn.type = 'button'; mBtn.className = 'col-menu-btn'; mBtn.textContent = '⋮';
    mBtn.onclick = e => { e.stopPropagation(); const r = mBtn.getBoundingClientRect(); openColContextMenu(r.left, r.bottom + 4, colDef); };
    th.append(mBtn);
    th.draggable = colDef.id !== 'stt';
    th.ondragstart = e => { if (e.target.closest('.col-resizer')) { e.preventDefault(); return; } e.dataTransfer.setData('text/plain', colDef.id); th.style.opacity = '0.5'; };
    th.ondragend = () => { th.style.opacity = '1'; };
    th.ondragover = e => { e.preventDefault(); th.style.boxShadow = 'inset 2px 0 0 var(--primary)'; };
    th.ondragleave = () => { th.style.boxShadow = ''; };
    th.ondrop = e => {
      e.preventDefault(); th.style.boxShadow = '';
      const fromId = e.dataTransfer.getData('text/plain');
      if (!fromId || fromId === colDef.id) return;
      const fromIdx = customColOrder.indexOf(fromId), toIdx = customColOrder.indexOf(colDef.id);
      if (fromIdx < 0 || toIdx < 0) return;
      customColOrder.splice(fromIdx, 1);
      customColOrder.splice(toIdx, 0, fromId);
      renderMatrixTable();
      pushStatsHistory();
    };
    th.oncontextmenu = e => { e.preventDefault(); openColContextMenu(e.clientX, e.clientY, colDef); };

    const rz = document.createElement('span');
    rz.className = 'col-resizer';
    rz.onmousedown = e => {
      e.preventDefault(); e.stopPropagation(); rz.classList.add('is-resizing');
      const startX = e.clientX, startW = th.offsetWidth;
      let latestW = startW;
      const onMove = ev => {
        latestW = Math.max(18, Math.min(520, startW + (ev.clientX - startX)));
        matrixColWidths[colDef.id] = latestW;
        document.querySelectorAll('[data-col-id="' + colDef.id + '"]').forEach(el => {
          el.style.width = latestW + 'px'; el.style.minWidth = latestW + 'px'; el.style.maxWidth = latestW + 'px';
        });
        if (colDef.stickyIdx !== undefined) syncStickyOffsets();
      };
      const onUp = () => {
        rz.classList.remove('is-resizing');
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        if (latestW < 28 && colDef.id !== 'name') {
          delete matrixColWidths[colDef.id];
          hiddenCols.add(colDef.id);
          renderMatrixTable();
          toast('Đã ẩn cột "' + colDef.label + '".');
        }
        pushStatsHistory();
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    };
    th.append(rz);
    trH.append(th);
  });
  thead.append(trH);

  let allAvgSum = 0, allAvgCount = 0, missingCount = 0;
  if (!students.length) {
    const tr = document.createElement('tr'), td = document.createElement('td');
    td.colSpan = visibleCols.length;
    td.style.cssText = 'text-align:center;padding:34px 16px;color:var(--muted);font-size:13px';
    if (!allExams.length && $('statusFilter')?.value === 'missing') {
      td.innerHTML = '<strong>Bạn chưa có đề thi nào trên hệ thống.</strong><br><span style="font-size:12px">Hãy tạo đề ở trang soạn đề và gửi link/QR cho học sinh.</span>';
    } else if (allExams.length > 0 && !examCols.length) {
      td.innerHTML = '<strong>Bạn chưa chọn đề thi nào để hiển thị.</strong><br><span style="font-size:12px">Hãy mở mục <em>«Đề hiển thị &amp; xuất Excel»</em> ở bộ lọc phía trên.</span>';
    } else if (!Object.keys(classRosters).length && !allHistory.length) {
      td.innerHTML = '<strong>Chưa có danh sách học sinh.</strong><br><span style="font-size:12px">Hãy bấm <em>«Nhập Excel»</em> để tải danh sách lớp lên hoặc đợi học sinh nộp bài.</span>';
    } else {
      td.innerHTML = '<strong>Không tìm thấy học sinh nào phù hợp với bộ lọc hiện tại.</strong>';
    }
    tr.append(td);
    tbody.append(tr);
  }

  const computedRows = students.map((stu, idx) => {
    let doneExams = 0, assignedExams = 0, allAttemptsSum = 0, allAttemptsCount = 0;
    examCols.forEach(col => {
      const atts = stu.cells[col.key] || [];
      const assigned = isExamAssignedToClass(col, stu.classCode) || atts.length > 0;
      if (assigned) assignedExams++;
      if (atts.length) {
        doneExams++;
        atts.forEach(a => { allAttemptsSum += a.score; allAttemptsCount++; });
      }
    });
    if (assignedExams > 0 && doneExams < assignedExams) missingCount++;
    const overallAvg = allAttemptsCount ? (allAttemptsSum / allAttemptsCount) : null;
    if (overallAvg !== null) { allAvgSum += overallAvg; allAvgCount++; }
    return { stu, idx, doneExams, assignedExams, overallAvg, rank: null };
  });

  const rankedSorted = computedRows.filter(r => r.overallAvg !== null).slice().sort((a, b) => b.overallAvg - a.overallAvg);
  rankedSorted.forEach((item, i) => {
    if (i > 0 && Math.abs(item.overallAvg - rankedSorted[i - 1].overallAvg) < 0.0001) item.rank = rankedSorted[i - 1].rank;
    else item.rank = i + 1;
  });

  const sortOrder = $('sortOrderFilter')?.value || 'default';
  if (sortOrder === 'highToLow') {
    computedRows.sort((a, b) => {
      if (a.overallAvg === null && b.overallAvg === null) return a.idx - b.idx;
      if (a.overallAvg === null) return 1;
      if (b.overallAvg === null) return -1;
      return b.overallAvg - a.overallAvg || a.idx - b.idx;
    });
  } else if (sortOrder === 'lowToHigh') {
    computedRows.sort((a, b) => {
      if (a.overallAvg === null && b.overallAvg === null) return a.idx - b.idx;
      if (a.overallAvg === null) return 1;
      if (b.overallAvg === null) return -1;
      return a.overallAvg - b.overallAvg || a.idx - b.idx;
    });
  }

  computedRows.forEach(({ stu, idx, doneExams, assignedExams, overallAvg, rank }, rowPos) => {
    const tr = document.createElement('tr');
    visibleCols.forEach(colDef => {
      const td = document.createElement('td');
      td.dataset.colId = colDef.id;
      if (colDef.stickyIdx !== undefined) td.className = 'sticky-col-' + (colDef.stickyIdx + 1);
      const w = matrixColWidths[colDef.id] || colDef.defaultW;
      td.style.width = w + 'px'; td.style.minWidth = w + 'px'; td.style.maxWidth = w + 'px';

      if (colDef.id === 'stt') {
        td.style.padding = '0';
        const rowLbl = document.createElement('label');
        rowLbl.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;margin:0;width:100%;min-height:40px;padding:6px 4px;user-select:none';
        const rowCb = document.createElement('input');
        rowCb.type = 'checkbox';
        rowCb.className = 'stu-row-cb';
        rowCb.checked = selectedStudentKeys.has(stu.key);
        rowCb.style.cssText = 'width:16px;height:16px;accent-color:var(--primary-solid);cursor:pointer;margin:0;flex:none';
        rowCb.onclick = e => {
          const isChecked = rowCb.checked;
          if (e.shiftKey && lastPickedStuRowIdx >= 0 && lastPickedStuRowIdx !== rowPos) {
            const start = Math.min(lastPickedStuRowIdx, rowPos), end = Math.max(lastPickedStuRowIdx, rowPos);
            for (let k = start; k <= end; k++) {
              const targetStu = computedRows[k]?.stu;
              if (!targetStu) continue;
              if (isChecked) selectedStudentKeys.add(targetStu.key);
              else selectedStudentKeys.delete(targetStu.key);
            }
            lastPickedStuRowIdx = rowPos;
            renderMatrixTable();
            return;
          }
          lastPickedStuRowIdx = rowPos;
          if (isChecked) selectedStudentKeys.add(stu.key);
          else selectedStudentKeys.delete(stu.key);
          tr.style.background = isChecked ? 'var(--soft)' : '';
          const master = $('selectAllStudentsCb');
          if (master) {
            master.checked = computedRows.length > 0 && computedRows.every(r => selectedStudentKeys.has(r.stu.key));
            master.indeterminate = false;
          }
          updateBulkDeleteStudentsBtn(computedRows);
        };
        if (rowCb.checked) tr.style.background = 'var(--soft)';
        const sttSpan = document.createElement('span');
        sttSpan.style.cssText = 'font-weight:700;color:var(--muted);min-width:20px;text-align:right';
        sttSpan.textContent = String(stu.origStt || (idx + 1));
        rowLbl.append(rowCb, sttSpan);
        td.append(rowLbl);
      } else if (colDef.id === 'name') {
        td.textContent = stu.name;
        td.classList.add('cell-clickable');
        td.onclick = () => showStudentProfileModal(stu, examCols, overallAvg, rank);
      } else if (colDef.id === 'class') {
        td.innerHTML = '<span class="class-chip">' + stu.classCode + '</span>';
      } else if (colDef.id === 'done') {
        td.style.textAlign = 'center';
        td.innerHTML = '<span class="badge-ok">' + doneExams + ' / ' + assignedExams + ' đề</span>';
      } else if (colDef.id === 'avg') {
        td.style.textAlign = 'center';
        td.innerHTML = overallAvg !== null ? '<strong style="color:var(--primary)">' + overallAvg.toFixed(2) + '</strong>' : '<span style="color:var(--muted)">—</span>';
      } else if (colDef.isExtra) {
        td.style.textAlign = 'center';
        const val = (studentExtras[stu.key] && studentExtras[stu.key][colDef.extraName]) || '';
        td.textContent = val || '—';
        td.classList.add('cell-clickable');
        td.onclick = () => showExtraFieldDetailModal(stu, colDef.extraName, val);
      } else if (colDef.isExam) {
        const atts = stu.cells[colDef.examObj.key] || [];
        const banItem = activeBannedList.find(b =>
          normKey(b.stu) === normKey(stu.name) &&
          (!b.c || normClass(b.c) === stu.classCode) &&
          (colDef.examObj.examIds.has(String(b.exam_id || '').replace(/^BAN\|/, '').split('|')[0]) || normKey(b.n) === normKey(colDef.examObj.title))
        );
        if (banItem) {
          td.style.textAlign = 'center';
          td.className = 'cell-score';
          td.innerHTML = '<span class="badge-missing">Cấm thi (Lần ' + (atts.length + 1) + ')</span>';
          td.onclick = () => showAttemptDetailModal(stu, colDef.examObj, atts, banItem);
        } else if (!atts.length) {
          td.style.textAlign = 'center';
          td.innerHTML = isExamAssignedToClass(colDef.examObj, stu.classCode) ? '<span class="badge-missing">Chưa làm</span>' : '<span style="color:var(--muted);font-size:11px">—</span>';
        } else {
          td.className = 'cell-score';
          const latest = atts[0].score, highest = Math.max(...atts.map(a => a.score)), avg = atts.reduce((s, a) => s + a.score, 0) / atts.length;
          const mainVal = metric === 'highest' ? highest : metric === 'average' ? avg : latest;
          const attemptListStr = atts.slice().reverse().map((a, i) => 'Lần ' + (i + 1) + ': ' + a.score.toFixed(2)).join(' · ');
          td.innerHTML = '<span class="score-main">' + mainVal.toFixed(2) + ' đ <small style="font-size:11px;font-weight:600;color:var(--muted)">(' + atts.length + ' lần)</small></span><span class="score-sub" style="white-space:normal;margin-top:2px">' + attemptListStr + '</span>';
          td.onclick = () => showAttemptDetailModal(stu, colDef.examObj, atts, null);
        }
      } else if (colDef.id === 'note') {
        const noteInp = document.createElement('input');
        noteInp.className = 'note-input'; noteInp.placeholder = 'Thêm ghi chú...';
        noteInp.value = studentNotes[stu.key] || '';
        noteInp.onchange = () => { studentNotes[stu.key] = noteInp.value.trim(); saveNotes(); };
        td.append(noteInp);
      } else if (colDef.id === 'rank') {
        td.style.textAlign = 'center';
        td.innerHTML = rank !== null ? '<strong style="color:' + (rank === 1 ? '#fbbf24' : 'var(--primary)') + '">#' + rank + '</strong>' : '<span style="color:var(--muted)">—</span>';
      } else if (colDef.id === 'act') {
        td.style.textAlign = 'center';
        const editBtn = document.createElement('button');
        editBtn.className = 'row-act-btn'; editBtn.textContent = 'Sửa';
        editBtn.onclick = () => openStudentEditModal(stu);
        const delBtn = document.createElement('button');
        delBtn.className = 'row-act-btn'; delBtn.textContent = 'Xóa';
        delBtn.style.cssText = 'margin-left:5px;color:var(--danger)';
        delBtn.onclick = () => deleteStudentFromRoster(stu);
        td.append(editBtn, delBtn);
      }
      tr.append(td);
    });
    tbody.append(tr);
  });
  syncStickyOffsets();
  const wrapEl = document.querySelector('#matrixPanel .excel-wrap');
  if (wrapEl && wrapEl.scrollTop < 60) wrapEl.scrollTop = 0;

  const masterCb = $('selectAllStudentsCb');
  if (masterCb) {
    masterCb.checked = computedRows.length > 0 && computedRows.every(r => selectedStudentKeys.has(r.stu.key));
    masterCb.indeterminate = false;
    masterCb.onchange = () => {
      computedRows.forEach(r => { if (masterCb.checked) selectedStudentKeys.add(r.stu.key); else selectedStudentKeys.delete(r.stu.key); });
      renderMatrixTable();
    };
  }
  updateBulkDeleteStudentsBtn(computedRows);

  $('kpiStudents').textContent = String(students.length);
  $('kpiExams').textContent = String(examCols.length);
  $('kpiAttempts').textContent = String(totalAttempts);
  $('kpiAvg').textContent = allAvgCount ? (allAvgSum / allAvgCount).toFixed(2) : '0.00';
  $('kpiMissing').textContent = String(missingCount);
  $('tableStatusPill').textContent = 'Hiển thị ' + students.length + ' HS × ' + examCols.length + ' đề';
}

