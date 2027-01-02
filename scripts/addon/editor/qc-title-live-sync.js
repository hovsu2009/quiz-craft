/**
 * Quiz Craft Addon: Đồng bộ 2 chiều tức thì bất chấp bộ gõ IME & script chặn sự kiện
 * File: scripts/addon/editor/qc-title-live-sync.js
 */
(function () {
  if (window.__qcTitleLiveSyncV4) return;
  window.__qcTitleLiveSyncV4 = true;

  let lastKnownTitle = '';
  let saveTimer = 0;

  // Khởi tạo giá trị ban đầu từ #quizTitle
  function initBaseTitle() {
    const hero = document.getElementById('quizTitle');
    if (hero) {
      lastKnownTitle = hero.textContent.replace(/\r?\n/g, ' ').trim();
    }
  }

  // Lưu ngầm sau khi ngừng sửa 600ms (không gây lag khi đang gõ)
  function scheduleSave(finalTitle) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { if (typeof projectName !== 'undefined') projectName = finalTitle; } catch (_) {}
      window.projectName = finalTitle;
      try { if (typeof meta !== 'undefined' && meta) meta.title = finalTitle; } catch (_) {}

      const curId = (typeof activeProjectId !== 'undefined') ? activeProjectId : window.activeProjectId;
      const projList = (typeof projects !== 'undefined' && Array.isArray(projects)) ? projects : window.projects;
      if (curId !== undefined && Array.isArray(projList)) {
        const curProj = projList.find((p) => String(p.id) === String(curId));
        if (curProj) {
          curProj.name = finalTitle;
          if (curProj.meta) curProj.meta.title = finalTitle;
        }
      }

      const projSel = document.getElementById('projectSelect');
      if (projSel && curId !== undefined) {
        const opt = projSel.querySelector(`option[value="${CSS.escape(String(curId))}"]`);
        const qList = (typeof questions !== 'undefined' && Array.isArray(questions)) ? questions : window.questions;
        const qCount = Array.isArray(qList) ? qList.length : 0;
        if (opt) opt.textContent = `${finalTitle} (${qCount} câu)`;
      }

      try { if (typeof persistExportModalDraft === 'function') persistExportModalDraft(); } catch (_) {}
      try { if (typeof savePrefs === 'function') void savePrefs(); } catch (_) {}
      try { if (typeof save === 'function') void save(); } catch (_) {}
    }, 600);
  }

  // Đẩy tiêu đề mới ra toàn bộ giao diện (Tiêu đề lớn + Ô Tên bài tập + Card Gộp đề + Side Drawer)
  function applyUnifiedTitle(rawText, source) {
    const clean = String(rawText ?? '').replace(/\r?\n/g, ' ');
    const display = clean.trim() || 'Đề chưa đặt tên';
    lastKnownTitle = display;

    const hero = document.getElementById('quizTitle');
    const expInp = document.getElementById('exportTitleInput');
    const multiStrong = document.querySelector('.qc-multi-card.is-current strong');
    const sideHeading = document.querySelector('#qcExportSideDrawerHost h2');

    if (hero && source !== 'hero' && hero.textContent !== display) {
      hero.textContent = display;
    }
    if (expInp && source !== 'export' && expInp.value !== clean) {
      expInp.value = clean;
    }
    if (multiStrong && multiStrong.textContent !== display) {
      multiStrong.textContent = display;
    }
    if (sideHeading && document.getElementById('qcExportSideDrawerHost')?.dataset.sourceId === 'multiPreview') {
      if (sideHeading.textContent !== display) sideHeading.textContent = display;
    }

    scheduleSave(display);
  }

  // Vòng đồng bộ tốc độ khung hình (60fps) — bắt dính mọi thay đổi kể cả khi bộ gõ qc-vn-ime.js chặn sự kiện input
  function liveMirrorLoop() {
    const hero = document.getElementById('quizTitle');
    const expInp = document.getElementById('exportTitleInput');

    if (hero && hero.getAttribute('contenteditable') !== 'true') {
      hero.setAttribute('contenteditable', 'true');
      hero.setAttribute('spellcheck', 'false');
    }

    const active = document.activeElement;

    // Trường hợp 1: Đang gõ trong ô #exportTitleInput
    if (expInp && active === expInp) {
      const currentExp = expInp.value.trim() || 'Đề chưa đặt tên';
      if (currentExp !== lastKnownTitle) {
        applyUnifiedTitle(expInp.value, 'export');
      }
    }
    // Trường hợp 2: Đang gõ trực tiếp trên tiêu đề lớn #quizTitle
    else if (hero && (active === hero || hero.contains(active))) {
      const currentHero = hero.textContent.replace(/\r?\n/g, ' ').trim() || 'Đề chưa đặt tên';
      if (currentHero !== lastKnownTitle) {
        applyUnifiedTitle(hero.textContent, 'hero');
      }
    }
    // Trường hợp 3: Đổi dự án khác từ bên ngoài -> cập nhật lại mốc chuẩn
    else if (hero) {
      const currentHero = hero.textContent.replace(/\r?\n/g, ' ').trim();
      if (currentHero && currentHero !== lastKnownTitle) {
        lastKnownTitle = currentHero;
        if (expInp && expInp.value !== currentHero) {
          expInp.value = currentHero;
        }
      }
    }

  }

  // Chặn phím Enter tạo dòng mới khi sửa trên #quizTitle
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    if ((t?.id === 'quizTitle' || t?.closest?.('#quizTitle')) && e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      (document.getElementById('quizTitle') || t).blur();
    }
  }, true);

  ['input', 'compositionend', 'keyup', 'blur', 'change'].forEach((ev) => {
    document.addEventListener(ev, (e) => {
      const t = e.target;
      if (t?.id === 'exportTitleInput' || t?.id === 'quizTitle' || t?.closest?.('#quizTitle') || t?.id === 'projectSelect') {
        liveMirrorLoop();
        requestAnimationFrame(liveMirrorLoop);
      }
    }, true);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initBaseTitle();
      liveMirrorLoop();
    });
  } else {
    initBaseTitle();
    liveMirrorLoop();
  }
})();
