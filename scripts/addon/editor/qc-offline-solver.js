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

    ta.placeholder = 'Hỗ trợ mọi kiểu: 1A2B3C · 1.A 2.B · ABABAB · 1. Đ-S-Đ-S · 1. 12,5\n(Nếu nhập thừa số câu, hệ thống tự cắt đúng số câu của đề)';

    applyBtn.addEventListener('click', (e) => {
      const raw = ta.value || '';
      if (!raw.trim()) return;
      let qs = [];
      try { if (typeof pendingJsonQuestions !== 'undefined' && Array.isArray(pendingJsonQuestions)) qs = pendingJsonQuestions; } catch (err) {}
      if (!qs.length) return;

      e.preventDefault();
      e.stopImmediatePropagation();

      const { mcq, tf, sh, extraCount } = parseFlexibleAnswerSheet(raw, qs.length);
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
        toast('Đã ghép đáp án cho ' + matched + '/' + qs.length + ' câu' + extraMsg + '.');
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
