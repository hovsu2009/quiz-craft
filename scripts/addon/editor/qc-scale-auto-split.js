(function () {
  if (window.__qcScaleAutoSplitReady) return;
  window.__qcScaleAutoSplitReady = true;

  const TYPES = ['multiple', 'truefalse', 'short', 'essay'];
  const FIELD_IDS = {
    multiple: 'pointMultiple',
    truefalse: 'pointTruefalse',
    short: 'pointShort',
    essay: 'pointEssay'
  };

  function getEffectiveCounts() {
    const baseCounts = typeof questionCounts === 'function' ? questionCounts() : { multiple: 0, truefalse: 0, short: 0, essay: 0 };
    const vc = (typeof settings !== 'undefined' && settings?.variantConfig) ? settings.variantConfig : null;
    if (!vc || !vc.enabled || !vc.counts) return baseCounts;

    const drawn = {};
    TYPES.forEach((tp) => {
      const pool = Number(baseCounts[tp]) || 0;
      const take = parseInt(vc.counts[tp], 10);
      drawn[tp] = (take > 0 && take < pool) ? take : pool;
    });
    return drawn;
  }

  function autoDistributePoints(customMaxScore) {
    const maxInp = document.getElementById('maxScoreInput');
    if (!maxInp) return;

    const targetMax = customMaxScore !== undefined
      ? Math.max(0.1, Number(customMaxScore) || 10)
      : Math.max(0.1, Number(String(maxInp.value || '10').replace(',', '.')) || 10);

    maxInp.value = String(targetMax);

    const counts = getEffectiveCounts();
    const totalQuestions = TYPES.reduce((sum, tp) => sum + (counts[tp] || 0), 0);
    if (!totalQuestions) {
      if (typeof toast === 'function') toast('Chưa có câu hỏi nào để chia điểm.');
      return;
    }

    // Tính điểm trung bình mỗi câu = Thang điểm / Tổng số câu
    const perQuestion = Number((targetMax / totalQuestions).toFixed(4));

    TYPES.forEach((tp) => {
      const inp = document.getElementById(FIELD_IDS[tp]);
      if (!inp) return;
      const cnt = counts[tp] || 0;
      const val = cnt > 0 ? perQuestion : 0;
      inp.value = String(val);

      // Đồng bộ thang điểm Đúng/Sai 4 ý (10% - 25% - 50% - 100%)
      if (tp === 'truefalse') {
        const ratios = [0.1, 0.25, 0.5, 1];
        [1, 2, 3, 4].forEach((k, idx) => {
          const tfInp = document.getElementById('tfPoint' + k);
          if (tfInp) tfInp.value = String(Number((val * ratios[idx]).toFixed(4)));
        });
      }
    });

    if (typeof persistExportModalDraft === 'function') persistExportModalDraft();
    if (typeof checkMultiScoreMismatches === 'function') checkMultiScoreMismatches();
    if (typeof toast === 'function') {
      toast(`⚖️ Đã tự chia đều ${targetMax} điểm cho ${totalQuestions} câu (${perQuestion}đ/câu)!`);
    }
  }

  function injectScaleAndSplitUI() {
    const maxInp = document.getElementById('maxScoreInput');
    const ptMultiple = document.getElementById('pointMultiple');
    if (!maxInp || !ptMultiple) return;

    // 1. Thêm thanh chọn nhanh Thang điểm (10, 20, 100) dưới ô Thang điểm
    const maxLabel = maxInp.closest('label') || maxInp.parentElement;
    if (maxLabel && !document.getElementById('qcQuickScalePresets')) {
      const scaleBar = document.createElement('div');
      scaleBar.id = 'qcQuickScalePresets';
      scaleBar.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:7px';

      [10, 20, 100].forEach((sc) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'button button-ghost';
        btn.style.cssText = 'min-height:30px;padding:0 10px;font-size:11.5px;font-weight:750';
        btn.textContent = `Thang ${sc}`;
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          autoDistributePoints(sc);
        });
        scaleBar.append(btn);
      });
      maxLabel.append(scaleBar);
    }

    // 2. Thêm nút "⚖️ Tự chia điểm" ngay trên lưới Gán điểm cho từng loại câu hỏi
    const pointsGrid = ptMultiple.closest('.points-grid');
    if (pointsGrid && !document.getElementById('qcAutoSplitPointsBar')) {
      const bar = document.createElement('div');
      bar.id = 'qcAutoSplitPointsBar';
      bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap';

      const hint = document.createElement('span');
      hint.style.cssText = 'font-size:11.5px;color:var(--muted)';
      hint.textContent = 'Tự động tính điểm mỗi câu khớp chuẩn với Thang điểm:';

      const splitBtn = document.createElement('button');
      splitBtn.type = 'button';
      splitBtn.className = 'button button-primary';
      splitBtn.style.cssText = 'min-height:32px;padding:0 12px;font-size:12px;font-weight:800';
      splitBtn.textContent = '⚖️ Tự chia điểm';
      splitBtn.addEventListener('click', (e) => {
        e.preventDefault();
        autoDistributePoints();
      });

      bar.append(hint, splitBtn);
      pointsGrid.parentElement.insertBefore(bar, pointsGrid);
    }
  }

  const boot = () => {
    injectScaleAndSplitUI();
    if (document.getElementById('qcAutoSplitPointsBar')) return;
    const obs = new MutationObserver(() => {
      injectScaleAndSplitUI();
      if (document.getElementById('qcAutoSplitPointsBar')) obs.disconnect();
    });
    obs.observe(document.body, { childList: true });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
