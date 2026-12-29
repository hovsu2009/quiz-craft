/**
 * Quiz Craft Addon: Xuất & In đề thi giấy A4 chuẩn Bộ GD&ĐT (MHTML nhúng ảnh + Trộn N mã đề)
 * File: scripts/addon/qc-print-a4.js
 */
(function () {
  'use strict';

  const HEADER_STORE_KEY = 'qc_a4_school_header_v1';

  function loadSchoolHeader() {
    try { return JSON.parse(localStorage.getItem(HEADER_STORE_KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }

  function saveSchoolHeader(data) {
    try { localStorage.setItem(HEADER_STORE_KEY, JSON.stringify(data)); }
    catch (e) {}
  }

  function shuffleClone(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function buildShuffledQuestions(sourceQuestions) {
    const cloned = JSON.parse(JSON.stringify(sourceQuestions));
    const mcq = shuffleClone(cloned.filter(q => q.type === 'multiple')).map(q => {
      if (Array.isArray(q.options) && q.options.length > 1) {
        const oldAns = Number(q.answer);
        const paired = q.options.map((opt, idx) => ({
          opt,
          media: Array.isArray(q.optionMedia) ? q.optionMedia[idx] : null,
          exp: Array.isArray(q.explanations) ? q.explanations[idx] : '',
          isRight: idx === oldAns
        }));
        const mixed = shuffleClone(paired);
        q.options = mixed.map(x => x.opt);
        if (Array.isArray(q.optionMedia)) q.optionMedia = mixed.map(x => x.media);
        if (Array.isArray(q.explanations)) q.explanations = mixed.map(x => x.exp);
        q.answer = mixed.findIndex(x => x.isRight);
      }
      return q;
    });

    const tf = shuffleClone(cloned.filter(q => q.type === 'truefalse')).map(q => {
      if (Array.isArray(q.statements)) {
        const filled = shuffleClone(q.statements.filter(s => s && String(s.text || '').trim()));
        const empty = q.statements.filter(s => !s || !String(s.text || '').trim());
        q.statements = [...filled, ...empty];
      }
      return q;
    });

    const sh = shuffleClone(cloned.filter(q => q.type === 'short'));
    const es = shuffleClone(cloned.filter(q => q.type !== 'multiple' && q.type !== 'truefalse' && q.type !== 'short'));
    return [...mcq, ...tf, ...sh, ...es];
  }

  function measureDataImage(dataUrl, customW, customH) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const nw = img.naturalWidth || 360;
        const nh = img.naturalHeight || 180;
        if (customW && customW > 40) {
          const h = (customH && customH > 20) ? Math.round(customH) : Math.max(24, Math.round(nh * (customW / nw)));
          resolve({ w: Math.round(customW), h });
          return;
        }
        const isWideStrip = (nw / nh) >= 2.1;
        const maxW = isWideStrip ? 520 : 295;
        const maxH = 185;
        const ratio = Math.min(1.3, maxW / nw, maxH / nh);
        resolve({ w: Math.round(nw * ratio), h: Math.round(nh * ratio) });
      };
      img.onerror = () => resolve({ w: customW || 340, h: customH || 160 });
      img.src = dataUrl;
    });
  }

  // Đóng gói MHTML (.doc) giữ đúng kích thước Ngang & Cao người dùng đã chỉnh
  async function createWordMhtmlBlob(innerHtml, fontPt, fontFamily) {
    const safeFont = fontFamily || '"Times New Roman", serif';
    const boundary = '----=_NextPart_QC_' + Date.now();
    const parts = [];
    let imgIdx = 0;
    const regex = /<img\b[^>]*?\bsrc=["'](data:(image\/[a-zA-Z0-9.+-]+);base64,([^"']+))["'][^>]*>/gi;
    const raw = String(innerHtml || '');
    const matches = [...raw.matchAll(regex)];

    let processedHtml = raw;
    for (const m of matches) {
      const fullTag = m[0];
      const fullData = m[1];
      const mime = m[2];
      const b64 = m[3];
      const customWMatch = fullTag.match(/\bdata-qc-w=["'](\d+)["']/i);
      const customHMatch = fullTag.match(/\bdata-qc-h=["'](\d+)["']/i);
      const customW = customWMatch ? parseInt(customWMatch[1], 10) : 0;
      const customH = customHMatch ? parseInt(customHMatch[1], 10) : 0;
      const dim = await measureDataImage(fullData, customW, customH);
      const ext = (mime.split('/')[1] || 'png').replace('jpeg', 'jpg');
      const loc = 'file:///C:/qc_media/img_' + (++imgIdx) + '.' + ext;
      const wrappedB64 = b64.replace(/\s+/g, '').replace(/(.{76})/g, '$1\r\n');
      parts.push(
        '--' + boundary + '\r\n' +
        'Content-Location: ' + loc + '\r\n' +
        'Content-Transfer-Encoding: base64\r\n' +
        'Content-Type: ' + mime + '\r\n\r\n' +
        wrappedB64 + '\r\n'
      );
      const cleanTag = '<img src="' + loc + '" width="' + dim.w + '" height="' + dim.h + '" style="width:' + dim.w + 'px;height:' + dim.h + 'px"/>';
      processedHtml = processedHtml.replace(fullTag, cleanTag);
    }

    const wordCss = [
      '@page { size: A4; margin: 1.5cm 1.5cm 1.5cm 1.8cm; }',
      'body { font-family: ' + safeFont + '; font-size: ' + fontPt + 'pt; line-height: 1.38; color: #000; }',
      'p { margin: 2pt 0; } h4 { margin: 8pt 0 3pt; font-size: 12.5pt; }',
      '.q-blk { margin-bottom: 6pt; }',
      '.q-blk table:not(.opt-tbl) { width: 100%; border-collapse: collapse; margin: 4pt 0; font-size: 11pt; }',
      '.q-blk table:not(.opt-tbl) td, .q-blk table:not(.opt-tbl) th { border: 1px solid #000; padding: 3pt 5pt; text-align: center; }',
      '.page-break-before, .ans-box { page-break-before: always; }'
    ].join(' ');

    const htmlDoc =
      '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://w3.org">' +
      '<head><meta charset="utf-8"><style>' + wordCss + '</style></head>' +
      '<body>' + processedHtml + '</body></html>';

    const mhtml =
      'MIME-Version: 1.0\r\n' +
      'Content-Type: multipart/related; boundary="' + boundary + '"\r\n\r\n' +
      '--' + boundary + '\r\n' +
      'Content-Location: file:///C:/qc_media/exam.htm\r\n' +
      'Content-Transfer-Encoding: 8bit\r\n' +
      'Content-Type: text/html; charset="utf-8"\r\n\r\n' +
      htmlDoc + '\r\n' +
      parts.join('') +
      '--' + boundary + '--';

    return new Blob(['\ufeff', mhtml], { type: 'application/msword;charset=utf-8' });
  }

  function openA4PrintWindow() {
    const rawQuestions = (typeof questions !== 'undefined' && Array.isArray(questions)) ? questions : [];
    if (!rawQuestions.length) {
      if (typeof toast === 'function') toast('⚠️ Bộ đề đang trống, hãy thêm câu hỏi trước khi in A4!');
      return;
    }

    const title = (typeof projectName !== 'undefined' && projectName) ? projectName : 'ĐỀ KIỂM TRA';
    const dur = (typeof settings !== 'undefined' && settings?.duration) ? `${settings.duration} phút` : '45 phút';
    const subjSel = document.getElementById('qcSubjectSelect');
    const defaultSubj = (subjSel && subjSel.value !== 'auto')
      ? subjSel.options[subjSel.selectedIndex].text.replace(/^[^\p{L}]+/u, '').trim().toUpperCase()
      : 'SINH HỌC';

    const customImgSizes = {};
    const savedHeader = loadSchoolHeader();
    const deptName = savedHeader.dept || 'SỞ GD & ĐT ..............................';
    const schoolName = savedHeader.school || 'TRƯỜNG THPT ..........................';
    const subjText = savedHeader.subject || defaultSubj;

    const esc = (s) => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fmt = (s) => {
      const clean = String(s || '').trim();
      if (typeof renderRichText === 'function') return renderRichText(clean);
      return esc(clean);
    };
    const stripOptPrefix = (s) => String(s || '').replace(/^\s*[A-Da-d][\.\)\:]\s*/, '').trim();
    const stripStmtPrefix = (s) => String(s || '').replace(/^\s*[a-dA-D][\)\.\:]\s*/, '').trim();

    function renderWordOptionsTable(cleanOpts, ansIdx) {
      const maxLen = Math.max(0, ...cleanOpts.map(s => s.length));
      const cells = cleanOpts.map((o, oi) => {
        const cls = oi === ansIdx ? 'qc-right-opt' : '';
        return '<td class="' + cls + '" style="padding:2px 6px;vertical-align:top;border:none;text-align:left"><b>' + String.fromCharCode(65 + oi) + '.</b> ' + fmt(o) + '</td>';
      });
      if (maxLen <= 16 && cells.length === 4) {
        return '<table class="opt-tbl" style="width:100%;border-collapse:collapse;margin-left:10px"><tr>' + cells.map(c => c.replace('<td ', '<td width="25%" ')).join('') + '</tr></table>';
      }
      if (maxLen <= 40 && cells.length >= 2) {
        return '<table class="opt-tbl" style="width:100%;border-collapse:collapse;margin-left:10px"><tr>' + (cells[0] || '').replace('<td ', '<td width="50%" ') + (cells[1] || '<td width="50%"></td>').replace('<td ', '<td width="50%" ') + '</tr><tr>' + (cells[2] || '').replace('<td ', '<td width="50%" ') + (cells[3] || '<td width="50%"></td>').replace('<td ', '<td width="50%" ') + '</tr></table>';
      }
      return '<div style="padding-left:14px">' + cleanOpts.map((o, oi) => '<div class="' + (oi === ansIdx ? 'qc-right-opt' : '') + '"><b>' + String.fromCharCode(65 + oi) + '.</b> ' + fmt(o) + '</div>').join('') + '</div>';
    }

    function buildExamInnerHtml(qArr, examCode, isFirstPaper) {
      const mcq = qArr.filter(q => q.type === 'multiple');
      const tf = qArr.filter(q => q.type === 'truefalse');
      const sh = qArr.filter(q => q.type === 'short');
      const es = qArr.filter(q => q.type !== 'multiple' && q.type !== 'truefalse' && q.type !== 'short');

      const renderImg = (q) => {
        const imgs = Array.isArray(q.mediaItems) && q.mediaItems.length ? q.mediaItems : (q.media?.url ? [q.media] : []);
        const qKey = String(q.id || '');
        const savedDim = qKey && customImgSizes[qKey];
        const onImgLoad = 'var r=this.naturalWidth/(this.naturalHeight||1);this.style.maxWidth=(r>=2.1?\'520px\':\'295px\');';
        return imgs.filter(m => m?.url).map(m => {
          if (savedDim && savedDim.w && savedDim.h) {
            return '<div style="text-align:center;margin:6px 0"><img src="' + m.url + '" data-qc-qid="' + esc(qKey) + '" data-qc-w="' + savedDim.w + '" data-qc-h="' + savedDim.h + '" style="width:' + savedDim.w + 'px;height:' + savedDim.h + 'px;max-width:100%;object-fit:fill;border-radius:4px"/></div>';
          }
          return '<div style="text-align:center;margin:6px 0"><img src="' + m.url + '" data-qc-qid="' + esc(qKey) + '" onload="' + onImgLoad + '" style="max-width:320px;max-height:185px;width:auto;height:auto;border-radius:4px"/></div>';
        }).join('');
      };

      const ansRows = [];
      const explainList = [];
      let htmlBody = '';

      if (mcq.length) {
        htmlBody += '<h4>PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn. <span class="sec-note">Thí sinh trả lời từ câu 1 đến câu ' + mcq.length + '. Mỗi câu hỏi thí sinh chỉ chọn một phương án.</span></h4>';
        mcq.forEach((q, i) => {
          const n = i + 1;
          const ansIdx = Number(q.answer);
          const ansChar = (ansIdx >= 0 && ansIdx < 26) ? String.fromCharCode(65 + ansIdx) : '—';
          ansRows.push('I.' + n + ': <b>' + ansChar + '</b>');
          const expTxt = q.explanation || (Array.isArray(q.explanations) ? q.explanations[ansIdx] : '');
          if (expTxt) explainList.push('<b>Phần I - Câu ' + n + ' (' + ansChar + '):</b> ' + fmt(expTxt));
          const cleanOpts = (q.options || []).map(o => stripOptPrefix(o).replace(/^[A-D]\s*[\-–—]\s*/, '').trim());
          htmlBody += '<div class="q-blk"><p><b>Câu ' + n + '.</b> ' + fmt(q.prompt) + '</p>' + renderImg(q) + renderWordOptionsTable(cleanOpts, ansIdx) + '</div>';
        });
      }

      if (tf.length) {
        htmlBody += '<h4>PHẦN II. Câu trắc nghiệm đúng sai. <span class="sec-note">Thí sinh trả lời từ câu 1 đến câu ' + tf.length + '. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.</span></h4>';
        tf.forEach((q, i) => {
          const n = i + 1;
          const ds = (q.statements || []).map(s => s?.correct ? 'Đ' : 'S').join('');
          ansRows.push('II.' + n + ': <b>' + ds + '</b>');
          if (q.explanation) explainList.push('<b>Phần II - Câu ' + n + ' (' + ds + '):</b> ' + fmt(q.explanation));
          const stHtml = (q.statements || []).map((s, si) => {
            if (!s || !String(s.text || '').trim()) return '';
            const isRight = !!s.correct;
            return '<div class="' + (isRight ? 'qc-right-st' : '') + '"><b>' + String.fromCharCode(97 + si) + ')</b> ' + fmt(stripStmtPrefix(s.text)) + ' <span class="qc-inline-tf-tag">(' + (isRight ? 'Đúng' : 'Sai') + ')</span></div>';
          }).join('');
          htmlBody += '<div class="q-blk"><p><b>Câu ' + n + '.</b> ' + fmt(q.prompt) + '</p>' + renderImg(q) + '<div class="sts">' + stHtml + '</div></div>';
        });
      }

      if (sh.length) {
        htmlBody += '<h4>PHẦN III. Câu trắc nghiệm trả lời ngắn. <span class="sec-note">Thí sinh trả lời từ câu 1 đến câu ' + sh.length + '.</span></h4>';
        sh.forEach((q, i) => {
          const n = i + 1;
          ansRows.push('III.' + n + ': <b>' + fmt(q.answer) + '</b>');
          if (q.explanation) explainList.push('<b>Phần III - Câu ' + n + ' (' + fmt(q.answer) + '):</b> ' + fmt(q.explanation));
          htmlBody += '<div class="q-blk"><p><b>Câu ' + n + '.</b> ' + fmt(q.prompt) + ' <span class="qc-inline-short-tag">[Đáp án: ' + fmt(q.answer) + ']</span></p>' + renderImg(q) + '</div>';
        });
      }

      if (es.length) {
        htmlBody += '<h4>PHẦN IV. Tự luận.</h4>';
        es.forEach((q, i) => {
          if (q.explanation) explainList.push('<b>Phần IV - Câu ' + (i + 1) + ':</b> ' + fmt(q.explanation));
          htmlBody += '<div class="q-blk"><p><b>Câu ' + (i + 1) + '.</b> ' + fmt(q.prompt) + '</p>' + renderImg(q) + '</div>';
        });
      }

      let ansTableHtml = '<table class="ans-tbl" style="width:100%;border-collapse:collapse;margin-top:8px">';
      for (let r = 0; r < ansRows.length; r += 5) {
        ansTableHtml += '<tr>';
        for (let c = 0; c < 5; c++) {
          ansTableHtml += '<td width="20%" style="border:1px solid #000;padding:4px 6px;text-align:center;font-size:11.5pt">' + (ansRows[r + c] || '') + '</td>';
        }
        ansTableHtml += '</tr>';
      }
      ansTableHtml += '</table>';

      const pageCountStr = String(Math.max(1, Math.ceil(qArr.length / 18))).padStart(2, '0');
      const expHtml = explainList.length
        ? '<div class="exp-box"><h4>HƯỚNG DẪN GIẢI CHI TIẾT</h4>' + explainList.map(x => '<p>' + x + '</p>').join('') + '</div>'
        : '';

      return '<div class="' + (isFirstPaper ? '' : 'page-break-before') + '">' +
        '<table class="head-tbl" style="width:100%;border-collapse:collapse;margin-bottom:8px"><tr>' +
          '<td width="45%" style="text-align:center;vertical-align:top"><div id="' + (isFirstPaper ? 'qcDeptCell' : '') + '">' + esc(deptName) + '</div><b id="' + (isFirstPaper ? 'qcSchoolCell' : '') + '">' + esc(schoolName) + '</b><div style="font-size:11pt;margin-top:3px"><i>(Đề thi có ' + pageCountStr + ' trang)</i></div></td>' +
          '<td width="55%" style="text-align:center;vertical-align:top"><b>' + esc(title.toUpperCase()) + '</b><br/><b>MÔN: <span id="' + (isFirstPaper ? 'qcSubjCell' : '') + '">' + esc(subjText) + '</span></b><br/><i>Thời gian làm bài: ' + esc(dur) + ', không kể thời gian phát đề</i><br/><table style="margin:4px auto 0;border-collapse:collapse"><tr><td style="border:1.5px solid #000;padding:2px 12px;font-weight:bold;font-size:11.5pt">Mã đề thi: ' + examCode + '</td></tr></table></td>' +
        '</tr></table>' +
        '<table class="stu-tbl" style="width:100%;border-collapse:collapse;margin-bottom:10px"><tr><td style="border:1px solid #000;padding:6px 10px;font-size:12pt">' +
          'Họ, tên thí sinh: ..................................................................... Lớp: .................<br/>' +
          'Số báo danh: ....................................... Phòng thi: ................. Chữ ký giám thị: .....................' +
        '</td></tr></table>' +
        htmlBody +
        '<div class="end-mark">--- HẾT ---</div>' +
        '<div class="end-note">Thí sinh không được sử dụng tài liệu. Cán bộ coi thi không giải thích gì thêm.</div>' +
        '<div class="ans-box"><h4 style="text-align:center;margin-top:0">BẢNG ĐÁP ÁN CHẤM NHANH (MÃ ĐỀ ' + examCode + ')</h4>' +
          ansTableHtml + expHtml +
        '</div></div>';
    }

    const initialCode = '101';
    const initialHtml = buildExamInnerHtml(rawQuestions, initialCode, true);
    let win = window.open('', '_blank', 'width=1080,height=860');

    // Nếu trình duyệt chặn Pop-up -> tự động dựng khung toàn màn hình ngay trong trang (không bao giờ kẹt)
    let fallbackHost = null;
    if (!win) {
      document.getElementById('qcA4InlineOverlay')?.remove();
      fallbackHost = document.createElement('div');
      fallbackHost.id = 'qcA4InlineOverlay';
      fallbackHost.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#14171f;display:flex;flex-direction:column;';
      const closeOverlayBtn = document.createElement('button');
      closeOverlayBtn.type = 'button';
      closeOverlayBtn.textContent = '✕ Đóng trình in A4';
      closeOverlayBtn.style.cssText = 'position:fixed;top:9px;right:16px;z-index:100001;height:33px;padding:0 12px;border-radius:7px;border:1px solid #ef4444;background:#7f1d1d;color:#fecaca;font-weight:700;font-size:12.5px;cursor:pointer;';
      closeOverlayBtn.onclick = () => fallbackHost.remove();
      const hostFrame = document.createElement('iframe');
      hostFrame.style.cssText = 'width:100%;height:100%;border:0;';
      fallbackHost.append(closeOverlayBtn, hostFrame);
      document.body.appendChild(fallbackHost);
      win = hostFrame.contentWindow;
    }
    if (!win) return;

    const cssText = [
      '@page { size: A4; margin: 14mm 14mm 14mm 17mm; }',
      'body { margin: 0; padding-bottom: 68px; background: #14171f; font-family: "Times New Roman", Times, serif; font-size: 12.5pt; line-height: 1.4; color: #000; }',
      '.top-bar, .bottom-bar, .qc-a4-modal { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }',
      '.top-bar { position: sticky; top: 0; z-index: 999; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 18px; background: rgba(17, 19, 24, 0.94); backdrop-filter: blur(12px); color: #e4e4e7; border-bottom: 1px solid #262a34; }',
      '.bottom-bar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 999; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 20px; background: rgba(17, 19, 24, 0.96); backdrop-filter: blur(12px); color: #e4e4e7; border-top: 1px solid #262a34; }',
      '.grp { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }',
      '.ui-btn, .ui-select { height: 33px; padding: 0 11px; border-radius: 7px; border: 1px solid #2e3340; background: #1c2029; color: #d4d4d8; font-weight: 500; font-size: 12.5px; cursor: pointer; white-space: nowrap; display: inline-flex; align-items: center; gap: 6px; transition: all .14s ease; outline: none; }',
      '.ui-btn:hover, .ui-select:hover { border-color: #4b5563; background: #252a36; color: #fff; }',
      '.ui-select { padding-right: 24px; }',
      '.ui-btn.is-active { background: #232936; border-color: #60a5fa; color: #93c5fd; }',
      '.btn-subtle-accent { background: #1e2533; border-color: #34425c; color: #bfdbfe; font-weight: 600; }',
      '.btn-subtle-accent:hover { background: #263147; border-color: #60a5fa; color: #fff; }',
      '.btn-export { height: 34px; padding: 0 14px; border-radius: 7px; font-size: 12.5px; font-weight: 600; cursor: pointer; border: 1px solid #333947; background: #222733; color: #f4f4f5; display: inline-flex; align-items: center; gap: 6px; transition: all .14s ease; }',
      '.btn-export:hover:not(:disabled) { background: #2c3342; border-color: #4b5563; color: #fff; }',
      '.btn-export:disabled { opacity: .55; cursor: wait; }',
      '.btn-primary-action { background: #2563eb; border-color: #3b82f6; color: #fff; }',
      '.btn-primary-action:hover:not(:disabled) { background: #1d4ed8; border-color: #60a5fa; }',
      '.ui-ico { width: 14px; height: 14px; stroke: currentColor; fill: none; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; flex-shrink: 0; }',
      '.a4-paper { width: 210mm; min-height: 297mm; margin: 16px auto 24px; padding: 14mm 14mm 14mm 17mm; background: #fff; box-shadow: 0 12px 40px rgba(0,0,0,0.45); box-sizing: border-box; }',
      '.a4-paper[contenteditable="true"] { outline: 2px dashed #38bdf8; outline-offset: -6px; }',
      '.page-break-before { page-break-before: always; margin-top: 24px; padding-top: 12px; border-top: 2px dashed #94a3b8; }',
      'h4 { margin: 10px 0 4px; font-size: 12.5pt; }',
      'h4 .sec-note { font-weight: normal; font-style: italic; font-size: 11.5pt; }',
      '.q-blk { margin-bottom: 7px; page-break-inside: avoid; }',
      '.q-blk p { margin: 0 0 3px; text-align: justify; }',
      '.q-blk table:not(.opt-tbl) { width: 100% !important; max-width: 100% !important; table-layout: fixed; border-collapse: collapse; margin: 5px auto; font-size: 11pt; }',
      '.q-blk table:not(.opt-tbl) td, .q-blk table:not(.opt-tbl) th { border: 1px solid #333; padding: 3px 6px; text-align: center; word-wrap: break-word; }',
      '.sts { padding-left: 14px; }',
      '.qc-inline-tf-tag, .qc-inline-short-tag { display: none; font-weight: bold; color: #dc2626; }',
      'body.show-inline-ans .qc-right-opt { color: #dc2626; font-weight: bold; text-decoration: underline; }',
      'body.show-inline-ans .qc-inline-tf-tag, body.show-inline-ans .qc-inline-short-tag { display: inline; }',
      'body.hide-ans .ans-box { display: none !important; }',
      'body.hide-exp .exp-box { display: none !important; }',
      '.end-mark { text-align: center; margin-top: 14px; font-weight: bold; letter-spacing: 1px; }',
      '.end-note { text-align: center; font-style: italic; font-size: 11pt; margin-top: 3px; }',
      '.ans-box { page-break-before: always; border-top: 2px solid #000; padding-top: 10px; margin-top: 18px; }',
      '.exp-box { margin-top: 14px; border-top: 1px dashed #666; padding-top: 8px; font-size: 11.5pt; }',
      '.exp-box p { margin: 4px 0; }',
      '.qc-a4-modal { position: fixed; inset: 0; z-index: 2000; display: grid; place-items: center; padding: 16px; background: rgba(9, 11, 16, 0.78); backdrop-filter: blur(8px); font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #e4e4e7; }',
      '.qc-a4-card { width: min(100%, 480px); padding: 20px; border-radius: 14px; background: #111318; border: 1px solid #262a34; box-shadow: 0 24px 60px rgba(0,0,0,0.72); }',
      '@media (max-width: 680px) { #qcImgResizePopover { left: 8px !important; right: 8px !important; width: auto !important; max-width: calc(100vw - 16px); max-height: 48dvh; overflow: auto; justify-content: center; gap: 6px; padding: 8px; } #qcImgResizePopover input[type=range] { width: clamp(48px, 13vw, 70px) !important; min-width: 48px; } #qcImgResizePopover button { max-width: 100%; white-space: normal; } #qcImgDirectBox [data-dir] { touch-action: none; } }',
      '@media print { body { background: #fff !important; padding-bottom: 0 !important; } .top-bar, .bottom-bar, .qc-a4-modal { display: none !important; } .a4-paper { width: 100%; min-height: auto; margin: 0; padding: 0; box-shadow: none; outline: none !important; } .page-break-before { margin-top: 0; padding-top: 0; border-top: none; } }'
    ].join('\n');

    const ico = (d) => '<svg class="ui-ico" viewBox="0 0 24 24">' + d + '</svg>';
    const ICONS = {
      shuffle: ico('<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>'),
      layers: ico('<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>'),
      undo: ico('<polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>'),
      check: ico('<polyline points="20 6 9 17 4 12"/>'),
      eyeOff: ico('<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/>'),
      book: ico('<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>'),
      edit: ico('<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>'),
      fileText: ico('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>'),
      download: ico('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>'),
      printer: ico('<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>')
    };

    const topBarHtml =
      '<div class="top-bar">' +
        '<div class="grp">' +
          '<button type="button" id="shuffleExamBtn" class="ui-btn btn-subtle-accent">' + ICONS.shuffle + '<span>Tráo đề & Đổi mã</span></button>' +
          '<button type="button" id="multiVariantBtn" class="ui-btn btn-subtle-accent">' + ICONS.layers + '<span>Tạo nhiều đề nhanh</span></button>' +
          '<button type="button" id="resetOrigBtn" class="ui-btn">' + ICONS.undo + '<span>Đề gốc</span></button>' +
        '</div>' +
        '<div class="grp">' +
          '<button type="button" id="toggleInlineAnsBtn" class="ui-btn">' + ICONS.check + '<span>Tô đáp án</span></button>' +
          '<button type="button" id="toggleAnsBtn" class="ui-btn">' + ICONS.eyeOff + '<span>Bảng Đáp án: Ẩn</span></button>' +
          '<button type="button" id="toggleExpBtn" class="ui-btn">' + ICONS.book + '<span>Lời giải: Ẩn</span></button>' +
        '</div>' +
      '</div>';

    const bottomBarHtml =
      '<div class="bottom-bar">' +
        '<div class="grp">' +
          '<button type="button" id="toggleEditBtn" class="ui-btn is-active">' + ICONS.edit + '<span>Sửa tay: Bật</span></button>' +
          '<select id="fontFamilySel" class="ui-select" title="Chọn phông chữ">' +
            '<option value=\'"Times New Roman", Times, serif\' selected>Times New Roman (Mặc định)</option>' +
            '<option value="Arial, Helvetica, sans-serif">Arial</option>' +
            '<option value="Calibri, Candara, sans-serif">Calibri</option>' +
            '<option value="Georgia, serif">Georgia</option>' +
            '<option value="Tahoma, Verdana, sans-serif">Tahoma</option>' +
          '</select>' +
          '<select id="fontSizeSel" class="ui-select" title="Chọn cỡ chữ">' +
            '<option value="10">10pt</option>' +
            '<option value="11">11pt</option>' +
            '<option value="11.5">11.5pt</option>' +
            '<option value="12">12pt</option>' +
            '<option value="12.5" selected>12.5pt (Mặc định)</option>' +
            '<option value="13">13pt</option>' +
            '<option value="13.5">13.5pt</option>' +
            '<option value="14">14pt</option>' +
            '<option value="15">15pt</option>' +
            '<option value="16">16pt</option>' +
          '</select>' +
        '</div>' +
        '<div class="grp">' +
          '<button type="button" id="exportDocBtn" class="btn-export">' + ICONS.fileText + '<span>Tải file Word</span></button>' +
          '<button type="button" id="exportPdfBtn" class="btn-export">' + ICONS.download + '<span>Tải file PDF</span></button>' +
          '<button type="button" id="doPrintBtn" class="btn-export btn-primary-action">' + ICONS.printer + '<span>In đề</span></button>' +
        '</div>' +
      '</div>';

    win.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + esc(title) + ' - Chỉnh sửa & In A4</title><style>' + cssText + '</style></head><body class="hide-ans hide-exp">' + topBarHtml + '<div class="a4-paper" id="a4Paper" contenteditable="true" spellcheck="false">' + initialHtml + '</div>' + bottomBarHtml + '</body></html>');
    win.document.close();

    const doc = win.document;
    const paper = doc.getElementById('a4Paper');
    const editBtn = doc.getElementById('toggleEditBtn');
    const inlineAnsBtn = doc.getElementById('toggleInlineAnsBtn');
    const ansBtn = doc.getElementById('toggleAnsBtn');
    const expBtn = doc.getElementById('toggleExpBtn');
    let curPt = 12.5;
    let curFont = '"Times New Roman", Times, serif';
    const usedCodes = new Set([initialCode]);

    const nextUniqueCode = () => {
      let code = String(Math.floor(102 + Math.random() * 897));
      while (usedCodes.has(code)) code = String(Math.floor(102 + Math.random() * 897));
      usedCodes.add(code);
      return code;
    };

    const bindHeaderAutoSave = () => {
      const deptEl = doc.getElementById('qcDeptCell');
      const schoolEl = doc.getElementById('qcSchoolCell');
      const subjEl = doc.getElementById('qcSubjCell');
      const persistHdr = () => {
        saveSchoolHeader({
          dept: (deptEl?.textContent || deptName).trim(),
          school: (schoolEl?.textContent || schoolName).trim(),
          subject: (subjEl?.textContent || subjText).trim()
        });
      };
      [deptEl, schoolEl, subjEl].forEach(el => el?.addEventListener('blur', persistHdr));
    };
    bindHeaderAutoSave();

    // =========================================================================
    // THANH ĐIỀU KHIỂN KÍCH THƯỚC ẢNH (TỔNG THỂ / NGANG / CAO) + ĐỒNG BỘ MỌI MÃ ĐỀ
    // =========================================================================
    let activeImgEl = null;
    let baseScaleW = 300, baseScaleH = 180;
    let imgPopManualPos = false;
    const imgPop = doc.createElement('div');
    imgPop.id = 'qcImgResizePopover';
    imgPop.style.cssText =
      'position:fixed;z-index:1500;display:none;align-items:center;gap:8px;flex-wrap:wrap;padding:7px 11px;' +
      'border-radius:10px;background:#111318;border:1px solid #2e3340;box-shadow:0 12px 32px rgba(0,0,0,0.65);' +
      'font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:12px;color:#e4e4e7;user-select:none;';
    imgPop.innerHTML =
      '<span id="qcImgDragHandle" title="Nắm kéo di chuyển thanh công cụ" style="cursor:grab;color:#71717a;padding:2px 4px;display:inline-flex;align-items:center;letter-spacing:-2px;font-weight:900">⋮⋮</span>' +
      '<span style="color:#a1a1aa;font-weight:600">Tổng thể:</span>' +
      '<input type="range" id="qcImgScaleRange" min="45" max="180" step="5" value="100" style="width:78px;accent-color:#3b82f6;cursor:pointer">' +
      '<span id="qcImgScaleVal" style="min-width:36px;font-weight:700;color:#6ee7b7">100%</span>' +
      '<span style="color:#3f3f46">|</span>' +
      '<span style="color:#a1a1aa;font-weight:600">Ngang:</span>' +
      '<input type="range" id="qcImgWRange" min="80" max="620" step="5" value="300" style="width:78px;accent-color:#3b82f6;cursor:pointer">' +
      '<span id="qcImgWVal" style="min-width:38px;font-weight:700;color:#93c5fd">300</span>' +
      '<span style="color:#a1a1aa;font-weight:600">Cao:</span>' +
      '<input type="range" id="qcImgHRange" min="40" max="520" step="5" value="180" style="width:78px;accent-color:#3b82f6;cursor:pointer">' +
      '<span id="qcImgHVal" style="min-width:38px;font-weight:700;color:#93c5fd">180</span>' +
      '<button type="button" id="qcImgRatioResetBtn" class="ui-btn" style="height:26px;padding:0 8px;font-size:11.5px" title="Khôi phục đúng tỉ lệ gốc không bị bóp méo">Tỉ lệ gốc</button>' +
      '<button type="button" id="qcImgApplyAllBtn" class="btn-export btn-primary-action" style="height:26px;padding:0 10px;font-size:11.5px" title="Lưu kích thước này cho chính ảnh này trên tất cả mã đề">Áp dụng mọi mã đề</button>';
    doc.body.appendChild(imgPop);

    const dragHandle = imgPop.querySelector('#qcImgDragHandle');
    const imgScaleRange = imgPop.querySelector('#qcImgScaleRange');
    const imgScaleVal = imgPop.querySelector('#qcImgScaleVal');
    const imgWRange = imgPop.querySelector('#qcImgWRange');
    const imgWVal = imgPop.querySelector('#qcImgWVal');
    const imgHRange = imgPop.querySelector('#qcImgHRange');
    const imgHVal = imgPop.querySelector('#qcImgHVal');
    const ratioResetBtn = imgPop.querySelector('#qcImgRatioResetBtn');
    const applyAllBtn = imgPop.querySelector('#qcImgApplyAllBtn');

    // Khung tay nắm kéo trực tiếp trên cạnh phải (kéo ngang), cạnh đáy (kéo cao) và góc dưới phải
    const resizeBox = doc.createElement('div');
    resizeBox.id = 'qcImgDirectBox';
    resizeBox.style.cssText = 'position:fixed;z-index:1450;display:none;pointer-events:none;border:2px solid #3b82f6;border-radius:4px;box-sizing:border-box;';
    resizeBox.innerHTML =
      '<div data-dir="e" title="Kéo ngang dài/ngắn" style="pointer-events:auto;position:absolute;right:-6px;top:50%;transform:translateY(-50%);width:10px;height:26px;border-radius:4px;background:#3b82f6;border:1.5px solid #fff;cursor:ew-resize"></div>' +
      '<div data-dir="s" title="Kéo dọc cao/thấp" style="pointer-events:auto;position:absolute;bottom:-6px;left:50%;transform:translateX(-50%);width:26px;height:10px;border-radius:4px;background:#3b82f6;border:1.5px solid #fff;cursor:ns-resize"></div>' +
      '<div data-dir="se" title="Kéo góc" style="pointer-events:auto;position:absolute;right:-6px;bottom:-6px;width:12px;height:12px;border-radius:50%;background:#2563eb;border:1.5px solid #fff;cursor:nwse-resize"></div>';
    doc.body.appendChild(resizeBox);

    function syncResizeBox() {
      if (!activeImgEl) {
        resizeBox.style.display = 'none';
        return;
      }
      const r = activeImgEl.getBoundingClientRect();
      resizeBox.style.display = 'block';
      resizeBox.style.left = Math.round(r.left) + 'px';
      resizeBox.style.top = Math.round(r.top) + 'px';
      resizeBox.style.width = Math.round(r.width) + 'px';
      resizeBox.style.height = Math.round(r.height) + 'px';
    }

    function applySizeToImg(img, wPx, hPx) {
      if (!img) return;
      const w = Math.max(80, Math.min(620, Math.round(wPx)));
      const h = Math.max(40, Math.min(520, Math.round(hPx)));
      img.removeAttribute('onload');
      img.dataset.qcW = String(w);
      img.dataset.qcH = String(h);
      img.style.width = w + 'px';
      img.style.height = h + 'px';
      img.style.maxWidth = '100%';
      img.style.maxHeight = 'none';
      img.style.objectFit = 'fill';
    }

    function syncSlidersFromImg(img) {
      const r = img.getBoundingClientRect();
      const w = parseInt(img.dataset.qcW || Math.round(r.width) || 300, 10);
      const h = parseInt(img.dataset.qcH || Math.round(r.height) || 180, 10);
      imgWRange.value = String(Math.max(80, Math.min(620, w)));
      imgWVal.textContent = w + 'px';
      imgHRange.value = String(Math.max(40, Math.min(520, h)));
      imgHVal.textContent = h + 'px';
    }

    // Kéo trực tiếp các tay nắm trên viền ảnh
    let dragEdgeDir = '', edgeStartX = 0, edgeStartY = 0, edgeStartW = 0, edgeStartH = 0;
    resizeBox.querySelectorAll('[data-dir]').forEach((hEl) => {
      hEl.addEventListener('pointerdown', (e) => {
        if (!activeImgEl) return;
        e.preventDefault();
        e.stopPropagation();
        dragEdgeDir = hEl.dataset.dir;
        edgeStartX = e.clientX;
        edgeStartY = e.clientY;
        const r = activeImgEl.getBoundingClientRect();
        edgeStartW = parseInt(activeImgEl.dataset.qcW || '', 10) || r.width;
        edgeStartH = parseInt(activeImgEl.dataset.qcH || '', 10) || r.height;
        try { hEl.setPointerCapture(e.pointerId); } catch (err) {}
      });
    });

    // Cho phép nắm kéo thanh công cụ đi bất kỳ chỗ nào trên màn hình
    let isDraggingPop = false, dragOffX = 0, dragOffY = 0;
    const startDragPop = (clientX, clientY) => {
      isDraggingPop = true;
      imgPopManualPos = true;
      const r = imgPop.getBoundingClientRect();
      dragOffX = clientX - r.left;
      dragOffY = clientY - r.top;
      dragHandle.style.cursor = 'grabbing';
    };
    const moveDragPop = (clientX, clientY) => {
      if (dragEdgeDir && activeImgEl) {
        const dx = clientX - edgeStartX;
        const dy = clientY - edgeStartY;
        const nextW = dragEdgeDir.includes('e') ? edgeStartW + dx : edgeStartW;
        const nextH = dragEdgeDir.includes('s') ? edgeStartH + dy : edgeStartH;
        applySizeToImg(activeImgEl, nextW, nextH);
        baseScaleW = parseInt(activeImgEl.dataset.qcW || '', 10) || nextW;
        baseScaleH = parseInt(activeImgEl.dataset.qcH || '', 10) || nextH;
        imgScaleRange.value = '100';
        imgScaleVal.textContent = '100%';
        syncSlidersFromImg(activeImgEl);
        syncResizeBox();
        return;
      }
      if (!isDraggingPop) return;
      const maxX = Math.max(8, win.innerWidth - imgPop.offsetWidth - 8);
      const maxY = Math.max(8, win.innerHeight - imgPop.offsetHeight - 8);
      imgPop.style.left = Math.max(8, Math.min(maxX, Math.round(clientX - dragOffX))) + 'px';
      imgPop.style.top = Math.max(8, Math.min(maxY, Math.round(clientY - dragOffY))) + 'px';
    };
    const endDragPop = () => {
      dragEdgeDir = '';
      if (!isDraggingPop) return;
      isDraggingPop = false;
      dragHandle.style.cursor = 'grab';
    };
    dragHandle.addEventListener('mousedown', (e) => { e.preventDefault(); startDragPop(e.clientX, e.clientY); });
    doc.addEventListener('mousemove', (e) => moveDragPop(e.clientX, e.clientY));
    doc.addEventListener('mouseup', endDragPop);
    doc.addEventListener('pointermove', (e) => { if (dragEdgeDir) moveDragPop(e.clientX, e.clientY); });
    doc.addEventListener('pointerup', endDragPop);
    doc.addEventListener('pointercancel', endDragPop);
    dragHandle.addEventListener('touchstart', (e) => { if (e.touches[0]) startDragPop(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    doc.addEventListener('touchmove', (e) => { if (isDraggingPop && e.touches[0]) moveDragPop(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    doc.addEventListener('touchend', endDragPop);

    function hideImgPopover() {
      activeImgEl = null;
      imgPop.style.display = 'none';
      resizeBox.style.display = 'none';
    }

    function positionImgPopover(img) {
      imgPop.style.display = 'flex';
      syncResizeBox();
      if (imgPopManualPos) return;
      const rect = img.getBoundingClientRect();
      const popW = imgPop.offsetWidth || 520;
      const popH = imgPop.offsetHeight || 42;
      let left = rect.left + (rect.width - popW) / 2;
      left = Math.max(12, Math.min(win.innerWidth - popW - 12, left));
      let top = rect.top - popH - 12;
      if (top < 54) top = rect.bottom + 12;
      imgPop.style.left = Math.round(left) + 'px';
      imgPop.style.top = Math.round(top) + 'px';
    }

    paper.addEventListener('click', (e) => {
      const clickedImg = e.target.closest('img');
      if (!clickedImg) {
        hideImgPopover();
        return;
      }
      e.stopPropagation();
      activeImgEl = clickedImg;
      imgPopManualPos = false;
      const r = clickedImg.getBoundingClientRect();
      baseScaleW = parseInt(clickedImg.dataset.qcW || '', 10) || Math.round(r.width) || 300;
      baseScaleH = parseInt(clickedImg.dataset.qcH || '', 10) || Math.round(r.height) || 180;
      imgScaleRange.value = '100';
      imgScaleVal.textContent = '100%';
      syncSlidersFromImg(clickedImg);
      applyAllBtn.style.display = 'inline-flex';
      positionImgPopover(clickedImg);
    });

    imgScaleRange.oninput = () => {
      if (!activeImgEl) return;
      const pct = parseInt(imgScaleRange.value, 10) || 100;
      imgScaleVal.textContent = pct + '%';
      const nextW = Math.round(baseScaleW * (pct / 100));
      const nextH = Math.round(baseScaleH * (pct / 100));
      applySizeToImg(activeImgEl, nextW, nextH);
      syncSlidersFromImg(activeImgEl);
      positionImgPopover(activeImgEl);
    };

    imgWRange.oninput = () => {
      if (!activeImgEl) return;
      const w = Math.max(80, Math.min(620, parseInt(imgWRange.value, 10) || 300));
      const h = parseInt(activeImgEl.dataset.qcH || imgHRange.value, 10) || Math.round(activeImgEl.getBoundingClientRect().height) || 180;
      imgWVal.textContent = w + 'px';
      applySizeToImg(activeImgEl, w, h);
      baseScaleW = w;
      baseScaleH = h;
      imgScaleRange.value = '100';
      imgScaleVal.textContent = '100%';
      positionImgPopover(activeImgEl);
    };

    imgHRange.oninput = () => {
      if (!activeImgEl) return;
      const w = parseInt(activeImgEl.dataset.qcW || imgWRange.value, 10) || Math.round(activeImgEl.getBoundingClientRect().width) || 300;
      const h = Math.max(40, Math.min(520, parseInt(imgHRange.value, 10) || 180));
      imgHVal.textContent = h + 'px';
      applySizeToImg(activeImgEl, w, h);
      baseScaleW = w;
      baseScaleH = h;
      imgScaleRange.value = '100';
      imgScaleVal.textContent = '100%';
      positionImgPopover(activeImgEl);
    };

    ratioResetBtn.onclick = () => {
      if (!activeImgEl) return;
      const nw = activeImgEl.naturalWidth || 360;
      const nh = activeImgEl.naturalHeight || 180;
      const curW = parseInt(activeImgEl.dataset.qcW || imgWRange.value, 10) || Math.round(activeImgEl.getBoundingClientRect().width) || 300;
      const trueH = Math.max(40, Math.round(curW * (nh / nw)));
      applySizeToImg(activeImgEl, curW, trueH);
      baseScaleW = curW;
      baseScaleH = trueH;
      imgScaleRange.value = '100';
      imgScaleVal.textContent = '100%';
      syncSlidersFromImg(activeImgEl);
      positionImgPopover(activeImgEl);
    };

    applyAllBtn.onclick = () => {
      if (activeImgEl) {
        const w = parseInt(activeImgEl.dataset.qcW || imgWRange.value, 10) || 320;
        const h = parseInt(activeImgEl.dataset.qcH || imgHRange.value, 10) || 180;
        const qKey = activeImgEl.dataset.qcQid || '';
        const imgSrc = activeImgEl.getAttribute('src') || '';
        if (qKey) customImgSizes[qKey] = { w, h };
        // Đồng bộ ngay chính bức ảnh này trên tất cả các trang mã đề đang mở
        paper.querySelectorAll('img').forEach((im) => {
          if ((qKey && im.dataset.qcQid === qKey) || (!qKey && im.getAttribute('src') === imgSrc)) {
            applySizeToImg(im, w, h);
          }
        });
      }
      applyAllBtn.style.display = 'none';
      hideImgPopover();
    };

    doc.addEventListener('click', (e) => {
      if (!imgPop.contains(e.target) && !resizeBox.contains(e.target) && !e.target.closest('#a4Paper img')) {
        hideImgPopover();
      }
    });
    win.addEventListener('scroll', () => { if (activeImgEl) positionImgPopover(activeImgEl); }, { passive: true });
    win.addEventListener('resize', () => { if (activeImgEl) positionImgPopover(activeImgEl); });

    // Gọi trực tiếp bảng gốc showExportSuccessModal() của hệ thống (có sẵn 5 sao đánh giá, 🙂, QR & pháo giấy)
    function showDownloadSuccessModal(summaryText, fileNames) {
      const filesLabel = Array.isArray(fileNames) && fileNames.length ? fileNames.join(', ') : summaryText;
      if (typeof window.showExportSuccessModal === 'function') {
        window.showExportSuccessModal(filesLabel);
        const realModal = document.getElementById('qcExportSuccessModal');
        if (realModal) {
          realModal.style.zIndex = '9999999';
          // Nếu đang ở cửa sổ Pop-up riêng (khác document cha) -> đưa cửa sổ cha lên trên cùng để thấy trọn bảng gốc
          if (doc !== document) {
            try { window.focus(); } catch (_) {}
          }
        }
      }
    }

    async function downloadSingleWordFile(innerHtml, filename) {
      const safeName = filename.replace(/[\\/:*?"<>|]/g, '_');
      const blob = await createWordMhtmlBlob(innerHtml, curPt, curFont);
      const url = URL.createObjectURL(blob);
      const a = doc.createElement('a');
      a.href = url;
      a.download = safeName;
      doc.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      return safeName;
    }

    // Hộp thoại Quản lý & Xuất nhiều mã đề (Đồng bộ giao diện Dark Studio + Icon SVG)
    function openMultiVariantModal() {
      doc.getElementById('qcMultiVarModal')?.remove();

      const makeVariant = (idx) => ({
        code: String(101 + idx),
        checked: true,
        isOrig: idx === 0,
        questions: idx === 0 ? rawQuestions : buildShuffledQuestions(rawQuestions)
      });

      let variants = [0, 1, 2, 3].map(makeVariant);
      let activeTabIdx = 0;

      const ov = doc.createElement('div');
      ov.id = 'qcMultiVarModal';
      ov.className = 'qc-a4-modal';

      const card = doc.createElement('div');
      card.className = 'qc-a4-card';
      card.style.cssText = 'width:min(100%, 620px); max-height:88vh; display:flex; flex-direction:column; gap:12px;';

      const head = doc.createElement('div');
      head.style.cssText = 'display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid #262a34; padding-bottom:10px;';
      const hTitle = doc.createElement('h3');
      hTitle.style.cssText = 'margin:0; font-size:16px; font-weight:700; color:#f4f4f5; display:flex; align-items:center; gap:8px;';
      hTitle.innerHTML = ICONS.layers + '<span>Quản lý & Xuất nhiều mã đề</span>';
      const closeX = doc.createElement('button');
      closeX.type = 'button';
      closeX.className = 'ui-btn';
      closeX.style.cssText = 'width:30px; padding:0; justify-content:center;';
      closeX.textContent = '✕';
      closeX.onclick = () => ov.remove();
      head.append(hTitle, closeX);

      const ctrlRow = doc.createElement('div');
      ctrlRow.style.cssText = 'display:flex; align-items:center; gap:8px; flex-wrap:wrap; background:#181b23; padding:9px 12px; border-radius:10px; border:1px solid #262a34;';
      const lbl = doc.createElement('span');
      lbl.style.cssText = 'font-size:12.5px; font-weight:600; color:#a1a1aa;';
      lbl.textContent = 'Số mã đề:';
      const countInp = doc.createElement('input');
      countInp.type = 'number';
      countInp.min = '1';
      countInp.max = '24';
      countInp.value = '4';
      countInp.style.cssText = 'width:62px; height:32px; padding:0 8px; border-radius:7px; border:1px solid #2e3340; background:#111318; color:#f4f4f5; font-weight:700; font-size:13px; text-align:center; outline:none;';
      const genBtn = doc.createElement('button');
      genBtn.type = 'button';
      genBtn.className = 'ui-btn btn-subtle-accent';
      genBtn.innerHTML = ICONS.shuffle + '<span>Tạo danh sách đề</span>';
      const selAllBtn = doc.createElement('button');
      selAllBtn.type = 'button';
      selAllBtn.className = 'ui-btn';
      selAllBtn.style.marginLeft = 'auto';
      selAllBtn.innerHTML = ICONS.check + '<span>Chọn / Bỏ tất cả</span>';
      ctrlRow.append(lbl, countInp, genBtn, selAllBtn);

      const tabBar = doc.createElement('div');
      tabBar.style.cssText = 'display:flex; gap:6px; overflow-x:auto; padding:2px 0 6px; border-bottom:1px solid #262a34;';

      const previewBox = doc.createElement('div');
      previewBox.style.cssText = 'flex:1; min-height:175px; max-height:36vh; overflow-y:auto; padding:12px 14px; border-radius:10px; background:#161922; border:1px solid #262a34; font-size:12.5px; line-height:1.55; color:#d4d4d8;';

      const footerRow = doc.createElement('div');
      footerRow.style.cssText = 'display:grid; grid-template-columns:1fr 1fr; gap:10px; padding-top:4px;';
      const mergedBtn = doc.createElement('button');
      mergedBtn.type = 'button';
      mergedBtn.className = 'btn-export btn-primary-action';
      mergedBtn.style.justifyContent = 'center';
      const splitBtn = doc.createElement('button');
      splitBtn.type = 'button';
      splitBtn.className = 'btn-export';
      splitBtn.style.justifyContent = 'center';
      footerRow.append(mergedBtn, splitBtn);

      card.append(head, ctrlRow, tabBar, previewBox, footerRow);
      ov.append(card);
      doc.body.append(ov);

      const updateFooterCounts = () => {
        const cnt = variants.filter(v => v.checked).length;
        mergedBtn.innerHTML = ICONS.layers + '<span>Xuất gộp 1 file (' + cnt + ' đề)</span>';
        splitBtn.innerHTML = ICONS.fileText + '<span>Xuất riêng lẻ (' + cnt + ' file)</span>';
      };

      const renderTabsAndPreview = () => {
        tabBar.replaceChildren();
        variants.forEach((v, idx) => {
          const isTabActive = idx === activeTabIdx;
          const tab = doc.createElement('div');
          tab.style.cssText =
            'display:inline-flex; align-items:center; gap:7px; height:32px; padding:0 11px; border-radius:8px; cursor:pointer; white-space:nowrap; font-size:12.5px; font-weight:600; transition:all .14s ease; border:1px solid ' +
            (isTabActive ? '#60a5fa' : '#2e3340') + '; background:' + (isTabActive ? '#232936' : '#1c2029') + '; color:' + (isTabActive ? '#93c5fd' : '#a1a1aa') + ';';

          const chk = doc.createElement('input');
          chk.type = 'checkbox';
          chk.checked = v.checked;
          chk.style.cssText = 'width:14px; height:14px; accent-color:#3b82f6; cursor:pointer; margin:0;';
          chk.onclick = (e) => {
            e.stopPropagation();
            v.checked = chk.checked;
            updateFooterCounts();
          };

          const txt = doc.createElement('span');
          txt.textContent = 'Mã ' + v.code + (v.isOrig ? ' (Gốc)' : '');

          tab.onclick = () => {
            activeTabIdx = idx;
            renderTabsAndPreview();
          };

          tab.append(chk, txt);
          tabBar.append(tab);
        });

        const cur = variants[activeTabIdx] || variants[0];
        if (!cur) return;
        const sampleList = cur.questions.slice(0, 6).map((q, qi) => {
          const p = String(q.prompt || '').replace(/\s+/g, ' ').trim();
          const shortP = p.length > 82 ? p.slice(0, 82) + '...' : p;
          const ansStr = q.type === 'multiple' && Number(q.answer) >= 0
            ? String.fromCharCode(65 + Number(q.answer))
            : (q.type === 'truefalse' ? (q.statements || []).map(s => s?.correct ? 'Đ' : 'S').join('') : String(q.answer || '—'));
          return '<div style="padding:6px 0; border-bottom:1px solid #222631;"><span style="color:#93c5fd;font-weight:600">Câu ' + (qi + 1) + ':</span> ' + esc(shortP || '(Câu hỏi hình ảnh)') + ' <span style="color:#6ee7b7;font-weight:600;margin-left:4px">[ĐA: ' + esc(ansStr) + ']</span></div>';
        }).join('');

        previewBox.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid #262a34">' +
            '<span style="color:#f4f4f5;font-weight:700;font-size:13px">Xem trước Mã đề ' + cur.code + (cur.isOrig ? ' (Đề gốc)' : ' (Đã tráo)') + '</span>' +
            '<button type="button" id="qcApplyTabToPaperBtn" class="ui-btn" style="height:28px;padding:0 10px;font-size:12px">' + ICONS.fileText + '<span>Đưa ra trang A4</span></button>' +
          '</div>' +
          sampleList +
          (cur.questions.length > 6 ? '<div style="margin-top:8px;color:#71717a;font-size:12px">... và ' + (cur.questions.length - 6) + ' câu hỏi khác.</div>' : '');

        previewBox.querySelector('#qcApplyTabToPaperBtn').onclick = () => {
          paper.innerHTML = buildExamInnerHtml(cur.questions, cur.code, true);
          bindHeaderAutoSave();
          ov.remove();
        };
        updateFooterCounts();
      };

      genBtn.onclick = () => {
        const n = Math.max(1, Math.min(24, parseInt(countInp.value, 10) || 4));
        variants = Array.from({ length: n }, (_, i) => makeVariant(i));
        activeTabIdx = 0;
        renderTabsAndPreview();
      };

      selAllBtn.onclick = () => {
        const allChecked = variants.every(v => v.checked);
        variants.forEach(v => { v.checked = !allChecked; });
        renderTabsAndPreview();
      };

      mergedBtn.onclick = async () => {
        const picked = variants.filter(v => v.checked);
        if (!picked.length) return win.alert('Hãy tích chọn ít nhất 1 mã đề!');
        const mergedHtml = picked.map((v, idx) => buildExamInnerHtml(v.questions, v.code, idx === 0)).join('');
        const savedName = await downloadSingleWordFile(mergedHtml, title + ' - Gộp ' + picked.length + ' Mã đề.doc');
        ov.remove();
        showDownloadSuccessModal('Đã xuất gộp ' + picked.length + ' mã đề vào 1 tệp Word (kèm đầy đủ ảnh & bảng đáp án):', [savedName]);
      };

      splitBtn.onclick = async () => {
        const picked = variants.filter(v => v.checked);
        if (!picked.length) return win.alert('Hãy tích chọn ít nhất 1 mã đề!');
        const names = [];
        for (let i = 0; i < picked.length; i++) {
          const v = picked[i];
          const oneHtml = buildExamInnerHtml(v.questions, v.code, true);
          names.push(await downloadSingleWordFile(oneHtml, title + ' - Mã đề ' + v.code + '.doc'));
          await new Promise(r => setTimeout(r, 180));
        }
        ov.remove();
        showDownloadSuccessModal('Đã xuất riêng lẻ ' + names.length + ' tệp Word cho từng mã đề:', names);
      };

      ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
      renderTabsAndPreview();
    }
doc.getElementById('shuffleExamBtn').onclick = () => {
paper.innerHTML = buildExamInnerHtml(buildShuffledQuestions(rawQuestions), nextUniqueCode(), true);
bindHeaderAutoSave();
};
doc.getElementById('resetOrigBtn').onclick = () => {
paper.innerHTML = buildExamInnerHtml(rawQuestions, initialCode, true);
bindHeaderAutoSave();
};
doc.getElementById('multiVariantBtn').onclick = openMultiVariantModal;
    editBtn.onclick = () => {
      const isEd = paper.getAttribute('contenteditable') === 'true';
      paper.setAttribute('contenteditable', String(!isEd));
      editBtn.classList.toggle('is-active', !isEd);
      const lbl = editBtn.querySelector('span');
      if (lbl) lbl.textContent = !isEd ? 'Sửa tay: Bật' : 'Sửa tay: Khóa';
    };

    inlineAnsBtn.onclick = () => {
      const on = doc.body.classList.toggle('show-inline-ans');
      inlineAnsBtn.classList.toggle('is-active', on);
    };

    const fontFamilySel = doc.getElementById('fontFamilySel');
    const fontSizeSel = doc.getElementById('fontSizeSel');
    if (fontFamilySel) {
      fontFamilySel.onchange = () => {
        curFont = fontFamilySel.value;
        paper.style.fontFamily = curFont;
      };
    }
    if (fontSizeSel) {
      fontSizeSel.onchange = () => {
        curPt = parseFloat(fontSizeSel.value) || 12.5;
        paper.style.fontSize = curPt + 'pt';
      };
    }

    ansBtn.onclick = () => {
      const hidden = doc.body.classList.toggle('hide-ans');
      ansBtn.classList.toggle('is-active', !hidden);
      const lbl = ansBtn.querySelector('span');
      if (lbl) lbl.textContent = hidden ? 'Bảng Đáp án: Ẩn' : 'Bảng Đáp án: Hiện';
    };

    expBtn.onclick = () => {
      const hidden = doc.body.classList.toggle('hide-exp');
      expBtn.classList.toggle('is-active', !hidden);
      const lbl = expBtn.querySelector('span');
      if (lbl) lbl.textContent = hidden ? 'Lời giải: Ẩn' : 'Lời giải: Hiện';
    };

    const docBtn = doc.getElementById('exportDocBtn');
    docBtn.onclick = async () => {
      if (docBtn.disabled) return;
      docBtn.disabled = true;
      try {
        const savedName = await downloadSingleWordFile(paper.innerHTML, title + '.doc');
        showDownloadSuccessModal('Tệp Word (.doc) đã được lưu vào thư mục Tải xuống (Downloads) của máy:', [savedName]);
      } finally {
        setTimeout(() => { docBtn.disabled = false; }, 800);
      }
    };

    function printViaHiddenIframe(isPdfMode) {
      paper.blur();
      doc.getElementById('qcHiddenPrintFrame')?.remove();
      const iframe = doc.createElement('iframe');
      iframe.id = 'qcHiddenPrintFrame';
      iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
      doc.body.appendChild(iframe);

      const safeDocTitle = title.replace(/[\\/:*?"<>|]/g, '_');
      const origTitle = doc.title;
      doc.title = safeDocTitle;

      const fDoc = iframe.contentWindow.document;
      fDoc.open();
      fDoc.write(
        '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + esc(safeDocTitle) + '</title>' +
        '<style>' + cssText + ' body { background: #fff !important; padding-bottom: 0 !important; font-family: ' + curFont + '; font-size: ' + curPt + 'pt; } .a4-paper { width: 100% !important; min-height: auto !important; margin: 0 !important; padding: 0 !important; box-shadow: none !important; outline: none !important; font-family: ' + curFont + '; font-size: ' + curPt + 'pt; }</style>' +
        '</head><body class="' + esc(doc.body.className) + '">' +
        '<div class="a4-paper">' + paper.innerHTML + '</div>' +
        '</body></html>'
      );
      fDoc.close();

      setTimeout(() => {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
        setTimeout(() => { doc.title = origTitle; }, 1000);
      }, 220);

      if (isPdfMode) {
        showDownloadSuccessModal('Hộp thoại lưu PDF đã mở! Tại mục "Máy in (Destination)", chọn "Lưu dưới dạng PDF (Save as PDF)" rồi bấm Lưu.', [safeDocTitle + '.pdf']);
      }
    }

    const pdfBtn = doc.getElementById('exportPdfBtn');
    pdfBtn.onclick = async () => {
      if (pdfBtn.disabled) return;
      pdfBtn.disabled = true;
      const origHtml = pdfBtn.innerHTML;
      pdfBtn.querySelector('span').textContent = 'Đang tạo PDF...';
      paper.blur();
      hideImgPopover();
      const safePdfName = title.replace(/[\\/:*?"<>|]/g, '_') + '.pdf';
      try {
        if (!win.html2pdf) {
          await new Promise((res, rej) => {
            const sc = doc.createElement('script');
            const cdnHost = ['cdnjs', 'cloudflare', 'com'].join('.');
            sc.src = ('https:' + '//') + cdnHost + '/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
            sc.onload = res;
            sc.onerror = () => rej(new Error('Không tải được bộ tạo PDF (kiểm tra mạng).'));
            doc.head.appendChild(sc);
          });
        }
        const clone = paper.cloneNode(true);
        clone.removeAttribute('contenteditable');
        clone.style.cssText = 'width:190mm;min-height:0 !important;height:auto !important;margin:0;padding:2mm 4mm 0;background:#fff;color:#000;box-shadow:none;outline:none;font-family:' + curFont + ';font-size:' + curPt + 'pt;';
        // Xóa các phần tử ẩn (như Bảng đáp án / Lời giải đang ẩn) & khoảng trắng trống cuối cùng để không bị đẻ thêm trang trắng
        if (doc.body.classList.contains('hide-ans')) clone.querySelectorAll('.ans-box').forEach(el => el.remove());
        if (doc.body.classList.contains('hide-exp')) clone.querySelectorAll('.exp-box').forEach(el => el.remove());
        clone.querySelectorAll('div, p').forEach(el => {
          if (!el.querySelector('img, table, input') && !(el.textContent || '').trim()) el.remove();
        });
        const opt = {
          margin: 8,
          filename: safePdfName,
          image: { type: 'jpeg', quality: 0.96 },
          html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          pagebreak: { mode: ['avoid-all', 'css'] }
        };
        await win.html2pdf().set(opt).from(clone).save();
        showDownloadSuccessModal('Đã xuất file PDF thành công!', [safePdfName]);
      } catch (err) {
        win.alert(err?.message || 'Không thể tạo tệp PDF lúc này.');
      } finally {
        pdfBtn.innerHTML = origHtml;
        pdfBtn.disabled = false;
      }
    };
    doc.getElementById('doPrintBtn').onclick = () => printViaHiddenIframe(false);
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
if (actionGroup && !document.getElementById('qcModalPrintA4Btn')) {
const btn = document.createElement('button');
btn.type = 'button';
btn.id = 'qcModalPrintA4Btn';
btn.className = 'button button-ghost button-wide';
btn.style.cssText = 'margin-top:9px;min-height:40px;border-color:#38bdf8;color:#7dd3fc;font-size:12.5px;font-weight:800';
btn.textContent = '🖨️ Chỉnh sửa & In đề giấy A4 (Tráo mã đề / Word / PDF)';
btn.onclick = openA4PrintWindow;
actionGroup.append(btn);
}
const excelBtn = document.getElementById('classExcelTabBtn');
document.getElementById('qcQuickBarPrintA4Btn')?.remove();
if (excelBtn) {
const quickBtn = document.createElement('button');
quickBtn.type = 'button';
quickBtn.id = 'qcQuickBarPrintA4Btn';
quickBtn.className = 'button button-ghost';
quickBtn.style.cssText = 'min-height:38px;padding:0 14px;border-radius:12px;border-color:#f59e0b;color:#fcd34d;font-size:13px;font-weight:800';
quickBtn.textContent = '🖨️ In đề A4';
quickBtn.style.position = 'relative';
quickBtn.style.zIndex = '60';
quickBtn.style.pointerEvents = 'auto';
quickBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); openA4PrintWindow(); };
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