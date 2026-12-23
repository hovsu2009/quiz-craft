/* Quiz Craft – Giao diện Robot Khối Cầu Tai Mèo (Neko-Orb Bot) */
(function (global) {
  'use strict';

  function injectStyles() {
    if (document.getElementById('qcNekoBotStyle')) return;
    const st = document.createElement('style');
    st.id = 'qcNekoBotStyle';
    st.textContent = `
          @keyframes qcNekoSway {
        0%,100% { transform: translate3d(0, 0, 0) rotate(-2deg); }
        25% { transform: translate3d(0, -4px, 0) rotate(0deg); }
        50% { transform: translate3d(0, 0, 0) rotate(2deg); }
        75% { transform: translate3d(0, -4px, 0) rotate(0deg); }
      }
      @keyframes qcNekoBlinkLook {
        0%,38%,43%,86%,91%,100% { transform: translateX(0) scaleY(1); }
        40%,88% { transform: translateX(0) scaleY(0.06); }
        55%,68% { transform: translateX(-2.5px) scaleY(1); }
        72%,82% { transform: translateX(2.5px) scaleY(1); }
      }
      @keyframes qcEarIdleL { 0%,78%,100%{transform:rotate(0deg)} 84%{transform:rotate(-13deg)} 90%{transform:rotate(5deg)} }
      @keyframes qcEarIdleR { 0%,56%,100%{transform:rotate(0deg)} 62%{transform:rotate(13deg)} 68%{transform:rotate(-5deg)} }
      @keyframes qcRingPulse { 0%,100%{transform:scaleX(1);opacity:.78} 50%{transform:scaleX(.85);opacity:.42} }
      @keyframes qcEarWiggleL { 0%,100%{transform:rotate(-4deg)} 50%{transform:rotate(-16deg)} }
      @keyframes qcEarWiggleR { 0%,100%{transform:rotate(4deg)} 50%{transform:rotate(16deg)} }
      @keyframes qcOrbBreath { 0%,100%{transform:scale(1)} 50%{transform:scale(1.035)} }
      @keyframes qcOrbOrbit { 0%,100%{transform:rotateX(0deg) rotateY(0deg)} 25%{transform:rotateX(8deg) rotateY(-9deg)} 60%{transform:rotateX(-5deg) rotateY(8deg)} }
      @keyframes qcOrbSpark { 0%,100%{opacity:0;transform:scale(.45) rotate(-25deg)} 35%{opacity:.95;transform:scale(1) rotate(20deg)} 68%{opacity:.25;transform:scale(.7) rotate(70deg)} }
      @keyframes qcOrbCelebrate { 0%,100%{transform:translateY(0) rotate(0) scale(1)} 18%{transform:translateY(-13px) rotate(-12deg) scale(1.08)} 38%{transform:translateY(-5px) rotate(10deg) scale(1.02)} 58%{transform:translateY(-11px) rotate(-7deg) scale(1.07)} 78%{transform:translateY(-2px) rotate(4deg) scale(1.01)} }
      @keyframes qcOrbThink { 0%,100%{transform:translateY(0) rotate(-4deg)} 30%{transform:translateY(-5px) rotate(5deg)} 65%{transform:translateY(-2px) rotate(-7deg)} }
      @keyframes qcNekoVisorGlow { 0%,100%{filter:brightness(1);stroke:#38bdf8} 50%{filter:brightness(1.42);stroke:#a5f3fc} }
      @keyframes qcNekoCheekPulse { 0%,100%{opacity:.48;transform:scale(.92)} 50%{opacity:.9;transform:scale(1.18)} }
      @keyframes qcNekoMouthMove { 0%,82%,100%{transform:scaleY(1)} 87%,94%{transform:scaleY(.55)} }
      @keyframes qcNekoEyeShine { 0%,100%{opacity:.65} 50%{opacity:1} }
      #qcNekoBotHost {
        position: fixed; right: 20px; bottom: 92px; z-index: 99985;
        display: flex; flex-direction: column; align-items: flex-end; gap: 8px; pointer-events: none;
      }
      #qcNekoBotBtn {
        pointer-events: auto; width: 64px; height: 66px; padding: 0; border: 0;
        background: transparent; cursor: pointer; position: relative;
        animation: qcNekoSway 7.2s ease-in-out infinite running;
        filter: drop-shadow(0 8px 16px rgba(14,165,233,.38));
        transition: filter .3s ease;
      }
      #qcNekoBotBtn:hover {
        animation-play-state: paused;
        filter: drop-shadow(0 14px 26px rgba(56,189,248,.85));
      }
      #qcNekoBotBtn svg { overflow:visible; will-change: transform; }
      #qcNekoBotBtn ellipse[cy="95"] { transform-origin: 50px 95px; transform-box:fill-box; animation: qcRingPulse 5.4s ease-in-out infinite running; }
      #qcNekoBotBtn ellipse[cy="100"] { transform-origin: 50px 100px; transform-box:fill-box; animation: qcRingPulse 4.2s ease-in-out -1.1s infinite reverse running; }
      #qcNekoBotBtn circle[cx="50"][cy="54"] { transform-box:fill-box;transform-origin:center;animation:qcOrbBreath 4.8s ease-in-out infinite running; }
      #qcNekoBotBtn::before,#qcNekoBotBtn::after{content:"✦";position:absolute;z-index:2;pointer-events:none;color:#a5f3fc;text-shadow:0 0 8px #38bdf8,0 0 18px rgba(56,189,248,.8);font-size:13px;opacity:0;}
      #qcNekoBotBtn::before{top:2px;left:3px;animation:qcOrbSpark 5.8s ease-in-out 1.4s infinite;}
      #qcNekoBotBtn::after{right:1px;bottom:9px;font-size:10px;animation:qcOrbSpark 6.3s ease-in-out 3.1s infinite;}
      #qcNekoBotBtn .qc-neko-ear-l { transform-origin: 24px 28px; animation: qcEarIdleL 5s cubic-bezier(.34,1.56,.64,1) infinite; }
      #qcNekoBotBtn .qc-neko-ear-r { transform-origin: 76px 28px; animation: qcEarIdleR 5.8s cubic-bezier(.34,1.56,.64,1) infinite; }
      #qcNekoBotBtn .qc-neko-eyes { transform-box: fill-box; transform-origin: center; animation: qcNekoBlinkLook 6.5s ease-in-out infinite; }
      #qcNekoBotBtn rect[x="23"][y="37"]{animation:qcNekoVisorGlow 4.6s ease-in-out infinite}
      #qcNekoBotBtn ellipse[cy="59"]{transform-box:fill-box;transform-origin:center;animation:qcNekoCheekPulse 3.8s ease-in-out infinite}
      #qcNekoBotBtn path[d^="M45 59"]{transform-box:fill-box;transform-origin:center;animation:qcNekoMouthMove 5.2s ease-in-out infinite}
      #qcNekoBotBtn .qc-neko-eyes circle{animation:qcNekoEyeShine 3.2s ease-in-out infinite}
      #qcNekoBotBtn .qc-neko-eyes circle:last-child{animation-delay:.22s}
      #qcNekoBotBtn:hover .qc-neko-ear-l { animation: qcEarWiggleL .45s ease-in-out infinite !important; }
      #qcNekoBotBtn:hover .qc-neko-ear-r { animation: qcEarWiggleR .45s ease-in-out .15s infinite !important; }
      #qcNekoBotBtn:hover ellipse[cy="59"] { opacity: 1 !important; transform: scale(1.28) !important; }
      #qcNekoBotBtn:active svg { transform: scale(0.9) !important; }
      body.qc-export-eco-mode #qcNekoBotBtn, body[data-graphics="low"] #qcNekoBotBtn { animation: none !important; }
      body[data-graphics="low"] #qcNekoBotBtn *,body.qc-export-eco-mode #qcNekoBotBtn *{animation:none!important;}
      @keyframes qcChatPopIn {
        from { opacity: 0; transform: translate3d(0, 14px, 0) scale(.92); }
        to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
      }
      #qcNekoChatBox {
        position: fixed; right: 20px; bottom: 150px; z-index: 99986;
        pointer-events: auto; width: min(340px, calc(100vw - 28px));
        height: min(465px, calc(100vh - 170px));
        min-width: 290px; max-width: calc(100vw - 24px);
        min-height: 380px; max-height: calc(100vh - 40px);
        display: flex; flex-direction: column;
        resize: both; overflow: hidden;
        border-radius: 18px; border: 1.5px solid #38bdf8;
        background: #0f172a; will-change: transform, opacity;
        color: #f8fafc; box-shadow: 0 14px 34px rgba(0,0,0,.65);
        font: 13px/1.45 Inter, system-ui, sans-serif;
        transform-origin: bottom right;
        animation: qcChatPopIn .28s cubic-bezier(.22,1,.36,1) both;
        transition: opacity .22s ease, transform .22s cubic-bezier(.22,1,.36,1);
      }
      #qcNekoChatBox.is-closing { opacity: 0 !important; transform: translate3d(0, 10px, 0) scale(.94) !important; pointer-events: none; }
      #qcNekoChatBox[hidden] { display: none !important; }
      @media (prefers-reduced-motion: reduce) {
        #qcNekoBotBtn,#qcNekoBotBtn::before,#qcNekoBotBtn::after,
        #qcNekoBotBtn .qc-neko-ear-l,#qcNekoBotBtn .qc-neko-ear-r,
        #qcNekoBotBtn .qc-neko-eyes,#qcNekoBotBtn circle[cx="50"][cy="54"],
        #qcNekoBotBtn ellipse[cy="95"],#qcNekoBotBtn ellipse[cy="100"],
        #qcNekoBotBtn rect[x="23"][y="37"],#qcNekoBotBtn ellipse[cy="59"],
        #qcNekoBotBtn path[d^="M45 59"],#qcNekoBotBtn .qc-neko-eyes circle{animation:none!important;}
      }
      .qc-neko-head {
        display: flex; align-items: center; justify-content: space-between; padding: 9px 13px;
        background: linear-gradient(135deg, rgba(14,165,233,.25), rgba(37,99,235,.22));
        border-bottom: 1px solid rgba(56,189,248,.3); font-weight: 800; color: #7dd3fc;
        cursor: grab; user-select: none; touch-action: none;
      }
      .qc-neko-head:active { cursor: grabbing; }
      .qc-neko-msgs { flex: 1 1 auto; min-height: 180px; overflow-y: auto; padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; }
      .qc-neko-msg { padding: 8px 11px; border-radius: 12px; max-width: 88%; word-wrap: break-word; }
      .qc-neko-msg.bot { align-self: flex-start; background: #1e293b; border: 1px solid #334155; color: #e2e8f0; }
      .qc-neko-msg.usr { align-self: flex-end; background: #0284c7; color: #fff; font-weight: 600; }
      .qc-neko-chips {
        flex: 0 0 auto; min-height: 36px; align-items: center;
        display: flex; flex-wrap: nowrap; gap: 6px; padding: 5px 10px 7px;
        overflow-x: auto; overflow-y: hidden;
        scrollbar-width: thin; scrollbar-color: #38bdf8 rgba(15, 23, 42, 0.6);
      }
      .qc-neko-chips::-webkit-scrollbar { height: 5px; }
      .qc-neko-chips::-webkit-scrollbar-track { background: rgba(15, 23, 42, 0.55); border-radius: 99px; margin: 0 10px; }
      .qc-neko-chips::-webkit-scrollbar-thumb { background: rgba(56, 189, 248, 0.55); border-radius: 99px; }
      .qc-neko-chips::-webkit-scrollbar-thumb:hover { background: #38bdf8; }
      .qc-neko-chip {
        flex: 0 0 auto; white-space: nowrap; padding: 4px 8px; border-radius: 8px;
        border: 1px solid rgba(56,189,248,.4); background: rgba(56,189,248,.12);
        color: #7dd3fc; font-size: 11px; font-weight: 700; cursor: pointer;
      }
      .qc-neko-form { display: flex; gap: 6px; padding: 8px 10px; border-top: 1px solid #1e293b; background: #0b0f19; }
      .qc-neko-form input {
        flex: 1; min-width: 0; height: 34px; padding: 0 10px; border-radius: 9px;
        border: 1px solid #334155; background: #151a27; color: #fff; font: inherit;
      }
      .qc-neko-form button {
        height: 34px; padding: 0 12px; border-radius: 9px; border: 0;
        background: #38bdf8; color: #06111e; font-weight: 800; cursor: pointer;
      }
      .qc-neko-head { gap:8px; cursor:grab; }
      .qc-neko-head-title { display:flex; align-items:center; gap:7px; min-width:0; }
      .qc-neko-head-title small { color:#bae6fd; opacity:.72; font-size:9px; font-weight:600; white-space:nowrap; }
      .qc-neko-head-actions { display:flex; align-items:center; gap:3px; flex:0 0 auto; }
      .qc-neko-head-actions button {
        width:27px;height:27px;padding:0;border:0;border-radius:8px;
        color:#bae6fd;background:rgba(255,255,255,.045);opacity:.68;
        font:700 16px/1 system-ui;cursor:pointer;transition:background .18s,opacity .18s,transform .18s;
      }
      .qc-neko-head-actions button:hover { opacity:1;background:rgba(56,189,248,.18);transform:translateY(-1px); }
      .qc-neko-head-actions #qcNekoClose { color:#cbd5e1;font-size:17px; }
      .qc-neko-status { padding:5px 10px;background:rgba(2,6,23,.55);border-bottom:1px solid rgba(148,163,184,.12);color:#94a3b8;font-size:10px; }
      .qc-neko-status::before { content:"";display:inline-block;width:6px;height:6px;border-radius:50%;margin-right:6px;background:#22c55e;box-shadow:0 0 7px rgba(34,197,94,.55);vertical-align:1px; }
      .qc-neko-source-link { display:inline-flex;align-items:center;gap:5px;margin:8px 6px 0 0;padding:5px 9px;border:1px solid rgba(148,163,184,.28);border-radius:8px;background:rgba(148,163,184,.08);color:#cbd5e1;text-decoration:none;font-size:11px;font-weight:700; }
      .qc-neko-source-link:hover { background:rgba(148,163,184,.16);text-decoration:underline; }
      .qc-neko-msg { white-space:pre-wrap; line-height:1.55; }
      .qc-neko-msg pre { margin:7px 0;padding:9px;overflow:auto;background:#020617;border:1px solid #334155;border-radius:8px;white-space:pre; }
      .qc-neko-msg code { padding:1px 4px;border-radius:4px;background:rgba(148,163,184,.16);font: .92em ui-monospace,monospace; }
      .qc-neko-msg pre code { padding:0;background:transparent; }
      @media(max-width:480px) { #qcNekoChatBox { width:min(350px,calc(100vw - 20px)); } .qc-neko-msgs { height:min(42vh,230px); } }
    `;
    document.head.appendChild(st);
  }

  function getNekoOrbSvg() {
    return `
      <svg viewBox="0 0 100 104" width="64" height="66" aria-hidden="true">
        <defs>
          <radialGradient id="qcOrbBody" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="55%" stop-color="#cbd5e1"/>
            <stop offset="100%" stop-color="#64748b"/>
          </radialGradient>
          <linearGradient id="qcVisor" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#0f172a"/>
            <stop offset="100%" stop-color="#020617"/>
          </linearGradient>
        </defs>
        <ellipse cx="50" cy="95" rx="22" ry="4" fill="none" stroke="#38bdf8" stroke-width="2" opacity="0.75"/>
        <ellipse cx="50" cy="100" rx="13" ry="2.5" fill="none" stroke="#7dd3fc" stroke-width="1.5" opacity="0.45"/>
        <g class="qc-neko-ear-l">
          <path d="M20 34 L15 8 L38 22 Z" fill="url(#qcOrbBody)" stroke="#38bdf8" stroke-width="2" stroke-linejoin="round"/>
          <path d="M22 29 L19 14 L33 23 Z" fill="#38bdf8" opacity="0.8"/>
        </g>
        <g class="qc-neko-ear-r">
          <path d="M80 34 L85 8 L62 22 Z" fill="url(#qcOrbBody)" stroke="#38bdf8" stroke-width="2" stroke-linejoin="round"/>
          <path d="M78 29 L81 14 L67 23 Z" fill="#38bdf8" opacity="0.8"/>
        </g>
        <circle cx="50" cy="54" r="35" fill="url(#qcOrbBody)" stroke="#7dd3fc" stroke-width="2"/>
        <rect x="23" y="37" width="54" height="33" rx="16.5" fill="url(#qcVisor)" stroke="#38bdf8" stroke-width="1.6"/>
        <g class="qc-neko-eyes">
          <ellipse cx="38" cy="52" rx="4.5" ry="6" fill="#38bdf8"/>
          <circle cx="36.5" cy="49.5" r="1.6" fill="#ffffff"/>
          <ellipse cx="62" cy="52" rx="4.5" ry="6" fill="#38bdf8"/>
          <circle cx="60.5" cy="49.5" r="1.6" fill="#ffffff"/>
        </g>
        <ellipse cx="31" cy="59" rx="3.2" ry="1.8" fill="#fb7185" opacity="0.7"/>
        <ellipse cx="69" cy="59" rx="3.2" ry="1.8" fill="#fb7185" opacity="0.7"/>
        <path d="M45 59 Q47.5 62.5 50 59.5 Q52.5 62.5 55 59" fill="none" stroke="#7dd3fc" stroke-width="1.8" stroke-linecap="round"/>
      </svg>
    `;
  }

  function alignWithClock() {
    const host = document.getElementById('qcNekoBotHost');
    if (!host) return;
    const clockEl = document.getElementById('qcSkyClockPill') || document.getElementById('skyClock') || document.querySelector('.qc-floating-sky-clock');
    if (!clockEl) return;
    const r = clockEl.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      const nextR = Math.max(12, Math.round(window.innerWidth - r.right + (r.width - 64) / 2));
      const nextB = Math.max(82, Math.round(window.innerHeight - r.top + 10));
      if (Math.abs((parseInt(host.style.right, 10) || 0) - nextR) > 5) host.style.right = nextR + 'px';
      if (Math.abs((parseInt(host.style.bottom, 10) || 0) - nextB) > 5) host.style.bottom = nextB + 'px';
    }
  }

  function initNekoBot() {
    if (document.getElementById('qcNekoBotHost') || !document.getElementById('questionText')) return;
    injectStyles();

    const host = document.createElement('div');
    host.id = 'qcNekoBotHost';
    host.innerHTML = [
      '<div id="qcNekoChatBox" hidden>',
      '  <div class="qc-neko-head">',
      '    <span class="qc-neko-head-title">🐱 Neko-Orb <small>Trợ lý cá nhân</small></span>',
      '    <div class="qc-neko-head-actions">',
      '      <button type="button" id="qcNekoClose" title="Đóng" aria-label="Đóng trò chuyện">✕</button>',
      '    </div>',
      '  </div>',
      '  <div class="qc-neko-status" style="display:flex;align-items:center;justify-content:space-between;gap:6px"><span id="qcNekoStatusText" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Sẵn sàng · Hội thoại · Giải toán</span><button type="button" id="qcEnableLocalAiBtn" style="flex:none;padding:2px 8px;border-radius:6px;border:1px solid rgba(56,189,248,.45);background:rgba(56,189,248,.14);color:#7dd3fc;font-size:10px;font-weight:750;cursor:pointer">🧠 Tải AI</button></div>',
      '  <div class="qc-neko-msgs" id="qcNekoMsgs"><div class="qc-neko-msg bot">Chào ông! Tui là Neko. Cứ hỏi tự nhiên nhé — tui có thể trò chuyện, hỗ trợ Quiz Craft, giải một số dạng toán và tra cứu kiến thức khi cần. ✨</div></div>',
      '  <div class="qc-neko-chips"></div>',
      '  <form class="qc-neko-form" id="qcNekoForm"><input type="text" id="qcNekoInput" placeholder="Hỏi bài toán, kiến thức hoặc Quiz Craft..." autocomplete="off"/><button type="submit">Gửi</button></form>',
      '</div>',
      `<button type="button" id="qcNekoBotBtn" title="Trợ lý Neko-Orb">${getNekoOrbSvg()}</button>`
    ].join('');
    const box = host.querySelector('#qcNekoChatBox');
    document.body.appendChild(box);
    document.body.appendChild(host);

    const btn = host.querySelector('#qcNekoBotBtn');
    const msgs = box.querySelector('#qcNekoMsgs');
    const inp = box.querySelector('#qcNekoInput');
    let activeMemoryScope = null;

    const chipWrap = box.querySelector('.qc-neko-chips');
    const DEFAULT_CHIPS = [
      { label: '📤 Xuất bài tập', q: 'Mở xuất bài tập' },
      { label: '🩺 Soi lỗi đề', q: 'Soi lỗi đề' },
      { label: '🧮 Giải phương trình', q: 'Giải phương trình x² - 5x + 6 = 0' },
      { label: '➗ Tính toán', q: 'Tính 125 × 8' },
      { label: '🔎 Tra cứu kiến thức', q: 'Tra cứu kiến thức' }
    ];

    const renderChips = (items) => {
      if (!chipWrap) return;
      chipWrap.replaceChildren();
      items.forEach(it => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'qc-neko-chip';
        b.textContent = it.label;
        b.onclick = () => askBot(it.q);
        chipWrap.appendChild(b);
      });
    };

    const linkifyTopics = (text, topics = []) => {
      let safe = String(text || '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
      const sorted = Array.from(new Set(topics)).filter(t => t && t.length >= 3).sort((a, b) => b.length - a.length);
      sorted.forEach(kw => {
        const escKw = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const rx = new RegExp(`(?<![\\p{L}\\p{N}>])(${escKw})(?![\\p{L}\\p{N}<])`, 'u');
        safe = safe.replace(rx, '<span class="qc-neko-kw" data-q="$1" style="color:#38bdf8;font-weight:750;text-decoration:underline dotted;cursor:pointer" title="Hỏi Neko về $1">$1</span>');
      });
      return safe;
    };

    const normalizeUserQuery = (raw) => {
      const numWords = { '2': 'hai', '3': 'ba', '4': 'bốn', '5': 'năm' };
      const repWord = (s, rx, to) => s.replace(new RegExp(`(?<![\\p{L}\\p{N}])(?:${rx})(?![\\p{L}\\p{N}])`, 'giu'), to);
      let s = String(raw || '');
      s = repWord(s, 'trg', 'trong');
      s = repWord(s, 'k|ko|kh|khg', 'không');
      s = repWord(s, 'đc|dc|dk', 'được');
      s = repWord(s, 'đt|đg', 'đường');
      s = repWord(s, 'pt', 'phương trình');
      s = repWord(s, 'tg', 'tam giác');
      s = repWord(s, 'world', 'word');
      s = repWord(s, 'ofline|offine', 'offline');
      s = repWord(s, 'sữ dụng', 'sử dụng');
      s = repWord(s, 'trắc nhiệm', 'trắc nghiệm');
      s = repWord(s, 'tách đè', 'tách đề');
      return s.replace(/^([2-5])\s+(?=[\p{L}]{2,})/iu, (_, d) => numWords[d] + ' ').trim();
    };

    const appendMsg = (html, who) => {
      const div = document.createElement('div');
      div.className = 'qc-neko-msg ' + who;
      div.innerHTML = html;
      msgs.appendChild(div);
      msgs.scrollTop = msgs.scrollHeight;
      return div;
    };

    const escapeHTML = (value) => String(value || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
    const appendExternalLink = (node, url, label, className) => {
      try {
        const safeUrl = new URL(String(url || ''), location.href);
        if (!['https:', 'http:'].includes(safeUrl.protocol)) return;
        const link = document.createElement('a');
        link.className = className;
        link.href = safeUrl.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = label;
        node.appendChild(link);
      } catch (_) {}
    };
    const renderAIText = (value) => {
      let safe = escapeHTML(value);
      const codeBlocks = [];
      safe = safe.replace(/```([a-z0-9_-]*)\n([\s\S]*?)```/gi, (_, lang, code) => {
        const token = `@@QCCODE${codeBlocks.length}@@`;
        codeBlocks.push(`<pre><code>${code.trim()}</code></pre>`);
        return token;
      });
      safe = safe.replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/^### (.+)$/gm, '<strong>$1</strong>')
        .replace(/^## (.+)$/gm, '<strong>$1</strong>')
        .replace(/\n/g, '<br>');
      codeBlocks.forEach((html, i) => { safe = safe.replace(`@@QCCODE${i}@@`, html); });
      return safe;
    };


    const askBot = async (text) => {
      const rawQ = String(text || '').trim();
      if (!rawQ) return;
      const q = normalizeUserQuery(rawQ);
      try {
        const scope = await global.QCNekoMemory?.getScope?.();
        if (scope && activeMemoryScope && scope !== activeMemoryScope) {
          msgs.replaceChildren();
          appendMsg('Đã chuyển sang bộ nhớ cục bộ riêng của tài khoản/khách hiện tại. Hội thoại cũ không được dùng chung. 🐾', 'bot');
        }
        if (scope) activeMemoryScope = scope;
        const memoryData = await global.QCNekoMemory?.getData?.();
        global.QCRobotBrain?.setMemory?.(memoryData);
      } catch (_) {}
      appendMsg(rawQ.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c])), 'usr');

      const explicitPreference = global.QCNekoAdaptive?.explicitPreferenceCommand?.(q);
      if (explicitPreference) {
        try {
          await global.QCNekoMemory?.rememberPreference?.(explicitPreference);
          global.QCRobotBrain?.setMemory?.(await global.QCNekoMemory?.getData?.());
          appendMsg('Neko đã ghi nhớ sở thích này trên thiết bị hiện tại. 🐱✨', 'bot');
        } catch (err) { appendMsg(escapeHTML(err?.message || 'Neko chưa lưu được sở thích này.'), 'bot'); }
        return;
      }

      if (/^(?:tìm kiếm trên mạng|google|tìm kiếm(?: trên)? google|tra cứu(?: trên)? google|tra cứu kiến thức|tìm kiếm kiến thức)$/i.test(q)) {
        global.QCRobotFX?.setMood('happy', 1200);
        appendMsg('Bạn muốn tìm hiểu chủ đề nào? Nhập câu hỏi hoặc khái niệm cụ thể, mình sẽ thử tra cứu và tóm tắt ngay tại đây.', 'bot');
        inp.focus();
        return;
      }

      if (/^(về menu|quay lại|gợi ý ban đầu)/i.test(q)) {
        global.QCRobotSearch?.clearTopic();
        if (chipWrap) {
      chipWrap.addEventListener('wheel', (e) => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.preventDefault();
          chipWrap.scrollLeft += e.deltaY;
        }
      }, { passive: false });
    }
    renderChips(DEFAULT_CHIPS);
        appendMsg('Đã quay lại các gợi ý chính! Bạn cần mình giúp gì tiếp nào? 🐱', 'bot');
        return;
      }

      global.QCRobotFX?.setMood('thinking', 0);
      const typingNode = global.QCRobotFX ? global.QCRobotFX.createTypingBubble(msgs) : appendMsg('...', 'bot');
      await new Promise(r => setTimeout(r, 420));

      if (/^(?:audit_exam|soi lỗi đề|kiểm tra lỗi đề|soi lỗi câu hỏi)$/i.test(q.trim())) {
        typingNode.textContent = global.QCRobotBrain?.auditExam?.() || 'Neko chưa thể kiểm tra đề lúc này.';
        global.QCRobotFX?.setMood('happy', 1600);
        return;
      }

      if (global.QCRobotFX?.tryScreenAction(q)) {
        typingNode.textContent = /xuất/i.test(q)
          ? 'Meow~ Neko chỉ cho bạn vị trí nút Xuất bài tập nè, bấm vào chỗ đang nhấp nháy đó là được nha! 👆✨'
          : (/tách\s*đề|word|pdf/i.test(q)
            ? 'Meow~ Neko mở sẵn Nhập đề tự động và chỉ chỗ Tách đề offline cho bạn rồi nè! 👆✨'
            : (/json/i.test(q)
              ? 'Meow~ Neko mở sẵn Nhập đề tự động và làm nhấp nháy mục nhập JSON cho bạn rồi nè! 👆✨'
              : 'Meow~ Neko đã làm nhấp nháy vị trí cần tìm trên màn hình rồi nè, bạn bấm theo đó là được nha! 👆✨'));
        global.QCRobotFX?.setMood('guiding', 1800);
        return;
      }

      const mathResult = global.QCRobotMath?.solve?.(q);
      if (mathResult) {
        typingNode.innerHTML = renderAIText(mathResult.text);
        global.QCRobotBrain?.setLastReply?.(mathResult.text, 'math_answer');
        global.QCRobotFX?.setMood('happy', 1500);
        renderChips([
          { label: '🧮 Tính câu khác', q: 'Tính 125 × 8' },
          { label: '📐 Giải phương trình', q: 'Giải phương trình 2x + 3 = 7' },
          { label: '📖 Hỏi thêm cách giải', q: 'Giải thích kỹ hơn cách giải vừa rồi' }
        ]);
        return;
      }

      const isFollowUpMore = /chi tiết|nói rõ|kể thêm|tiếp tục|mở rộng/i.test(q) && global.QCRobotSearch?.getLastTopic();
      if (isFollowUpMore) {
        const moreRes = await global.QCRobotSearch.getMoreDetail();
        if (moreRes) {
          const curTopic = global.QCRobotSearch.getLastTopic();
          const bodyHtml = linkifyTopics(moreRes.text, curTopic?.topicLinks || []);
          typingNode.innerHTML = moreRes.isEnd ? bodyHtml : `<b>📖 ${moreRes.title}:</b><br>${bodyHtml}`;
          global.QCRobotFX?.setMood(moreRes.isEnd ? '' : 'happy', 1500);
          return;
        }
      }

      // Ưu tiên kho kiến thức có căn cứ của chính Quiz Craft trước hội thoại mẫu.
      const localAns = global.QCRobotLocal?.ask(q);
      if (localAns) {
        typingNode.textContent = localAns;
        global.QCRobotBrain?.setLastReply?.(localAns, 'local_kb');
        global.QCRobotBrain?.setLastTopic?.('Quiz Craft');
        global.QCRobotFX?.setMood('happy', 1400);
        renderChips([
          { label: '📄 Tách đề Word', q: 'Cách tách đề Word PDF?' },
          { label: '☁️ Lưu trữ Drive', q: 'Dữ liệu lưu ở đâu?' },
          { label: '🏠 Menu chính', q: 'Về menu' }
        ]);
        return;
      }

      const chatAns = global.QCRobotBrain?.talk(q);
      if (chatAns) {
        typingNode.innerHTML = renderAIText(chatAns);
        global.QCRobotFX?.setMood('happy', 1400);
        return;
      }

      // Khi đã tải mô hình AI cục bộ, ưu tiên 100% AI suy luận trực tiếp trên máy, không để Wikipedia chen ngang
      if (global.QCRobotAI?.isReady?.()) {
        try {
          typingNode.textContent = 'Neko đang suy nghĩ bằng AI cục bộ...';
          const memData = await global.QCNekoMemory?.getData?.().catch(() => null);
          const prefs = (memData?.memories || []).map(m => m.text).filter(Boolean).join('; ');
          const sysPrompt = 'Bạn là Neko-Orb, trợ lý AI thông minh, thân thiện trong ứng dụng soạn đề Quiz Craft. Trả lời ngắn gọn, rõ ràng, tự nhiên bằng tiếng Việt.' + (prefs ? (' Lưu ý sở thích người dùng: ' + prefs) : '');

          const aiReply = await global.QCRobotAI.complete([
            { role: 'system', content: sysPrompt },
            { role: 'user', content: rawQ }
          ], {
            onToken: (partial) => {
              typingNode.innerHTML = renderAIText(partial);
              msgs.scrollTop = msgs.scrollHeight;
            }
          });
          typingNode.innerHTML = renderAIText(aiReply || 'Meow! Mình đã nghe rõ câu hỏi của bạn.');
          global.QCRobotBrain?.setLastReply?.(aiReply, 'local_llm');
          global.QCRobotFX?.setMood('happy', 1500);
        } catch (err) {
          typingNode.textContent = 'Lỗi suy luận AI cục bộ: ' + (err?.message || 'Không xác định');
          global.QCRobotFX?.setMood('', 0);
        }
        return;
      }

      const webRes = await global.QCRobotSearch?.search(q);
      if (webRes?.error) {
        typingNode.textContent = webRes.error;
        global.QCRobotBrain?.setLastReply?.(webRes.error, 'search_error');
        global.QCRobotFX?.setMood('', 0);
      } else if (webRes) {
        if (webRes.isWitty) {
          typingNode.innerHTML = webRes.text.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
          global.QCRobotFX?.setMood('happy', 1800);
          renderChips([{ label: '🌙 Hỏi về Mặt Trăng', q: 'Ai là người đầu tiên đặt chân lên mặt trăng?' }, { label: '🏠 Menu chính', q: 'Về menu' }]);
          return;
        }
        const linkedBody = linkifyTopics(webRes.text, webRes.topicLinks || []);
        typingNode.innerHTML = `<b>${escapeHTML(webRes.title)}:</b><br>${linkedBody}`;
        global.QCRobotBrain?.setLastReply?.(`${webRes.title}: ${webRes.text}`, 'web_answer');
        if (!webRes.isSearchFallback) global.QCRobotBrain?.setLastTopic?.(webRes.title);
        global.QCRobotFX?.setMood('happy', 1500);
        const nextChips = webRes.isSearchFallback
          ? [{ label: '🔎 Thử từ khóa khác', q: `Tra cứu kiến thức về ${q}` }, { label: '🏠 Menu chính', q: 'Về menu' }]
          : [{ label: '📖 Chi tiết hơn', q: 'Tôi muốn biết thêm chi tiết' }];
        (webRes.related || []).slice(0, 1).forEach(rel => nextChips.push({ label: '🔗 ' + rel, q: rel }));
        nextChips.push({ label: '🏠 Menu chính', q: 'Về menu' });
        renderChips(nextChips);
      } else {
        typingNode.innerHTML = 'Tui chưa có sẵn câu trả lời cho câu này. Ông bấm nút <b>🧠 Tải AI</b> ở góc trên khung chat để tải mô hình AI chạy trực tiếp trên máy nhé!';
        global.QCRobotFX?.setMood('thinking', 1200);
      }
    };

    const headEl = box.querySelector('.qc-neko-head');
    const CHAT_POS_KEY = 'qc-neko-chat-position-v2';
    const clampChatPosition = (left, top) => {
      const rect = box.getBoundingClientRect();
      const width = rect.width || 350;
      const height = rect.height || 380;
      return {
        left: Math.max(8, Math.min(window.innerWidth - width - 8, left)),
        top: Math.max(8, Math.min(window.innerHeight - height - 8, top))
      };
    };
    const applyChatPosition = (left, top, save) => {
      const pos = clampChatPosition(left, top);
      box.style.left = `${pos.left}px`;
      box.style.top = `${pos.top}px`;
      box.style.right = 'auto';
      box.style.bottom = 'auto';
      box.dataset.userPositioned = '1';
      if (save) {
        try { localStorage.setItem(CHAT_POS_KEY, JSON.stringify(pos)); } catch (_) {}
      }
    };
    try {
      const saved = JSON.parse(localStorage.getItem(CHAT_POS_KEY) || 'null');
      if (saved && Number.isFinite(saved.left) && Number.isFinite(saved.top)) {
        requestAnimationFrame(() => applyChatPosition(saved.left, saved.top, false));
      }
    } catch (_) {}
    if (headEl) {
      let dragging = false, pointerId = null, originX = 0, originY = 0, boxLeft = 0, boxTop = 0;
      const moveDrag = ev => {
        if (!dragging || ev.pointerId !== pointerId) return;
        applyChatPosition(boxLeft + ev.clientX - originX, boxTop + ev.clientY - originY, false);
      };
      const finishDrag = ev => {
        if (!dragging || (ev && ev.pointerId !== pointerId)) return;
        dragging = false; pointerId = null;
        global.removeEventListener('pointermove', moveDrag);
        global.removeEventListener('pointerup', finishDrag);
        global.removeEventListener('pointercancel', finishDrag);
        const rect = box.getBoundingClientRect();
        applyChatPosition(rect.left, rect.top, true);
      };
      headEl.addEventListener('pointerdown', ev => {
        if (ev.target.closest('button')) return;
        ev.preventDefault();
        const rect = box.getBoundingClientRect();
        boxLeft = rect.left; boxTop = rect.top;
        originX = ev.clientX; originY = ev.clientY;
        pointerId = ev.pointerId; dragging = true;
        try { headEl.setPointerCapture?.(pointerId); } catch (_) {}
        global.addEventListener('pointermove', moveDrag);
        global.addEventListener('pointerup', finishDrag);
        global.addEventListener('pointercancel', finishDrag);
      });
    }
    global.addEventListener('resize', () => {
      if (!box.hidden && box.dataset.userPositioned === '1') {
        const r = box.getBoundingClientRect();
        applyChatPosition(r.left, r.top, true);
      }
    }, { passive: true });

    msgs.addEventListener('click', (e) => {
      const kwEl = e.target.closest('.qc-neko-kw');
      if (kwEl && kwEl.dataset.q) askBot(kwEl.dataset.q);
    });

    const closeChatBox = () => {
      if (box.hidden || box.classList.contains('is-closing')) return;
      box.classList.add('is-closing');
      global.setTimeout(() => { box.hidden = true; box.classList.remove('is-closing'); }, 220);
    };
    renderChips(DEFAULT_CHIPS);
    const aiBtn = box.querySelector('#qcEnableLocalAiBtn');
    const statusTxt = box.querySelector('#qcNekoStatusText');
    let lastPct = 0;
    let lastSpeedText = '0 KB/s';
    let lastLoadedText = '';
    let activeTier = 'standard';
    let bgDownloading = false;
    let bgPaused = false;

    // Thanh tiến trình nổi ngay trên đầu con robot Neko kèm tốc độ KB/s
    const ensureRobotHeadBadge = () => {
      let badge = host.querySelector('#qcNekoHeadProgress');
      if (!badge) {
        badge = document.createElement('button');
        badge.type = 'button';
        badge.id = 'qcNekoHeadProgress';
        badge.title = 'Bấm để Tạm dừng hoặc Hủy tải AI';
        badge.style.cssText =
          'pointer-events:auto;min-width:86px;padding:5px 9px 6px;border-radius:11px;' +
          'border:1px solid rgba(56,189,248,.65);background:rgba(15,23,42,.94);' +
          'backdrop-filter:blur(8px);box-shadow:0 6px 18px rgba(2,132,199,.45);' +
          'display:flex;flex-direction:column;gap:3px;cursor:pointer;transition:transform .15s';
        badge.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:10px;font-weight:800;color:#7dd3fc;line-height:1">' +
            '<span id="qcHeadIcon">⬇️</span><span id="qcHeadPct">0%</span>' +
          '</div>' +
          '<div style="width:100%;height:4px;border-radius:99px;background:#020617;overflow:hidden">' +
            '<div id="qcHeadBar" style="width:0%;height:100%;background:linear-gradient(90deg,#0284c7,#38bdf8);box-shadow:0 0 8px #38bdf8;transition:width .25s ease"></div>' +
          '</div>' +
          '<div id="qcHeadSpeed" style="font-size:9px;font-weight:700;color:#94a3b8;text-align:right;line-height:1">0 KB/s</div>';
        badge.onclick = () => {
          if (box.hidden) {
            box.classList.remove('is-closing');
            box.hidden = false;
          }
          toggleDownloadControlPopover();
        };
        host.insertBefore(badge, btn);
      }
      return badge;
    };

    const updateProgressUI = (pct, paused = false, speedStr = lastSpeedText, loadedStr = lastLoadedText) => {
      const badge = ensureRobotHeadBadge();
      const iconEl = badge.querySelector('#qcHeadIcon');
      const pctEl = badge.querySelector('#qcHeadPct');
      const barEl = badge.querySelector('#qcHeadBar');
      const spdEl = badge.querySelector('#qcHeadSpeed');
      if (iconEl) iconEl.textContent = paused ? '⏸' : '⬇️';
      if (pctEl) pctEl.textContent = pct + '%';
      if (barEl) barEl.style.width = pct + '%';
      if (spdEl) spdEl.textContent = paused ? 'Tạm dừng' : speedStr;

      const livePctEl = box.querySelector('#qcBgDlPct');
      const liveBarEl = box.querySelector('#qcBgDlBar');
      const liveMetaEl = box.querySelector('#qcBgDlMeta');
      if (livePctEl) livePctEl.textContent = pct + '%';
      if (liveBarEl) liveBarEl.style.width = pct + '%';
      if (liveMetaEl) liveMetaEl.textContent = (loadedStr ? (loadedStr + ' · ') : '') + (paused ? 'Đã tạm dừng' : speedStr);
    };

    const startBackgroundDownload = (tierKey) => {
      if (tierKey && tierKey !== activeTier) {
        activeTier = tierKey;
        lastPct = 0;
        lastSpeedText = '0 KB/s';
        lastLoadedText = '';
      }
      const meta = global.QCRobotAI?.models?.[activeTier] || { label: 'Bản Tiêu Chuẩn', size: '1.1 GB' };
      bgDownloading = true;
      bgPaused = false;
      updateProgressUI(lastPct, false, 'Đang nối...', '0 MB / ' + meta.size);
      if (aiBtn) aiBtn.textContent = '⏳ ' + lastPct + '%';
      if (statusTxt) statusTxt.textContent = 'Tải nền ' + meta.label + ' (' + lastPct + '%)';

      global.QCRobotAI.load((p) => {
        const pct = Math.round((p.progress || 0) * 100);
        lastPct = pct;
        if (p.speedText) lastSpeedText = p.speedText;
        if (p.loadedText) lastLoadedText = p.loadedText;
        if (bgDownloading) {
          updateProgressUI(pct, false, lastSpeedText, lastLoadedText);
          if (aiBtn) aiBtn.textContent = pct < 100 ? ('⏳ ' + pct + '%') : ('✅ ' + meta.label);
          if (statusTxt) statusTxt.textContent = pct < 100 ? (lastSpeedText + ' · ' + pct + '%') : (meta.label + ' sẵn sàng · Offline 100%');
        }
      }, activeTier).then(() => {
        bgDownloading = false;
        bgPaused = false;
        try { localStorage.setItem('qc_neko_cached_tier', activeTier); } catch (_) {}
        host.querySelector('#qcNekoHeadProgress')?.remove();
        box.querySelector('#qcBgControlCard')?.remove();
        if (aiBtn) aiBtn.textContent = '✅ ' + meta.label;
        if (statusTxt) statusTxt.textContent = meta.label + ' sẵn sàng · Offline 100%';
        appendMsg('✨ Đã nạp xong <b>' + meta.label + ' (' + meta.size + ')</b> từ bộ nhớ máy! Giờ ông có thể hỏi mọi kiến thức tự do nhé.', 'bot');
      }).catch((err) => {
        if (err?.message === 'ABORTED') return;
        bgDownloading = false;
        host.querySelector('#qcNekoHeadProgress')?.remove();
        if (aiBtn) aiBtn.textContent = '🧠 Thử lại';
        if (statusTxt) statusTxt.textContent = 'Sẵn sàng · Hội thoại · Giải toán';
        appendMsg('❌ Lỗi tải nền AI: ' + escapeHTML(err?.message || 'Lỗi kết nối'), 'bot');
      });
    };

    const toggleDownloadControlPopover = () => {
      const existing = box.querySelector('#qcBgControlCard');
      if (existing) { existing.remove(); return; }
      const meta = global.QCRobotAI?.models?.[activeTier] || { label: 'Bản Tiêu Chuẩn', size: '1.1 GB' };
      const ctrl = document.createElement('div');
      ctrl.id = 'qcBgControlCard';
      ctrl.className = 'qc-neko-msg bot';
      ctrl.style.cssText = 'max-width:100%;width:100%;background:linear-gradient(160deg,#0f172a,#162238);border:1px solid rgba(56,189,248,.5);border-radius:14px;padding:11px 12px;box-shadow:0 8px 20px rgba(0,0,0,.4)';
      ctrl.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;margin-bottom:5px">' +
          '<span style="color:#e2e8f0;font-weight:750">' + (bgPaused ? '⏸ Đã tạm dừng: ' : '⬇️ Đang tải nền: ') + meta.label + '</span>' +
          '<strong id="qcBgDlPct" style="color:#38bdf8">' + lastPct + '%</strong>' +
        '</div>' +
        '<div id="qcBgDlMeta" style="font-size:10.5px;color:#94a3b8;font-weight:650;margin-bottom:7px">' +
          (lastLoadedText ? (lastLoadedText + ' · ') : '') + (bgPaused ? 'Đã tạm dừng' : lastSpeedText) +
        '</div>' +
        '<div style="height:6px;border-radius:99px;background:#020617;overflow:hidden;border:1px solid #1e293b;margin-bottom:10px">' +
          '<div id="qcBgDlBar" style="width:' + lastPct + '%;height:100%;background:linear-gradient(90deg,#0284c7,#38bdf8);transition:width .25s"></div>' +
        '</div>' +
        '<div style="display:flex;gap:7px;justify-content:flex-end">' +
          '<button type="button" id="qcBgPauseBtn" style="padding:4px 11px;border-radius:8px;border:1px solid rgba(251,191,36,.5);background:rgba(245,158,11,.14);color:#fbbf24;font-size:11px;font-weight:750;cursor:pointer">' + (bgPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng') + '</button>' +
          '<button type="button" id="qcBgCancelBtn" style="padding:4px 11px;border-radius:8px;border:1px solid rgba(248,113,113,.5);background:rgba(239,68,68,.14);color:#f87171;font-size:11px;font-weight:750;cursor:pointer">✕ Hủy tải</button>' +
        '</div>';
      msgs.appendChild(ctrl);
      msgs.scrollTop = msgs.scrollHeight;

      ctrl.querySelector('#qcBgPauseBtn').onclick = () => {
        if (!bgPaused) {
          bgPaused = true;
          bgDownloading = false;
          global.QCRobotAI.pause();
          updateProgressUI(lastPct, true);
          if (aiBtn) aiBtn.textContent = '⏸ ' + lastPct + '%';
          if (statusTxt) statusTxt.textContent = 'Đã tạm dừng tải AI (' + lastPct + '%)';
          ctrl.remove();
        } else {
          ctrl.remove();
          startBackgroundDownload(activeTier);
        }
      };
      ctrl.querySelector('#qcBgCancelBtn').onclick = async () => {
        bgDownloading = false;
        bgPaused = false;
        lastPct = 0;
        try { localStorage.removeItem('qc_neko_cached_tier'); } catch (_) {}
        await global.QCRobotAI.clearCache();
        host.querySelector('#qcNekoHeadProgress')?.remove();
        ctrl.remove();
        if (aiBtn) aiBtn.textContent = '🧠 Tải AI';
        if (statusTxt) statusTxt.textContent = 'Sẵn sàng · Hội thoại · Giải toán';
        appendMsg('Đã hủy tải nền và dọn sạch bộ nhớ đệm AI.', 'bot');
      };
    };

    if (aiBtn) {
      aiBtn.onclick = () => {
        if (!global.QCRobotAI) return appendMsg('Chưa nhúng file mô hình QCRobotAI vào trang.', 'bot');
        if (global.QCRobotAI.isReady()) return appendMsg('Mô hình AI cục bộ đã sẵn sàng hoạt động rồi!', 'bot');
        if (bgDownloading || bgPaused) {
          toggleDownloadControlPopover();
          return;
        }

        const existingConfirm = box.querySelector('#qcAiConfirmCard');
        if (existingConfirm) { existingConfirm.remove(); return; }

        const tierList = [
          { key: 'lite', desc: '⚡ Nhẹ · Tải siêu nhanh, mượt trên điện thoại & máy yếu.' },
          { key: 'standard', desc: '⚖️ Chuẩn · Cân bằng tốc độ & trí thông minh (Khuyên dùng).' },
          { key: 'pro', desc: '🚀 Lớn · Suy luận sâu, giải thích chi tiết cho máy mạnh.' }
        ];
        let pickedIdx = 1;

        const confirmCard = document.createElement('div');
        confirmCard.id = 'qcAiConfirmCard';
        confirmCard.className = 'qc-neko-msg bot';
        confirmCard.style.cssText =
          'max-width:100%;width:100%;' +
          'background:linear-gradient(155deg,rgba(15,23,42,.96),rgba(23,37,64,.94));' +
          'border:1px solid rgba(56,189,248,.45);border-radius:15px;padding:12px;' +
          'box-shadow:0 10px 26px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.08)';
        confirmCard.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:9px">' +
            '<span style="font-size:12px;font-weight:800;color:#f1f5f9;letter-spacing:.01em">Chọn gói AI tải nền</span>' +
            '<span style="padding:2px 7px;border-radius:6px;background:rgba(56,189,248,.14);border:1px solid rgba(56,189,248,.3);font-size:10px;color:#7dd3fc;font-weight:700">Lưu Cache 1 lần</span>' +
          '</div>' +
          '<div id="qcSegTrack" style="position:relative;display:grid;grid-template-columns:repeat(3,1fr);background:rgba(2,6,23,.85);border:1px solid rgba(51,65,85,.8);border-radius:11px;padding:3px;margin-bottom:9px">' +
            '<div id="qcSegThumb" style="position:absolute;top:3px;bottom:3px;left:calc(33.333% + 2px);width:calc(33.333% - 4px);background:linear-gradient(135deg,#0ea5e9,#38bdf8);box-shadow:0 2px 10px rgba(56,189,248,.45);border-radius:8px;transition:left .22s cubic-bezier(.22,1,.36,1);pointer-events:none"></div>' +
            '<button type="button" data-seg="0" style="position:relative;z-index:1;border:0;background:transparent;padding:6px 2px;font-size:11px;font-weight:800;color:#94a3b8;cursor:pointer;transition:color .2s">380 MB</button>' +
            '<button type="button" data-seg="1" style="position:relative;z-index:1;border:0;background:transparent;padding:6px 2px;font-size:11px;font-weight:800;color:#04101d;cursor:pointer;transition:color .2s">1.1 GB</button>' +
            '<button type="button" data-seg="2" style="position:relative;z-index:1;border:0;background:transparent;padding:6px 2px;font-size:11px;font-weight:800;color:#94a3b8;cursor:pointer;transition:color .2s">2.2 GB</button>' +
          '</div>' +
          '<p id="qcTierDesc" style="margin:0 0 11px;font-size:11.5px;color:#cbd5e1;line-height:1.45">⚖️ Chuẩn · Cân bằng tốc độ &amp; trí thông minh (Khuyên dùng).</p>' +
          '<div style="display:flex;gap:7px;justify-content:flex-end">' +
            '<button type="button" id="qcCancelAiConfirm" style="padding:5px 11px;border-radius:8px;border:1px solid #334155;background:rgba(15,23,42,.6);color:#cbd5e1;font-size:11px;font-weight:700;cursor:pointer">Hủy</button>' +
            '<button type="button" id="qcAcceptAiConfirm" style="padding:5px 13px;border-radius:8px;border:0;background:linear-gradient(135deg,#0ea5e9,#38bdf8);color:#04101d;font-size:11.5px;font-weight:850;cursor:pointer;box-shadow:0 4px 12px rgba(56,189,248,.35)">Tải nền ngay</button>' +
          '</div>';
        msgs.appendChild(confirmCard);
        msgs.scrollTop = msgs.scrollHeight;

        const thumb = confirmCard.querySelector('#qcSegThumb');
        const descEl = confirmCard.querySelector('#qcTierDesc');
        const segBtns = confirmCard.querySelectorAll('[data-seg]');
        const selectSeg = (idx) => {
          pickedIdx = idx;
          if (thumb) thumb.style.left = `calc(${idx * 33.333}% + 2px)`;
          segBtns.forEach((b, i) => { b.style.color = i === idx ? '#04101d' : '#94a3b8'; });
          if (descEl) descEl.textContent = tierList[idx].desc;
        };
segBtns.forEach((b) => {
b.onclick = () => selectSeg(Number(b.dataset.seg));
});
confirmCard.querySelector('#qcCancelAiConfirm').onclick = () => confirmCard.remove();
confirmCard.querySelector('#qcAcceptAiConfirm').onclick = () => {
const chosenKey = tierList[pickedIdx].key;
confirmCard.remove();
startBackgroundDownload(chosenKey);
};
};
}
    btn.onclick = () => {
      if (box.hidden) {
        box.classList.remove('is-closing');
        box.hidden = false;
        if (box.dataset.userPositioned === '1') {
          requestAnimationFrame(() => { const r = box.getBoundingClientRect(); applyChatPosition(r.left, r.top, true); });
        }
        inp.focus();
      } else {
        closeChatBox();
      }
    };
    box.querySelector('#qcNekoClose').onclick = closeChatBox;
    box.querySelector('#qcNekoForm').onsubmit = (e) => { e.preventDefault(); const v = inp.value; inp.value = ''; askBot(v); };

    const svgEl = btn.querySelector('svg');
    let curY = 0, curR = 0, curS = 1, velY = 0, velR = 0, velS = 0;
    let tgtY = 0, tgtR = 0, tgtS = 1, hovered = false, springRaf = 0;
    const stepSpring = (now) => {
      if (!svgEl || !btn.isConnected) { springRaf = 0; return; }
      if (hovered) {
        tgtY = -7 + Math.sin(now / 320) * 2.5;
        tgtR = Math.sin(now / 420) * 8.5;
        tgtS = 1.11 + Math.sin(now / 360) * 0.025;
      } else {
        tgtY = 0; tgtR = 0; tgtS = 1;
      }
      const k = hovered ? 0.14 : 0.11, d = hovered ? 0.72 : 0.68;
      velY = (velY + (tgtY - curY) * k) * d; curY += velY;
      velR = (velR + (tgtR - curR) * k) * d; curR += velR;
      velS = (velS + (tgtS - curS) * k) * d; curS += velS;
      svgEl.style.transform = `translate3d(0,${curY.toFixed(2)}px,0) rotate(${curR.toFixed(2)}deg) scale(${curS.toFixed(4)})`;
      if (!hovered && Math.abs(curY) < 0.05 && Math.abs(velY) < 0.05 && Math.abs(curR) < 0.05 && Math.abs(curS - 1) < 0.002) {
        svgEl.style.transform = '';
        springRaf = 0;
        return;
      }
      springRaf = global.requestAnimationFrame(stepSpring);
    };
    btn.addEventListener('pointerenter', () => {
      hovered = true;
      velY -= 2.2;
      if (!springRaf) springRaf = global.requestAnimationFrame(stepSpring);
    });
    btn.addEventListener('pointerleave', () => {
      hovered = false;
      velY += 2.6;
      if (!springRaf) springRaf = global.requestAnimationFrame(stepSpring);
    });

    // Thanh kéo mép trái giúp kéo rộng hộp chat Neko sang ngang dễ dàng
    const leftEdgeGrip = document.createElement('div');
    leftEdgeGrip.title = 'Kéo sang trái/phải để đổi chiều rộng';
    leftEdgeGrip.style.cssText = 'position:absolute;left:0;top:38px;bottom:14px;width:7px;cursor:ew-resize;z-index:10';
    box.appendChild(leftEdgeGrip);
    leftEdgeGrip.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const startX = ev.clientX;
      const startRect = box.getBoundingClientRect();
      const startW = startRect.width;
      const startLeft = startRect.left;
      const onGripMove = (mv) => {
        const dx = startX - mv.clientX;
        const newW = Math.max(290, Math.min(window.innerWidth - 24, startW + dx));
        const actualDx = newW - startW;
        box.style.width = newW + 'px';
        if (box.dataset.userPositioned === '1') {
          box.style.left = Math.max(8, startLeft - actualDx) + 'px';
        }
      };
      const onGripUp = () => {
        global.removeEventListener('pointermove', onGripMove);
        global.removeEventListener('pointerup', onGripUp);
      };
      global.addEventListener('pointermove', onGripMove);
      global.addEventListener('pointerup', onGripUp);
    });

    // Tự động nạp lại mô hình AI đã lưu sẵn trong Cache ổ cứng (không tốn lưu lượng mạng)
    try {
      const cachedTier = localStorage.getItem('qc_neko_cached_tier');
      if (cachedTier && global.QCRobotAI?.models?.[cachedTier]) {
        startBackgroundDownload(cachedTier);
      }
    } catch (_) {}

    alignWithClock();
    global.addEventListener('resize', alignWithClock, { passive: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initNekoBot);
  else initNekoBot();
  global.setTimeout(initNekoBot, 500);
})(window);
