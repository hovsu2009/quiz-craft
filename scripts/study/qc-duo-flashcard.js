/* Quiz Craft — Hộp Thoại Chọn Chế Độ & Thẻ Lật Ôn Tập 3D (Flashcards) */
(function initDuoFlashcardEngine() {
  const t = (key, fallback, values) => typeof window.qcStudyT === 'function' ? window.qcStudyT(key, fallback, values) : String(fallback).replace(/\{(\w+)\}/g, (_, name) => values?.[name] ?? '');
  function getFallbackCards() {
    return [
    {
      prompt: t('study.demo.q1', 'Đâu là cách quan trọng nhất để duy trì chuỗi ngày học?'),
      correctLines: [t('study.demo.q1a', 'Hoàn thành ít nhất một thử thách mỗi ngày')],
      explain: t('study.demo.q1e', 'Hoàn thành một thử thách mỗi ngày giúp duy trì chuỗi học tập.')
    },
    {
      prompt: t('study.demo.q2', 'Điều gì xảy ra khi bạn trả lời sai một câu trong bài luyện tập?'),
      correctLines: [t('study.demo.q2b', 'Câu hỏi được chuyển xuống cuối hàng đợi để luyện lại')],
      explain: t('study.demo.q2e', 'Câu trả lời sai được đưa về cuối hàng đợi để bạn có cơ hội luyện lại.')
    },
    {
      prompt: t('study.demo.q3', 'Điểm kinh nghiệm (XP) tích lũy được dùng để làm gì?'),
      correctLines: [t('study.demo.q3a', 'Thăng hạng giải đấu và cạnh tranh trên bảng xếp hạng lớp')],
      explain: t('study.demo.q3e', 'XP giúp bạn thăng hạng từ Đồng lên Bạc, Vàng và Kim Cương.')
    }
    ];
  }

  function extractReviewCards(projectId) {
    try {
      const projs = JSON.parse(localStorage.getItem('quiz_craft_projects_v1') || '[]');
      const found = projs.find(p => String(p.id) === String(projectId));
      if (found && Array.isArray(found.questions) && found.questions.length) {
        const cards = found.questions.map(q => {
          const prompt = q.question || q.text || q.prompt || q.title || '';
          const explain = q.explanation || q.explain || q.note || '';
          let correctLines = [];

          // 1. Dạng câu hỏi Đúng / Sai nhiều ý (True/False statements)
          const tfList = q.statements || q.tfStatements || (q.type === 'tf' && Array.isArray(q.options) ? q.options : null);
          if (Array.isArray(tfList) && tfList.length) {
            tfList.forEach(st => {
              const isTrue = st.correct === true || st.isCorrect === true || st.answer === true || String(st.answer).toLowerCase() === 'true';
              const stText = typeof st === 'string' ? st : (st.text || st.statement || st.label || '');
              if (isTrue && stText) {
                correctLines.push(stText);
              }
            });
            if (!correctLines.length) {
              correctLines.push('(Tất cả các phát biểu trong câu này đều Sai)');
            }
            return { prompt, correctLines, explain, isMultiTrue: true };
          }

          // 2. Dạng câu hỏi Trả lời ngắn / Điền từ
          if (q.type === 'short' || q.type === 'text' || (!Array.isArray(q.options) && typeof q.answer === 'string' && q.answer.length > 1)) {
            if (q.answer) correctLines.push(String(q.answer));
            return { prompt, correctLines, explain, isMultiTrue: false };
          }

          // 3. Dạng Trắc nghiệm 1 đáp án đúng (MCQ)
          let opts = [];
          if (Array.isArray(q.options)) {
            opts = q.options.map(o => typeof o === 'string' ? o : (o.text || o.label || String(o)));
          } else if (q.choices && typeof q.choices === 'object') {
            opts = Object.values(q.choices);
          } else {
            opts = [q.a, q.b, q.c, q.d].filter(Boolean);
          }

          let ansIdx = 0;
          if (typeof q.answer === 'number') ansIdx = q.answer;
          else if (typeof q.correctIndex === 'number') ansIdx = q.correctIndex;
          else if (typeof q.correct === 'number') ansIdx = q.correct;
          else if (typeof q.answer === 'string') {
            const letter = q.answer.trim().toUpperCase();
            const map = { A: 0, B: 1, C: 2, D: 3 };
            ansIdx = map[letter] !== undefined ? map[letter] : Math.max(0, opts.findIndex(o => o.trim() === q.answer.trim()));
          }

          if (opts[ansIdx]) correctLines.push(opts[ansIdx]);
          return { prompt, correctLines, explain, isMultiTrue: false };
        }).filter(c => c.prompt && c.correctLines.length);

        if (cards.length) return cards;
      }
    } catch (_) {}
    return getFallbackCards().map(c => ({ ...c }));
  }

  // Mở chế độ Thẻ Lật Ôn Tập 3D
  window.__qcStartDuoFlashcards = function (stage) {
    const cards = extractReviewCards(stage.id);
    let idx = 0;
    let isFlipped = false;

    const overlay = document.createElement('div');
    overlay.className = 'duo-play-overlay';
    document.body.appendChild(overlay);

    let confirmingExit = false;

    function confirmCloseCards() {
      if (confirmingExit) return;
      confirmingExit = true;
      const dlg = document.createElement('div');
      dlg.className = 'st-modal';
      dlg.style.zIndex = '10050';
      dlg.innerHTML =
        '<div class="st-modal-card" style="width:min(100%, 410px);text-align:center">' +
          '<strong style="font-size:18px">' + t('study.exitReviewTitle', 'Bạn muốn kết thúc ôn tập?') + '</strong>' +
          '<p style="margin:0;font-size:13.5px;color:var(--muted);line-height:1.5">' + t('study.exitCardBody', 'Bạn đang ôn tập thẻ. Thoát ngay sẽ đưa bạn về lộ trình.') + '</p>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:6px">' +
            '<button type="button" id="fcExitYes" class="st-btn" style="border-color:rgba(244,63,94,0.5);color:#fb7185">' + t('study.exitNow', 'Rời bài học') + '</button>' +
            '<button type="button" id="fcExitNo" class="st-btn st-btn-primary">' + t('study.continueReview', 'Tiếp tục ôn tập') + '</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(dlg);
      const closeDlg = () => { confirmingExit = false; dlg.remove(); };
      dlg.querySelector('#fcExitNo')?.addEventListener('click', closeDlg);
      dlg.addEventListener('click', (e) => { if (e.target === dlg) closeDlg(); });
      dlg.querySelector('#fcExitYes')?.addEventListener('click', () => {
        closeDlg();
        closeCards();
      });
    }

    function playFlipSound() {
      if (localStorage.getItem('qc_duo_sound_muted_v1') === '1') return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.17);
      } catch (_) {}
    }

    function toggleFlipSmooth() {
      isFlipped = !isFlipped;
      const cardEl = overlay.querySelector('#fcFlipCard');
      if (cardEl) {
        cardEl.classList.toggle('is-flipped', isFlipped);
        playFlipSound();
      } else {
        renderCard();
      }
    }

    const onKey = (e) => {
      if (confirmingExit) return;
      if (e.key === 'Escape') confirmCloseCards();
      else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        toggleFlipSmooth();
      } else if (e.key === 'ArrowRight' && idx < cards.length - 1) {
        idx++;
        isFlipped = false;
        renderCard();
      } else if (e.key === 'ArrowLeft' && idx > 0) {
        idx--;
        isFlipped = false;
        renderCard();
      }
    };
    document.addEventListener('keydown', onKey);

    function closeCards() {
      document.removeEventListener('keydown', onKey);
      overlay.remove();
    }

    function renderCard() {
      const item = cards[idx];
      const pct = Math.round(((idx + 1) / cards.length) * 100);
      const isLast = idx === cards.length - 1;

      const answersHtml = item.correctLines.map(line =>
        '<div class="fc-ans-item"><span class="fc-ans-dot">✅</span><span>' + line + '</span></div>'
      ).join('');

      const explainHtml = item.explain
        ? '<div class="fc-explain-note"><strong>' + t('study.remember', 'Ghi nhớ') + ':</strong> ' + item.explain + '</div>'
        : '';

      overlay.innerHTML =
        '<div class="duo-play-shell">' +
          '<header class="duo-play-top">' +
            '<button type="button" id="fcCloseBtn" class="duo-quit-btn" title="' + t('study.exitReviewTitle', 'Kết thúc ôn tập') + '">✕</button>' +
            '<div class="duo-prog-track"><div class="duo-prog-fill" style="width:' + pct + '%"></div></div>' +
            (window.__qcStudyThemes ? window.__qcStudyThemes.buildSelectHtml() : '') +
          '</header>' +
          '<main class="fc-stage-wrap">' +
            '<div class="fc-top-meta">' +
              '<span class="duo-q-badge">' + t('study.flashcardReview', 'Ôn tập bằng thẻ') + ' · ' + t('study.card', 'Thẻ {current}/{total}', { current: idx + 1, total: cards.length }) + '</span>' +
              '<span style="font-size:12px;color:var(--muted)">' + t('study.cardInstruction', 'Chọn thẻ hoặc nhấn Space để lật.') + '</span>' +
            '</div>' +
            '<div class="fc-scene">' +
              '<div class="fc-card' + (isFlipped ? ' is-flipped' : '') + '" id="fcFlipCard">' +
                '<div class="fc-face fc-front">' +
                  '<div class="fc-side-tag">' + t('study.questionSide', 'CÂU HỎI') + '</div>' +
                  '<h2 class="fc-prompt-text">' + item.prompt + '</h2>' +
                  '<div class="fc-tap-hint">' + t('study.tapAnswer', 'Chạm để xem đáp án') + '</div>' +
                '</div>' +
                '<div class="fc-face fc-back">' +
                  '<div class="fc-side-tag is-back">' + (item.isMultiTrue ? t('study.correctIdeas', 'CÁC Ý ĐÚNG CẦN NHỚ') : t('study.correctAnswerLabel', 'ĐÁP ÁN ĐÚNG')) + '</div>' +
                  '<div class="fc-ans-list">' + answersHtml + '</div>' +
                  explainHtml +
                  '<div class="fc-tap-hint">' + t('study.tapQuestion', 'Chạm để xem lại câu hỏi') + '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="fc-nav-bar">' +
              '<button type="button" id="fcPrevBtn" class="st-btn"' + (idx === 0 ? ' disabled style="opacity:0.45;cursor:not-allowed"' : '') + '>' + t('study.previousCard', 'Thẻ trước') + '</button>' +
              '<button type="button" id="fcFlipBtn" class="st-btn" style="border-color:var(--primary);color:var(--primary)">' + t('study.flipCard', 'Lật thẻ') + '</button>' +
              (isLast
                ? '<button type="button" id="fcStartQuizBtn" class="duo-check-btn is-correct" style="height:44px;min-width:205px">' + t('study.finishReview', 'HOÀN THÀNH ÔN TẬP') + '</button>'
                : '<button type="button" id="fcNextBtn" class="duo-check-btn is-ready" style="height:44px;min-width:150px">' + t('study.nextCard', 'Thẻ tiếp') + '</button>') +
            '</div>' +
          '</main>' +
        '</div>';

      overlay.querySelector('#fcCloseBtn')?.addEventListener('click', confirmCloseCards);
      overlay.querySelector('#fcFlipCard')?.addEventListener('click', toggleFlipSmooth);
      overlay.querySelector('#fcFlipBtn')?.addEventListener('click', toggleFlipSmooth);
      overlay.querySelector('#fcPrevBtn')?.addEventListener('click', () => {
        if (idx > 0) { idx--; isFlipped = false; renderCard(); }
      });
      overlay.querySelector('#fcNextBtn')?.addEventListener('click', () => {
        if (idx < cards.length - 1) { idx++; isFlipped = false; renderCard(); }
      });
      overlay.querySelector('#fcStartQuizBtn')?.addEventListener('click', () => {
        closeCards();
        if (typeof window.__qcOpenStageChoice === 'function') {
          window.__qcOpenStageChoice(stage);
        }
      });
    }

    renderCard();
  };

  // Bảng chọn 2 chế độ khi bấm vào một Thử thách trên bản đồ
  window.__qcOpenStageChoice = function (stage) {
    const overlay = document.createElement('div');
    overlay.className = 'st-modal';
    overlay.style.zIndex = '10010';

    overlay.innerHTML =
      '<div class="st-modal-card" style="width:min(100%, 640px);padding:24px 26px">' +
        '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px">' +
          '<div style="display:flex;align-items:center;gap:13px;min-width:0">' +
            '<div style="width:48px;height:48px;border-radius:15px;background:linear-gradient(135deg,var(--primary),var(--accent));color:#fff;display:grid;place-items:center;font-size:22px;flex:none;box-shadow:0 6px 16px rgba(2,132,199,0.3)">⭐</div>' +
            '<div style="min-width:0">' +
              '<small style="display:block;font-size:11px;font-weight:800;color:var(--primary);text-transform:uppercase;letter-spacing:0.04em">' + t('study.chooseMode', 'CHỌN CÁCH HỌC') + '</small>' +
              '<strong style="display:block;font-size:16.5px;line-height:1.35;margin-top:2px">' + stage.title + '</strong>' +
            '</div>' +
          '</div>' +
          '<button type="button" id="stChoiceClose" class="st-icon-close" title="Đóng">✕</button>' +
        '</div>' +
        '<div class="fc-choice-grid">' +
          '<button type="button" id="stChoiceReview" class="fc-choice-card is-review">' +
            '<div class="fc-choice-ico">🃏</div>' +
            '<div>' +
              '<strong>' + t('study.reviewFirstTitle', 'Ôn trước bằng thẻ') + '</strong>' +
              '<small>' + t('study.reviewFirstCopy', 'Xem nhanh câu hỏi và đáp án qua thẻ lật trước khi làm bài.') + '</small>' +
            '</div>' +
          '</button>' +
          '<button type="button" id="stChoiceStart" class="fc-choice-card is-start">' +
            '<div class="fc-choice-ico">🚀</div>' +
            '<div>' +
              '<strong>' + t('study.startNowTitle', 'Bắt đầu thử thách') + '</strong>' +
              '<small>' + t('study.startNowCopy', 'Làm bài ngay để nhận {xp} XP và duy trì chuỗi ngày học.', { xp: stage.xpReward }) + '</small>' +
            '</div>' +
          '</button>' +
        '</div>' +
      '</div>';
document.body.appendChild(overlay);
const close = () => {
document.removeEventListener('keydown', onEsc);
overlay.remove();
};
const onEsc = (e) => { if (e.key === 'Escape') close(); };
document.addEventListener('keydown', onEsc);
overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
overlay.querySelector('#stChoiceClose')?.addEventListener('click', close);
overlay.querySelector('#stChoiceReview')?.addEventListener('click', () => {
close();
window.__qcStartDuoFlashcards(stage);
});
overlay.querySelector('#stChoiceStart')?.addEventListener('click', () => {
close();
if (typeof window.__qcStartDuoLesson === 'function') {
window.__qcStartDuoLesson(stage);
}
});
};
})();