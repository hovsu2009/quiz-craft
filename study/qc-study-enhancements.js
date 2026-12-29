/* Quiz Craft Study — bổ sung tùy chọn chặng, đọc nội dung và kiểm tra file thả. */
(function initStudyEnhancements() {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const toast = (message, type = 'info') => {
    if (typeof window.__qcStudyToast === 'function') window.__qcStudyToast(message, type);
    else window.alert(message);
  };
  const speak = (text) => {
    if (!('speechSynthesis' in window)) return toast('Trình duyệt này chưa hỗ trợ đọc văn bản.', 'warn');
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(String(text || '').trim());
    utterance.lang = (window.qcStudyLanguage?.code || 'vi_VN').replace('_', '-');
    utterance.rate = 0.96;
    window.speechSynthesis.speak(utterance);
  };

  function openStagePicker() {
    const stages = typeof window.__qcStudyGetStages === 'function' ? window.__qcStudyGetStages() : [];
    if (!stages.length) return toast('Chưa có chặng học nào. Hãy nhập JSON hoặc tạo lộ trình trước.', 'warn');
    document.getElementById('qcStudyStagePicker')?.remove();
    const modal = document.createElement('div');
    modal.id = 'qcStudyStagePicker';
    modal.className = 'st-modal qc-stage-picker';
    const rows = stages.map((stage, index) =>
      '<button type="button" class="qc-stage-picker-row" data-index="' + index + '"><span><small>CHẶNG ' + (index + 1) + '</small><strong>' + escapeHtml(stage.title || ('Chặng ' + (index + 1))) + '</strong></span><span>' + (Number(stage.questionCount) || 0) + ' câu →</span></button>'
    ).join('');
    modal.innerHTML = '<section class="st-modal-card qc-stage-picker-card" role="dialog" aria-modal="true"><header><div><small>CHỌN NỘI DUNG</small><h2>Tùy chọn chặng học</h2></div><button type="button" class="st-btn" data-close>Đóng</button></header><div class="qc-stage-picker-list">' + rows + '</div></section>';
    document.body.appendChild(modal);
    modal.addEventListener('click', (event) => {
      if (event.target === modal || event.target.closest('[data-close]')) return modal.remove();
      const row = event.target.closest('[data-index]');
      if (!row) return;
      const stage = stages[Number(row.dataset.index)];
      modal.remove();
      if (stage && typeof window.__qcOpenStageChoice === 'function') window.__qcOpenStageChoice(stage);
      else if (stage && typeof window.__qcStartDuoLesson === 'function') window.__qcStartDuoLesson(stage);
    });
  }

  function addRoadmapTools() {
    const pane = $('#stMainPane');
    const bar = pane?.querySelector('.duo-unit-banner');
    if (!bar || bar.querySelector('.qc-study-tools')) return;
    const tools = document.createElement('div');
    tools.className = 'qc-study-tools';
    tools.innerHTML = '<button type="button" class="st-btn" data-action="pick">Tùy chọn chặng</button>';
    const creator = bar.querySelector('#stOpenCreatorBtn');
    if (creator) creator.insertAdjacentElement('beforebegin', tools);
    else bar.append(tools);
    tools.addEventListener('click', (event) => {
      const action = event.target.closest('[data-action]')?.dataset.action;
      if (action === 'pick') openStagePicker();
    });
  }

  let celebratedSummary = null;
  function addCelebration() {
    const summary = document.querySelector('.duo-summary-card, .fc-summary-card');
    if (!summary || summary === celebratedSummary || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
    celebratedSummary = summary;
    for (let i = 0; i < 28; i++) {
      const piece = document.createElement('i');
      piece.className = 'qc-study-confetti';
      piece.style.left = (Math.random() * 100) + 'vw';
      piece.style.animationDelay = (Math.random() * 220) + 'ms';
      piece.style.setProperty('--drift', ((Math.random() - .5) * 180) + 'px');
      piece.style.background = ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa'][i % 4];
      document.body.append(piece);
      setTimeout(() => piece.remove(), 1700);
    }
  }

  function addReadPromptButtons() {
    document.querySelectorAll('.duo-q-card, .fc-front').forEach((card) => {
      if (card.querySelector('.qc-read-prompt')) return;
      const prompt = card.querySelector('.duo-q-prompt, .fc-prompt-text');
      if (!prompt) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'qc-read-prompt';
      button.setAttribute('aria-label', 'Đọc câu hỏi');
      button.setAttribute('title', 'Đọc câu hỏi');
      button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9v6h4l5 4V5L8 9H4Z"></path><path d="M16 9a5 5 0 0 1 0 6M18.5 6.5a9 9 0 0 1 0 11"></path></svg>';
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        const copy = prompt.cloneNode(true);
        copy.querySelector('.qc-read-prompt')?.remove();
        speak(copy.textContent);
      });
      prompt.append(button);
    });
  }

  function installDropGuard() {
    const supported = /\.(json|pdf|docx?)$/i;
    let dragDepth = 0;
    document.addEventListener('dragenter', (event) => {
      if (!event.dataTransfer?.types?.includes('Files')) return;
      dragDepth++;
    });
    document.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); });
    document.addEventListener('drop', (event) => {
      const files = Array.from(event.dataTransfer?.files || []);
      dragDepth = 0;
      if (!files.length) return;
      const unsupported = files.filter(file => !supported.test(file.name));
      if (unsupported.length) {
        event.preventDefault();
        event.stopImmediatePropagation();
        toast('Không hỗ trợ tệp này. Chỉ nhận JSON, PDF, DOC hoặc DOCX.', 'warn');
      }
    }, true);
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  }

  function syncOverlayScrollLock() {
    const active = Boolean(document.querySelector('.duo-play-overlay'));
    document.documentElement.classList.toggle('qc-duo-overlay-open', active);
    document.body.classList.toggle('qc-duo-overlay-open', active);
  }

  const observer = new MutationObserver(() => {
    syncOverlayScrollLock();
    addRoadmapTools();
    addReadPromptButtons();
    addCelebration();
  });
  observer.observe(document.body, { childList: true, subtree: true });
  installDropGuard();
  syncOverlayScrollLock();
  addRoadmapTools();
})();
