/* Quiz Craft — Trình Luyện Tập Trực Tiếp Kiểu Duolingo + Hiệu Ứng Âm Thanh */
(function initDuoLessonEngine() {
  const MUTE_KEY = 'qc_duo_sound_muted_v1';
  const t = (key, fallback, values) => {
    const res = typeof window.qcStudyT === 'function' ? window.qcStudyT(key, fallback, values) : '';
    const text = (res && String(res).trim() !== '' && res !== key) ? res : String(fallback ?? key);
    return text.replace(/\{(\w+)\}/g, (_, name) => values?.[name] ?? '');
  };

  const DuoSound = {
    ctx: null,
    isMuted() {
      try { return localStorage.getItem(MUTE_KEY) === '1'; } catch (_) { return false; }
    },
    toggleMute() {
      const next = !this.isMuted();
      try { localStorage.setItem(MUTE_KEY, next ? '1' : '0'); } catch (_) {}
      return next;
    },
    getCtx() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },
    playSelect() {
      if (this.isMuted()) return;
      const ctx = this.getCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(580, now + 0.055);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    },
    playCorrect() {
      if (this.isMuted()) return;
      const ctx = this.getCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [587.33, 880];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + i * 0.09;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.18, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.3);
      });
    },
    playWrong() {
      if (this.isMuted()) return;
      const ctx = this.getCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [220, 165];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + i * 0.12;
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, start);
        osc.frequency.linearRampToValueAtTime(freq - 20, start + 0.14);
        gain.gain.setValueAtTime(0.11, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.17);
      });
    },
    playVictory() {
      if (this.isMuted()) return;
      const ctx = this.getCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const chord = [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + i * 0.1;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.16, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.48);
      });
    }
  };
  function getFallbackQuestions() {
    return [
    {
      prompt: t('study.demo.q1', 'Đâu là cách quan trọng nhất để duy trì chuỗi ngày học?'),
      options: [t('study.demo.q1a', 'Hoàn thành ít nhất một thử thách mỗi ngày'), t('study.demo.q1b', 'Chỉ học vào cuối tuần'), t('study.demo.q1c', 'Mở trang web rồi đóng ngay'), t('study.demo.q1d', 'Không cần làm bài luyện tập')],
      answer: 0,
      explain: t('study.demo.q1e', 'Hoàn thành một thử thách mỗi ngày giúp duy trì chuỗi học tập.')
    },
    {
      prompt: t('study.demo.q2', 'Điều gì xảy ra khi bạn trả lời sai một câu trong bài luyện tập?'),
      options: [t('study.demo.q2a', 'Bị trừ toàn bộ XP'), t('study.demo.q2b', 'Câu hỏi được chuyển xuống cuối hàng đợi để luyện lại'), t('study.demo.q2c', 'Tài khoản bị khóa trong 24 giờ'), t('study.demo.q2d', 'Bài làm tự động được nộp')],
      answer: 1,
      explain: t('study.demo.q2e', 'Câu trả lời sai được đưa về cuối hàng đợi để bạn có cơ hội luyện lại.')
    },
    {
      prompt: t('study.demo.q3', 'Điểm kinh nghiệm (XP) tích lũy được dùng để làm gì?'),
      options: [t('study.demo.q3a', 'Thăng hạng giải đấu và cạnh tranh trên bảng xếp hạng lớp'), t('study.demo.q3b', 'Đổi hình nền máy tính'), t('study.demo.q3c', 'Không có tác dụng'), t('study.demo.q3d', 'Chỉ để trang trí')],
      answer: 0,
      explain: t('study.demo.q3e', 'XP giúp bạn thăng hạng từ Đồng lên Bạc, Vàng và Kim Cương.')
    }
    ];
  }

  const questionUtils = window.QCStudyQuestionUtils;
  const escapeHtml = (value) => questionUtils?.escapeHtml
    ? questionUtils.escapeHtml(value)
    : String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

  function normalizeQuestions(projectId, suppliedQuestions) {
    let source = Array.isArray(suppliedQuestions) ? suppliedQuestions : null;
    if (!source) {
      try {
        const projs = JSON.parse(localStorage.getItem('quiz_craft_projects_v1') || '[]');
        const found = Array.isArray(projs) ? projs.find(p => String(p.id) === String(projectId)) : null;
        if (found && Array.isArray(found.questions)) source = found.questions;
      } catch (_) {}
    }
    if (!source) return String(projectId || '').startsWith('demo-') ? getFallbackQuestions().map(q => ({ ...q })) : [];

    const parsed = [];
    source.forEach((q, idx) => {
      if (!q || typeof q !== 'object') return;
      const type = String(q.type || q.questionType || q.question_type || '').toLowerCase().replace(/[\s_-]/g, '');
      const prompt = questionUtils?.getPrompt ? questionUtils.getPrompt(q) : String(q.prompt || q.question || q.text || '').trim();
      const explain = questionUtils?.toText ? questionUtils.toText(q.explanation ?? q.explain ?? q.note) : String(q.explanation || q.explain || q.note || '');
      if (!prompt) return;

      if (['truefalse', 'tf', 'dungsai'].includes(type) || Array.isArray(q.statements) || Array.isArray(q.assertions)) {
        const statements = q.statements || q.assertions || q.tfStatements || (Array.isArray(q.options) ? q.options : []);
        statements.forEach((statement, statementIndex) => {
          const text = questionUtils?.toText ? questionUtils.toText(statement) : String(statement?.text || statement || '').trim();
          const raw = statement && typeof statement === 'object' ? (statement.correct ?? statement.isCorrect ?? statement.is_correct ?? statement.answer) : undefined;
          const correct = questionUtils?.toBoolean ? questionUtils.toBoolean(raw) : (raw === true || String(raw).toLowerCase() === 'true' ? true : raw === false || String(raw).toLowerCase() === 'false' ? false : null);
          if (!text || correct === null) return;
          parsed.push({ prompt: prompt + '\n' + text, options: ['Đúng', 'Sai'], answer: correct ? 0 : 1, explain, mode: 'truefalse', sourceIndex: idx, statementIndex });
        });
        return;
      }

      if (['short', 'shortanswer', 'short_answer', 'text', 'fill', 'fillblank'].includes(type)) {
        const answerText = questionUtils?.toText ? questionUtils.toText(q.answer ?? q.correctAnswer ?? q.sampleAnswer ?? q.sample_answer) : String(q.answer ?? q.correctAnswer ?? '').trim();
        if (answerText) parsed.push({ prompt, options: [], answerText, explain, mode: 'short', sourceIndex: idx });
        return;
      }

      if (['essay', 'subjective', 'longanswer', 'tuluan'].includes(type)) {
        const answerText = questionUtils?.toText ? questionUtils.toText(q.answer ?? q.modelAnswer ?? q.model_answer ?? q.sampleAnswer) : String(q.answer ?? q.modelAnswer ?? '').trim();
        if (answerText) parsed.push({ prompt, options: [], answerText, explain, mode: 'essay', sourceIndex: idx });
        return;
      }

      const normalized = questionUtils?.normalizeMcqQuestion ? questionUtils.normalizeMcqQuestion(q, idx) : null;
      if (normalized) parsed.push({ prompt: normalized.prompt, options: normalized.options, answer: normalized.answer, explain: normalized.explanation, mode: 'mcq', sourceIndex: idx });
      else {
        const options = Array.isArray(q.options) ? q.options.map(o => typeof o === 'object' ? String(o.text || o.label || '') : String(o)).filter(Boolean) : [];
        const answer = Number(q.answer ?? q.correctIndex ?? q.correct);
        if (options.length >= 2 && Number.isInteger(answer) && answer >= 0 && answer < options.length) parsed.push({ prompt, options, answer, explain, mode: 'mcq', sourceIndex: idx });
      }
    });
    return parsed;
  }

  window.__qcStartDuoLesson = function (stage) {
    stage = stage && typeof stage === 'object' ? stage : {};
    const rawList = normalizeQuestions(stage.id, stage.questions);
    if (!rawList.length) {
      const message = 'Chặng này chưa có câu hỏi trắc nghiệm hợp lệ để luyện tập.';
      if (typeof window.__qcStudyToast === 'function') window.__qcStudyToast(message, 'warn');
      else if (typeof window.alert === 'function') window.alert(message);
      return;
    }
    stage.title = String(stage.title || 'Thử thách học tập');
    const totalCount = rawList.length;
    const queue = rawList.map((q, idx) => ({ ...q, _origIdx: idx, _retried: false }));
    const retryQueue = [];

    let isRetryPhase = false;
    let phaseTotal = totalCount;
    let phaseSolved = 0;
    let firstTryCorrect = 0;
    let comboStreak = 0;
    let seenCount = 1;
    let prevLessonPct = 0;
    let justDropped = false;
    let currentQ = queue.shift();
    let selectedOpt = null;
    let typedAnswer = '';
    let essayRated = null;
    let checked = false;
    let isCorrectNow = false;
    let showExplain = false;

    const modal = document.createElement('div');
    modal.className = 'duo-play-overlay';
    document.body.appendChild(modal);

    let confirmingLessonExit = false;

    function confirmCloseLesson() {
      if (!currentQ) {
        closeLesson();
        return;
      }
      if (confirmingLessonExit) return;
      confirmingLessonExit = true;
      const dlg = document.createElement('div');
      dlg.className = 'st-modal';
      dlg.style.zIndex = '10050';
      dlg.innerHTML =
        '<div class="st-modal-card" style="width:min(100%, 410px);text-align:center">' +
          '<strong style="font-size:18px">' + t('study.exitTitle', 'Bạn muốn rời bài học?') + '</strong>' +
          '<p style="margin:0;font-size:13.5px;color:var(--muted);line-height:1.5">' + t('study.exitLessonBody', 'Tiến độ của lượt luyện tập hiện tại sẽ không được tính. Bạn có thể quay lại lộ trình để bắt đầu lại.') + '</p>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:6px">' +
            '<button type="button" id="duoExitYes" class="st-btn" style="border-color:rgba(244,63,94,0.5);color:#fb7185">' + t('study.exitNow', 'Rời bài học') + '</button>' +
            '<button type="button" id="duoExitNo" class="st-btn st-btn-primary">' + t('study.continue', 'Tiếp tục học') + '</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(dlg);
      const closeDlg = () => { confirmingLessonExit = false; dlg.remove(); };
      dlg.querySelector('#duoExitNo')?.addEventListener('click', closeDlg);
      dlg.addEventListener('click', (e) => { if (e.target === dlg) closeDlg(); });
      dlg.querySelector('#duoExitYes')?.addEventListener('click', () => {
        closeDlg();
        closeLesson();
      });
    }

    const onKeyDown = (e) => {
      if (e.repeat || confirmingLessonExit) return;
      if (e.key === 'Escape') { confirmCloseLesson(); return; }
      // Tránh Enter trên nút Đảo câu / Âm thanh / Thoát kích hoạt thêm nút Kiểm tra.
      if (e.target?.closest?.('button, a, select, textarea')) return;
      if (e.key === 'Enter' && (checked || e.target?.tagName === 'INPUT')) {
        e.preventDefault();
        const actionBtn = modal.querySelector('#duoMainActionBtn');
        if (actionBtn && !actionBtn.disabled) actionBtn.click();
        return;
      }
      if (/^(TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return;
      if (!checked && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (currentQ && currentQ.options[idx] !== undefined) {
          selectedOpt = idx;
          DuoSound.playSelect();
          render();
        }
      } else if (e.key === 'Enter') {
        const actionBtn = modal.querySelector('#duoMainActionBtn');
        if (actionBtn && !actionBtn.disabled) actionBtn.click();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    function closeLesson() {
      document.removeEventListener('keydown', onKeyDown);
      modal.remove();
    }

    function shuffleArrayInPlace(arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }

    function hasPositionDependentOption(options) {
      if (!Array.isArray(options)) return false;
      const lockPattern = /(?:cả\s*(?:a|b|c|d|hai|ba|bốn|2|3|4)|tất\s*cả\s*(?:các\s*)?(?:ý|đáp\s*án|phương\s*án|câu)\s*trên|các\s*ý\s*trên\s*đều\s*(?:đúng|sai)|đáp\s*án\s*(?:a|b|c|d)\s*và\s*(?:a|b|c|d))/i;
      return options.some(opt => lockPattern.test(String(opt || '')));
    }

    function shuffleQuestionOptions(q) {
      if (!q || q.mode !== 'mcq' || !Array.isArray(q.options) || q.options.length < 2) return q;
      if (hasPositionDependentOption(q.options)) return q;
      const entries = q.options.map((text, idx) => ({
        text,
        isCorrect: idx === q.answer
      }));
      shuffleArrayInPlace(entries);
      return {
        ...q,
        options: entries.map(e => e.text),
        answer: entries.findIndex(e => e.isCorrect)
      };
    }

    function shuffleRemainingQuestions() {
      if (!currentQ) return;
      const keepCurrentLocked = checked;
      const pool = keepCurrentLocked ? [...queue] : [currentQ, ...queue];

      const freshGroup = pool.filter(q => !q._retried).map(shuffleQuestionOptions);
      const retryGroup = pool.filter(q => q._retried).map(shuffleQuestionOptions);

      shuffleArrayInPlace(freshGroup);
      shuffleArrayInPlace(retryGroup);

      const combined = [...freshGroup, ...retryGroup];
      if (keepCurrentLocked) {
        queue.splice(0, queue.length, ...combined);
      } else {
        currentQ = combined.shift() || null;
        queue.splice(0, queue.length, ...combined);
        selectedOpt = null;
        typedAnswer = '';
        essayRated = null;
        checked = false;
        showExplain = false;
      }
      DuoSound.playSelect();
      render();
    }

    function renderSummary() {
      DuoSound.playVictory();
      const score10 = totalCount > 0 ? Number(((firstTryCorrect / totalCount) * 10).toFixed(1)) : 10;
      const minScore = stage.minScore !== undefined && stage.minScore !== null && stage.minScore !== '' && Number.isFinite(Number(stage.minScore))
        ? Number(stage.minScore) : 5;
      const xpReward = stage.xpReward !== undefined && stage.xpReward !== null && stage.xpReward !== '' && Number.isFinite(Number(stage.xpReward))
        ? Number(stage.xpReward) : 50;
      const passed = score10 >= minScore;
      const earnedXp = passed ? xpReward : Math.max(10, Math.round(score10 * 5));

      if (passed) {
        window.__qcLastCompletedStageId = String(stage.id || '');
      }
      if (typeof window.__qcRecordStudyCompletion === 'function') {
        window.__qcRecordStudyCompletion(stage.id, score10, 10, earnedXp);
      }

      modal.innerHTML =
        '<div class="duo-play-shell is-summary">' +
          '<div class="duo-summary-card">' +
            '<div class="duo-summary-trophy">' + (passed ? '🏆' : '💪') + '</div>' +
            '<h2 style="margin:0;font-size:24px;font-weight:900">' + (passed ? t('study.lessonPassed', 'Bạn đã vượt qua thử thách!') : t('study.lessonCompleted', 'Hoàn thành lượt luyện tập')) + '</h2>' +
            '<p style="margin:0;color:var(--muted);font-size:14px">' + escapeHtml(stage.title) + '</p>' +
            '<div class="duo-stat-grid">' +
              '<div class="duo-stat-box is-xp"><span>' + t('study.totalXpEarned', 'XP nhận được') + '</span><strong>+' + earnedXp + ' XP</strong></div>' +
              '<div class="duo-stat-box is-score"><span>' + t('study.accuracyScore', 'Điểm chính xác') + '</span><strong>' + score10 + ' / 10</strong></div>' +
              '<div class="duo-stat-box is-streak"><span>' + t('study.nextUnlock', 'Mở khóa chặng tiếp theo') + '</span><strong>' + (passed ? t('study.passed', 'Đạt · yêu cầu {score} điểm', { score: minScore }) : t('study.needsScore', 'Cần đạt ít nhất {score} điểm', { score: minScore })) + '</strong></div>' +
            '</div>' +
            '<button type="button" id="duoFinishExitBtn" class="duo-check-btn is-ready" style="width:100%;margin-top:8px">' + t('study.continuePath', 'TIẾP TỤC LỘ TRÌNH') + '</button>' +
          '</div>' +
        '</div>';

      modal.querySelector('#duoFinishExitBtn')?.addEventListener('click', () => {
        closeLesson();
        if (typeof stage.onComplete === 'function') {
          try { stage.onComplete({ score10, passed, earnedXp, totalCount, firstTryCorrect }); } catch (error) { console.error('[Quiz Craft Study] onComplete:', error); }
        }
        if (typeof window.__qcRefreshStudyHub === 'function') window.__qcRefreshStudyHub();
      });
    }
    function render() {
      if (!currentQ) {
        renderSummary();
        return;
      }

      const pct = Math.max(0, Math.min(100, Math.round((phaseSolved / Math.max(1, phaseTotal)) * 100)));
      const startPct = prevLessonPct;
      prevLessonPct = pct;
      const letters = ['A', 'B', 'C', 'D', 'E', 'F'];

      const optionsHtml = currentQ.mode === 'short'
        ? '<label class="duo-answer-input-wrap"><span>Nhập đáp án ngắn</span><input id="duoTypedAnswer" class="duo-answer-input" type="text" value="' + escapeHtml(typedAnswer) + '" placeholder="Nhập câu trả lời..."' + (checked ? ' disabled' : '') + '></label>'
        : currentQ.mode === 'essay'
          ? '<label class="duo-answer-input-wrap"><span>Trình bày câu trả lời</span><textarea id="duoTypedAnswer" class="duo-answer-input duo-answer-textarea" rows="5" placeholder="Viết câu trả lời của bạn..."' + (checked ? ' disabled' : '') + '>' + escapeHtml(typedAnswer) + '</textarea></label>'
          : currentQ.options.map((opt, idx) => {
              let cls = 'duo-opt-card';
              if (checked) {
                if (idx === currentQ.answer) cls += ' is-correct';
                else if (idx === selectedOpt) cls += ' is-wrong';
                else cls += ' is-dim';
              } else if (idx === selectedOpt) cls += ' is-selected';
              return '<button type="button" class="' + cls + '" data-opt-idx="' + idx + '"' + (checked ? ' disabled' : '') + '>' +
                '<span class="duo-opt-key">' + (letters[idx] || (idx + 1)) + '</span><span class="duo-opt-text">' + escapeHtml(opt) + '</span></button>';
            }).join('');
      const hasResponse = currentQ.mode === 'short' || currentQ.mode === 'essay' ? Boolean(typedAnswer.trim()) : selectedOpt !== null;

      let footerCls = 'duo-inline-footer';
      let feedbackHtml = '<div style="font-size:13px;color:var(--muted)">' + t('study.tip', 'Mẹo: dùng phím 1–4 để chọn đáp án và Enter để kiểm tra.') + '</div>';
      let btnText = currentQ.mode === 'essay' ? 'XEM ĐÁP ÁN MẪU' : t('study.check', 'KIỂM TRA');
      let btnCls = 'duo-check-btn' + (hasResponse ? ' is-ready' : '');
      const hasExplain = Boolean(currentQ.explain && String(currentQ.explain).trim());

      if (checked && currentQ.mode === 'essay') {
        footerCls += ' is-correct';
        feedbackHtml = '<div class="duo-fb-row"><div><strong>Đáp án tham khảo</strong><small>' + escapeHtml(currentQ.answerText) + '</small><small>Hãy tự đánh giá bài làm của bạn.</small></div></div>' + (essayRated === null ? '<div class="duo-essay-rating"><button type="button" data-essay-rating="yes" class="st-btn st-btn-primary">Đã nắm</button><button type="button" data-essay-rating="no" class="st-btn">Cần ôn lại</button></div>' : '');
        btnText = 'TIẾP TỤC';
        btnCls = 'duo-check-btn is-ready';
      } else if (checked) {
        if (isCorrectNow) {
          footerCls += ' is-correct';
          feedbackHtml = '<div class="duo-fb-row"><div><strong>' + t('study.correctMessage', 'Chính xác. Tiếp tục phát huy!') + '</strong></div></div>';
          btnText = t('study.next', 'TIẾP TỤC');
          btnCls = 'duo-check-btn is-correct';
        } else {
          footerCls += ' is-wrong';
          const rightAns = currentQ.mode === 'short' ? currentQ.answerText : (currentQ.options[currentQ.answer] || '');
          feedbackHtml = '<div class="duo-fb-row"><div><strong>' + escapeHtml(t('study.correctAnswer', 'Đáp án đúng: {answer}', { answer: rightAns })) + '</strong>' +
            '<small>' + t('study.retryQueue', 'Câu này sẽ được đưa xuống cuối để bạn luyện lại.') + '</small></div></div>';
          btnText = t('study.next', 'TIẾP TỤC');
          btnCls = 'duo-check-btn is-wrong';
        }
      }

      const explainBtnHtml = (checked && hasExplain)
        ? '<button type="button" id="duoToggleExplainBtn" class="duo-explain-btn">' + (showExplain ? t('study.hideExplanation', 'Ẩn giải thích') : t('study.showExplanation', 'Xem giải thích')) + '</button>'
        : '';

      const explainBoxHtml = (checked && hasExplain && showExplain)
        ? '<div class="duo-explain-box"><strong>' + escapeHtml(t('study.explanationDetails', 'Giải thích chi tiết')) + ':</strong> ' + escapeHtml(currentQ.explain) + '</div>'
        : '';

      const retryBadge = currentQ._retried
        ? '<span class="duo-retry-pill">' + t('study.retryQuestion', 'Ôn lại câu vừa sai') + '</span>'
        : '';
      const comboBadge = comboStreak >= 2
        ? '<span class="duo-combo-pill">' + t('study.comboCorrect', 'Chuỗi đúng ×{count}', { count: comboStreak }) + '</span>'
        : '';
      const stepLabel = isRetryPhase
        ? (escapeHtml(stage.title) + ' · Ôn lại câu sai (' + Math.min(phaseTotal, seenCount) + '/' + phaseTotal + ')')
        : (escapeHtml(stage.title) + ' · ' + t('study.questionStep', 'Câu {current}/{total}', { current: Math.min(totalCount, seenCount), total: totalCount }));

      modal.innerHTML =
        '<div class="duo-play-shell">' +
          '<header class="duo-play-top">' +
            '<button type="button" id="duoQuitBtn" class="duo-quit-btn" title="' + t('study.exitTitle', 'Rời bài học') + '">✕</button>' +
            '<div class="duo-prog-track"><div class="duo-prog-fill' + (justDropped ? ' is-drop' : '') + '" id="duoProgFill" style="width:' + startPct + '%"></div></div>' +
            (window.__qcStudyThemes ? window.__qcStudyThemes.buildSelectHtml() : '') +
            '<button type="button" id="duoShuffleBtn" class="st-btn duo-shuffle-btn" title="Đảo câu chưa làm và đáp án (giữ câu sai ở nhóm cuối)">Đảo câu hỏi</button>' +
            '<button type="button" id="duoSoundBtn" class="duo-quit-btn duo-sound-toggle" title="' + (DuoSound.isMuted() ? 'Bật âm thanh' : 'Tắt âm thanh') + '" aria-label="' + (DuoSound.isMuted() ? 'Bật âm thanh' : 'Tắt âm thanh') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z"></path>' + (DuoSound.isMuted() ? '<path d="m17 9 5 6m0-6-5 6"></path>' : '<path d="M16 9a5 5 0 0 1 0 6M18.5 6.5a9 9 0 0 1 0 11"></path>') + '</svg></button>' +
          '</header>' +
          '<main class="duo-play-body">' +
            '<div class="duo-q-card">' +
              '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
                '<div class="duo-q-badge">' + stepLabel + '</div>' +
                comboBadge +
                retryBadge +
              '</div>' +
              '<h2 class="duo-q-prompt">' + escapeHtml(currentQ.prompt) + '</h2>' +
            '</div>' +
            '<div class="duo-opt-grid">' + optionsHtml + '</div>' +
            explainBoxHtml +
            '<div class="' + footerCls + '">' +
              '<div class="duo-footer-left">' + feedbackHtml + '</div>' +
              '<div class="duo-footer-right">' +
                explainBtnHtml +
                '<button type="button" id="duoMainActionBtn" class="' + btnCls + '"' + (!hasResponse && !checked ? ' disabled' : (currentQ.mode === 'essay' && checked && essayRated === null ? ' disabled' : '')) + '>' + btnText + '</button>' +
              '</div>' +
            '</div>' +
          '</main>' +
        '</div>';

      const duoFillEl = modal.querySelector('#duoProgFill');
      if (duoFillEl && startPct !== pct) {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            duoFillEl.style.width = pct + '%';
          });
        });
      }
      if (justDropped) {
        justDropped = false;
        setTimeout(() => duoFillEl?.classList.remove('is-drop'), 650);
      }
      modal.querySelector('#duoQuitBtn')?.addEventListener('click', confirmCloseLesson);
      modal.querySelector('#duoShuffleBtn')?.addEventListener('click', shuffleRemainingQuestions);
      modal.querySelector('#duoSoundBtn')?.addEventListener('click', () => {
        DuoSound.toggleMute();
        if (!DuoSound.isMuted()) DuoSound.playSelect();
        render();
      });
      modal.querySelector('#duoToggleExplainBtn')?.addEventListener('click', () => {
        showExplain = !showExplain;
        DuoSound.playSelect();
        render();
      });

      modal.querySelectorAll('[data-opt-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (checked) return;
          selectedOpt = Number(btn.dataset.optIdx);
          DuoSound.playSelect();
          render();
        });
      });
      modal.querySelector('#duoTypedAnswer')?.addEventListener('input', (event) => {
        typedAnswer = event.target.value;
        const action = modal.querySelector('#duoMainActionBtn');
        if (action) action.disabled = !typedAnswer.trim();
      });
      modal.querySelectorAll('[data-essay-rating]').forEach(button => button.addEventListener('click', () => {
        essayRated = button.dataset.essayRating === 'yes';
        isCorrectNow = essayRated;
        if (essayRated) {
          phaseSolved++;
          comboStreak++;
          if (!isRetryPhase) firstTryCorrect++;
        } else {
          phaseSolved = Math.max(0, phaseSolved - 1);
          justDropped = true;
          comboStreak = 0;
          retryQueue.push({ ...currentQ, _retried: true });
        }
        render();
      }));

      modal.querySelector('#duoMainActionBtn')?.addEventListener('click', () => {
        if (!checked) {
          if (currentQ.mode === 'essay') {
            if (!typedAnswer.trim()) return;
            checked = true; essayRated = null; showExplain = false; render(); return;
          }
          if (currentQ.mode === 'short') {
            if (!typedAnswer.trim()) return;
            const norm = value => String(value || '').trim().toLocaleLowerCase('vi-VN').replace(/\s+/g, '').replace(/[()]/g, '').replace(/,/g, '.');
            isCorrectNow = norm(typedAnswer) === norm(currentQ.answerText);
          } else {
            if (selectedOpt === null) return;
            isCorrectNow = selectedOpt === currentQ.answer;
          }
          checked = true;
          showExplain = false;
          if (isCorrectNow) {
            DuoSound.playCorrect();
            phaseSolved++;
            comboStreak++;
            if (!isRetryPhase) firstTryCorrect++;
          } else {
            DuoSound.playWrong();
            phaseSolved = Math.max(0, phaseSolved - 1);
            justDropped = true;
            comboStreak = 0;
            const shuffledRetry = shuffleQuestionOptions({ ...currentQ, _retried: true });
            retryQueue.push(shuffledRetry);
          }
          render();
        } else {
          if (currentQ.mode === 'essay' && essayRated === null) return;
          checked = false;
          showExplain = false;
          selectedOpt = null;
          typedAnswer = '';
          essayRated = null;

          if (queue.length > 0) {
            currentQ = queue.shift();
            seenCount++;
          } else if (retryQueue.length > 0) {
            // Chuyển sang Vòng 2: Làm lại đúng số câu sai (VD: 3 câu -> thanh tiến độ tính 100/3)
            isRetryPhase = true;
            phaseTotal = retryQueue.length;
            phaseSolved = 0;
            prevLessonPct = 0;
            seenCount = 1;
            queue.push(...retryQueue.splice(0, retryQueue.length));
            currentQ = queue.shift();
          } else {
            currentQ = null;
          }
          render();
        }
      });
    }

    render();
  };
})();
