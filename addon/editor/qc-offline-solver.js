(function () {
  if (window.__qcAnswerSheetParserReady) return;
  window.__qcAnswerSheetParserReady = true;

  function parseFlexibleAnswerSheet(rawText, totalQuestions) {
    const txt = String(rawText || '').replace(/\r/g, '').trim();
    const mcq = {};
    const tf = {};
    const sh = {};
    let parsedCount = 0;

    for (const m of txt.matchAll(/(?:Câu\s*)?(\d{1,4})\s*[:.\-–)]?\s*([ĐđSsTtFf](?:[\s,;/|+\-–]*[ĐđSsTtFf]){3})(?![a-zA-ZÀ-ỹ0-9])/gi)) {
      const qNum = Number(m[1]);
      const marks = m[2].match(/[ĐđSsTtFf]/g) || [];
      if (marks.length === 4 && !(qNum in tf)) {
        tf[qNum] = marks.map((c) => c.toUpperCase() === 'Đ' || c.toUpperCase() === 'T');
        parsedCount++;
      }
    }

    const numberedMcq = [...txt.matchAll(/(?:Câu\s*)?(\d{1,4})\s*[:.=?\-–)]?\s*([A-D])(?![a-zA-ZÀ-ỹ0-9])/gi)];
    if (numberedMcq.length > 0) {
      numberedMcq.forEach((m) => {
        const qNum = Number(m[1]);
        if (!(qNum in mcq) && !(qNum in tf)) {
          mcq[qNum] = m[2].toUpperCase().charCodeAt(0) - 65;
          parsedCount++;
        }
      });
    } else {
      const pureLettersOnly = txt.replace(/[\s|,;.\-–/]+/g, '');
      if (/^[A-Da-d]{2,}$/.test(pureLettersOnly)) {
        pureLettersOnly.split('').forEach((ch, idx) => {
          mcq[idx + 1] = ch.toUpperCase().charCodeAt(0) - 65;
          parsedCount++;
        });
      }
    }

    for (const m of txt.matchAll(/(?:^|[\n|;])\s*(?:Câu\s*)?(\d{1,4})\s*[:.=)\-–]\s*([+\-−]?\d+(?:[.,/]\d+)?)\s*(?=$|[\n|;])/g)) {
      const qNum = Number(m[1]);
      if (!(qNum in mcq) && !(qNum in tf) && !(qNum in sh)) {
        sh[qNum] = m[2].replace('−', '-').trim();
        parsedCount++;
      }
    }

    const extraCount = Math.max(0, parsedCount - totalQuestions);
    return { mcq, tf, sh, parsedCount, extraCount };
  }

  const enhanceMissingAnswerModal = () => {
    const applyBtn = document.getElementById('qcMissApply');
    const ta = document.getElementById('qcMissAnsText');
    if (!applyBtn || !ta || applyBtn.dataset.qcFlexReady === '1') return;
    applyBtn.dataset.qcFlexReady = '1';

    let initQs = [];
    try { if (typeof pendingJsonQuestions !== 'undefined' && Array.isArray(pendingJsonQuestions)) initQs = pendingJsonQuestions; } catch (err) {}
    const missingNums = initQs
      .map((q, idx) => (q && (q.missingAnswer || (q.type === 'short' && !String(q.answer || '').trim()))) ? (idx + 1) : 0)
      .filter(Boolean);

    if (missingNums.length && !document.getElementById('qcMissDetailBadge')) {
      const badge = document.createElement('div');
      badge.id = 'qcMissDetailBadge';
      badge.style.cssText = 'padding:8px 11px;border-radius:10px;border:1px solid rgba(245,158,11,.42);background:rgba(245,158,11,.11);color:#fde68a;font-size:12.5px;line-height:1.5';
      const labels = missingNums.map((n) => 'Câu ' + n);
      badge.innerHTML = '<b>Chưa có đáp án ở:</b> ' + labels.join(', ');
      ta.insertAdjacentElement('beforebegin', badge);
    }

    ta.placeholder = missingNums.length
      ? `Nhập theo số câu (${missingNums.slice(0, 3).map((n) => n + 'A').join(' ')}...) hoặc nhập liền ${missingNums.length} chữ cái cho riêng các câu thiếu`
      : 'Hỗ trợ mọi kiểu: 1A2B3C · 1.A 2.B · ABABAB · 1. Đ-S-Đ-S · 1. 12,5';

    applyBtn.addEventListener('click', (e) => {
      const raw = ta.value || '';
      if (!raw.trim()) return;
      let qs = [];
      try { if (typeof pendingJsonQuestions !== 'undefined' && Array.isArray(pendingJsonQuestions)) qs = pendingJsonQuestions; } catch (err) {}
      if (!qs.length) return;

      e.preventDefault();
      e.stopImmediatePropagation();

      const curMissing = qs
        .map((q, idx) => (q && (q.missingAnswer || (q.type === 'short' && !String(q.answer || '').trim()))) ? (idx + 1) : 0)
        .filter(Boolean);

      // Nếu người dùng nhập chuỗi chữ cái không số (vd: ABCDE) khớp đúng số câu đang thiếu -> gán thẳng cho các câu thiếu
      const pureLetters = raw.replace(/[\s|,;.\-–/]+/g, '');
      const hasAnyDigits = /\d/.test(raw);
      let { mcq, tf, sh, extraCount } = parseFlexibleAnswerSheet(raw, qs.length);
      if (!hasAnyDigits && /^[A-Da-d]+$/.test(pureLetters) && curMissing.length > 0 && pureLetters.length === curMissing.length) {
        mcq = {};
        pureLetters.split('').forEach((ch, i) => {
          mcq[curMissing[i]] = ch.toUpperCase().charCodeAt(0) - 65;
        });
        extraCount = 0;
      }

      let matched = 0;
      qs.forEach((q, idx) => {
        const n = idx + 1;
        if (q.type === 'multiple' && Number.isInteger(mcq[n]) && mcq[n] < (q.options?.length || 0)) {
          q.answer = mcq[n];
          q.missingAnswer = false;
          matched++;
        } else if (q.type === 'truefalse' && Array.isArray(tf[n]) && Array.isArray(q.statements)) {
          q.statements.forEach((st, si) => { if (si < tf[n].length) st.correct = tf[n][si]; });
          q.missingAnswer = false;
          matched++;
        } else if (q.type === 'short' && sh[n]) {
          q.answer = sh[n];
          q.missingAnswer = false;
          matched++;
        }
      });

      ta.value = '';
      document.getElementById('qcMissSkip')?.click();
      if (typeof toast === 'function') {
        const extraMsg = extraCount > 0 ? ' (đã bỏ qua ' + extraCount + ' đáp án thừa)' : '';
        toast('Đã ghép đáp án cho ' + matched + ' câu' + extraMsg + '.');
      }
    }, true);
  };

  const boot = () => {
    enhanceMissingAnswerModal();
    new MutationObserver(enhanceMissingAnswerModal).observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
