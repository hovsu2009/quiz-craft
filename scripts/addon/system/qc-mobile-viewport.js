/* Quiz Craft · Mobile viewport and on-screen keyboard compensation. */
(() => {
  'use strict';
  const root = document.documentElement;
  let raf = 0;
  const update = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const viewport = window.visualViewport;
      const height = Math.max(1, viewport?.height || window.innerHeight || 1);
      root.style.setProperty('--qc-viewport-height', `${height}px`);
      const focused = document.activeElement;
      const editable = focused && (focused.matches('input,textarea,select,[contenteditable="true"]'));
      const keyboardOpen = Boolean(editable && window.innerHeight - height > 110);
      document.body?.classList.toggle('qc-keyboard-open', keyboardOpen);
      root.classList.toggle('qc-keyboard-open', keyboardOpen);
    });
  };
  ['resize','orientationchange'].forEach(name => window.addEventListener(name, update, {passive:true}));
  window.visualViewport?.addEventListener('resize', update, {passive:true});
  window.visualViewport?.addEventListener('scroll', update, {passive:true});
  document.addEventListener('focusin', update, true);
  document.addEventListener('focusout', () => setTimeout(update, 80), true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', update, {once:true}); else update();
})();
