/* Quiz Craft — Hộp Thoại Chọn Chế Độ & Thẻ Lật Ôn Tập 3D (Flashcards) */
(function initDuoFlashcardEngine() {
  if (!window.__qcTtsToggleBound) {
    window.__qcTtsToggleBound = true;
    document.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('.qc-read-prompt');
      if (!btn || !('speechSynthesis' in window)) return;
      const isBusy = window.speechSynthesis.speaking || window.speechSynthesis.pending || btn.dataset.qcSpeaking === '1';
      if (isBusy) {
        e.preventDefault();
        e.stopImmediatePropagation();
        try { window.speechSynthesis.cancel(); } catch (_) {}
        document.querySelectorAll('.qc-read-prompt').forEach((el) => {
          el.dataset.qcSpeaking = '0';
          el.classList.remove('is-speaking');
        });
        return;
      }
      document.querySelectorAll('.qc-read-prompt').forEach((el) => {
        el.dataset.qcSpeaking = '0';
        el.classList.remove('is-speaking');
      });
      btn.dataset.qcSpeaking = '1';
      btn.classList.add('is-speaking');
      setTimeout(() => {
        const watcher = setInterval(() => {
          if (!window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
            btn.dataset.qcSpeaking = '0';
            btn.classList.remove('is-speaking');
            clearInterval(watcher);
          }
        }, 200);
      }, 250);
    }, true);
  }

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
    let advancingCard = false;
    let prevPct = 0;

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
      try { if (localStorage.getItem('qc_duo_sound_muted_v1') === '1') return; } catch (_) {}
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

    let lastFlipKeyAt = 0;
    const onKey = (e) => {
      if (e.repeat || confirmingExit || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return;
      if (e.key === 'Escape') {
        confirmCloseCards();
      } else if (e.key === ' ' || e.key === 'Enter') {
        if (Date.now() - lastFlipKeyAt < 380) { e.preventDefault(); return; }
        lastFlipKeyAt = Date.now();
        if (e.target?.closest?.('#fcCloseBtn, #fcReviewBtn, #fcKnownBtn, #fcShuffleBtn, .qc-read-prompt, .fc-deco-yarn')) return;
        e.preventDefault();
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        toggleFlipSmooth();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        animateAndMark(false, -1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        animateAndMark(true, 1);
      }
    };
    document.addEventListener('keydown', onKey);

    function closeCards() {
      document.removeEventListener('keydown', onKey);
      overlay.remove();
    }

    let lastWasReview = false;
    function markCard(known) {
      if (idx >= cards.length) return;
      const item = cards[idx];
      if (known) {
        mastered.push(item);
        lastWasReview = false;
      } else {
        if (!reviewAgain.includes(item)) reviewAgain.push(item);
        cards.push({ ...item, correctLines: item.correctLines.slice() });
        lastWasReview = true;
      }
      idx += 1;
      isFlipped = false;
      if (mastered.length >= originalCards.length || idx >= cards.length) renderSummary();
      else renderCard();
    }

    async function animateAndMark(known, direction) {
      if (advancingCard || idx >= cards.length) return;
      advancingCard = true;
      const cardEl = overlay.querySelector('#fcFlipCard');
      if (cardEl) {
        cardEl.classList.remove('fc-exit-left', 'fc-exit-right', 'is-dragging');
        const curX = parseFloat(cardEl.style.getPropertyValue('--fc-swipe-x')) || 0;
        const curTilt = parseFloat(cardEl.style.getPropertyValue('--fc-swipe-tilt')) || 0;
        const exitX = direction < 0 ? -window.innerWidth * 0.95 : window.innerWidth * 0.95;
        const exitTilt = direction < 0 ? -18 : 18;
        cardEl.style.animation = 'none';
        cardEl.style.transition = 'none';
        cardEl.style.transform = `translate3d(${curX}px, 0px, 0) rotateZ(${curTilt}deg)`;
        if (typeof cardEl.animate === 'function') {
          const anim = cardEl.animate([
            { transform: `translate3d(${curX}px, 0px, 0) rotateZ(${curTilt}deg)` },
            { transform: `translate3d(${exitX}px, 28px, 0) rotateZ(${exitTilt}deg)` }
          ], {
            duration: 580,
            easing: 'cubic-bezier(0.22, 0.68, 0.36, 1)',
            fill: 'forwards'
          });
          await anim.finished.catch(() => {});
        } else {
          await new Promise(r => setTimeout(r, 580));
        }
      }
      markCard(known);
      advancingCard = false;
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
      const totalUnique = Math.max(1, originalCards.length);
      const pct = Math.min(100, Math.round((mastered.length / totalUnique) * 100));
      const startPct = prevPct;
      prevPct = pct;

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
            '<div class="duo-prog-track"><div class="duo-prog-fill" id="fcProgFill" style="width:' + startPct + '%"></div></div>' +
            (window.__qcStudyThemes ? window.__qcStudyThemes.buildSelectHtml() : '') +
          '</header>' +
          '<main class="fc-stage-wrap">' +
            '<div class="fc-top-meta">' +
              '<span class="duo-q-badge">' + t('study.flashcardReview', 'Ôn tập bằng thẻ') + ' · ' + t('study.card', 'Thẻ {current}/{total}', { current: idx + 1, total: cards.length }) + '</span>' +
              '<span style="font-size:12px;color:var(--muted)">' + t('study.cardInstruction', 'Enter / Space để lật · ← hoặc vuốt trái: Chưa chắc lắm · → hoặc vuốt phải: Đã chắc chắn.') + '</span>' +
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

      overlay.insertAdjacentHTML('afterbegin', '<div class="fc-swipe-feedback" id="fcSwipeFeedback" aria-hidden="true"><div class="fc-swipe-half is-left"><strong>← Chưa chắc lắm</strong></div><div class="fc-swipe-half is-right"><strong>Đã chắc chắn →</strong></div></div>');
      overlay.querySelectorAll('.fc-face').forEach((faceEl) => {
        faceEl.insertAdjacentHTML('afterbegin',
          '<div class="fc-drag-stamp is-left">↺ Chưa chắc lắm</div>' +
          '<div class="fc-drag-stamp is-right">✓ Đã chắc chắn</div>'
        );
      });
      overlay.querySelector('#fcCloseBtn')?.addEventListener('click', confirmCloseCards);
      const progFill = overlay.querySelector('#fcProgFill');
      if (progFill) {
        if (lastWasReview) {
          progFill.classList.add('is-drop');
          setTimeout(() => progFill.classList.remove('is-drop'), 650);
        }
        if (startPct !== pct) {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              progFill.style.width = pct + '%';
            });
          });
        }
      }
      const flipCard = overlay.querySelector('#fcFlipCard');
      const feedback = overlay.querySelector('#fcSwipeFeedback');
      // Nút đọc câu hỏi có data-no-flip; handler bên dưới bỏ qua các điều khiển này.
      let swipeStartX = 0;
      let swipeStartY = 0;
      let swipeDeltaX = 0;
      let swipeDeltaY = 0;
      let activePointer = null;
      let didSwipe = false;
      let swipeLocked = false;
      const clearSwipeFeedback = () => {
        flipCard?.classList.remove('is-swiping-left', 'is-swiping-right');
        if (feedback) feedback.classList.remove('is-left-active', 'is-right-active');
      };
      // Không lật thẻ khi tương tác với nút/điều khiển nằm bên trong mặt thẻ (đặc biệt là nút loa).
      flipCard?.addEventListener('click', (event) => {
        if (event.target?.closest?.('button, a, input, select, textarea, [data-no-flip]')) return;
        if (didSwipe) { didSwipe = false; return; }
        if (!swipeLocked && !advancingCard) toggleFlipSmooth();
      }, true);
      const sceneEl = overlay.querySelector('.fc-scene');
      const resetSwipeState = () => {
        activePointer = null;
        flipCard?.style.removeProperty('--fc-swipe-x');
        flipCard?.style.removeProperty('--fc-swipe-y');
        flipCard?.style.removeProperty('--fc-swipe-tilt');
        if (flipCard) flipCard.style.opacity = '';
        flipCard?.classList.remove('is-dragging');
        sceneEl?.classList.remove('is-dragging-card', 'is-tilting');
        sceneEl?.style.setProperty('--fc-hover-rx', '0deg');
        sceneEl?.style.setProperty('--fc-hover-ry', '0deg');
        clearSwipeFeedback();
        didSwipe = false;
      };

      flipCard?.addEventListener('pointerdown', (event) => {
        if (event.target?.closest?.('button, a, input, select, textarea, [data-no-flip]')) return;
        if (swipeLocked || advancingCard || (event.pointerType === 'mouse' && event.button !== 0)) return;
        activePointer = event.pointerId;
        swipeStartX = event.clientX;
        swipeStartY = event.clientY;
        swipeDeltaX = 0;
        swipeDeltaY = 0;
        didSwipe = false;
        flipCard.classList.add('is-dragging');
        sceneEl?.classList.add('is-dragging-card');
        sceneEl?.classList.remove('is-tilting');
        sceneEl?.style.setProperty('--fc-hover-rx', '0deg');
        sceneEl?.style.setProperty('--fc-hover-ry', '0deg');
        try { flipCard.setPointerCapture(event.pointerId); } catch (_) {}
      });
      flipCard?.addEventListener('pointermove', (event) => {
        if (activePointer !== event.pointerId || swipeLocked) return;
        const dx = event.clientX - swipeStartX;
        const dy = event.clientY - swipeStartY;
        if (Math.abs(dy) > Math.abs(dx) * 1.15 && Math.abs(dy) > 12) return;
        swipeDeltaX = dx;
        swipeDeltaY = dy;
        if (Math.abs(dx) > 5) {
          didSwipe = true;
          const clampedX = Math.max(-340, Math.min(340, dx));
          flipCard.style.setProperty('--fc-swipe-x', clampedX + 'px');
          flipCard.style.setProperty('--fc-swipe-y', '0px');
          flipCard.style.setProperty('--fc-swipe-tilt', (clampedX * 0.032) + 'deg');
          flipCard.classList.toggle('is-swiping-left', dx < -18);
          flipCard.classList.toggle('is-swiping-right', dx > 18);
          if (feedback) {
            feedback.classList.toggle('is-left-active', dx < -18);
            feedback.classList.toggle('is-right-active', dx > 18);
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
        sceneEl?.classList.remove('is-dragging-card');
        if (Math.abs(swipeDeltaX) >= threshold) {
          swipeLocked = true;
          const direction = swipeDeltaX < 0 ? -1 : 1;
          await animateAndMark(direction > 0, direction, { x: event.clientX, y: event.clientY });
          swipeLocked = false;
        } else {
          resetSwipeState();
        }
      };
      flipCard?.addEventListener('pointerup', finishSwipe);
      flipCard?.addEventListener('pointercancel', resetSwipeState);
      flipCard?.addEventListener('lostpointercapture', () => {
        if (activePointer !== null && !swipeLocked) resetSwipeState();
      });
      window.addEventListener('blur', () => {
        if (activePointer !== null && !swipeLocked) resetSwipeState();
      }, { once: true });
      const yarnHtml =
        '<button type="button" class="fc-deco-yarn" data-no-flip="1" title="Bấm để bóp kèn">' +
          '<svg viewBox="0 0 96 84" width="60" height="52" aria-hidden="true">' +
            '<path d="M32 62 C18 72, 10 66, 4 76" fill="none" stroke="#eab308" stroke-width="4.5" stroke-linecap="round"/>' +
            '<path d="M32 62 C18 72, 10 66, 4 76" fill="none" stroke="#ffffff" stroke-width="7.5" stroke-linecap="round" opacity="0.25"/>' +
            '<circle cx="56" cy="40" r="26" fill="#eab308" stroke="#ffffff" stroke-width="4.5"/>' +
            '<circle cx="56" cy="40" r="23" fill="none" stroke="#a16207" stroke-width="2"/>' +
            '<path d="M36 30 Q56 18 76 32 M34 40 Q56 30 78 42 M37 50 Q56 42 74 52" fill="none" stroke="#a16207" stroke-width="2.2" stroke-linecap="round"/>' +
            '<path d="M44 18 Q56 40 42 61 M56 16 Q66 40 55 63 M67 20 Q72 40 66 59" fill="none" stroke="#ca8a04" stroke-width="2.2" stroke-linecap="round"/>' +
          '</svg>' +
        '</button>';

      overlay.querySelectorAll('.fc-face').forEach((faceEl) => {
        if (faceEl.querySelector('.fc-deco-yarn')) return;
        faceEl.insertAdjacentHTML('beforeend', yarnHtml);
        const yarnBtn = faceEl.querySelector('.fc-deco-yarn');
        yarnBtn?.addEventListener('pointerdown', (ev) => ev.stopPropagation());
        yarnBtn?.addEventListener('click', (ev) => {
          ev.stopPropagation();
          yarnBtn.classList.remove('is-honking');
          void yarnBtn.offsetWidth;
          yarnBtn.classList.add('is-honking');
          try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = new AudioCtx();
            const now = ctx.currentTime;
            [0, 0.14].forEach((offset, i) => {
              const osc1 = ctx.createOscillator();
              const osc2 = ctx.createOscillator();
              const filter = ctx.createBiquadFilter();
              const gain = ctx.createGain();
              osc1.type = 'sawtooth';
              osc2.type = 'triangle';
              const baseFreq = i === 0 ? 370 : 465;
              osc1.frequency.setValueAtTime(baseFreq * 0.92, now + offset);
              osc1.frequency.exponentialRampToValueAtTime(baseFreq * 1.06, now + offset + 0.09);
              osc2.frequency.setValueAtTime(baseFreq * 1.5, now + offset);
              filter.type = 'bandpass';
              filter.frequency.setValueAtTime(950, now + offset);
              filter.Q.setValueAtTime(2.2, now + offset);
              gain.gain.setValueAtTime(0.001, now + offset);
              gain.gain.linearRampToValueAtTime(0.14, now + offset + 0.015);
              gain.gain.exponentialRampToValueAtTime(0.001, now + offset + (i === 0 ? 0.11 : 0.22));
              osc1.connect(filter);
              osc2.connect(filter);
              filter.connect(gain);
              gain.connect(ctx.destination);
              osc1.start(now + offset);
              osc2.start(now + offset);
              osc1.stop(now + offset + (i === 0 ? 0.12 : 0.24));
              osc2.stop(now + offset + (i === 0 ? 0.12 : 0.24));
            });
          } catch (_) {}
        });
      });

      sceneEl?.addEventListener('pointermove', (e) => {
        if (activePointer !== null || swipeLocked || advancingCard || e.pointerType === 'touch') return;
        const rect = sceneEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        sceneEl.style.setProperty('--fc-hover-rx', `${(-ny * 4.5).toFixed(2)}deg`);
        sceneEl.style.setProperty('--fc-hover-ry', `${(nx * 5.5).toFixed(2)}deg`);
        sceneEl.classList.add('is-tilting');
      });

      sceneEl?.addEventListener('pointerleave', () => {
        sceneEl.classList.remove('is-tilting');
        sceneEl.style.setProperty('--fc-hover-rx', '0deg');
        sceneEl.style.setProperty('--fc-hover-ry', '0deg');
      });
      overlay.querySelector('#fcFlipBtn')?.addEventListener('click', toggleFlipSmooth);
      overlay.querySelector('#fcReviewBtn')?.addEventListener('click', () => animateAndMark(false, -1));
      overlay.querySelector('#fcKnownBtn')?.addEventListener('click', () => animateAndMark(true, 1));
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