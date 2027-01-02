/* Quiz Craft Study — 30 Chủ Đề Giao Diện Độc Quyền Theo Vật Phẩm */
(function initRelicThemes() {
  'use strict';
  const ITEMS_KEY = 'qc_bday_1109_items_v1';
  const EQUIPPED_KEY = 'qc_bday_1109_equipped_v1';
  const TEST_VIP_EMAIL = 'hosu2k9@gmail.com';

  const THEME_SPECS = [
    { icon: '👑', name: 'Vương Miện Sao Băng', p: '#c084fc', pd: '#7e22ce', pi: '#1a042b', ac: '#38bdf8', bg: '#0c081c', sf: '#160f33', pp: '#100a26', cd: '#1e1545', g1: 'rgba(192,132,252,0.22)', g2: 'rgba(56,189,248,0.18)', bn: 'linear-gradient(135deg,#581c87,#1d4ed8)' },
    { icon: '🎂', name: 'Bánh Kem Hoàng Kim', p: '#fbbf24', pd: '#d97706', pi: '#291300', ac: '#f472b6', bg: '#170d1f', sf: '#241430', pp: '#1b0f24', cd: '#2e1a3d', g1: 'rgba(251,191,36,0.2)', g2: 'rgba(244,114,182,0.18)', bn: 'linear-gradient(135deg,#b45309,#be185d,#7e22ce)' },
    { icon: '🧋', name: 'Trà Sữa Full Topping', p: '#e6b88a', pd: '#9c6644', pi: '#261408', ac: '#f5ebe0', bg: '#1c130d', sf: '#2b1e15', pp: '#211710', cd: '#38271c', g1: 'rgba(230,184,138,0.2)', g2: 'rgba(213,189,175,0.15)', bn: 'linear-gradient(135deg,#7f4f24,#b08968)' },
    { icon: '⌨️', name: 'Bàn Phím Cơ RGB', p: '#00f5d4', pd: '#00bbf9', pi: '#002621', ac: '#f15bb5', bg: '#060913', sf: '#0e152b', pp: '#090d1c', cd: '#141e3d', g1: 'rgba(0,245,212,0.22)', g2: 'rgba(241,91,181,0.2)', bn: 'linear-gradient(135deg,#0077b6,#b5179e)' },
    { icon: '🎧', name: 'Tai Nghe Tập Trung', p: '#3b82f6', pd: '#1d4ed8', pi: '#051329', ac: '#60a5fa', bg: '#061126', sf: '#0d2147', pp: '#081630', cd: '#122c5e', g1: 'rgba(59,130,246,0.24)', g2: 'rgba(14,165,233,0.18)', bn: 'linear-gradient(135deg,#1e3a8a,#0284c7)' },
    { icon: '🐱', name: 'Mèo Thần Tài May Mắn', p: '#ff4d6d', pd: '#c9184a', pi: '#2b030c', ac: '#ffd166', bg: '#1f080d', sf: '#330e16', pp: '#260a10', cd: '#42121d', g1: 'rgba(255,77,109,0.22)', g2: 'rgba(255,209,102,0.18)', bn: 'linear-gradient(135deg,#a4133c,#e07a5f)' },
    { icon: '🔮', name: 'Cầu Pha Lê Tri Thức', p: '#e879f9', pd: '#a21caf', pi: '#240429', ac: '#a855f7', bg: '#160721', sf: '#260d38', pp: '#1b0929', cd: '#33124a', g1: 'rgba(232,121,249,0.24)', g2: 'rgba(168,85,247,0.2)', bn: 'linear-gradient(135deg,#701a75,#4c1d95)' },
    { icon: '🗡️', name: 'Kiếm Ánh Sáng', p: '#38bdf8', pd: '#0284c7', pi: '#031b2b', ac: '#e0f2fe', bg: '#051726', sf: '#0b2b45', pp: '#071e30', cd: '#103959', g1: 'rgba(56,189,248,0.25)', g2: 'rgba(186,230,253,0.18)', bn: 'linear-gradient(135deg,#0369a1,#06b6d4)' },
    { icon: '🏆', name: 'Cúp Vàng Vinh Quang', p: '#fde047', pd: '#ca8a04', pi: '#261c00', ac: '#f97316', bg: '#1a1506', sf: '#2b220a', pp: '#1f1907', cd: '#3b2f0e', g1: 'rgba(253,224,71,0.24)', g2: 'rgba(249,115,22,0.18)', bn: 'linear-gradient(135deg,#a16207,#ea580c)' },
    { icon: '💎', name: 'Trái Tim Kim Cương', p: '#2dd4bf', pd: '#0f766e', pi: '#03211e', ac: '#99f6e4', bg: '#051c1e', sf: '#0b3033', pp: '#072224', cd: '#104247', g1: 'rgba(45,212,191,0.24)', g2: 'rgba(153,246,228,0.18)', bn: 'linear-gradient(135deg,#115e59,#0891b2)' },
    { icon: '🚀', name: 'Tên Lửa Vượt Vũ Trụ', p: '#ff6b35', pd: '#d64918', pi: '#290c02', ac: '#4cc9f0', bg: '#080c1f', sf: '#11193d', pp: '#0a0f26', cd: '#172252', g1: 'rgba(255,107,53,0.22)', g2: 'rgba(76,201,240,0.2)', bn: 'linear-gradient(135deg,#d64918,#1d4ed8)' },
    { icon: '🖋️', name: 'Bút Máy Thiên Tài', p: '#10b981', pd: '#047857', pi: '#022116', ac: '#6ee7b7', bg: '#061a14', sf: '#0d2e24', pp: '#082119', cd: '#123d30', g1: 'rgba(16,185,129,0.24)', g2: 'rgba(110,231,183,0.16)', bn: 'linear-gradient(135deg,#065f46,#0d9488)' },
    { icon: '🐉', name: 'Ấn Rồng Học Giả', p: '#4ade80', pd: '#15803d', pi: '#04210e', ac: '#facc15', bg: '#071c0f', sf: '#0f301b', pp: '#092212', cd: '#144024', g1: 'rgba(74,222,128,0.22)', g2: 'rgba(250,204,21,0.18)', bn: 'linear-gradient(135deg,#14532d,#a16207)' },
    { icon: '🎮', name: 'Tay Cầm Huyền Thoại', p: '#8b5cf6', pd: '#6d28d9', pi: '#16062e', ac: '#22c55e', bg: '#0d091f', sf: '#191138', pp: '#100b26', cd: '#22174a', g1: 'rgba(139,92,246,0.24)', g2: 'rgba(34,197,94,0.18)', bn: 'linear-gradient(135deg,#4c1d95,#15803d)' },
    { icon: '🔥', name: 'Ngọn Lửa Bất Diệt', p: '#f97316', pd: '#c2410c', pi: '#290b02', ac: '#fde047', bg: '#210905', sf: '#361009', pp: '#260b06', cd: '#47150c', g1: 'rgba(249,115,22,0.26)', g2: 'rgba(239,68,68,0.22)', bn: 'linear-gradient(135deg,#991b1b,#ea580c)' },
    { icon: '🪐', name: 'Nhẫn Sao Thổ', p: '#f472b6', pd: '#db2777', pi: '#2b0618', ac: '#fbcfe8', bg: '#1f0918', sf: '#331028', pp: '#240b1c', cd: '#421534', g1: 'rgba(244,114,182,0.24)', g2: 'rgba(251,207,232,0.18)', bn: 'linear-gradient(135deg,#9d174d,#be185d)' },
    { icon: '🦊', name: 'Cáo Chín Đuôi Thông Thái', p: '#fb923c', pd: '#ea580c', pi: '#291002', ac: '#fed7aa', bg: '#1f1007', sf: '#331b0d', pp: '#241309', cd: '#422311', g1: 'rgba(251,146,60,0.24)', g2: 'rgba(251,113,133,0.18)', bn: 'linear-gradient(135deg,#c2410c,#e11d48)' },
    { icon: '⚡', name: 'Tia Chớp Tốc Độ', p: '#eab308', pd: '#a16207', pi: '#241800', ac: '#38bdf8', bg: '#09111e', sf: '#122036', pp: '#0b1524', cd: '#182b47', g1: 'rgba(234,179,8,0.24)', g2: 'rgba(56,189,248,0.2)', bn: 'linear-gradient(135deg,#a16207,#0284c7)' },
    { icon: '🎖️', name: 'Huân Chương Tiên Phong', p: '#a3e635', pd: '#4d7c0f', pi: '#121f02', ac: '#bef264', bg: '#101a08', sf: '#1c2b0f', pp: '#131f0a', cd: '#253814', g1: 'rgba(163,230,53,0.24)', g2: 'rgba(190,242,100,0.16)', bn: 'linear-gradient(135deg,#3f6212,#15803d)' },
    { icon: '🧩', name: 'Mảnh Ghép Bí Ẩn', p: '#06b6d4', pd: '#0e7490', pi: '#031d21', ac: '#f43f5e', bg: '#08171c', sf: '#102930', pp: '#0a1c21', cd: '#153640', g1: 'rgba(6,182,212,0.24)', g2: 'rgba(244,63,94,0.2)', bn: 'linear-gradient(135deg,#0e7490,#be123c)' },
    { icon: '🧭', name: 'La Bàn Định Hướng', p: '#0ea5e9', pd: '#0369a1', pi: '#031926', ac: '#f59e0b', bg: '#061524', sf: '#0d263d', pp: '#081a2b', cd: '#11324f', g1: 'rgba(14,165,233,0.24)', g2: 'rgba(245,158,11,0.18)', bn: 'linear-gradient(135deg,#075985,#b45309)' },
    { icon: '🦉', name: 'Cú Mèo Cày Đêm', p: '#818cf8', pd: '#4338ca', pi: '#0b0d2e', ac: '#e2e8f0', bg: '#070917', sf: '#10142e', pp: '#090c1f', cd: '#161c3d', g1: 'rgba(129,140,248,0.22)', g2: 'rgba(226,232,240,0.15)', bn: 'linear-gradient(135deg,#312e81,#1e293b)' },
    { icon: '🌟', name: 'Ngôi Sao Phương Bắc', p: '#34d399', pd: '#059669', pi: '#032016', ac: '#a78bfa', bg: '#06181a', sf: '#0d2b2e', pp: '#081e21', cd: '#12393d', g1: 'rgba(52,211,153,0.24)', g2: 'rgba(167,139,250,0.2)', bn: 'linear-gradient(135deg,#065f46,#5b21b6)' },
    { icon: '🎁', name: 'Hộp Quà Khởi Nguyên', p: '#fb7185', pd: '#be123c', pi: '#2b050f', ac: '#34d399', bg: '#1c0911', sf: '#2e101c', pp: '#210b14', cd: '#3d1525', g1: 'rgba(251,113,133,0.24)', g2: 'rgba(52,211,153,0.2)', bn: 'linear-gradient(135deg,#9f1239,#047857)' },
    { icon: '🛡️', name: 'Khiên Pha Lê Bất Hoại', p: '#93c5fd', pd: '#1d4ed8', pi: '#06142b', ac: '#f8fafc', bg: '#0b1320', sf: '#142238', pp: '#0d1726', cd: '#1b2d4a', g1: 'rgba(147,197,253,0.22)', g2: 'rgba(248,250,252,0.14)', bn: 'linear-gradient(135deg,#1e40af,#334155)' },
    { icon: '🪄', name: 'Gậy Phép Phù Thủy', p: '#d946ef', pd: '#86198f', pi: '#240429', ac: '#fde047', bg: '#180721', sf: '#290d38', pp: '#1d0929', cd: '#36124a', g1: 'rgba(217,70,239,0.25)', g2: 'rgba(253,224,71,0.18)', bn: 'linear-gradient(135deg,#701a75,#a16207)' },
    { icon: '🌌', name: 'Tinh Vân Khai Sáng', p: '#ec4899', pd: '#9d174d', pi: '#290515', ac: '#6366f1', bg: '#0d071c', sf: '#190e33', pp: '#100924', cd: '#221445', g1: 'rgba(236,72,153,0.24)', g2: 'rgba(99,102,241,0.22)', bn: 'linear-gradient(135deg,#831843,#3730a3)' },
    { icon: '🦅', name: 'Phượng Hoàng Lửa', p: '#f43f5e', pd: '#be123c', pi: '#2b050d', ac: '#f59e0b', bg: '#21080c', sf: '#360e15', pp: '#260a0f', cd: '#47131c', g1: 'rgba(244,63,94,0.26)', g2: 'rgba(245,158,11,0.22)', bn: 'linear-gradient(135deg,#9f1239,#b45309)' },
    { icon: '⏳', name: 'Đồng Hồ Cát Thời Gian', p: '#d97706', pd: '#92400e', pi: '#261402', ac: '#fcd34d', bg: '#1a1208', sf: '#2b1e0e', pp: '#1f160a', cd: '#382712', g1: 'rgba(217,119,6,0.24)', g2: 'rgba(252,211,77,0.18)', bn: 'linear-gradient(135deg,#78350f,#b45309)' },
    { icon: '🏅', name: 'Huy Hiệu Huyền Thoại 30 Năm', p: '#fde047', pd: '#ca8a04', pi: '#241900', ac: '#38bdf8', bg: '#130e21', sf: '#211838', pp: '#171129', cd: '#2c204a', g1: 'rgba(253,224,71,0.25)', g2: 'rgba(56,189,248,0.22)', bn: 'linear-gradient(135deg,#b45309,#be185d,#0369a1)' }
  ];

  function unlockFullForVipTester() {
    try {
      const prof = JSON.parse(localStorage.getItem('qc_student_hub_profile_v1') || '{}');
      const auth = JSON.parse(localStorage.getItem('qc_study_auth_session_v1') || '{}');
      const email = String(prof.email || auth.email || '').trim().toLowerCase();
      const owned = JSON.parse(localStorage.getItem(ITEMS_KEY) || '[]');

      if (email !== TEST_VIP_EMAIL) {
        if (Array.isArray(owned) && owned.some(it => it && it.vipTest)) {
          const clean = owned.filter(it => !it || !it.vipTest);
          localStorage.setItem(ITEMS_KEY, JSON.stringify(clean));
          if (!clean.some(it => it.id === localStorage.getItem(EQUIPPED_KEY))) {
            localStorage.removeItem(EQUIPPED_KEY);
          }
        }
        return;
      }
      const map = new Map((Array.isArray(owned) ? owned : []).map(it => [it.id, it]));
      if (map.size >= 30) return;

      THEME_SPECS.forEach((sp, idx) => {
        const y = 2026 + idx;
        const id = 'bday_1109_' + y;
        if (!map.has(id)) {
          map.set(id, {
            id: id,
            year: y,
            icon: sp.icon,
            name: sp.name + ' ' + y,
            rarity: 'Độc bản mùa 11/09/' + y,
            claimedAt: Date.now(),
            vipTest: true
          });
        }
      });
      localStorage.setItem(ITEMS_KEY, JSON.stringify(Array.from(map.values())));
    } catch (_) {}
  }

  function syncActiveRelicSkin() {
    let styleTag = document.getElementById('qcRelicSkinStyle');
    const eqId = localStorage.getItem(EQUIPPED_KEY) || '';
    if (!eqId) {
      document.documentElement.removeAttribute('data-qc-relic-skin');
      if (styleTag) styleTag.textContent = '';
      return;
    }

    let eqItem = null;
    try {
      const owned = JSON.parse(localStorage.getItem(ITEMS_KEY) || '[]');
eqItem = Array.isArray(owned) ? owned.find(it => it.id === eqId) : null;
} catch (_) {}
if (!eqItem) {
document.documentElement.removeAttribute('data-qc-relic-skin');
if (styleTag) styleTag.textContent = '';
return;
}
const spec = THEME_SPECS.find(s => s.icon === eqItem.icon) || THEME_SPECS[1];
if (!styleTag) {
styleTag = document.createElement('style');
styleTag.id = 'qcRelicSkinStyle';
document.head.appendChild(styleTag);
}
styleTag.textContent =
'html[data-qc-relic-skin="on"]{' +
'--bg:' + spec.bg + '!important;--surface:' + spec.sf + '!important;--paper:' + spec.pp + '!important;--card:' + spec.cd + '!important;' +
'--ink:#f8fafc!important;--muted:#cbd5e1!important;' +
'--line:color-mix(in srgb,' + spec.p + ' 34%,transparent)!important;' +
'--primary:' + spec.p + '!important;--primary-dark:' + spec.pd + '!important;--primary-ink:' + spec.pi + '!important;--accent:' + spec.ac + '!important;' +
'}' +
'html[data-qc-relic-skin="on"] body{' +
'background-image:radial-gradient(circle at 18% 12%,' + spec.g1 + ',transparent 44%),radial-gradient(circle at 85% 22%,' + spec.g2 + ',transparent 46%)!important;' +
'}' +
'html[data-qc-relic-skin="on"] .duo-unit-banner{' +
'background:' + spec.bn + '!important;border:1.5px solid color-mix(in srgb,' + spec.p + ' 60%,transparent)!important;' +
'box-shadow:0 14px 34px ' + spec.g1 + '!important;' +
'}';
document.documentElement.setAttribute('data-qc-relic-skin', 'on');
}
function boot() {
unlockFullForVipTester();
syncActiveRelicSkin();
document.addEventListener('click', () => setTimeout(syncActiveRelicSkin, 40));
window.addEventListener('storage', syncActiveRelicSkin);
}
window.__qcRestoreRelicByIcon = function (iconStr) {
  const icon = String(iconStr || '').trim();
  if (!icon) return;
  const specIdx = THEME_SPECS.findIndex(s => s.icon === icon);
  if (specIdx < 0) return;
  const sp = THEME_SPECS[specIdx];
  const y = 2026 + specIdx;
  const id = 'bday_1109_' + y;
  try {
    const owned = JSON.parse(localStorage.getItem(ITEMS_KEY) || '[]');
    const list = Array.isArray(owned) ? owned : [];
    if (!list.some(it => it && it.id === id)) {
      list.push({
        id: id,
        year: y,
        icon: sp.icon,
        name: sp.name + ' ' + y,
        rarity: 'Độc bản mùa 11/09/' + y,
        claimedAt: Date.now()
      });
      localStorage.setItem(ITEMS_KEY, JSON.stringify(list));
    }
    localStorage.setItem(EQUIPPED_KEY, id);
  } catch (_) {}
  syncActiveRelicSkin();
};

window.__qcSyncRelicThemes = function () {
  unlockFullForVipTester();
  syncActiveRelicSkin();
};
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', boot);
} else {
boot();
}
})();