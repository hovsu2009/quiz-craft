/**
 * Quiz Craft Stats Module 2 (Part 1): Excel File Parsers
 * File: stats/02-excel-import.js
 */
function parseBiff8Xls(buf) {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (buf.length < 512 || view.getUint32(0, true) !== 0xE011CFD0) return null;
  const secSize = 1 << view.getUint16(30, true);
  const fatSecCount = view.getUint32(44, true);
  const firstDirSec = view.getUint32(48, true);
  const readSec = s => buf.subarray((s + 1) * secSize, (s + 2) * secSize);
  const fat = [];
  for (let i = 0; i < Math.min(109, fatSecCount); i++) {
    const fSec = view.getUint32(76 + i * 4, true);
    if (fSec >= 0xFFFFFFFC) break;
    const sub = readSec(fSec);
    const dv = new DataView(sub.buffer, sub.byteOffset, sub.byteLength);
    for (let j = 0; j < secSize / 4; j++) fat.push(dv.getUint32(j * 4, true));
  }
  const readChain = start => {
    const chunks = [];
    let s = start, guard = 0;
    while (s < 0xFFFFFFFC && guard++ < 50000) {
      chunks.push(readSec(s));
      s = fat[s];
    }
    const out = new Uint8Array(chunks.reduce((a, c) => a + c.length, 0));
    let off = 0;
    chunks.forEach(c => { out.set(c, off); off += c.length; });
    return out;
  };
  const dirBytes = readChain(firstDirSec);
  const dirDv = new DataView(dirBytes.buffer, dirBytes.byteOffset, dirBytes.byteLength);
  let wbStart = -1, wbSize = 0;
  for (let off = 0; off + 128 <= dirBytes.length; off += 128) {
    const nLen = dirDv.getUint16(off + 64, true);
    if (nLen < 2) continue;
    let name = '';
    for (let k = 0; k < nLen - 2; k += 2) name += String.fromCharCode(dirDv.getUint16(off + k, true));
    if (/^(Workbook|Book)$/i.test(name)) {
      wbStart = dirDv.getUint32(off + 116, true);
      wbSize = dirDv.getUint32(off + 120, true);
      break;
    }
  }
  if (wbStart < 0) return null;
  const wb = readChain(wbStart).subarray(0, wbSize);
  const wv = new DataView(wb.buffer, wb.byteOffset, wb.byteLength);
  const sst = [], matrix = [];
  let p = 0;
  while (p + 4 <= wb.length) {
    const type = wv.getUint16(p, true), len = wv.getUint16(p + 2, true);
    if (p + 4 + len > wb.length) break;
    if (type === 0x00FC) {
      let sp = p + 12, end = p + 4 + len, curEnd = end;
      const total = wv.getUint32(p + 8, true);
      const nextBlock = () => {
        if (curEnd + 4 <= wb.length && wv.getUint16(curEnd, true) === 0x003C) {
          const cLen = wv.getUint16(curEnd + 2, true);
          sp = curEnd + 4;
          curEnd = sp + cLen;
          p = curEnd - 4 - len;
          return true;
        }
        return false;
      };
      for (let i = 0; i < total; i++) {
        if (sp + 3 > curEnd && !nextBlock()) break;
        const cch = wv.getUint16(sp, true), flags = wb[sp + 2];
        sp += 3;
        let isUni = (flags & 1) !== 0, rt = 0, ext = 0;
        if (flags & 8) { rt = wv.getUint16(sp, true); sp += 2; }
        if (flags & 4) { ext = wv.getUint32(sp, true); sp += 4; }
        let str = '', rem = cch;
        while (rem > 0) {
          if (sp >= curEnd) {
            if (!nextBlock()) break;
            isUni = (wb[sp++] & 1) !== 0;
          }
          const avail = Math.floor((curEnd - sp) / (isUni ? 2 : 1));
          const take = Math.min(rem, avail);
          for (let c = 0; c < take; c++) {
            str += String.fromCharCode(isUni ? wv.getUint16(sp, true) : wb[sp]);
            sp += isUni ? 2 : 1;
          }
          rem -= take;
        }
        sp += rt * 4 + ext;
        sst.push(str);
      }
    } else if (type === 0x00FD && len >= 10) {
      const r = wv.getUint16(p + 4, true), c = wv.getUint16(p + 6, true), idx = wv.getUint32(p + 10, true);
      (matrix[r] || (matrix[r] = []))[c] = sst[idx] || '';
    } else if (type === 0x0204 && len >= 8) {
      const r = wv.getUint16(p + 4, true), c = wv.getUint16(p + 6, true), cch = wv.getUint16(p + 10, true), uni = (wb[p + 12] & 1) !== 0;
      let str = '';
      for (let k = 0; k < cch; k++) str += String.fromCharCode(uni ? wv.getUint16(p + 13 + k * 2, true) : wb[p + 13 + k]);
      (matrix[r] || (matrix[r] = []))[c] = str;
    }
    p += 4 + len;
  }
  return matrix.filter(Boolean);
}

async function parseSpreadsheetRows(file) {
  if (/\.csv$/i.test(file.name)) {
    const text = await file.text();
    const sep = text.includes(';') && !text.includes(',') ? ';' : ',';
    return text.split(/\r?\n/).filter(l => l.trim()).map(l => l.split(sep).map(c => c.replace(/^"|"$/g, '').trim()));
  }
  const buf = new Uint8Array(await file.arrayBuffer());
  const biffRows = parseBiff8Xls(buf);
  if (biffRows && biffRows.length) return biffRows;

  const view = new DataView(buf.buffer);
  const entries = {};
  let pos = 0;
  while (pos + 30 <= buf.length && view.getUint32(pos, true) === 0x04034b50) {
    const method = view.getUint16(pos + 8, true);
    const compSize = view.getUint32(pos + 18, true);
    const nameLen = view.getUint16(pos + 26, true);
    const extraLen = view.getUint16(pos + 28, true);
    const name = new TextDecoder().decode(buf.subarray(pos + 30, pos + 30 + nameLen)).toLowerCase();
    const dataStart = pos + 30 + nameLen + extraLen;
    const rawData = buf.subarray(dataStart, dataStart + compSize);
    pos = dataStart + compSize;
    if (method === 0) entries[name] = new TextDecoder().decode(rawData);
    else if (method === 8 && typeof DecompressionStream !== 'undefined') {
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      writer.write(rawData);
      writer.close();
      entries[name] = await new Response(ds.readable).text();
    }
  }
  const sheetXml = entries['xl/worksheets/sheet1.xml'] || Object.entries(entries).find(([k]) => /worksheets\/sheet\d+\.xml$/.test(k))?.[1];
  if (!sheetXml) {
    const rawText = new TextDecoder('utf-8').decode(buf);
    if (/<table|<tr/i.test(rawText)) {
      const docHtml = new DOMParser().parseFromString(rawText, 'text/html');
      return Array.from(docHtml.querySelectorAll('tr')).map(tr => Array.from(tr.querySelectorAll('th,td')).map(td => td.textContent.trim()));
    }
    throw new Error('Không đọc được cấu trúc file Excel này.');
  }
  const sharedStrings = [];
  const ssXml = entries['xl/sharedstrings.xml'] || Object.entries(entries).find(([k]) => /sharedstrings\.xml$/.test(k))?.[1];
  if (ssXml) {
    const sDoc = new DOMParser().parseFromString(ssXml, 'text/xml');
    sDoc.querySelectorAll('si').forEach(si => sharedStrings.push(Array.from(si.querySelectorAll('t')).map(t => t.textContent).join('')));
  }
  const doc = new DOMParser().parseFromString(sheetXml, 'text/xml');
  const colToIdx = (ref, fallbackIdx) => {
    const letters = String(ref || '').replace(/\d+/g, '');
    if (!letters) return fallbackIdx;
    let n = 0;
    for (let i = 0; i < letters.length; i++) n = n * 26 + (letters.charCodeAt(i) - 64);
    return Math.max(0, n - 1);
  };
  return Array.from(doc.querySelectorAll('sheetData row')).map(rEl => {
    const row = [];
    Array.from(rEl.querySelectorAll('c')).forEach((cEl, cIdx) => {
      const idx = colToIdx(cEl.getAttribute('r'), cIdx);
      const t = cEl.getAttribute('t');
      const v = cEl.querySelector('v')?.textContent ?? cEl.querySelector('is t')?.textContent ?? '';
      row[idx] = t === 's' ? (sharedStrings[Number(v)] || '') : v;
    });
    return row;
  });
}
function openExcelColumnPickerModal(matrix) {
  if (!matrix || !matrix.length) return toast('Chưa có dữ liệu Excel để chọn cột.');
  const panel = $('matrixPanel'), wrap = panel?.querySelector('.excel-wrap');
  if (!panel || !wrap) return toast('Không tìm thấy bảng sổ điểm để hiển thị Excel.');
  document.getElementById('qcExcelPickerModal')?.remove();
  document.getElementById('inlineExcelBar')?.remove();

  const maxCols = Math.max(...matrix.map(row => Array.isArray(row) ? row.length : 0), 1);
  const colLetter = i => {
    let out = '', n = i + 1;
    while (n > 0) { const r = (n - 1) % 26; out = String.fromCharCode(65 + r) + out; n = Math.floor((n - 1) / 26); }
    return out;
  };
  const stripAccents = value => normKey(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  let headerRow = -1, nameCol = 0, classCol = -1;
  for (let r = 0; r < Math.min(30, matrix.length); r++) {
    const row = (matrix[r] || []).map(stripAccents);
    const foundName = row.findIndex(c => /^(ho\s*(va\s*)?ten|ten(\s*hoc\s*sinh|\s*hs)?|full\s*name|name)$/.test(c));
    if (foundName >= 0) {
      headerRow = r;
      nameCol = foundName;
      classCol = row.findIndex(c => /^(lop(\s*(hoc|hoc sinh))?|ten\s+lop(\s+hoc)?|ma\s+lop(\s+hoc)?|class(\s+(name|code|room))?|homeroom)$/.test(c));
      break;
    }
  }
  const initialStart = headerRow >= 0 ? headerRow + 1 : 0;
  const selectedExtraCols = new Set();
  const dobPattern = /ngay.*sinh|\bdob\b|birthdate|birth[\s_-]*date|date[\s_-]*of[\s_-]*birth/i;
  const titleFor = (col, start) => {
    const hRow = start > 0 ? start - 1 : Math.max(0, headerRow);
    return normName(matrix[hRow]?.[col]) || ('Cột ' + colLetter(col));
  };
  for (let c = 0; c < maxCols; c++) if (dobPattern.test(stripAccents(titleFor(c, initialStart)))) selectedExtraCols.add(c);

  const bar = document.createElement('div');
  bar.id = 'inlineExcelBar';
  bar.className = 'inline-excel-bar';
  bar.innerHTML =
    '<div class="inline-excel-heading"><strong>Xem trước Excel</strong><span id="inlineExcelCount" class="pill">Đang đọc dữ liệu…</span></div>' +
    '<div class="inline-excel-controls">' +
    '  <label>Dòng bắt đầu<select id="inlineExcelStartRow"></select></label>' +
    '  <label>Chế độ nhập<select id="inlineExcelMode"><option value="replace">Thay thế danh sách cũ</option><option value="merge">Gộp vào danh sách hiện có</option></select></label>' +
    '  <label>Lọc lớp<select id="inlineExcelClassFilter"><option value="*">Tất cả lớp</option></select></label>' +
    '  <button class="btn" id="inlineExcelSelectAll" type="button">Chọn tất cả cột</button>' +
    '  <button class="btn" id="inlineExcelCancel" type="button">Hủy xem trước</button>' +
    '  <button class="btn btn-primary" id="inlineExcelConfirm" type="button">Xác nhận nhập</button>' +
    '</div>' +
    '<p class="inline-excel-hint">Họ tên' + (classCol >= 0 ? ' và lớp' : '') + ' được nhận diện tự động. Chọn thêm các cột cần lưu bằng ô đánh dấu trên tiêu đề; ngày sinh được chọn sẵn nếu có.</p>';
  wrap.parentNode.insertBefore(bar, wrap);

  const startSel = bar.querySelector('#inlineExcelStartRow');
  const classSel = bar.querySelector('#inlineExcelClassFilter');
  const modeSel = bar.querySelector('#inlineExcelMode');
  const countLabel = bar.querySelector('#inlineExcelCount');
  for (let r = 0; r < Math.min(matrix.length, 250); r++) {
    const op = document.createElement('option');
    op.value = String(r);
    op.textContent = 'Dòng ' + (r + 1);
    startSel.append(op);
  }
  startSel.value = String(Math.min(initialStart, Math.max(0, matrix.length - 1)));

  const extractStudents = () => {
    const start = Number(startSel.value) || 0;
    const chosen = [...selectedExtraCols].filter(c => c !== nameCol && c !== classCol && !/^stt$/i.test(titleFor(c, start))).sort((a, b) => a - b);
    const headers = chosen.map(c => titleFor(c, start));
    const items = [];
    for (let r = start; r < matrix.length; r++) {
      const row = matrix[r] || [];
      const name = normName(row[nameCol]);
      if (!name || /^\d+$/.test(name) || /^(stt|họ\s*(và\s*)?tên|tên|ghi\s*chú)$/i.test(name)) continue;
      const classCode = classCol >= 0 ? normClass(row[classCol]) : '';
      const selectedClass = classSel.value;
      if (selectedClass && selectedClass !== '*' && classCode !== selectedClass) continue;
      const extraVals = {};
      chosen.forEach((col, i) => { extraVals[headers[i]] = normName(row[col]); });
      items.push({ name, classCode, extraVals, rowIndex: r });
    }
    return { headers, items };
  };

  const refreshClassFilter = () => {
    const previous = classSel.value || '*';
    const classes = [...new Set(matrix.slice(Number(startSel.value) || 0).map(row => classCol >= 0 ? normClass(row?.[classCol]) : '').filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
    classSel.replaceChildren();
    const allOpt = document.createElement('option');
    allOpt.value = '*';
    allOpt.textContent = 'Tất cả lớp';
    classSel.append(allOpt);
    classes.forEach(cls => {
      const op = document.createElement('option');
      op.value = cls;
      op.textContent = 'Lớp ' + cls;
      classSel.append(op);
    });
    classSel.value = classes.includes(previous) ? previous : '*';
  };
  const renderPreview = () => {
    const start = Number(startSel.value) || 0;
    const { items } = extractStudents();
    countLabel.textContent = items.length + ' học sinh hợp lệ · ' + (selectedExtraCols.size + 1 + (classCol >= 0 ? 1 : 0)) + ' cột được chọn';
    const thead = $('matrixHead'), tbody = $('matrixBody');
    thead.replaceChildren();
    tbody.replaceChildren();
    const trHead = document.createElement('tr');
    const rowTh = document.createElement('th');
    rowTh.textContent = 'Dòng';
    trHead.append(rowTh);
    for (let c = 0; c < maxCols; c++) {
      const th = document.createElement('th');
      const isName = c === nameCol, isClass = c === classCol, checked = isName || isClass || selectedExtraCols.has(c);
      th.className = isName ? 'inline-excel-name' : isClass ? 'inline-excel-class' : '';
      const label = document.createElement('label');
      label.className = 'inline-excel-column-label';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = checked;
      cb.disabled = isName || isClass;
      cb.setAttribute('aria-label', 'Chọn cột ' + colLetter(c));
      cb.addEventListener('change', () => {
        if (cb.checked) selectedExtraCols.add(c);
        else selectedExtraCols.delete(c);
        renderPreview();
      });
      const span = document.createElement('span');
      span.textContent = colLetter(c) + ' · ' + titleFor(c, start);
      label.append(cb, span);
      th.append(label);
      trHead.append(th);
    }
    thead.append(trHead);

    const rowsToShow = [];
    for (let r = 0; r < matrix.length && rowsToShow.length < 80; r++) {
      const row = matrix[r] || [];
      if (r < start) {
        if (r >= Math.max(0, start - 2)) rowsToShow.push({ row, index: r, muted: true });
        continue;
      }
      const cls = classCol >= 0 ? normClass(row[classCol]) : '';
      if (classSel.value !== '*' && classSel.value && cls !== classSel.value) continue;
      if (normName(row[nameCol])) rowsToShow.push({ row, index: r, muted: false });
    }
    rowsToShow.forEach(({ row, index, muted }) => {
      const tr = document.createElement('tr');
      if (muted) tr.classList.add('inline-excel-muted');
      const tdNum = document.createElement('td');
      tdNum.textContent = String(index + 1);
      tr.append(tdNum);
      for (let c = 0; c < maxCols; c++) {
        const td = document.createElement('td');
        td.textContent = normName(row[c]);
        td.title = td.textContent;
        if (c === nameCol) td.classList.add('inline-excel-name');
        if (c === classCol) td.classList.add('inline-excel-class');
        if (selectedExtraCols.has(c)) td.classList.add('inline-excel-extra');
        tr.append(td);
      }
      tbody.append(tr);
    });
  };

  const closePreview = () => { bar.remove(); renderMatrixTable(); };
  const commitImport = () => {
    const { headers, items } = extractStudents();
    if (!items.length) return toast('Không có học sinh hợp lệ trong lớp đang lọc.');
    if (modeSel.value === 'replace') {
      classRosters = {};
      studentExtras = {};
      extraColHeaders = [];
    }
    headers.forEach(h => { if (!extraColHeaders.includes(h)) extraColHeaders.push(h); });
    const dupMap = new Map();
    let added = 0;
    items.forEach(({ name, classCode, extraVals }) => {
      if (!classRosters[classCode]) classRosters[classCode] = [];
      const isDup = classRosters[classCode].some(existing => normKey(existing) === normKey(name));
      const stt = classRosters[classCode].length + 1;
      classRosters[classCode].push(name);
      added++;
      if (isDup) dupMap.set(classCode + '|' + normKey(name), name + (classCode ? ' (Lớp ' + classCode + ')' : ''));
      const dobKey = Object.keys(extraVals || {}).find(k => /sinh|birth|dob/i.test(k));
      const dob = dobKey ? normName(extraVals[dobKey]) : '';
      const studentKey = normKey(name) + '|' + (classCode || 'CHƯA RÕ LỚP');
      studentExtras[studentKey] = { ...(studentExtras[studentKey] || {}), ...extraVals, _stt: stt, _dob: dob };
    });
    saveRosters();
    saveNotes();
    rebuildClassFilter();
    renderMatrixTable();
    bar.remove();
    toast(dupMap.size
      ? ('Đã nhập ' + added + ' học sinh; có ' + dupMap.size + ' tên trùng trong lớp.')
      : ('Đã nhập ' + added + ' học sinh' + (headers.length ? ' kèm ' + headers.length + ' cột bổ sung' : '') + '!'));
  };

  refreshClassFilter();
  startSel.addEventListener('change', () => { refreshClassFilter(); renderPreview(); });
  classSel.addEventListener('change', renderPreview);
  bar.querySelector('#inlineExcelSelectAll').addEventListener('click', () => {
    const candidates = Array.from({ length: maxCols }, (_, i) => i).filter(c => c !== nameCol && c !== classCol && !/^stt$/i.test(titleFor(c, Number(startSel.value) || 0)));
    const allSelected = candidates.every(c => selectedExtraCols.has(c));
    candidates.forEach(c => allSelected ? selectedExtraCols.delete(c) : selectedExtraCols.add(c));
    bar.querySelector('#inlineExcelSelectAll').textContent = allSelected ? 'Chọn tất cả cột' : 'Bỏ chọn cột phụ';
    renderPreview();
  });
  bar.querySelector('#inlineExcelCancel').addEventListener('click', closePreview);
  bar.querySelector('#inlineExcelConfirm').addEventListener('click', commitImport);
  renderPreview();
}

async function handleExcelUpload(file) {
  if (!file) return;
  try {
    const matrix = await parseSpreadsheetRows(file);
    if (!matrix.length) throw new Error('File trống, không có dữ liệu.');
    lastExcelMatrix = matrix;
    const reBtn = $('rePickExcelColBtn');
    if (reBtn) reBtn.hidden = false;
    openExcelColumnPickerModal(matrix);
  } catch (err) {
    toast(err?.message || 'Không đọc được file Excel.');
  }
}
