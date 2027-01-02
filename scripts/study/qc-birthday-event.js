/* Quiz Craft Study — Sự Kiện Sinh Nhật 11/09, Kho 30 Vật Phẩm (30 Năm) & Xếp Hạng Sưu Tập */
(function initAuthorBirthdayEvent() {
  'use strict';
  const ITEMS_KEY = 'qc_bday_1109_items_v1';
  const EQUIPPED_KEY = 'qc_bday_1109_equipped_v1';
  const CLAIMED_YEAR_KEY = 'qc_bday_1109_claimed_years_v1';
  const PREVIEW_KEY = 'qc_bday_1109_preview_v1';

  // Kho 30 Vật Phẩm Độc Quyền luân phiên trọn 30 năm (mỗi năm 1 món riêng)
  const RELIC_THEMES_CSS = {
    cake_gold:
      'html[data-qc-relic-theme="cake_gold"]{--bg:#140c1c!important;--surface:#1e1229!important;--paper:#160d20!important;--card:#241632!important;--line:rgba(251,191,36,0.34)!important;--primary:#fbbf24!important;--primary-dark:#d97706!important;--primary-ink:#291300!important;--accent:#f472b6!important}' +
      'html[data-qc-relic-theme="cake_gold"] body{background-image:radial-gradient(circle at 18% 12%,rgba(251,191,36,0.14),transparent 42%),radial-gradient(circle at 85% 22%,rgba(244,114,182,0.14),transparent 45%)!important}' +
      'html[data-qc-relic-theme="cake_gold"] .duo-unit-banner{background:linear-gradient(135deg,#b45309 0%,#be185d 55%,#7e22ce 100%)!important;border:1.5px solid rgba(253,224,71,0.65)!important;box-shadow:0 14px 34px rgba(245,158,11,0.25)!important}'
  };

  function applyEquippedRelicTheme(eqItem) {
    const themeId = eqItem ? (eqItem.themeId || (eqItem.icon === '🎂' ? 'cake_gold' : '')) : '';
    let styleTag = document.getElementById('qcRelicThemeStyle');
    if (themeId && RELIC_THEMES_CSS[themeId]) {
      if (!styleTag) {
        styleTag = document.createElement('style');
        styleTag.id = 'qcRelicThemeStyle';
        document.head.appendChild(styleTag);
      }
      styleTag.textContent = RELIC_THEMES_CSS[themeId];
      document.documentElement.setAttribute('data-qc-relic-theme', themeId);
    } else {
      document.documentElement.removeAttribute('data-qc-relic-theme');
      if (styleTag) styleTag.textContent = '';
    }
  }

  const ANNUAL_RELICS = [
    { icon: '👑', name: 'Vương Miện Sao Băng', tag: 'Độc bản mùa', themeId: 'crown_meteor' },
    { icon: '🎂', name: 'Bánh Kem Hoàng Kim', tag: 'Độc bản mùa', themeId: 'cake_gold' },
    { icon: '🧋', name: 'Trà Sữa Full Topping', tag: 'Độc bản mùa' },
    { icon: '⌨️', name: 'Bàn Phím Cơ RGB', tag: 'Độc bản mùa' },
    { icon: '🎧', name: 'Tai Nghe Tập Trung', tag: 'Độc bản mùa' },
    { icon: '🐱', name: 'Mèo Thần Tài May Mắn', tag: 'Độc bản mùa' },
    { icon: '🔮', name: 'Cầu Pha Lê Tri Thức', tag: 'Độc bản mùa' },
    { icon: '🗡️', name: 'Kiếm Ánh Sáng', tag: 'Độc bản mùa' },
    { icon: '🏆', name: 'Cúp Vàng Vinh Quang', tag: 'Độc bản mùa' },
    { icon: '💎', name: 'Trái Tim Kim Cương', tag: 'Độc bản mùa' },
    { icon: '🚀', name: 'Tên Lửa Vượt Vũ Trụ', tag: 'Độc bản mùa' },
    { icon: '🖋️', name: 'Bút Máy Thiên Tài', tag: 'Độc bản mùa' },
    { icon: '🐉', name: 'Ấn Rồng Học Giả', tag: 'Độc bản mùa' },
    { icon: '🎮', name: 'Tay Cầm Huyền Thoại', tag: 'Độc bản mùa' },
    { icon: '🔥', name: 'Ngọn Lửa Bất Diệt', tag: 'Độc bản mùa' },
    { icon: '🪐', name: 'Nhẫn Sao Thổ', tag: 'Độc bản mùa' },
    { icon: '🦊', name: 'Cáo Chín Đuôi Thông Thái', tag: 'Độc bản mùa' },
    { icon: '⚡', name: 'Tia Chớp Tốc Độ', tag: 'Độc bản mùa' },
    { icon: '🎖️', name: 'Huân Chương Tiên Phong', tag: 'Độc bản mùa' },
    { icon: '🧩', name: 'Mảnh Ghép Bí Ẩn', tag: 'Độc bản mùa' },
    { icon: '🧭', name: 'La Bàn Định Hướng', tag: 'Độc bản mùa' },
    { icon: '🦉', name: 'Cú Mèo Cày Đêm', tag: 'Độc bản mùa' },
    { icon: '🌟', name: 'Ngôi Sao Phương Bắc', tag: 'Độc bản mùa' },
    { icon: '🎁', name: 'Hộp Quà Khởi Nguyên', tag: 'Độc bản mùa' },
    { icon: '🛡️', name: 'Khiên Pha Lê Bất Hoại', tag: 'Độc bản mùa' },
    { icon: '🪄', name: 'Gậy Phép Phù Thủy', tag: 'Độc bản mùa' },
    { icon: '🌌', name: 'Tinh Vân Khai Sáng', tag: 'Độc bản mùa' },
    { icon: '🦅', name: 'Phượng Hoàng Lửa', tag: 'Độc bản mùa' },
    { icon: '⏳', name: 'Đồng Hồ Cát Thời Gian', tag: 'Độc bản mùa' },
    { icon: '🏅', name: 'Huy Hiệu Huyền Thoại 30 Năm', tag: 'Độc bản mùa' }
  ];

  const getRealNow = () => (window.__qcGetRealNow ? window.__qcGetRealNow() : new Date());

  function getRelicForYear(year) {
    const y = Number(year) || getRealNow().getFullYear();
    const base = ANNUAL_RELICS[Math.abs(y - 2026) % ANNUAL_RELICS.length];
    return {
      id: 'bday_1109_' + y,
      year: y,
      icon: base.icon,
      name: base.name + ' ' + y,
      rarity: base.tag + ' 11/09/' + y,
      themeId: base.themeId || ''
    };
  }

  function isTodaySept11() {
    const now = window.__qcGetRealNow ? window.__qcGetRealNow() : new Date();
    return (now.getMonth() + 1 === 9 && now.getDate() === 11);
  }

  function loadOwnedItems() {
    try {
      const list = JSON.parse(localStorage.getItem(ITEMS_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (_) { return []; }
  }

  function saveOwnedItems(list) {
    try { localStorage.setItem(ITEMS_KEY, JSON.stringify(list)); } catch (_) {}
  }

  function getEquippedItem() {
    const eqId = localStorage.getItem(EQUIPPED_KEY) || '';
    if (!eqId) return null;
    return loadOwnedItems().find(it => it.id === eqId) || null;
  }

  function getCollectorTitle(count) {
    if (count >= 5) return { label: '👑 Huyền Thoại Sưu Tập', color: '#fbbf24' };
    if (count >= 3) return { label: '💎 Thợ Săn Di Vật', color: '#38bdf8' };
    if (count >= 2) return { label: '✨ Nhà Sưu Tập Bạc', color: '#cbd5e1' };
    if (count >= 1) return { label: '🎒 Tân Binh Sưu Tập', color: '#34d399' };
    return { label: 'Chưa có vật phẩm', color: '#94a3b8' };
  }

  async function syncRelicsToAcc7() {
    try {
      const rawProf = JSON.parse(localStorage.getItem('qc_student_hub_profile_v1') || '{}');
      const email = String(rawProf.email || '').trim().toLowerCase();
      if (!email || !email.includes('@')) return;
      const studyCluster = window.QC_ROUTER?.getStudyCluster?.();
      if (!studyCluster?.url || !studyCluster?.key) return;
      const owned = loadOwnedItems();
      const eq = getEquippedItem();
      await fetch(studyCluster.url + '/rest/v1/study_leaderboard?email=eq.' + encodeURIComponent(email), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'apikey': studyCluster.key,
          'Authorization': 'Bearer ' + studyCluster.key,
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          equipped_icon: eq ? eq.icon : '',
          relic_count: owned.length
        })
      });
    } catch (_) {}
  }

  function launchConfetti() {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
    const colors = ['#fbbf24', '#f472b6', '#38bdf8', '#34d399', '#fde047'];
    for (let i = 0; i < 42; i++) {
      const el = document.createElement('i');
      el.className = 'qc-study-confetti';
      el.style.left = (Math.random() * 100) + 'vw';
      el.style.animationDelay = (Math.random() * 350) + 'ms';
      el.style.setProperty('--drift', ((Math.random() - 0.5) * 220) + 'px');
      el.style.background = colors[i % colors.length];
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1800);
    }
  }

  function openGiftClaimModal(year) {
    document.getElementById('qcBdayGiftModal')?.remove();
    const relic = getRelicForYear(year);
    const owned = loadOwnedItems();
    const alreadyHas = owned.some(it => it.id === relic.id);

    const modal = document.createElement('div');
    modal.id = 'qcBdayGiftModal';
    modal.className = 'st-modal';
    modal.style.zIndex = '10075';
    modal.innerHTML =
      '<div class="st-modal-card qc-bday-gift-card" style="width:min(100%, 440px);padding:26px 24px;text-align:center;display:grid;gap:14px">' +
        '<div style="font-size:11px;font-weight:900;letter-spacing:.1em;color:#fbbf24">🎂 QUÀ KỶ NIỆM 11/09/' + year + '</div>' +
        '<div class="qc-relic-orb">' + relic.icon + '</div>' +
        '<strong style="font-size:19px;color:#fde68a">' + relic.name + '</strong>' +
        '<div style="display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap">' +
          '<span style="padding:4px 12px;border-radius:99px;background:rgba(251,191,36,0.16);border:1px solid rgba(251,191,36,0.45);color:#fbbf24;font-size:11.5px;font-weight:800">' + relic.rarity + '</span>' +
          (alreadyHas ? '<span style="padding:4px 12px;border-radius:99px;background:rgba(16,185,129,0.18);border:1px solid rgba(52,211,153,0.5);color:#34d399;font-size:11.5px;font-weight:800">✅ Đã nhận vào túi đồ</span>' : '') +
        '</div>' +
        '<p style="margin:0;font-size:13.5px;color:var(--muted);line-height:1.6">' +
          'Món quà nhỏ mình làm riêng cho đúng ngày sinh nhật <b style="color:#fde68a">11/09/' + year + '</b>. Ai ghé học hôm nay thì nhận lưu túi đồ vĩnh viễn luôn, qua ngày mai là đóng hộp không nhận lại được nữa nhé!' +
        '</p>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:4px">' +
          '<button type="button" id="qcGiftCloseBtn" class="st-btn">Để sau</button>' +
          '<button type="button" id="qcGiftClaimBtn" class="st-btn st-btn-primary" style="background:linear-gradient(135deg,#f59e0b,#ec4899);color:#fff;border:0">' +
            (alreadyHas ? '💌 Gửi lời chúc' : '🎁 Nhận & Đeo ngay') +
          '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);

    const close = () => modal.remove();
    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('#qcGiftCloseBtn')) close();
    });

    modal.querySelector('#qcGiftClaimBtn')?.addEventListener('click', () => {
      if (alreadyHas) {
        close();
        if (typeof window.__qcOpenAuthorBdayWishModal === 'function') {
          window.__qcOpenAuthorBdayWishModal();
        } else {
          const mailHost = ['mail', 'google', 'com'].join('.');
          const su = encodeURIComponent('🎂 Chúc mừng sinh nhật tác giả Quiz Craft (11/09)!');
          window.open('https://' + mailHost + '/mail/?view=cm&fs=1&to=hosu2k9%40gmail.com&su=' + su, '_blank', 'noopener,noreferrer');
        }
        return;
      }

      const list = loadOwnedItems();
      list.push({ ...relic, claimedAt: Date.now() });
      saveOwnedItems(list);
      localStorage.setItem(EQUIPPED_KEY, relic.id);
      const claimedYears = JSON.parse(localStorage.getItem(CLAIMED_YEAR_KEY) || '{}');
      claimedYears[String(year)] = true;
      localStorage.setItem(CLAIMED_YEAR_KEY, JSON.stringify(claimedYears));

      launchConfetti();
      close();
      renderEquippedBadgeInHeader();
      syncRelicsToAcc7();
      (window.__qcStudyToast || (() => {}))('🎉 Đã bỏ túi và đeo "' + relic.name + '" lên cạnh tên!', 'success');
    });
  }
  async function openInventoryModal(defaultTab = 'bag') {
    document.getElementById('qcBdayBagModal')?.remove();
    const owned = loadOwnedItems();
    const eqId = localStorage.getItem(EQUIPPED_KEY) || '';
    const isPreview = sessionStorage.getItem(PREVIEW_KEY) === '1';
    const titleInfo = getCollectorTitle(owned.length);

    const modal = document.createElement('div');
    modal.id = 'qcBdayBagModal';
    modal.className = 'st-modal';
    modal.style.zIndex = '10070';
    modal.innerHTML =
      '<div class="st-modal-card" style="width:min(100%, 510px);padding:24px;display:grid;gap:14px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center">' +
          '<div><small style="font-size:10.5px;font-weight:800;color:#fbbf24;letter-spacing:.08em">KHO BÁU KỶ NIỆM 11/09</small><h2 style="margin:2px 0 0;font-size:18px">🎒 Bộ sưu tập &amp; Xếp hạng</h2></div>' +
          '<button type="button" class="st-icon-close" data-bag-close>✕</button>' +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-radius:12px;background:var(--paper);border:1px solid var(--line);font-size:12.5px">' +
          '<span>Danh hiệu: <b style="color:' + titleInfo.color + '">' + titleInfo.label + '</b></span>' +
          '<span>Đang giữ: <b style="color:#fbbf24">' + owned.length + ' món</b></span>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
          '<button type="button" class="st-btn ' + (defaultTab === 'bag' ? 'st-btn-primary' : '') + '" data-col-tab="bag">🎒 Túi đồ của tôi (' + owned.length + ')</button>' +
          '<button type="button" class="st-btn ' + (defaultTab === 'rank' ? 'st-btn-primary' : '') + '" data-col-tab="rank">🏆 Xếp hạng Sưu tập</button>' +
        '</div>' +
        '<div id="qcCollectionBody" style="display:grid;gap:9px;max-height:46dvh;overflow-y:auto"></div>' +
        '<div style="display:flex;justify-content:flex-end;align-items:center;padding-top:6px;border-top:1px solid var(--line)">' +
          '<button type="button" class="st-btn" data-bag-close>Đóng</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);

    const bodyBox = modal.querySelector('#qcCollectionBody');

    function renderBagTab() {
      const currentEqId = localStorage.getItem(EQUIPPED_KEY) || '';
      bodyBox.innerHTML = owned.length
        ? owned.map(it => {
            const isEq = it.id === currentEqId;
            return '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:14px;background:var(--paper);border:1.5px solid ' + (isEq ? '#fbbf24' : 'var(--line)') + '">' +
              '<div style="display:flex;align-items:center;gap:12px">' +
                '<span style="font-size:28px">' + it.icon + '</span>' +
                '<div><strong style="display:block;font-size:14px">' + it.name + '</strong><small style="color:#fbbf24;font-size:11.5px">' + it.rarity + '</small></div>' +
              '</div>' +
              '<button type="button" class="st-btn ' + (isEq ? '' : 'st-btn-primary') + '" data-equip-id="' + it.id + '">' + (isEq ? 'Đang đeo' : 'Đeo lên') + '</button>' +
            '</div>';
          }).join('')
        : '<div style="padding:22px;border-radius:14px;border:1px dashed var(--line);text-align:center;color:var(--muted);font-size:13px">Túi đồ của bạn chưa có món nào.<br>Nhớ ghé Quiz Craft vào đúng ngày <b>11/09</b> hằng năm để săn vật phẩm độc bản nhé!</div>';
    }

    async function renderRankTab() {
      bodyBox.innerHTML = '<div style="padding:20px;text-align:center;color:var(--muted);font-size:13px">⏳ Đang tải bảng xếp hạng nhà sưu tập...</div>';
      try {
        const studyCluster = window.QC_ROUTER?.getStudyCluster?.();
        if (!studyCluster?.url || !studyCluster?.key) throw new Error('Chưa kết nối đám mây');
        const res = await fetch(
          studyCluster.url + '/rest/v1/study_leaderboard?relic_count=gt.0&select=name_code,class_code,equipped_icon,relic_count,xp&order=relic_count.desc,xp.desc&limit=50',
          { headers: { apikey: studyCluster.key, Authorization: 'Bearer ' + studyCluster.key } }
        );
        const rows = res.ok ? await res.json() : [];
        await window.QC_CODEC?.ready;
        if (!rows.length) {
          bodyBox.innerHTML = '<div style="padding:20px;text-align:center;color:var(--muted);font-size:13px">Chưa có ai ghi danh trên Bảng xếp hạng Sưu tập.<br>Hãy đăng nhập Gmail và nhận quà 11/09 để trở thành người đầu tiên!</div>';
          return;
        }
        bodyBox.innerHTML = rows.map((r, idx) => {
          const medal = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : ('#' + (idx + 1))));
          const name = window.QC_CODEC?.decodeName ? window.QC_CODEC.decodeName(r.name_code) : r.name_code;
          const badge = r.equipped_icon ? (' ' + r.equipped_icon) : '';
          return '<div style="display:flex;align-items:center;justify-content:space-between;padding:11px 14px;border-radius:13px;background:var(--paper);border:1px solid var(--line)">' +
            '<div style="display:flex;align-items:center;gap:10px">' +
              '<strong style="min-width:30px;text-align:center;color:' + (idx < 3 ? '#fbbf24' : 'var(--muted)') + '">' + medal + '</strong>' +
              '<div><strong style="font-size:13.5px">' + name + badge + '</strong><small style="display:block;color:var(--muted);font-size:11.5px">' + (r.class_code ? 'Lớp ' + r.class_code + ' · ' : '') + getCollectorTitle(r.relic_count).label + '</small></div>' +
            '</div>' +
            '<strong style="color:#fbbf24;font-size:13.5px">' + r.relic_count + ' món</strong>' +
          '</div>';
        }).join('');
      } catch (_) {
        bodyBox.innerHTML = '<div style="padding:20px;text-align:center;color:var(--muted);font-size:13px">Không tải được dữ liệu xếp hạng lúc này.</div>';
      }
    }

    if (defaultTab === 'rank') renderRankTab();
    else renderBagTab();

    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('[data-bag-close]')) { modal.remove(); return; }
      const tabBtn = e.target.closest('[data-col-tab]');
      if (tabBtn) {
        const nextTab = tabBtn.dataset.colTab;
        modal.querySelectorAll('[data-col-tab]').forEach(b => b.classList.toggle('st-btn-primary', b === tabBtn));
        if (nextTab === 'rank') renderRankTab();
        else renderBagTab();
        return;
      }
      const eqBtn = e.target.closest('[data-equip-id]');
      if (eqBtn) {
        const targetId = eqBtn.dataset.equipId;
        if (localStorage.getItem(EQUIPPED_KEY) === targetId) localStorage.removeItem(EQUIPPED_KEY);
        else localStorage.setItem(EQUIPPED_KEY, targetId);
        renderEquippedBadgeInHeader();
        window.__qcRefreshStudyHub?.();
        syncRelicsToAcc7();
        renderBagTab();
      }
    });
  }

  function renderEquippedBadgeInHeader() {
    const eq = getEquippedItem();
    applyEquippedRelicTheme(eq);
    const tag = document.getElementById('stProfileTag');
    if (!tag) return;
    tag.querySelector('.qc-equipped-relic')?.remove();
    if (eq) {
      const span = document.createElement('span');
      span.className = 'qc-equipped-relic';
      span.title = 'Đang đeo: ' + eq.name + ' (' + eq.rarity + ')';
      span.style.cssText = 'display:inline-flex;align-items:center;padding:1px 7px;margin-right:6px;border-radius:99px;background:rgba(251,191,36,0.18);border:1px solid rgba(251,191,36,0.55);font-size:12px;vertical-align:middle';
      span.textContent = eq.icon;
      tag.prepend(span);
    }
  }

  function mountEventUi() {
    const actionsBar = document.querySelector('.st-actions');
    if (actionsBar && !document.getElementById('stBdayBagBtn')) {
      const bagBtn = document.createElement('button');
      bagBtn.id = 'stBdayBagBtn';
      bagBtn.type = 'button';
      bagBtn.className = 'st-btn';
      bagBtn.title = 'Bộ sưu tập & Xếp hạng vật phẩm 11/09';
      bagBtn.innerHTML = '🎒 Sưu tập';
      bagBtn.addEventListener('click', () => openInventoryModal('bag'));
      actionsBar.insertBefore(bagBtn, actionsBar.firstChild);
    }

    renderEquippedBadgeInHeader();

    if (isTodaySept11()) {
      document.documentElement.setAttribute('data-qc-event', 'bday-1109');
      const curYear = getRealNow().getFullYear();

      if (!document.getElementById('qcBdayBannerStyle')) {
        const st = document.createElement('style');
        st.id = 'qcBdayBannerStyle';
        st.textContent =
          '.qc-bday-banner{display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap;padding:16px 22px;margin-bottom:14px;border-radius:20px;background:linear-gradient(125deg,rgba(245,158,11,0.22) 0%,rgba(190,24,93,0.24) 55%,rgba(126,34,206,0.22) 100%);border:1.5px solid rgba(253,224,71,0.6);box-shadow:0 12px 32px rgba(0,0,0,0.28),inset 0 1px 0 rgba(255,255,255,0.14)}' +
          '.qc-bday-left{display:flex;align-items:center;gap:15px;flex:1 1 320px;min-width:0}' +
          '.qc-bday-icon{width:52px;height:52px;flex:none;border-radius:16px;display:grid;place-items:center;font-size:27px;background:linear-gradient(135deg,rgba(251,191,36,0.32),rgba(244,114,182,0.28));border:1.5px solid rgba(253,224,71,0.75);box-shadow:0 6px 20px rgba(251,191,36,0.3)}' +
          '.qc-bday-text{display:flex;flex-direction:column;gap:4px}' +
          '.qc-bday-tag{display:inline-block;width:fit-content;padding:3px 10px;border-radius:99px;background:rgba(251,191,36,0.2);color:#fde047;font-size:10.5px;font-weight:850;letter-spacing:.08em}' +
          '.qc-bday-title{font-size:16px;font-weight:850;color:#fff;line-height:1.3}' +
'.qc-bday-sub{font-size:13px;color:#fde68a;opacity:.92;line-height:1.45}' +
'.qc-bday-actions{display:flex;align-items:center;gap:10px;flex:none}' +
'.qc-bday-btn-wish{padding:10px 15px;border-radius:12px;border:1px solid rgba(253,224,71,0.55);background:rgba(255,255,255,0.08);color:#fef08a;font:inherit;font-size:13px;font-weight:750;cursor:pointer;transition:all .16s ease}' +
'.qc-bday-btn-wish:hover{background:rgba(251,191,36,0.2);transform:translateY(-1px)}' +
'.qc-bday-btn-gift{padding:10px 18px;border-radius:12px;border:1.5px solid #fde047;background:linear-gradient(135deg,#f59e0b 0%,#ec4899 100%);color:#fff;font:inherit;font-size:13.5px;font-weight:850;cursor:pointer;box-shadow:0 8px 22px rgba(236,72,153,0.4);transition:all .18s ease}' +
'.qc-bday-btn-gift:hover{transform:translateY(-2px) scale(1.02);box-shadow:0 12px 28px rgba(251,191,36,0.45)}';
document.head.appendChild(st);
}
const wrap = document.querySelector('.st-wrap');
if (wrap && !document.getElementById('qcBdayEventBanner')) {
const banner = document.createElement('div');
banner.id = 'qcBdayEventBanner';
banner.className = 'qc-bday-banner';
        const elLeft = document.createElement('div');
        elLeft.className = 'qc-bday-left';
        const elIcon = document.createElement('div');
        elIcon.className = 'qc-bday-icon';
        elIcon.textContent = '🎂';
        const elText = document.createElement('div');
        elText.className = 'qc-bday-text';
        const elTag = document.createElement('span');
        elTag.className = 'qc-bday-tag';
        elTag.textContent = '🎂 SINH NHẬT TÁC GIẢ · 11/09/' + curYear;
        const elTitle = document.createElement('div');
        elTitle.className = 'qc-bday-title';
        elTitle.textContent = 'Hôm nay 11/09 là sinh nhật của mình (@hovsu2009)! 🎉';
        const elSub = document.createElement('div');
        elSub.className = 'qc-bday-sub';
        elSub.textContent = 'Cảm ơn anh em đã đồng hành cùng Quiz Craft suốt thời gian qua. Vào nhận quà kỷ niệm mùa ' + curYear + ' rồi chiến tiếp nhé!';
        elText.append(elTag, elTitle, elSub);
        elLeft.append(elIcon, elText);

        const elActions = document.createElement('div');
        elActions.className = 'qc-bday-actions';
        const btnWish = document.createElement('button');
        btnWish.id = 'qcBannerSendWishBtn';
        btnWish.type = 'button';
        btnWish.className = 'qc-bday-btn-wish';
        btnWish.textContent = '💌 Gửi lời chúc';
        const btnGift = document.createElement('button');
        btnGift.id = 'qcBannerClaimGiftBtn';
        btnGift.type = 'button';
        btnGift.className = 'qc-bday-btn-gift';
        btnGift.textContent = '🎁 Nhận quà ' + curYear;
        elActions.append(btnWish, btnGift);
        banner.append(elLeft, elActions);
wrap.insertBefore(banner, wrap.firstChild);
banner.querySelector('#qcBannerClaimGiftBtn')?.addEventListener('click', () => openGiftClaimModal(curYear));
banner.querySelector('#qcBannerSendWishBtn')?.addEventListener('click', () => window.__qcOpenAuthorBdayWishModal?.());
}
const claimedYears = JSON.parse(localStorage.getItem(CLAIMED_YEAR_KEY) || '{}');
if (!claimedYears[String(curYear)]) {
setTimeout(() => {
launchConfetti();
openGiftClaimModal(curYear);
}, 650);
}
}
}
function grantExternalEventItem(itemObj, autoEquip = true) {
  if (!itemObj || !itemObj.id) return false;
  const list = loadOwnedItems();
  const isNew = !list.some(it => it.id === itemObj.id);
  if (isNew) {
    list.push({ ...itemObj, claimedAt: Date.now() });
    saveOwnedItems(list);
  }
  if (autoEquip) localStorage.setItem(EQUIPPED_KEY, itemObj.id);
  renderEquippedBadgeInHeader();
  syncRelicsToAcc7();
  return isNew;
}
window.__qcBdayEvent = {
  openGiftClaimModal,
  openInventoryModal,
  getEquippedItem,
  grantItem: grantExternalEventItem,
  remount: mountEventUi
};
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', mountEventUi);
} else {
mountEventUi();
}
})();