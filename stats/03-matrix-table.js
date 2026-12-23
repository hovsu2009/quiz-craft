/**
 * Quiz Craft Stats Module 3 (Part 1): Filter & Matrix Builder
 * File: stats/03-matrix-table.js
 */
let selectedExamColKeys = null;
let hiddenCols = new Set();
let matrixColWidths = {};
let customColOrder = [];
let selectedStudentKeys = new Set();
let lastPickedStuRowIdx = -1;
let statsHistoryStack = [];
let statsHistoryIdx = -1;

const getGradeFromClass = cls => {
  const m = normClass(cls).match(/^(\d{1,2})/);
  return m ? m[1] : '';
};

const isExamAssignedToClass = (col, stuClass) => {
  const c = normClass(stuClass);
  if (!col.classCodes || !col.classCodes.size) return true;
  if (!c || c === 'CHƯA RÕ LỚP') return true;
  return col.classCodes.has(c);
};

function rebuildClassFilter() {
  const gradeSel = $('gradeFilter'), clsSel = $('classFilter');
  const prevGrade = gradeSel ? gradeSel.value : '';
  const prevCls = clsSel.value;

  const classes = new Set(Object.keys(classRosters));
  allHistory.forEach(h => { if (h.ma_lop) classes.add(normClass(h.ma_lop)); });
  allExams.forEach(e => { if (e.ma_lop) classes.add(normClass(e.ma_lop)); });

  const grades = new Set();
  classes.forEach(c => { const g = getGradeFromClass(c); if (g) grades.add(g); });

  if (gradeSel) {
    gradeSel.replaceChildren();
    const allG = document.createElement('option');
    allG.value = '';
    allG.textContent = 'Tất cả các khối (' + grades.size + ' khối)';
    gradeSel.append(allG);
    [...grades].sort((a, b) => Number(a) - Number(b)).forEach(g => {
      const o = document.createElement('option');
      o.value = g;
      o.textContent = 'Khối ' + g;
      gradeSel.append(o);
    });
    if ([...grades].includes(prevGrade)) gradeSel.value = prevGrade;
  }

  const activeGrade = gradeSel ? gradeSel.value : '';
  const filteredClasses = [...classes]
    .filter(c => !activeGrade || getGradeFromClass(c) === activeGrade)
    .sort((a, b) => a.localeCompare(b, 'vi'));

  clsSel.replaceChildren();
  const allOpt = document.createElement('option');
  allOpt.value = '';
  allOpt.textContent = activeGrade
    ? ('Tất cả lớp Khối ' + activeGrade + ' (' + filteredClasses.length + ' lớp)')
    : ('Tất cả các lớp (' + filteredClasses.length + ' lớp)');
  clsSel.append(allOpt);

  filteredClasses.forEach(cls => {
    const o = document.createElement('option');
    o.value = cls;
    o.textContent = cls ? ('Lớp ' + cls) : 'Chưa gắn lớp';
    clsSel.append(o);
  });
  if (filteredClasses.includes(prevCls)) clsSel.value = prevCls;
}

function buildMatrixData(ignoreFilters = false) {
  const selectedGrade = ignoreFilters ? '' : ($('gradeFilter')?.value || '');
  const selectedClass = ignoreFilters ? '' : normClass($('classFilter').value);
  const keyword = ignoreFilters ? '' : normKey($('studentSearch').value);
  const statusMode = ignoreFilters ? 'all' : $('statusFilter').value;

  const matchClassFilter = cls => {
    const c = normClass(cls);
    if (selectedClass) return c === selectedClass;
    if (selectedGrade) return getGradeFromClass(c) === selectedGrade;
    return true;
  };

  const examColsMap = new Map();
  allExams.forEach(e => {
    const cls = normClass(e.ma_lop);
    const key = (e.project_key ? 'P:' + e.project_key : 'E:' + e.id_de) + '|' + cls;
    if (!examColsMap.has(key)) {
      examColsMap.set(key, { key, title: e.ten_de || 'Đề chưa đặt tên', classCode: cls, classCodes: new Set(), createdAt: e.ngay_tao || '', examIds: new Set() });
    }
    const col = examColsMap.get(key);
    col.examIds.add(String(e.id_de));
    if (cls) col.classCodes.add(cls);
  });

  const examIdToColKey = new Map();
  examColsMap.forEach(col => col.examIds.forEach(id => examIdToColKey.set(id, col.key)));

  const sortedHist = allHistory.slice().sort((a, b) => new Date(b.thoi_gian_nop || 0) - new Date(a.thoi_gian_nop || 0));
  const capMap = {};
  const cappedHist = sortedHist.filter((r, idx) => {
    const colKey = examIdToColKey.get(String(r.id_de)) || ('E:' + r.id_de);
    const k = normKey(r.ten_hoc_sinh || r.id_hs || idx) + '|' + normClass(r.ma_lop) + '|' + colKey;
    capMap[k] = (capMap[k] || 0) + 1;
    return capMap[k] <= 10;
  });

  const examCols = [...examColsMap.values()].filter(col => {
    if (selectedExamColKeys && !selectedExamColKeys.has(col.key)) return false;
    if (!selectedClass && !selectedGrade) return true;
    if (!col.classCodes.size) return true;
    if ([...col.classCodes].some(c => matchClassFilter(c))) return true;
    return cappedHist.some(h => col.examIds.has(String(h.id_de)) && matchClassFilter(h.ma_lop));
  }).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const studentRowsMap = new Map();
  const ensureStudent = (name, cls) => {
    const c = normClass(cls) || 'CHƯA RÕ LỚP', n = normName(name) || 'Học sinh', k = normKey(n) + '|' + c;
    if (!studentRowsMap.has(k)) studentRowsMap.set(k, { key: k, name: n, classCode: c, cells: {} });
    return studentRowsMap.get(k);
  };

  Object.entries(classRosters).forEach(([cls, names]) => {
    if (matchClassFilter(cls)) (names || []).forEach(n => ensureStudent(n, cls));
  });

  cappedHist.forEach(r => {
    const cls = normClass(r.ma_lop);
    if (!matchClassFilter(cls)) return;
    const stu = ensureStudent(r.ten_hoc_sinh, cls);
    const colKey = examIdToColKey.get(String(r.id_de)) || ('E:' + r.id_de);
    if (!stu.cells[colKey]) stu.cells[colKey] = [];
    stu.cells[colKey].push({
      score: Number(r.diem) || 0, maxScore: Number(r.diem_toi_da) || 10,
      duration: Number(r.thoi_luong_giay) || 0, submittedAt: r.thoi_gian_nop || '',
      examTitle: examColsMap.get(colKey)?.title || r.id_de
    });
  });

  const detectGender = (stu) => {
    const ex = studentExtras[stu.key] || {};
    const gKey = Object.keys(ex).find(k => /giới\s*tính|phái|gender|sex/i.test(k));
    if (gKey) {
      const rawG = normKey(ex[gKey]);
      if (/^(nữ|nu|f|female|gái)$/i.test(rawG)) return 'Nữ';
      if (/^(nam|m|male|trai)$/i.test(rawG)) return 'Nam';
      if (rawG) return normName(ex[gKey]);
    }
    for (const [k, v] of Object.entries(ex)) {
      if (k.startsWith('_')) continue;
      const rv = normKey(v);
      if (/^(nữ|nu)$/i.test(rv)) return 'Nữ';
      if (/^nam$/i.test(rv)) return 'Nam';
    }
    return '';
  };

  let baseStudents = [...studentRowsMap.values()].map((s, i) => {
    const parts = normName(s.name).split(' ');
    const surname = parts.length > 1 ? parts[0] : '';
    return {
      ...s,
      origStt: Number(studentExtras[s.key]?._stt) || (i + 1),
      surname,
      surnameKey: normKey(surname),
      gender: detectGender(s)
    };
  });

  if (!ignoreFilters) {
    const surSel = $('surnameFilter'), genSel = $('genderFilter'), genField = $('genderFilterField');
    if (surSel) {
      const prevSur = surSel.value;
      const surCounts = new Map();
      baseStudents.forEach(s => {
        if (!s.surnameKey) return;
        const cur = surCounts.get(s.surnameKey) || { label: s.surname, count: 0 };
        cur.count++;
        surCounts.set(s.surnameKey, cur);
      });
      surSel.replaceChildren();
      const allS = document.createElement('option');
      allS.value = '';
      allS.textContent = 'Tất cả (' + surCounts.size + ' họ)';
      surSel.append(allS);
      [...surCounts.entries()]
        .sort((a, b) => b[1].count - a[1].count || a[1].label.localeCompare(b[1].label, 'vi'))
        .forEach(([k, info]) => {
          const o = document.createElement('option');
          o.value = k;
          o.textContent = info.label + ' (' + info.count + ')';
          surSel.append(o);
        });
      surSel.value = surCounts.has(prevSur) ? prevSur : '';
    }
    if (genSel) {
      const prevGen = genSel.value;
      const genCounts = new Map();
      baseStudents.forEach(s => { if (s.gender) genCounts.set(s.gender, (genCounts.get(s.gender) || 0) + 1); });
      const hasGenderData = genCounts.size > 0;
      if (genField) genField.hidden = !hasGenderData;
      genSel.replaceChildren();
      const allG = document.createElement('option');
      allG.value = '';
      allG.textContent = 'Tất cả giới tính';
      genSel.append(allG);
      [...genCounts.entries()].forEach(([gLabel, cnt]) => {
        const o = document.createElement('option');
        o.value = gLabel;
        o.textContent = gLabel + ' (' + cnt + ')';
        genSel.append(o);
      });
      genSel.value = (hasGenderData && genCounts.has(prevGen)) ? prevGen : '';
    }
  }

  let students = baseStudents;
  const activeSurname = ignoreFilters ? '' : ($('surnameFilter')?.value || '');
  const activeGender = ignoreFilters ? '' : ($('genderFilter')?.value || '');
  if (activeSurname) students = students.filter(s => s.surnameKey === activeSurname);
  if (activeGender) students = students.filter(s => s.gender === activeGender);

  if (keyword) {
    const tokens = keyword.split(',').map(t => normKey(t)).filter(Boolean);
    if (tokens.length) {
      students = students.filter(s => {
        const nameWords = normKey(s.name).split(/\s+/).filter(Boolean);
        return tokens.some(tok => {
          const numTok = tok.replace(/^0+/, '');
          if (/^\d+$/.test(numTok)) return String(s.origStt) === numTok;
          const tokWords = tok.split(/\s+/).filter(Boolean);
          if (!tokWords.length || tokWords.length > nameWords.length) return false;
          for (let i = 0; i <= nameWords.length - tokWords.length; i++) {
            let ok = true;
            for (let j = 0; j < tokWords.length; j++) {
              if (nameWords[i + j] !== tokWords[j]) { ok = false; break; }
            }
            if (ok) return true;
          }
          return false;
        });
      });
    }
  }
  if (statusMode === 'done') students = students.filter(s => Object.keys(s.cells).length > 0);
  else if (statusMode === 'missing') {
    students = students.filter(s => examCols.filter(c => isExamAssignedToClass(c, s.classCode)).some(c => !(s.cells[c.key]?.length)));
  }

  return { examCols, students, totalAttempts: cappedHist.filter(h => matchClassFilter(h.ma_lop)).length };
}
function updateBulkDeleteStudentsBtn(visibleRows = []) {
  const delBtn = $('bulkDeleteStudentsBtn'), delCnt = $('pickedStuCount');
  const cmpBtn = $('bulkCompareStudentsBtn'), cmpCnt = $('compareStuCount');
  const visibleKeys = new Set(visibleRows.map(r => r.stu.key));
  const activeCount = [...selectedStudentKeys].filter(k => visibleKeys.has(k)).length;
  if (delBtn && delCnt) { delCnt.textContent = String(activeCount); delBtn.hidden = activeCount === 0; }
  if (cmpBtn && cmpCnt) { cmpCnt.textContent = String(activeCount); cmpBtn.hidden = activeCount < 2; }
}

function captureStatsSnapshot() {
  return JSON.stringify({
    classRosters, extraColHeaders, studentExtras, studentNotes,
    hiddenCols: [...hiddenCols], matrixColWidths, customColOrder
  });
}

function updateUndoRedoButtons() {
  const uBtn = $('statsUndoBtn'), rBtn = $('statsRedoBtn');
  if (uBtn) uBtn.disabled = statsHistoryIdx <= 0;
  if (rBtn) rBtn.disabled = statsHistoryIdx >= statsHistoryStack.length - 1;
}

function pushStatsHistory() {
  const snap = captureStatsSnapshot();
  if (statsHistoryIdx >= 0 && statsHistoryStack[statsHistoryIdx] === snap) return;
  if (statsHistoryIdx < statsHistoryStack.length - 1) {
    statsHistoryStack = statsHistoryStack.slice(0, statsHistoryIdx + 1);
  }
  statsHistoryStack.push(snap);
  if (statsHistoryStack.length > 50) statsHistoryStack.shift();
  statsHistoryIdx = statsHistoryStack.length - 1;
  updateUndoRedoButtons();
}

function restoreStatsSnapshot(snapStr) {
  const s = JSON.parse(snapStr);
  classRosters = s.classRosters || {};
  extraColHeaders = s.extraColHeaders || [];
  studentExtras = s.studentExtras || {};
  studentNotes = s.studentNotes || {};
  hiddenCols = new Set(s.hiddenCols || []);
  matrixColWidths = s.matrixColWidths || {};
  customColOrder = s.customColOrder || [];
  saveRosters(); saveNotes(); rebuildClassFilter(); renderMatrixTable();
  updateUndoRedoButtons();
}

function undoStatsAction() {
  if (statsHistoryIdx <= 0) return;
  statsHistoryIdx--;
  restoreStatsSnapshot(statsHistoryStack[statsHistoryIdx]);
  toast('Đã hoàn tác thao tác.');
}

function redoStatsAction() {
  if (statsHistoryIdx >= statsHistoryStack.length - 1) return;
  statsHistoryIdx++;
  restoreStatsSnapshot(statsHistoryStack[statsHistoryIdx]);
  toast('Đã làm lại thao tác.');
}

function moveColumnByDelta(colId, delta) {
  const idx = customColOrder.indexOf(colId);
  if (idx < 0) return;
  const targetIdx = idx + delta;
  if (targetIdx < 0 || targetIdx >= customColOrder.length) return;
  [customColOrder[idx], customColOrder[targetIdx]] = [customColOrder[targetIdx], customColOrder[idx]];
  renderMatrixTable();
  pushStatsHistory();
}

function updateHiddenColsBtn() {
  const btn = $('showHiddenColsBtn'), cnt = $('hiddenColCount');
  if (!btn || !cnt) return;
  cnt.textContent = String(hiddenCols.size);
  btn.hidden = hiddenCols.size === 0;
}

