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

  const questionUtils = window.QCStudyQuestionUtils;
  const escapeHtml = (value) => questionUtils?.escapeHtml
    ? questionUtils.escapeHtml(value)
    : String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

  function extractReviewCards(projectId, suppliedQuestions) {
    let source = Array.isArray(suppliedQuestions) ? suppliedQuestions : null;
    if (!source) {
      try {
        const projs = JSON.parse(localStorage.getItem('quiz_craft_projects_v1') || '[]');
        const found = Array.isArray(projs) ? projs.find(p => String(p.id) === String(projectId)) : null;
        if (found && Array.isArray(found.questions)) source = found.questions;
      } catch (_) {}
    }

    if (source) {
      const cards = source.map((q, idx) => {
        if (!q || typeof q !== 'object') return null;
        const prompt = questionUtils?.getPrompt ? questionUtils.getPrompt(q) : String(q.prompt || q.question || q.text || q.title || '').trim();
        const explain = questionUtils?.toText
          ? questionUtils.toText(q.explanation ?? q.explain ?? q.note)
          : String(q.explanation || q.explain || q.note || '');

        const questionType = String(q.type || '').toLowerCase();
        const tfList = [q.statements, q.assertions, q.tfStatements].find(list => Array.isArray(list) && list.length)
          || (['tf', 'truefalse', 'true_false', 'dungsai'].includes(questionType) && Array.isArray(q.options) ? q.options : null);
        if (Array.isArray(tfList) && tfList.length) {
          const correctLines = [];
          let allStatementsAnswered = true;
          tfList.forEach(statement => {
            const rawCorrect = statement && typeof statement === 'object'
              ? (statement.correct ?? statement.isCorrect ?? statement.is_correct ?? statement.answer)
              : undefined;
            const statementText = questionUtils?.toText
              ? questionUtils.toText(statement)
              : (typeof statement === 'string' ? statement : String(statement?.text || statement?.statement || statement?.label || ''));
            const booleanAnswer = questionUtils?.toBoolean
              ? questionUtils.toBoolean(rawCorrect)
              : (rawCorrect === true || String(rawCorrect).toLowerCase() === 'true' ? true
                : rawCorrect === false || String(rawCorrect).toLowerCase() === 'false' ? false : null);
            if (booleanAnswer === null || !statementText) allStatementsAnswered = false;
            if (booleanAnswer !== null && statementText) {
              correctLines.push((booleanAnswer ? 'ĐÚNG — ' : 'SAI — ') + statementText);
            }
          });
          if (prompt && allStatementsAnswered && correctLines.length) return { prompt, correctLines, explain, isTrueFalse: true };
          return null;
        }

        const options = questionUtils?.getOptionTexts
          ? questionUtils.getOptionTexts(q)
          : (Array.isArray(q.options) ? q.options.map(o => typeof o === 'object' ? String(o.text || o.label || '') : String(o)).filter(Boolean) : []);
        const answerValue = q.answer ?? q.sampleAnswer ?? q.sample_answer ?? q.modelAnswer ?? q.model_answer ?? q.correctAnswer ?? q.correct;
        const isShort = ['short', 'shortanswer', 'short_answer', 'short-answer', 'text', 'essay', 'fill', 'fill_blank'].includes(String(q.type || '').toLowerCase())
          || (!options.length && answerValue !== undefined && answerValue !== null && answerValue !== '');
        if (isShort) {
          const answerText = questionUtils?.toText ? questionUtils.toText(answerValue) : String(answerValue ?? '').trim();
          return prompt && answerText ? { prompt, correctLines: [answerText], explain, isMultiTrue: false } : null;
        }

        const normalized = questionUtils?.normalizeMcqQuestion ? questionUtils.normalizeMcqQuestion(q, idx) : null;
        if (normalized) {
          return {
            prompt: normalized.prompt,
            correctLines: [normalized.options[normalized.answer]],
            explain: normalized.explanation,
            isMultiTrue: false
          };
        }
        return null;
      }).filter(Boolean);

      if (cards.length) return cards;
      return String(projectId || '').startsWith('demo-') ? getFallbackCards().map(c => ({ ...c })) : [];
    }

    return String(projectId || '').startsWith('demo-')
      ? getFallbackCards().map(c => ({ ...c }))
      : [];
  }

  // Mở chế độ Thẻ Lật Ôn Tập 3D
  window.__qcStartDuoFlashcards = function (stage) {
    stage = stage && typeof stage === 'object' ? stage : {};
    let sourceQuestions = Array.isArray(stage.questions) ? stage.questions : null;
    if (!sourceQuestions && stage.id) {
      try {
        const projects = JSON.parse(localStorage.getItem('quiz_craft_projects_v1') || '[]');
        const sourceProject = Array.isArray(projects) ? projects.find(project => String(project.id) === String(stage.id)) : null;
        if (Array.isArray(sourceProject?.questions)) sourceQuestions = sourceProject.questions;
      } catch (_) {}
    }
    const sourceStage = { ...stage, questions: Array.isArray(sourceQuestions) ? sourceQuestions.slice() : sourceQuestions };
    const originalCards = extractReviewCards(stage.id, sourceQuestions).map(card => ({ ...card, correctLines: card.correctLines.slice() }));
    let cards = originalCards.map(card => ({ ...card, correctLines: card.correctLines.slice() }));
    if (!cards.length) {
      const message = 'Chặng này chưa có câu hỏi hoặc đáp án hợp lệ để ôn bằng Flashcard.';
      if (typeof window.__qcStudyToast === 'function') window.__qcStudyToast(message, 'warn');
      else if (typeof window.alert === 'function') window.alert(message);
      return;
    }
    let idx = 0;
    let isFlipped = false;
    let reviewAgain = [];
    let mastered = [];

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
      if (confirmingExit || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return;
      if (e.key === 'Escape') confirmCloseCards();
      else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        toggleFlipSmooth();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (idx < cards.length - 1) { idx += 1; isFlipped = false; renderCard(); }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (idx > 0) { idx -= 1; isFlipped = false; renderCard(); }
      }
    };
    document.addEventListener('keydown', onKey);

    function closeCards() {
      document.removeEventListener('keydown', onKey);
      overlay.remove();
    }

    function markCard(known) {
      if (idx >= cards.length) return;
      const item = cards[idx];
      (known ? mastered : reviewAgain).push(item);
      idx += 1;
      isFlipped = false;
      if (idx >= cards.length) renderSummary();
      else renderCard();
    }

    function renderSummary() {
      overlay.innerHTML =
        '<div class="duo-play-shell is-summary"><section class="fc-summary-card">' +
          '<p class="fc-summary-kicker">KẾT QUẢ ÔN THẺ</p>' +
          '<h2>Đã hoàn thành lượt ôn tập</h2>' +
          '<div class="fc-summary-stats"><div><strong>' + mastered.length + '</strong><span>Đã nắm</span></div><div><strong>' + reviewAgain.length + '</strong><span>Cần xem lại</span></div></div>' +
          '<div class="fc-summary-actions">' +
            '<button type="button" id="fcRestartBtn" class="st-btn fc-summary-restart">↻ Ôn lại</button>' +
            '<button type="button" id="fcTakeTestBtn" class="st-btn fc-summary-test">📝 Vào thi</button>' +
            '<button type="button" id="fcCloseSummaryBtn" class="st-btn fc-summary-home">← Về lộ trình</button>' +
          '</div>' +
        '</section></div>';
      overlay.querySelector('#fcRestartBtn')?.addEventListener('click', () => {
        cards = originalCards.map(card => ({ ...card, correctLines: card.correctLines.slice() }));
        reviewAgain = [];
        mastered = [];
        idx = 0;
        isFlipped = false;
        renderCard();
      });
      overlay.querySelector('#fcTakeTestBtn')?.addEventListener('click', () => {
        if (!Array.isArray(sourceStage.questions) || !sourceStage.questions.length ||
            typeof window.__qcStartDuoLesson !== 'function') {
          const message = 'Không tìm thấy dữ liệu đề gốc hoặc chức năng tổ chức bài thi hiện không khả dụng.';
          if (typeof window.__qcStudyToast === 'function') window.__qcStudyToast(message, 'warn');
          else if (typeof window.alert === 'function') window.alert(message);
          return;
        }
        closeCards();
        window.__qcStartDuoLesson(sourceStage);
      });
      overlay.querySelector('#fcCloseSummaryBtn')?.addEventListener('click', closeCards);
    }

    function renderCard() {
      const item = cards[idx];
      const pct = Math.round(((idx + 1) / cards.length) * 100);

      const answersHtml = item.correctLines.map(line =>
        '<div class="fc-ans-item"><span class="fc-ans-dot">' + (item.isTrueFalse ? '↔️' : '✅') + '</span><span>' + escapeHtml(line) + '</span></div>'
      ).join('');

      const explainHtml = item.explain
        ? '<div class="fc-explain-note"><strong>' + escapeHtml(t('study.remember', 'Ghi nhớ')) + ':</strong> ' + escapeHtml(item.explain) + '</div>'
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
              '<span style="font-size:12px;color:var(--muted)">' + t('study.cardInstruction', 'Space để lật · Vuốt trái: Chưa chắc lắm · Vuốt phải: Đã chắc chắn · ←/→ để chuyển thẻ.') + '</span>' +
            '</div>' +
            '<div class="fc-scene">' +
              '<div class="fc-card' + (isFlipped ? ' is-flipped' : '') + '" id="fcFlipCard">' +
                '<div class="fc-face fc-front">' +
                  '<div class="fc-side-tag">' + t('study.questionSide', 'CÂU HỎI') + '</div>' +
                  '<h2 class="fc-prompt-text">' + escapeHtml(item.prompt) + '</h2>' +
                  '<div class="fc-tap-hint">' + t('study.tapAnswer', 'Chạm để xem đáp án') + '</div>' +
                '</div>' +
                '<div class="fc-face fc-back">' +
                  '<div class="fc-side-tag is-back">' + (item.isTrueFalse ? 'ĐÁP ÁN ĐÚNG / SAI' : (item.isMultiTrue ? t('study.correctIdeas', 'CÁC Ý ĐÚNG CẦN NHỚ') : t('study.correctAnswerLabel', 'ĐÁP ÁN ĐÚNG'))) + '</div>' +
                  '<div class="fc-ans-list">' + answersHtml + '</div>' +
                  explainHtml +
                  '<div class="fc-tap-hint">' + t('study.tapQuestion', 'Chạm để xem lại câu hỏi') + '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="fc-nav-bar">' +
              '<button type="button" id="fcReviewBtn" class="st-btn fc-review-btn">← Xem xét lại</button>' +
              '<button type="button" id="fcFlipBtn" class="st-btn" style="border-color:var(--primary);color:var(--primary)">' + t('study.flipCard', 'Lật thẻ') + '</button>' +
              '<button type="button" id="fcKnownBtn" class="st-btn st-btn-primary fc-known-btn">Đã nắm →</button>' +
              '<button type="button" id="fcShuffleBtn" class="st-btn fc-shuffle-btn">Đảo thẻ</button>' +
            '</div>' +
          '</main>' +
        '</div>';

      overlay.insertAdjacentHTML('afterbegin', '<div class="fc-swipe-feedback" id="fcSwipeFeedback" aria-hidden="true"><div class="fc-swipe-half is-left"><strong>Chưa chắc lắm</strong></div><div class="fc-swipe-half is-right"><strong>Đã chắc chắn</strong></div></div>');
      overlay.querySelector('#fcCloseBtn')?.addEventListener('click', confirmCloseCards);
      const flipCard = overlay.querySelector('#fcFlipCard');
      const feedback = overlay.querySelector('#fcSwipeFeedback');
      let swipeStartX = 0;
      let swipeStartY = 0;
      let swipeDeltaX = 0;
      let activePointer = null;
      let didSwipe = false;
      let swipeLocked = false;
      const clearSwipeFeedback = () => {
        if (feedback) feedback.classList.remove('is-left-active', 'is-right-active');
      };
      flipCard?.addEventListener('click', () => {
        if (didSwipe) { didSwipe = false; return; }
        if (!swipeLocked) toggleFlipSmooth();
      });
      flipCard?.addEventListener('pointerdown', (event) => {
        if (swipeLocked || (event.pointerType === 'mouse' && event.button !== 0)) return;
        activePointer = event.pointerId;
        swipeStartX = event.clientX;
        swipeStartY = event.clientY;
        swipeDeltaX = 0;
        didSwipe = false;
        flipCard.classList.add('is-dragging');
        try { flipCard.setPointerCapture(event.pointerId); } catch (_) {}
      });
      flipCard?.addEventListener('pointermove', (event) => {
        if (activePointer !== event.pointerId || swipeLocked) return;
        const dx = event.clientX - swipeStartX;
        const dy = event.clientY - swipeStartY;
        if (Math.abs(dy) > Math.abs(dx) * 1.15 && Math.abs(dy) > 12) return;
        swipeDeltaX = dx;
        if (Math.abs(dx) > 5) {
          didSwipe = true;
          flipCard.style.transform = (isFlipped ? 'rotateY(180deg) ' : '') + 'translateX(' + dx + 'px) rotateZ(' + (dx * 0.035) + 'deg)';
          if (feedback) {
            feedback.classList.toggle('is-left-active', dx < -5);
            feedback.classList.toggle('is-right-active', dx > 5);
          }
        }
      });
      const finishSwipe = async (event) => {
        if (activePointer !== event.pointerId) return;
        activePointer = null;
        if (!didSwipe) {
          flipCard.classList.remove('is-dragging');
          clearSwipeFeedback();
          return;
        }
        const threshold = Math.max(82, Math.min(135, flipCard.getBoundingClientRect().width * 0.22));
        if (Math.abs(swipeDeltaX) >= threshold) {
          swipeLocked = true;
          const direction = swipeDeltaX < 0 ? -1 : 1;
          flipCard.style.transform = (isFlipped ? 'rotateY(180deg) ' : '') + 'translateX(' + (direction * (window.innerWidth + 160)) + 'px) rotateZ(' + (direction * 18) + 'deg)';
          flipCard.style.opacity = '0';
          await new Promise(resolve => setTimeout(resolve, 270));
          markCard(direction > 0);
          swipeLocked = false;
        } else {
          flipCard.style.transform = '';
          flipCard.style.opacity = '';
          flipCard.classList.remove('is-dragging');
          clearSwipeFeedback();
          setTimeout(() => { didSwipe = false; }, 0);
        }
      };
      flipCard?.addEventListener('pointerup', finishSwipe);
      flipCard?.addEventListener('pointercancel', () => {
        activePointer = null;
        flipCard.style.transform = '';
        flipCard.style.opacity = '';
        flipCard.classList.remove('is-dragging');
        clearSwipeFeedback();
        didSwipe = false;
      });
      overlay.querySelector('#fcFlipBtn')?.addEventListener('click', toggleFlipSmooth);
      overlay.querySelector('#fcReviewBtn')?.addEventListener('click', () => markCard(false));
      overlay.querySelector('#fcKnownBtn')?.addEventListener('click', () => markCard(true));
      overlay.querySelector('#fcShuffleBtn')?.addEventListener('click', () => {
        for (let i = cards.length - 1; i > idx; i--) {
          const j = idx + Math.floor(Math.random() * (i - idx + 1));
          [cards[i], cards[j]] = [cards[j], cards[i]];
        }
        renderCard();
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
              '<strong style="display:block;font-size:16.5px;line-height:1.35;margin-top:2px">' + escapeHtml(stage.title || 'Thử thách học tập') + '</strong>' +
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