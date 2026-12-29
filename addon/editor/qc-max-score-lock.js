/* Quiz Craft — Nút khóa trần Thang điểm & 3 nút Thang 10 / 100 / 1000 */
(function initCleanMaxScoreLockUI() {
  window.__qcMaxScoreLocked = false;
  window.__qcLockedMaxCap = 10;

  function upgradeScaleButtons() {
    const maxInp = document.getElementById('maxScoreInput');
    if (!maxInp) return;
    maxInp.max = '1000';
    const box = maxInp.closest('div')?.parentElement || document.querySelector('[data-export-pane="1"]');
    if (!box) return;
    const btns = Array.from(box.querySelectorAll('button')).filter(b => /^Thang\s+\d+$/i.test((b.textContent || '').trim()));
    const scales = new Array(10, 100, 1000);
    btns.forEach((btn, idx) => {
      const v = scales.at(idx);
      if (!v) return;
      btn.textContent = 'Thang ' + v;
      if (btn.dataset.maxScore !== undefined) btn.dataset.maxScore = String(v);
      btn.disabled = window.__qcMaxScoreLocked;
      btn.style.opacity = window.__qcMaxScoreLocked ? '0.45' : '1';
      btn.style.pointerEvents = window.__qcMaxScoreLocked ? 'none' : '';
      if (!btn.dataset.qc1000Hook) {
        btn.dataset.qc1000Hook = '1';
        btn.addEventListener('click', e => {
          if (window.__qcMaxScoreLocked) { e.preventDefault(); e.stopImmediatePropagation(); return; }
          e.preventDefault(); e.stopImmediatePropagation();
          maxInp.value = String(v);
          maxInp.dispatchEvent(new Event('input', { bubbles: true }));
          maxInp.dispatchEvent(new Event('change', { bubbles: true }));
        }, true);
      }
    });
  }

  function setLocked(next) {
    window.__qcMaxScoreLocked = !!next;
    const btn = document.getElementById('qcLockMaxScoreBtn');
    const maxInp = document.getElementById('maxScoreInput');
    if (btn) {
      btn.textContent = window.__qcMaxScoreLocked ? '🔒 Đã khóa' : '🔓 Không khóa';
      btn.style.borderColor = window.__qcMaxScoreLocked ? '#f59e0b' : 'var(--line)';
      btn.style.background = window.__qcMaxScoreLocked ? 'rgba(245,158,11,.18)' : 'var(--soft)';
      btn.style.color = window.__qcMaxScoreLocked ? '#fbbf24' : 'var(--muted)';
    }
    if (maxInp) {
      if (window.__qcMaxScoreLocked) {
        const cur = Number(String(maxInp.value || '10').replace(',', '.'));
        window.__qcLockedMaxCap = Number.isFinite(cur) && cur > 0 ? Math.min(1000, cur) : 10;
        maxInp.value = String(window.__qcLockedMaxCap);
      }
      maxInp.readOnly = window.__qcMaxScoreLocked;
      maxInp.style.opacity = window.__qcMaxScoreLocked ? '0.82' : '1';
      maxInp.style.borderColor = window.__qcMaxScoreLocked ? '#f59e0b' : '';
    }
    upgradeScaleButtons();
    if (window.__qcMaxScoreLocked) {
      const firstInp = ['pointMultiple', 'pointTruefalse', 'pointShort', 'pointEssay']
        .map(id => document.getElementById(id)).find(el => el && Number(el.value) >= 0);
      if (firstInp) firstInp.dispatchEvent(new Event('change', { bubbles: true }));
      if (typeof toast === 'function') toast('🔒 Đã khóa trần Thang điểm = ' + window.__qcLockedMaxCap + 'đ (ưu tiên TN → ĐS → TLN → TL).');
    } else if (typeof toast === 'function') {
      toast('🔓 Đã mở khóa Thang điểm.');
    }
  }

  document.addEventListener('click', e => {
    if (e.target.closest('#qcLockMaxScoreBtn')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      setLocked(!window.__qcMaxScoreLocked);
    }
  }, true);

  document.addEventListener('DOMContentLoaded', upgradeScaleButtons);
  document.getElementById('exportBtn')?.addEventListener('click', () => setTimeout(upgradeScaleButtons, 40));
})();
