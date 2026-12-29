/**
 * Quiz Craft Addon: Chế độ Thẻ ghi nhớ (Flashcard 3D) & Luyện câu từng sai
 * File: scripts/addon/qc-flashcard-practice.js
 */
(function () {
  'use strict';

  const WRONG_STORE_KEY = 'qc-wrong-history-v1';
  let fcOpen = false, fcIndex = 0, fcFlipped = false, fcOnlyWrong = false;

  const getWrongSet = () => {
    try {
      const pid = (typeof activeProjectId !== 'undefined' && activeProjectId) || 'default';
      const all = JSON.parse(localStorage.getItem(WRONG_STORE_KEY) || '{}');
      return new Set(Array.isArray(all[pid]) ? all[pid] : []);
    } catch (e) { return new Set(); }
  };

  const saveWrongSet = (setObj) => {
    try {
      const pid = (typeof activeProjectId !== 'undefined' && activeProjectId) || 'default';
      const all = JSON.parse(localStorage.getItem(WRONG_STORE_KEY) || '{}');
      all[pid] = [...setObj];
      localStorage.setItem(WRONG_STORE_KEY, JSON.stringify(all));
    } catch (e) {}
  };

  // Tự động ghi nhận câu làm sai ở màn hình kết quả (wrongReviewList)
  const scanWrongQuestions = () => {
    const qArr = (typeof questions !== 'undefined' && Array.isArray(questions)) ? questions : [];
    if (!qArr.length) return;
    const wrongCard = document.getElementById('wrongReview');
    if (!wrongCard || wrongCard.hidden) return;
    const wrongTexts = [...wrongCard.querySelectorAll('.wrong-item strong')].map(el => el.textContent.trim());
    if (!wrongTexts.length) return;
    const wSet = getWrongSet();
    qArr.forEach(q => {
      if (q.prompt && wrongTexts.some(wt => wt.includes(q.prompt.slice(0, 40)))) wSet.add(String(q.id));
    });
    saveWrongSet(wSet);
    syncFlashcardBtn();
  };

  const getDeck = () => {
    const qArr = (typeof questions !== 'undefined' && Array.isArray(questions)) ? questions : [];
    if (!fcOnlyWrong) return qArr;
    const wSet = getWrongSet();
    const filtered = qArr.filter(q => wSet.has(String(q.id)));
    return filtered.length ? filtered : qArr;
  };

  const formatAnswerBack = (q) => {
    if (!q) return '';
    if (q.type === 'multiple') {
      const idx = Number(q.answer) || 0;
      const letter = ['A', 'B', 'C', 'D'][idx] || 'A';
      return `Đáp án đúng: ${letter}. ${(q.options && q.options[idx]) || ''}`;
    }
    if (q.type === 'truefalse') {
      return (q.statements || []).map((s, i) => `${['a', 'b', 'c', 'd'][i]}) ${s.correct ? 'ĐÚNG' : 'SAI'} — ${s.text}`).join('\n');
    }
    return `Đáp án: ${q.answer || '(Tự luận — xem gợi ý bên dưới)'}`;
  };

  function renderFlashcardStage() {
    const host = document.getElementById('qcFlashcardHost');
    if (!host) return;
    const deck = getDeck();
    if (!deck.length) {
      host.innerHTML = '<div class="empty-state"><h3>Chưa có câu hỏi để lật thẻ</h3></div>';
      return;
    }
    if (fcIndex >= deck.length) fcIndex = 0;
    if (fcIndex < 0) fcIndex = deck.length - 1;
    const q = deck[fcIndex];
    const wSet = getWrongSet();
    const isMarkedWrong = wSet.has(String(q.id));

    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        <div style="display:flex;align-items:center;gap:8px">
          <span class="count-pill">Thẻ ${fcIndex + 1} / ${deck.length}</span>
          ${wSet.size ? `<button type="button" id="qcFcFilterWrongBtn" class="button ${fcOnlyWrong ? 'button-primary' : 'button-ghost'}" style="min-height:34px;padding:0 12px;font-size:12px">🎯 Chỉ ôn câu hay sai (${wSet.size})</button>` : ''}
        </div>
        <button type="button" id="qcFcCloseBtn" class="button button-ghost" style="min-height:34px;padding:0 12px;font-size:12px">✕ Thoát Flashcard</button>
      </div>
      <div id="qcFcCardBox" style="min-height:250px;padding:26px 22px;border-radius:20px;border:1.5px solid ${fcFlipped ? '#34d399' : 'var(--primary,#38bdf8)'};background:${fcFlipped ? 'linear-gradient(160deg,rgba(16,185,129,.14),var(--surface))' : 'var(--surface)'};box-shadow:var(--shadow);cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;gap:16px;transition:all .22s ease">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:800;color:${fcFlipped ? '#6ee7b7' : 'var(--primary)'}">
          <span>${fcFlipped ? '✅ MẶT SAU · ĐÁP ÁN & GIẢI THÍCH' : '🃏 MẶT TRƯỚC · CÂU HỎI (Bấm vào thẻ để lật)'}</span>
          <span>${isMarkedWrong ? '⚠️ Từng làm sai' : ''}</span>
        </div>
        <div style="font-size:16px;line-height:1.65;white-space:pre-line;font-weight:${fcFlipped ? '750' : '600'}">${fcFlipped ? formatAnswerBack(q) : (q.prompt || '(Câu hỏi hình ảnh)')}</div>
        ${fcFlipped && q.explanation ? `<div style="padding:10px 13px;border-radius:12px;background:var(--paper);border:1px solid var(--line);font-size:13px;color:var(--muted);line-height:1.55">💡 <b>Giải thích:</b> ${q.explanation}</div>` : '<div style="font-size:12px;color:var(--muted);text-align:center">👆 Nhấn vào thẻ hoặc phím Space để lật</div>'}
      </div>
      <div style="display:grid;grid-template-columns:1fr auto 1fr;gap:10px;margin-top:14px">
        <button type="button" id="qcFcPrevBtn" class="button button-ghost">← Thẻ trước</button>
        <button type="button" id="qcFcMarkBtn" class="button button-ghost" style="border-color:#f59e0b;color:#fbbf24">${isMarkedWrong ? '✓ Đã thuộc (Bỏ đánh dấu)' : '⭐ Đánh dấu cần ôn'}</button>
        <button type="button" id="qcFcNextBtn" class="button button-primary">Thẻ sau →</button>
      </div>
    `;

    host.querySelector('#qcFcCardBox').onclick = () => { fcFlipped = !fcFlipped; renderFlashcardStage(); };
    host.querySelector('#qcFcPrevBtn').onclick = () => { fcIndex--; fcFlipped = false; renderFlashcardStage(); };
    host.querySelector('#qcFcNextBtn').onclick = () => { fcIndex++; fcFlipped = false; renderFlashcardStage(); };
    host.querySelector('#qcFcCloseBtn').onclick = () => toggleFlashcardMode(false);
    host.querySelector('#qcFcFilterWrongBtn')?.addEventListener('click', () => { fcOnlyWrong = !fcOnlyWrong; fcIndex = 0; fcFlipped = false; renderFlashcardStage(); });
    host.querySelector('#qcFcMarkBtn').onclick = () => {
      const s = getWrongSet();
      if (s.has(String(q.id))) s.delete(String(q.id));
      else s.add(String(q.id));
      saveWrongSet(s);
      renderFlashcardStage();
    };
  }

  function toggleFlashcardMode(forceState) {
    fcOpen = typeof forceState === 'boolean' ? forceState : !fcOpen;
    const quizWrap = document.querySelector('#quizView .quiz-wrap');
    if (!quizWrap) return;
    let host = document.getElementById('qcFlashcardHost');
    if (!host) {
      host = document.createElement('div');
      host.id = 'qcFlashcardHost';
      quizWrap.prepend(host);
    }
    [...quizWrap.children].forEach(ch => {
      if (ch.id !== 'qcFlashcardHost') ch.style.display = fcOpen ? 'none' : '';
    });
    host.hidden = !fcOpen;
    if (fcOpen) { fcFlipped = false; renderFlashcardStage(); }
  }

  function syncFlashcardBtn() {
    const topRight = document.querySelector('#quizView .quiz-topline .right');
    if (!topRight || document.getElementById('qcOpenFlashcardBtn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'qcOpenFlashcardBtn';
    btn.className = 'explanation-toggle';
    btn.style.cssText = 'border-color:var(--primary);color:var(--primary);font-weight:800';
    btn.textContent = '🃏 Lật thẻ Flashcard';
    btn.onclick = () => toggleFlashcardMode();
    topRight.prepend(btn);
  }

  document.addEventListener('keydown', (e) => {
    if (!fcOpen) return;
    if (e.code === 'Space') { e.preventDefault(); fcFlipped = !fcFlipped; renderFlashcardStage(); }
    else if (e.key === 'ArrowRight') { fcIndex++; fcFlipped = false; renderFlashcardStage(); }
    else if (e.key === 'ArrowLeft') { fcIndex--; fcFlipped = false; renderFlashcardStage(); }
    else if (e.key === 'Escape') { toggleFlashcardMode(false); }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncFlashcardBtn);
  else syncFlashcardBtn();
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-tab="quiz"], #submitBtn, #nextBtn')) {
      setTimeout(() => { syncFlashcardBtn(); scanWrongQuestions(); }, 120);
    }
  });
})();
