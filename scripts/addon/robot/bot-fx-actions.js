/* Quiz Craft – Hiệu ứng biểu cảm, 3 chấm typing & Tương tác chỉ dẫn màn hình cho Neko-Orb */
(function (global) {
  'use strict';

  function injectFxStyles() {
    if (document.getElementById('qcNekoFxStyle')) return;
    const st = document.createElement('style');
    st.id = 'qcNekoFxStyle';
    st.textContent = `
      @keyframes qcBotHop { 0%,100%{transform:translateY(0) scale(1)} 35%{transform:translateY(-14px) scale(1.08,0.94)} 70%{transform:translateY(-4px) scale(0.96,1.04)} }
      @keyframes qcBotThink { 0%,100%{transform:rotate(-5deg) scale(1.03)} 50%{transform:rotate(6deg) scale(1.07)} }
      @keyframes qcBotGuide { 0%,100%{transform:translateY(0) rotateY(0) scale(1)} 35%{transform:translateY(-7px) rotateY(-18deg) scale(1.08)} 70%{transform:translateY(-2px) rotateY(12deg) scale(1.04)} }
      @keyframes qcDotBounce { 0%,80%,100%{transform:translateY(0);opacity:.35} 40%{transform:translateY(-5px);opacity:1} }
      @keyframes qcTargetBlink {
        0%,100%{filter:brightness(1);transform:scale(1);box-shadow:0 0 0 0 rgba(250,204,21,0)}
        50%{filter:brightness(1.65);transform:scale(1.07);box-shadow:0 0 18px 4px rgba(250,204,21,.95),0 0 28px rgba(56,189,248,.85)}
      }
      #qcNekoBotBtn.is-happy { animation:qcOrbCelebrate .95s cubic-bezier(.2,.9,.32,1.25) both!important;filter:drop-shadow(0 0 18px rgba(52,211,153,.85))!important; }
      #qcNekoBotBtn.is-thinking { animation:qcBotThink 1.1s ease-in-out infinite!important;filter:drop-shadow(0 0 20px rgba(168,85,247,.85))!important; }
      #qcNekoBotBtn.is-guiding { animation:qcBotGuide 1.25s ease-in-out infinite!important;filter:drop-shadow(0 0 22px rgba(250,204,21,.9))!important; }
      body[data-graphics="low"] #qcNekoBotBtn::before,body[data-graphics="low"] #qcNekoBotBtn::after{display:none!important}
      .qc-typing-dots { display:inline-flex; align-items:center; gap:4px; height:16px; padding:0 4px; }
      .qc-typing-dots span { width:6px; height:6px; border-radius:50%; background:#7dd3fc; animation:qcDotBounce 1.2s infinite ease-in-out; }
      .qc-typing-dots span:nth-child(2) { animation-delay:.18s; }
      .qc-typing-dots span:nth-child(3) { animation-delay:.36s; }
      .qc-bot-highlight { animation: qcTargetBlink .24s ease-in-out infinite !important; position: relative; z-index: 50; }
    `;
    document.head.appendChild(st);
  }

  function findElementByText(selectors, regex) {
    for (const sel of selectors) {
      const found = Array.from(document.querySelectorAll(sel)).find(el => el.offsetParent !== null && regex.test(el.textContent || ''));
      if (found) return found;
    }
    return null;
  }

  function highlightElement(el) {
    if (!el) return false;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const prev = { bg: el.style.background, color: el.style.color, outline: el.style.outline, shadow: el.style.boxShadow };
    const restore = () => {
      el.style.background = prev.bg;
      el.style.color = prev.color;
      el.style.outline = prev.outline;
      el.style.boxShadow = prev.shadow;
    };
    let on = false;
    const blinkIv = setInterval(() => {
      on = !on;
      if (on) {
        el.style.setProperty('background', 'linear-gradient(135deg,#fde047,#f59e0b)', 'important');
        el.style.setProperty('color', '#0f172a', 'important');
        el.style.setProperty('outline', '2.5px solid #fff', 'important');
        el.style.setProperty('box-shadow', '0 0 20px 5px rgba(250,204,21,.95)', 'important');
      } else {
        restore();
      }
    }, 180);
    setTimeout(() => { clearInterval(blinkIv); restore(); }, 1500);
    return true;
  }

  global.QCRobotFX = {
    init() { injectFxStyles(); },
    setMood(mood, durationMs = 1600) {
      injectFxStyles();
      const btn = document.getElementById('qcNekoBotBtn');
      if (!btn) return;
      btn.querySelector('.qc-neko-zzz')?.remove();
      btn.classList.remove('is-happy', 'is-thinking', 'is-guiding');
      if (!mood) return;
      btn.classList.add('is-' + mood);
      if (durationMs > 0) setTimeout(() => btn.classList.remove('is-' + mood), durationMs);
    },
    createTypingBubble(container) {
      injectFxStyles();
      const div = document.createElement('div');
      div.className = 'qc-neko-msg bot';
      div.innerHTML = '<span class="qc-typing-dots"><span></span><span></span><span></span></span>';
      container.appendChild(div);
      container.scrollTop = container.scrollHeight;
      return div;
    },
    tryScreenAction(query) {
      injectFxStyles();
      const q = String(query || '').toLowerCase();
      if (/xuất\s*(bài|đề|file|link|qr)/i.test(q)) {
        const target = document.getElementById('exportBtn') || findElementByText(['button', 'a'], /xuất bài tập/i);
        if (highlightElement(target)) return true;
      }
      if (/câu\s*(hỏi)?\s*lỗi|nghi\s*lỗi|sửa\s*lỗi/i.test(q)) {
        const target = document.querySelector('.question-item.is-suspect, [data-suspect="1"]') || findElementByText(['button', '.badge', '.chip'], /nghi lỗi/i);
        if (highlightElement(target)) return true;
      }
      const highlightAndClick = (el, delay = 850) => {
        if (!el) return false;
        highlightElement(el);
        let manual = false;
        const onManual = () => { manual = true; };
        el.addEventListener('click', onManual, { once: true });
        setTimeout(() => {
          el.removeEventListener('click', onManual);
          if (!manual) el.click();
        }, delay);
        return true;
      };

      const runChain = (parentRx, childRx) => {
        const existingChild = findElementByText(['button', '[role="tab"]', 'label', '.tab', '.pill'], childRx);
        if (existingChild) return highlightAndClick(existingChild, 850);

        const parentBtn = findElementByText(['button', '[role="tab"]', 'a'], parentRx);
        if (!parentBtn) return false;
        highlightElement(parentBtn);

        let userClicked = false;
        const onUserClick = () => { userClicked = true; };
        parentBtn.addEventListener('click', onUserClick, { once: true });

        setTimeout(() => {
          parentBtn.removeEventListener('click', onUserClick);
          if (userClicked) return;
          parentBtn.click();
          setTimeout(() => {
            const childEl = findElementByText(['button', '[role="tab"]', 'label', '.tab', '.pill'], childRx);
            if (childEl) highlightAndClick(childEl, 850);
          }, 300);
        }, 1400);
        return true;
      };

      if (!/cách|là gì|thế nào|không|có giữ|có cần/i.test(q)) {
        if (/\bjson\b/i.test(q) && runChain(/nhập\s*đề\s*tự\s*động/i, /nhập\s*bằng\s*json|\bjson\b/i)) return true;
        if (/tách\s*đề|word|pdf/i.test(q) && runChain(/nhập\s*đề\s*tự\s*động/i, /tách\s*đề\s*offline/i)) return true;
      }
      if (/in\s*đề|khổ\s*a4/i.test(q)) {
        const target = document.getElementById('qcPrintA4Btn') || findElementByText(['button'], /in đề|a4/i);
        if (highlightElement(target)) return true;
      }
      return false;
    }
  };
})(window);
