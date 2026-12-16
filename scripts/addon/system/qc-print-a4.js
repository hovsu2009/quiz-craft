/**
 * Quiz Craft Addon: Xuất & In đề thi giấy A4 chuẩn Bộ GD&ĐT
 * File: scripts/addon/qc-print-a4.js
 */
(function () {
  'use strict';

  function openA4PrintWindow() {
    const qArr = (typeof questions !== 'undefined' && Array.isArray(questions)) ? questions : [];
    if (!qArr.length) {
      if (typeof toast === 'function') toast('⚠️ Bộ đề đang trống, hãy thêm câu hỏi trước khi in A4!');
      return;
    }
    const title = (typeof projectName !== 'undefined' && projectName) ? projectName : 'ĐỀ KIỂM TRA';
    const dur = (typeof settings !== 'undefined' && settings?.duration) ? `${settings.duration} phút` : '45 phút';

    const esc = (s) => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fmt = (s) => {
      const clean = String(s || '').trim();
      if (typeof renderRichText === 'function') return renderRichText(clean);
      return esc(clean);
    };
    const stripOptPrefix = (s) => String(s || '').replace(/^\s*[A-Da-d][\.\)\:]\s*/, '').trim();
    const stripStmtPrefix = (s) => String(s || '').replace(/^\s*[a-dA-D][\)\.\:]\s*/, '').trim();

    const mcq = qArr.filter(q => q.type === 'multiple');
    const tf = qArr.filter(q => q.type === 'truefalse');
    const sh = qArr.filter(q => q.type === 'short');
    const es = qArr.filter(q => q.type !== 'multiple' && q.type !== 'truefalse' && q.type !== 'short');

    const renderImg = (q) => {
      const imgs = Array.isArray(q.mediaItems) && q.mediaItems.length ? q.mediaItems : (q.media?.url ? [q.media] : []);
      return imgs.filter(m => m?.url).map(m => `<div style="text-align:center;margin:6px 0"><img src="${m.url}" style="max-width:260px;max-height:175px;object-fit:contain"/></div>`).join('');
    };

    const ansRows = [];
    let htmlBody = '';

    const subjSel = document.getElementById('qcSubjectSelect');
    const subjText = (subjSel && subjSel.value !== 'auto')
      ? subjSel.options[subjSel.selectedIndex].text.replace(/^[^\p{L}]+/u, '').trim().toUpperCase()
      : 'TOÁN HỌC';
    const examCode = String(Math.floor(100 + Math.random() * 900));
    const explainList = [];

    if (mcq.length) {
      htmlBody += `<h4>PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn. <span class="sec-note">Thí sinh trả lời từ câu 1 đến câu ${mcq.length}. Mỗi câu hỏi thí sinh chỉ chọn một phương án.</span></h4>`;
      mcq.forEach((q, i) => {
        const n = i + 1;
        const ansIdx = Number(q.answer);
        const ansChar = (ansIdx >= 0 && ansIdx < 26) ? String.fromCharCode(65 + ansIdx) : '—';
        ansRows.push(`I.${n}: <b>${ansChar}</b>`);
        if (q.explanation) explainList.push(`<b>Phần I - Câu ${n} (${ansChar}):</b> ${fmt(q.explanation)}`);
        const cleanOpts = (q.options || []).map(o => stripOptPrefix(o).replace(/^[A-D]\s*[\-–—]\s*/, '').trim());
        const maxLen = Math.max(0, ...cleanOpts.map(s => s.length));
        const colCls = maxLen <= 14 ? 'opts cols-4' : (maxLen <= 38 ? 'opts cols-2' : 'opts cols-1');
        const optsHtml = cleanOpts.map((o, oi) => `<div><b>${String.fromCharCode(65 + oi)}.</b> ${fmt(o)}</div>`).join('');
        htmlBody += `<div class="q-blk"><p><b>Câu ${n}.</b> ${fmt(q.prompt)}</p>${renderImg(q)}<div class="${colCls}">${optsHtml}</div></div>`;
      });
    }
    if (tf.length) {
      htmlBody += `<h4>PHẦN II. Câu trắc nghiệm đúng sai. <span class="sec-note">Thí sinh trả lời từ câu 1 đến câu ${tf.length}. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.</span></h4>`;
      tf.forEach((q, i) => {
        const n = i + 1;
        const ds = (q.statements || []).map(s => s?.correct ? 'Đ' : 'S').join('');
        ansRows.push(`II.${n}: <b>${ds}</b>`);
        if (q.explanation) explainList.push(`<b>Phần II - Câu ${n} (${ds}):</b> ${fmt(q.explanation)}`);
        const stHtml = (q.statements || []).map((s, si) => `<div><b>${String.fromCharCode(97 + si)})</b> ${fmt(stripStmtPrefix(s.text))}</div>`).join('');
        htmlBody += `<div class="q-blk"><p><b>Câu ${n}.</b> ${fmt(q.prompt)}</p>${renderImg(q)}<div class="sts">${stHtml}</div></div>`;
      });
    }
    if (sh.length) {
      htmlBody += `<h4>PHẦN III. Câu trắc nghiệm trả lời ngắn. <span class="sec-note">Thí sinh trả lời từ câu 1 đến câu ${sh.length}.</span></h4>`;
      sh.forEach((q, i) => {
        const n = i + 1;
        ansRows.push(`III.${n}: <b>${fmt(q.answer)}</b>`);
        if (q.explanation) explainList.push(`<b>Phần III - Câu ${n} (${fmt(q.answer)}):</b> ${fmt(q.explanation)}`);
        htmlBody += `<div class="q-blk"><p><b>Câu ${n}.</b> ${fmt(q.prompt)}</p>${renderImg(q)}</div>`;
      });
    }
    if (es.length) {
      htmlBody += `<h4>PHẦN IV. Tự luận.</h4>`;
      es.forEach((q, i) => {
        if (q.explanation) explainList.push(`<b>Phần IV - Câu ${i + 1}:</b> ${fmt(q.explanation)}`);
        htmlBody += `<div class="q-blk"><p><b>Câu ${i + 1}.</b> ${fmt(q.prompt)}</p>${renderImg(q)}</div>`;
      });
    }

    const win = window.open('', '_blank', 'width=980,height=800');
    if (!win) return;
    win.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + esc(title) + ' - Chỉnh sửa & In A4</title>' +
      '<style>' +
      '@page { size: A4; margin: 15mm 15mm 15mm 18mm; }' +
      'body { margin: 0; background: #1e293b; font-family: "Times New Roman", Times, serif; font-size: 13pt; line-height: 1.42; color: #000; }' +
      '.no-print-bar { position: sticky; top: 0; z-index: 999; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding: 10px 18px; background: #0f172a; color: #f8fafc; border-bottom: 1px solid #334155; font-family: system-ui, sans-serif; font-size: 13px; }' +
      '.no-print-bar .grp { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }' +
      '.no-print-bar button { padding: 7px 13px; border-radius: 8px; border: 1px solid #475569; background: #1e293b; color: #f8fafc; font-weight: 700; font-size: 12.5px; cursor: pointer; }' +
      '.no-print-bar button:hover { border-color: #38bdf8; color: #7dd3fc; }' +
      '.no-print-bar button.btn-print { background: linear-gradient(135deg, #0ea5e9, #2563eb); border-color: #38bdf8; color: #fff; font-weight: 800; }' +
      '.no-print-bar button.is-active { background: rgba(16, 185, 129, 0.2); border-color: #10b981; color: #6ee7b7; }' +
      '.a4-paper { width: 210mm; min-height: 297mm; margin: 18px auto 32px; padding: 15mm 15mm 15mm 18mm; background: #fff; box-shadow: 0 12px 40px rgba(0,0,0,0.45); box-sizing: border-box; }' +
      '.a4-paper[contenteditable="true"] { outline: 2px dashed #38bdf8; outline-offset: -6px; }' +
      '.head-tbl { width: 100%; border-collapse: collapse; margin-bottom: 8px; }' +
      '.head-tbl td { vertical-align: top; text-align: center; line-height: 1.35; }' +
      '.head-line { width: 110px; height: 1px; background: #000; margin: 3px auto 5px; }' +
      '.exam-code-box { display: inline-block; border: 1.5px solid #000; padding: 2px 10px; font-weight: bold; font-size: 11.5pt; margin-top: 2px; }' +
      '.stu-box { border: 1px solid #000; padding: 7px 11px; margin-bottom: 10px; font-size: 12pt; }' +
      '.stu-row { display: flex; justify-content: space-between; gap: 12px; }' +
      'h4 { margin: 11px 0 5px; font-size: 12.5pt; }' +
      'h4 .sec-note { font-weight: normal; font-style: italic; font-size: 11.5pt; }' +
      '.q-blk { margin-bottom: 8px; page-break-inside: avoid; }' +
      '.q-blk p { margin: 0 0 3px; text-align: justify; }' +
      '.q-blk table { border-collapse: collapse; margin: 5px auto; font-size: 11.5pt; }' +
      '.q-blk table td, .q-blk table th { border: 1px solid #333; padding: 3px 8px; text-align: center; }' +
      '.opts { display: grid; gap: 2px 12px; padding-left: 12px; }' +
      '.opts.cols-4 { grid-template-columns: repeat(4, 1fr); }' +
      '.opts.cols-2 { grid-template-columns: repeat(2, 1fr); }' +
      '.opts.cols-1 { grid-template-columns: 1fr; }' +
      '.sts { padding-left: 12px; display: grid; gap: 2px; }' +
      '.end-mark { text-align: center; margin-top: 16px; font-weight: bold; letter-spacing: 1px; }' +
      '.end-note { text-align: center; font-style: italic; font-size: 11pt; margin-top: 3px; }' +
      '.ans-box { page-break-before: always; border-top: 2px solid #000; padding-top: 10px; margin-top: 18px; }' +
      '.ans-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 5px; margin-top: 8px; }' +
      '.ans-grid div { border: 1px solid #333; padding: 4px 6px; text-align: center; font-size: 11.5pt; }' +
      '.exp-box { margin-top: 14px; border-top: 1px dashed #666; padding-top: 8px; font-size: 11.5pt; }' +
      '.exp-box p { margin: 4px 0; }' +
      '@media print { body { background: #fff !important; } .no-print-bar { display: none !important; } .a4-paper { width: 100%; min-height: auto; margin: 0; padding: 0; box-shadow: none; outline: none !important; } }' +
      '</style></head><body>' +
      '<div class="no-print-bar">' +
        '<div class="grp">' +
          '<button type="button" id="toggleEditBtn" class="is-active">✏️ Sửa trực tiếp: Bật</button>' +
          '<button type="button" id="toggleAnsBtn">👁️ Đáp án</button>' +
          '<button type="button" id="toggleExpBtn">📖 Lời giải</button>' +
          '<button type="button" id="fontDecBtn">A-</button>' +
          '<button type="button" id="fontIncBtn">A+</button>' +
        '</div>' +
        '<div class="grp">' +
          '<button type="button" id="exportDocBtn">📄 Tải Word (.doc)</button>' +
          '<button type="button" class="btn-print" id="doPrintBtn">🖨️ In đề / Lưu PDF</button>' +
        '</div>' +
      '</div>' +
      '<div class="a4-paper" id="a4Paper" contenteditable="true" spellcheck="false">' +
        '<table class="head-tbl"><tr>' +
          '<td style="width:42%"><div>SỞ GD &amp; ĐT ..............................</div><b>TRƯỜNG THPT ..........................</b><div class="head-line"></div><div style="font-size:11pt"><i>(Đề thi có 02 trang)</i></div></td>' +
          '<td style="width:58%"><b>' + esc(title.toUpperCase()) + '</b><br/><b>MÔN: ' + esc(subjText) + '</b><br/><i>Thời gian làm bài: ' + esc(dur) + ', không kể thời gian phát đề</i><div class="head-line"></div><div class="exam-code-box">Mã đề thi: ' + examCode + '</div></td>' +
        '</tr></table>' +
        '<div class="stu-box">' +
          '<div class="stu-row"><span>Họ, tên thí sinh: .....................................................................</span><span>Lớp: .................</span></div>' +
          '<div class="stu-row" style="margin-top:4px"><span>Số báo danh: .......................................</span><span>Phòng thi: .................</span><span>Chữ ký giám thị: .....................</span></div>' +
        '</div>' +
        htmlBody +
        '<div class="end-mark">--- HẾT ---</div>' +
        '<div class="end-note">Thí sinh không được sử dụng tài liệu. Cán bộ coi thi không giải thích gì thêm.</div>' +
        '<div class="ans-box" id="ansBox">' +
          '<h4 style="text-align:center;margin-top:0">BẢNG ĐÁP ÁN CHẤM NHANH (MÃ ĐỀ ' + examCode + ')</h4>' +
          '<div class="ans-grid">' + ansRows.map(r => '<div>' + r + '</div>').join('') + '</div>' +
          (explainList.length ? '<div class="exp-box" id="expBox"><h4>HƯỚNG DẪN GIẢI CHI TIẾT</h4>' + explainList.map(x => '<p>' + x + '</p>').join('') + '</div>' : '') +
        '</div>' +
      '</div>' +
      '<script>' +
        'const paper = document.getElementById("a4Paper"), editBtn = document.getElementById("toggleEditBtn"), ansBox = document.getElementById("ansBox"), expBox = document.getElementById("expBox"); let curPt = 12.5;' +
        'editBtn.onclick = () => { const isEd = paper.getAttribute("contenteditable") === "true"; paper.setAttribute("contenteditable", String(!isEd)); editBtn.classList.toggle("is-active", !isEd); editBtn.textContent = !isEd ? "✏️ Sửa trực tiếp: Bật" : "🔒 Sửa trực tiếp: Khóa"; };' +
        'document.getElementById("toggleAnsBtn").onclick = () => { if (ansBox) ansBox.style.display = ansBox.style.display === "none" ? "block" : "none"; };' +
        'document.getElementById("toggleExpBtn").onclick = () => { if (expBox) expBox.style.display = expBox.style.display === "none" ? "block" : "none"; };' +
        'document.getElementById("fontDecBtn").onclick = () => { curPt = Math.max(10, curPt - 0.5); paper.style.fontSize = curPt + "pt"; };' +
        'document.getElementById("fontIncBtn").onclick = () => { curPt = Math.min(16, curPt + 0.5); paper.style.fontSize = curPt + "pt"; };' +
        'document.getElementById("exportDocBtn").onclick = () => { const html = "<html xmlns:o=\'urn:schemas-microsoft-com:office:office\' xmlns:w=\'urn:schemas-microsoft-com:office:word\'><head><meta charset=\'utf-8\'><style>body{font-family:\\"Times New Roman\\",serif;font-size:13pt;}table{width:100%;}td{text-align:center;}</style></head><body>" + paper.innerHTML + "</body></html>"; const blob = new Blob(["\\ufeff", html], { type: "application/msword" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = ' + JSON.stringify(title.replace(/[\\/:*?"<>|]/g, '_') + '.doc') + '; a.click(); };' +
        'document.getElementById("doPrintBtn").onclick = () => { paper.blur(); window.print(); };' +
      '<\/script></body></html>'
    );
    win.document.close();
  }

  const compactStyle = document.createElement('style');
  compactStyle.textContent =
    '#exportModal .export-tabbed-card { max-height: 85vh !important; padding: 18px 20px !important; overflow-y: auto !important; }' +
    '#exportModal .export-tabbed-card h2 { font-size: 19px !important; margin-bottom: 10px !important; }' +
    '#exportModal .export-nav-tabs { margin-bottom: 10px !important; }' +
    '#exportModal .export-nav-tab { min-height: 36px !important; padding: 6px 10px !important; font-size: 12px !important; }' +
    '#exportModal .export-step-footer { margin-top: 10px !important; }';
  document.head.appendChild(compactStyle);

  function mountPrintA4InExportModal() {
    document.getElementById('qcPrintA4Btn')?.remove();
    const actionGroup = document.getElementById('qcTab3ExportActionGroup');
    if (!actionGroup || document.getElementById('qcModalPrintA4Btn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'qcModalPrintA4Btn';
    btn.className = 'button button-ghost button-wide';
    btn.style.cssText = 'margin-top:9px;min-height:40px;border-color:#38bdf8;color:#7dd3fc;font-size:12.5px;font-weight:800';
    btn.textContent = '🖨️ Chỉnh sửa & In đề giấy A4 (kèm Đáp án)';
    btn.onclick = openA4PrintWindow;
    actionGroup.append(btn);

    // Gắn thêm nút In A4 nhanh ngay trên thanh tab chính cạnh nút Excel lớp học
    const excelBtn = document.getElementById('classExcelTabBtn');
    if (excelBtn && !document.getElementById('qcQuickBarPrintA4Btn')) {
      const quickBtn = document.createElement('button');
      quickBtn.type = 'button';
      quickBtn.id = 'qcQuickBarPrintA4Btn';
      quickBtn.className = 'button button-ghost';
      quickBtn.style.cssText = 'min-height:38px;padding:0 14px;border-radius:12px;border-color:#f59e0b;color:#fcd34d;font-size:13px;font-weight:800';
      quickBtn.textContent = '🖨️ In đề A4';
      quickBtn.onclick = openA4PrintWindow;
      excelBtn.insertAdjacentElement('beforebegin', quickBtn);
    }
  }

  mountPrintA4InExportModal();
  const exportModal = document.getElementById('exportModal');
  if (exportModal) {
    new MutationObserver(() => {
      if (!exportModal.hidden) mountPrintA4InExportModal();
    }).observe(exportModal, { attributes: true, attributeFilter: ['hidden'] });
  }
})();
