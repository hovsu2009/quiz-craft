
(function(){
  let openedAt = Date.now(), pointerMoves = 0, keyPresses = 0, touchCount = 0;
  window.__qcHumanToken = '';
  document.addEventListener('pointermove', () => { pointerMoves++; }, { passive: true });
  document.addEventListener('keydown', () => { keyPresses++; }, { passive: true });
  document.addEventListener('touchstart', () => { touchCount++; pointerMoves += 3; }, { passive: true });

  window.__qcResetHumanCaptcha = function() {
    window.__qcHumanToken = '';
    openedAt = Date.now();
    document.querySelectorAll('.qc-captcha-box').forEach(box => {
      box.classList.remove('is-verifying', 'is-verified');
      box.setAttribute('aria-checked', 'false');
      const chk = box.querySelector('.qc-captcha-check');
      const txt = box.querySelector('.qc-captcha-text');
      if (chk) chk.textContent = '';
      if (txt) txt.textContent = 'Tôi không phải là người máy';
    });
  };

  async function verifyHumanBox(box, ev) {
    if (box.classList.contains('is-verifying') || box.classList.contains('is-verified')) return;
    const modal = box.closest('.modal');
    const hp = modal ? modal.querySelector('.qc-hp-field') : null;
    if (hp && hp.value) return;

    box.classList.add('is-verifying');
    const chk = box.querySelector('.qc-captcha-check');
    const txt = box.querySelector('.qc-captcha-text');
    if (chk) chk.textContent = '';
    if (txt) txt.textContent = 'Đang phân tích hành vi...';

    await new Promise(r => setTimeout(r, 1100));

    const elapsed = Date.now() - openedAt;
    const isTrusted = !ev || ev.isTrusted !== false;
    const hasHumanSignal = (pointerMoves + touchCount + keyPresses) >= 2 && elapsed >= 1200 && isTrusted;

    box.classList.remove('is-verifying');
    if (!hasHumanSignal) {
      if (txt) txt.textContent = 'Phát hiện thao tác bất thường, thử lại';
      return;
    }

    const ts = Date.now();
    const raw = 'QC-HUMAN|' + ts + '|' + pointerMoves + '|' + navigator.userAgent.length;
    let sig = 0;
    for (let i = 0; i < raw.length; i++) sig = ((sig << 5) - sig + raw.charCodeAt(i)) | 0;
    window.__qcHumanToken = 'QCG1.' + ts + '.' + Math.abs(sig).toString(36);

    box.classList.add('is-verified');
    box.setAttribute('aria-checked', 'true');
    if (chk) chk.textContent = '✓';
    if (txt) txt.textContent = 'Đã xác minh người dùng';
  }

  document.addEventListener('click', e => {
    const box = e.target.closest('.qc-captcha-box');
    if (box) verifyHumanBox(box, e);
  });
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('qc-captcha-box')) {
      e.preventDefault();
      verifyHumanBox(e.target, e);
    }
  });
})();
