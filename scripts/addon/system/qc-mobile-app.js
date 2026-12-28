/**
 * Quiz Craft Addon: Mobile Native App Shell & Bottom Tab Bar
 * File: scripts/addon/system/qc-mobile-app.js
 */
(function (global) {
  'use strict';

  function isMobileView() {
    return window.innerWidth <= 820;
  }

  function initMobileAppShell() {
    const tabsBar = document.querySelector('.tabs');
    const authBtn = document.getElementById('authBtn');
    const exportBtn = document.getElementById('exportBtn');
    const mobileBar = document.querySelector('.toolbar-mobile-bar');
    if (!tabsBar || !authBtn) return;

    const statsTab = tabsBar.querySelector('.tab[data-view="stats"]');
    if (statsTab && !statsTab.dataset.desktopText) {
      statsTab.dataset.desktopText = statsTab.textContent.trim() || 'Bảng điểm & Thống kê';
    }

    let accTab = document.getElementById('qcMobileAccountTab');
    if (!accTab) {
      accTab = document.createElement('button');
      accTab.type = 'button';
      accTab.id = 'qcMobileAccountTab';
      accTab.className = 'tab qc-mobile-only-tab';
      accTab.dataset.view = 'account';
      accTab.textContent = 'Tài khoản';
      const restoreRealActiveTab = () => {
        accTab.classList.remove('is-active');
        const currentView = ['editor', 'quiz', 'stats'].find((v) => {
          const sec = document.getElementById(v + 'View');
          return sec && !sec.hidden;
        }) || 'editor';
        tabsBar.querySelectorAll('.tab:not(#qcMobileAccountTab)').forEach((t) => {
          t.classList.toggle('is-active', t.dataset.view === currentView);
        });
      };

      accTab.addEventListener('click', (e) => {
        e.stopImmediatePropagation();
        tabsBar.querySelectorAll('.tab').forEach((t) => t.classList.remove('is-active'));
        accTab.classList.add('is-active');
        authBtn.click();

        const watchModalClose = () => {
          const hasOpenModal = Array.from(document.querySelectorAll('.modal, [role="dialog"]')).some(
            (m) => !m.hidden && m.offsetParent !== null && getComputedStyle(m).display !== 'none'
          );
          if (!hasOpenModal) {
            restoreRealActiveTab();
          } else {
            requestAnimationFrame(watchModalClose);
          }
        };
        setTimeout(watchModalClose, 120);
      }, true);
      if (statsTab) statsTab.insertAdjacentElement('afterend', accTab);
      else tabsBar.appendChild(accTab);
    }

    let quickExport = document.getElementById('qcMobileQuickExportBtn');
    if (exportBtn && mobileBar && !quickExport) {
      quickExport = document.createElement('button');
      quickExport.type = 'button';
      quickExport.id = 'qcMobileQuickExportBtn';
      quickExport.className = 'qc-mobile-quick-export';
      quickExport.textContent = '📤 Xuất bài tập';
      quickExport.addEventListener('click', () => exportBtn.click());
      mobileBar.prepend(quickExport);
    }

    const syncAccountLabel = () => {
      const raw = String(authBtn.textContent || '').trim();
      if (!raw || /đăng\s*nhập/i.test(raw)) accTab.textContent = 'Tài khoản';
      else accTab.textContent = raw.length > 11 ? raw.slice(0, 10) + '…' : raw;
    };

    const syncViewportMode = () => {
      const mobile = isMobileView();
      accTab.hidden = !mobile;
      accTab.style.display = mobile ? '' : 'none';
      if (quickExport) {
        quickExport.hidden = !mobile;
        quickExport.style.display = mobile ? '' : 'none';
      }
      if (statsTab) {
        const targetText = mobile ? 'Thống kê' : (statsTab.dataset.desktopText || 'Bảng điểm & Thống kê');
        if (statsTab.textContent.trim() !== targetText) statsTab.textContent = targetText;
      }
      // Ẩn hoàn toàn đổi ngôn ngữ và nhạc nền trên điện thoại
      ['qcPianoDock', 'qcPianoPopover', 'qcVideoAudioDock'].forEach((id) => {
        const node = document.getElementById(id);
        if (node) {
          node.hidden = mobile;
          node.style.display = mobile ? 'none' : '';
        }
      });
      // Nút mũi tên cuộn nhanh lên đầu trang trên Mobile
      let topBtn = document.getElementById('qcMobileScrollTopBtn');
      if (!topBtn) {
        topBtn = document.createElement('button');
        topBtn.type = 'button';
        topBtn.id = 'qcMobileScrollTopBtn';
        topBtn.setAttribute('aria-label', 'Lên đầu trang');
        topBtn.innerHTML = '↑';
        topBtn.style.cssText = 'position:fixed;right:14px;bottom:74px;z-index:960;width:40px;height:40px;border-radius:50%;border:1px solid rgba(56,189,248,.48);background:rgba(15,23,42,.92);color:#7dd3fc;font-size:18px;font-weight:900;display:none;align-items:center;justify-content:center;box-shadow:0 8px 24px rgba(0,0,0,.55),0 0 14px rgba(56,189,248,.22);backdrop-filter:blur(10px);cursor:pointer;transition:opacity .2s,transform .2s';
        topBtn.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
        document.body.appendChild(topBtn);
        window.addEventListener('scroll', () => {
          if (!isMobileView()) { topBtn.style.display = 'none'; return; }
          topBtn.style.display = window.scrollY > 240 ? 'flex' : 'none';
        }, { passive: true });
      }
      if (!mobile) topBtn.style.display = 'none';

      if (mobile) {
        // Xóa sạch cả dòng "Mẹo: câu hỏi rõ ràng..." lẫn thẻ khung bọc bên ngoài nó
        document.querySelectorAll('p, div, span, section, aside').forEach((el) => {
          if (el.id === 'qcMobileScrollTopBtn' || el.classList.contains('main-content')) return;
          const txt = el.textContent.replace(/\s+/g, ' ').trim();
          if (txt.length > 20 && txt.length < 180 && /Mẹo:\s*câu hỏi rõ ràng/i.test(txt)) {
            el.style.display = 'none';
            if (el.parentElement && el.parentElement.children.length === 1) {
              el.parentElement.style.display = 'none';
            }
          }
        });
        document.querySelectorAll('body > div, body > aside, body > button, body > canvas').forEach((el) => {
          if (el.id === 'qcMobileAccountTab' || el.classList.contains('tabs')) return;
          const st = getComputedStyle(el);
          if (st.position === 'fixed' && el.offsetWidth > 0 && el.offsetWidth <= 165 && el.offsetHeight > 0 && el.offsetHeight <= 175) {
            el.style.display = 'none';
          }
        });
      }
    };

    // Hỗ trợ kéo chuột & lăn chuột để gạt ngang thanh hành động nhanh trên Mobile/DevTools
    const actionStrip = tabsBar.querySelector('div:last-child');
    if (actionStrip && !actionStrip.dataset.qcSwipeBound) {
      actionStrip.dataset.qcSwipeBound = '1';
      let isDown = false, startX = 0, startScroll = 0, dragged = false;
      actionStrip.addEventListener('pointerdown', (e) => {
        isDown = true;
        dragged = false;
        startX = e.clientX;
        startScroll = actionStrip.scrollLeft;
      });
      window.addEventListener('pointermove', (e) => {
        if (!isDown) return;
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 5) dragged = true;
        if (dragged) actionStrip.scrollLeft = startScroll - dx;
      }, { passive: true });
      window.addEventListener('pointerup', () => { isDown = false; }, { passive: true });
      actionStrip.addEventListener('click', (e) => {
        if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; }
      }, true);
      actionStrip.addEventListener('wheel', (e) => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          actionStrip.scrollLeft += e.deltaY;
          e.preventDefault();
        }
      }, { passive: false });
    }

    // Đổi tab trên điện thoại thì đưa nội dung tab lên đầu màn hình (trước đây rơi xuống chân trang)
    tabsBar.addEventListener('click', (e) => {
      const tab = e.target.closest('.tab[data-view]');
      if (!tab || !isMobileView() || tab.dataset.view === 'account') return;
      setTimeout(() => document.getElementById(tab.dataset.view + 'View')?.scrollIntoView({ block: 'start' }), 60);
    });

    syncAccountLabel();
    syncViewportMode();
    new MutationObserver(syncAccountLabel).observe(authBtn, { childList: true, characterData: true, subtree: true });
    if (statsTab) new MutationObserver(syncViewportMode).observe(statsTab, { childList: true, characterData: true, subtree: true });
    window.addEventListener('resize', syncViewportMode, { passive: true });
    setTimeout(syncViewportMode, 800);
    setTimeout(syncViewportMode, 2200);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMobileAppShell);
  } else {
    initMobileAppShell();
  }
})(window);
