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
      button.setAttribute('data-no-flip', 'true');
      button.setAttribute('aria-label', 'Đọc câu hỏi');
      button.setAttribute('title', 'Đọc câu hỏi');
      button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9v6h4l5 4V5L8 9H4Z"></path><path d="M16 9a5 5 0 0 1 0 6M18.5 6.5a9 9 0 0 1 0 11"></path></svg>';
      button.addEventListener('pointerdown', (event) => { event.stopPropagation(); });
      button.addEventListener('click', (event) => {
        event.preventDefault();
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

  const bsLandmarks = [
    // bi-tree-fill
    { tone: 'emerald', svg: '<svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor"><path d="M8.416.223a.5.5 0 0 0-.832 0l-3 4.5A.5.5 0 0 0 5 5.5h.098L3.076 8.735A.5.5 0 0 0 3.5 9.5h.191l-1.638 3.276a.5.5 0 0 0 .447.724H7V16h2v-2.5h4.5a.5.5 0 0 0 .447-.724L12.31 9.5h.191a.5.5 0 0 0 .424-.765L10.902 5.5H11a.5.5 0 0 0 .416-.777z"/></svg>' },
    // bi-compass-fill
    { tone: 'sky', svg: '<svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor"><path d="M15.5 8.516a7.5 7.5 0 1 1-9.462-7.24A1 1 0 0 1 7 0h2a1 1 0 0 1 .962 1.276 7.5 7.5 0 0 1 5.538 7.24m-3.61-3.905L6.94 7.439 4.11 12.39l4.95-2.828 2.828-4.95z"/></svg>' },
    // bi-stars
    { tone: 'amber', svg: '<svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor"><path d="M7.657 6.247c.11-.33.576-.33.686 0l.645 1.937a2.89 2.89 0 0 0 1.829 1.828l1.936.645c.33.11.33.576 0 .686l-1.937.645a2.89 2.89 0 0 0-1.828 1.829l-.645 1.936a.361.361 0 0 1-.686 0l-.645-1.937a2.89 2.89 0 0 0-1.828-1.828l-1.937-.645a.361.361 0 0 1 0-.686l1.937-.645a2.89 2.89 0 0 0 1.828-1.828zM3.794 1.148a.217.217 0 0 1 .412 0l.387 1.162c.173.518.579.924 1.097 1.097l1.162.387a.217.217 0 0 1 0 .412l-1.162.387A1.73 1.73 0 0 0 4.593 5.69l-.387 1.162a.217.217 0 0 1-.412 0L3.407 5.69A1.73 1.73 0 0 0 2.31 4.593l-1.162-.387a.217.217 0 0 1 0-.412l1.162-.387A1.73 1.73 0 0 0 3.407 2.31z"/></svg>' },
    // bi-gem
    { tone: 'violet', svg: '<svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor"><path d="M3.1.7a.5.5 0 0 1 .4-.2h9a.5.5 0 0 1 .4.2l2.976 3.974c.149.185.156.45.01.644L8.4 15.3a.5.5 0 0 1-.8 0L.1 5.3a.5.5 0 0 1 0-.6zm11.386 3.785-1.806-2.41-.776 2.413zm-3.633.004.961-2.989H4.186l.963 2.995zM5.47 5.495 8 13.366l2.532-7.876zm-1.371-.999-.78-2.422-1.818 2.425zM1.499 5.5l5.113 6.817-2.192-6.82zm7.889 6.817 5.123-6.83-2.928.002z"/></svg>' },
    // bi-lightning-charge-fill
    { tone: 'teal', svg: '<svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor"><path d="M11.251.068a.5.5 0 0 1 .227.58L9.677 6.5H13a.5.5 0 0 1 .364.843l-8 8.5a.5.5 0 0 1-.842-.49L6.323 9.5H3a.5.5 0 0 1-.364-.843l8-8.5a.5.5 0 0 1 .615-.09z"/></svg>' }
  ];

  const bsTrophy = {
    tone: 'amber',
    svg: '<svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor"><path d="M2.5.5A.5.5 0 0 1 3 0h10a.5.5 0 0 1 .5.5q0 .807-.034 1.536a3 3 0 1 1-1.133 5.89c-.79 1.865-1.878 2.777-2.833 3.011v2.173l1.425.356c.194.048.377.135.537.255L13.3 15.1a.5.5 0 0 1-.3.9H3a.5.5 0 0 1-.3-.9l1.838-1.379c.16-.12.343-.207.537-.255L6.5 13.11v-2.173c-.955-.234-2.043-1.146-2.833-3.012a3 3 0 1 1-1.132-5.89A33 33 0 0 1 2.5.5m.099 2.54a2 2 0 0 0 .72 3.935c-.333-1.05-.588-2.346-.72-3.935m10.083 3.935a2 2 0 0 0 .72-3.935c-.133 1.59-.388 2.885-.72 3.935"/></svg>'
  };

  function addRoadmapScenery() {
    const items = document.querySelectorAll('.duo-map .duo-node-item');
    if (!items.length) return;
    items.forEach((item, index) => {
      const captionSide = item.dataset.captionSide || (index % 2 === 0 ? 'right' : 'left');
      item.dataset.captionSide = captionSide;
      if (item.querySelector('.duo-map-scenery')) return;
      const isLast = index === items.length - 1;
      const lm = isLast ? bsTrophy : bsLandmarks[index % bsLandmarks.length];
      const deco = document.createElement('div');
      const decoSide = captionSide === 'right' ? 'left' : 'right';
      deco.className = `duo-map-scenery is-${decoSide} tone-${lm.tone}`;
      deco.style.animationDelay = `${(index % 4) * 0.5}s`;
      deco.setAttribute('aria-hidden', 'true');
      deco.innerHTML = `<span class="qc-bs-orb">${lm.svg}</span>`;
      item.appendChild(deco);
    });
  }

  function playUnlockBeamAnimation() {
    const completedId = window.__qcLastCompletedStageId;
    if (!completedId) return;
    if (document.querySelector('.duo-play-overlay')) return;
    const map = document.querySelector('.duo-map');
    const items = Array.from(map?.querySelectorAll('.duo-node-item') || []);
    if (items.length < 2) return;

    const doneIdx = items.findIndex(el => String(el.dataset.stageId || '') === String(completedId));
    const nextItem = doneIdx >= 0 ? items[doneIdx + 1] : items.find(el => el.classList.contains('is-current'));
    const prevItem = doneIdx >= 0 ? items[doneIdx] : (nextItem ? items[items.indexOf(nextItem) - 1] : null);
    if (!prevItem || !nextItem) return;

    window.__qcLastCompletedStageId = null;
    const prevBtn = prevItem.querySelector('.duo-circle-btn');
    const nextBtn = nextItem.querySelector('.duo-circle-btn');
    if (!prevBtn || !nextBtn) return;

    nextItem.classList.add('is-unlock-pending');
    const mapRect = map.getBoundingClientRect();
    const r1 = prevBtn.getBoundingClientRect();
    const r2 = nextBtn.getBoundingClientRect();

    const x1 = r1.left - mapRect.left + r1.width / 2;
    const y1 = r1.top - mapRect.top + r1.height / 2;
    const x2 = r2.left - mapRect.left + r2.width / 2;
    const y2 = r2.top - mapRect.top + r2.height / 2;
    const cx = (x1 + x2) / 2 + (x2 >= x1 ? 38 : -38);
    const cy = (y1 + y2) / 2;

    const ns = 'http://' + 'www.w3.org' + '/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'qc-unlock-beam-svg');
    svg.setAttribute('viewBox', `0 0 ${map.offsetWidth} ${map.offsetHeight}`);

    const path = document.createElementNS(ns, 'path');
    const d = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
    path.setAttribute('d', d);
    path.setAttribute('class', 'qc-unlock-beam-path');
    svg.appendChild(path);
    map.appendChild(svg);

    const len = path.getTotalLength();
    path.style.strokeDasharray = `${len}`;
    path.style.strokeDashoffset = `${len}`;

    nextItem.scrollIntoView({ behavior: 'smooth', block: 'center' });

    requestAnimationFrame(() => {
      path.style.transition = 'stroke-dashoffset 1.15s cubic-bezier(0.25, 0.85, 0.35, 1)';
      path.style.strokeDashoffset = '0';
    });

    setTimeout(() => {
      nextItem.classList.remove('is-unlock-pending');
      nextItem.classList.add('is-unlock-celebrating');
      nextBtn.classList.add('is-unlock-star');
      setTimeout(() => {
        nextItem.classList.remove('is-unlock-celebrating');
        nextBtn.classList.remove('is-unlock-star');
        svg.style.opacity = '0';
        setTimeout(() => svg.remove(), 400);
      }, 2400);
    }, 1100);
  }

  const observer = new MutationObserver(() => {
    syncOverlayScrollLock();
    addRoadmapTools();
    addRoadmapScenery();
    addReadPromptButtons();
    addCelebration();
    playUnlockBeamAnimation();
  });
  observer.observe(document.body, { childList: true, subtree: true });
  installDropGuard();
  syncOverlayScrollLock();
  addRoadmapTools();
  addRoadmapScenery();
})();
