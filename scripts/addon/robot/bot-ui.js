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
        pointer-events: auto; width: min(350px, calc(100vw - 28px));
        border-radius: 18px; border: 1.5px solid #38bdf8;
        background: #0f172a; will-change: transform, opacity;
        color: #f8fafc; box-shadow: 0 14px 34px rgba(0,0,0,.65);
        overflow: hidden; font: 13px/1.45 Inter, system-ui, sans-serif;
        contain: layout style paint; transform-origin: bottom right;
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
      .qc-neko-msgs { height: 230px; overflow-y: auto; padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; }
      .qc-neko-msg { padding: 8px 11px; border-radius: 12px; max-width: 88%; word-wrap: break-word; }
      .qc-neko-msg.bot { align-self: flex-start; background: #1e293b; border: 1px solid #334155; color: #e2e8f0; }
      .qc-neko-msg.usr { align-self: flex-end; background: #0284c7; color: #fff; font-weight: 600; }
      .qc-neko-chips { display: flex; flex-wrap: nowrap; gap: 5px; padding: 0 10px 8px; overflow-x: auto; scrollbar-width: none; }
      .qc-neko-chips::-webkit-scrollbar { display: none; }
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
      .qc-neko-ai-strip { display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 10px;background:rgba(2,6,23,.55);border-bottom:1px solid rgba(148,163,184,.12); }
      .qc-neko-ai-state { min-width:0;color:#94a3b8;font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
      .qc-neko-ai-state::before { content:"";display:inline-block;width:6px;height:6px;border-radius:50%;margin-right:6px;background:#64748b;vertical-align:1px; }
      .qc-neko-ai-state.is-ready { color:#86efac; }
      .qc-neko-ai-state.is-ready::before { background:#22c55e;box-shadow:0 0 7px #22c55e; }
      .qc-neko-ai-state.is-loading { color:#fde68a; }
      .qc-neko-ai-state.is-loading::before { background:#f59e0b; }
      .qc-neko-ai-toggle { flex:0 0 auto;border:1px solid rgba(56,189,248,.25);border-radius:7px;background:rgba(56,189,248,.08);color:#bae6fd;padding:4px 7px;font:600 10px system-ui;cursor:pointer; }
      .qc-neko-ai-toggle:disabled { opacity:.55;cursor:wait; }
      .qc-neko-msg { white-space:pre-wrap; line-height:1.55; }
      .qc-neko-msg pre { margin:7px 0;padding:9px;overflow:auto;background:#020617;border:1px solid #334155;border-radius:8px;white-space:pre; }
      .qc-neko-msg code { padding:1px 4px;border-radius:4px;background:rgba(148,163,184,.16);font: .92em ui-monospace,monospace; }
      .qc-neko-msg pre code { padding:0;background:transparent; }
      .qc-neko-passport-shade { position:fixed;inset:0;z-index:1000000;display:grid;place-items:center;padding:16px;background:rgba(2,6,23,.68);backdrop-filter:blur(5px); }
      .qc-neko-passport-shade[hidden] { display:none!important; }
      .qc-neko-passport-card { width:min(340px,calc(100vw - 30px));padding:16px;border:1px solid rgba(56,189,248,.28);border-radius:16px;background:#0f172a;color:#f8fafc;box-shadow:0 20px 60px rgba(0,0,0,.45);font:13px/1.5 Inter,system-ui,sans-serif; }
      .qc-neko-passport-card h3 { margin:0 0 5px;color:#bae6fd;font-size:15px; }
      .qc-neko-passport-card p { margin:0 0 12px;color:#94a3b8;font-size:11px; }
      .qc-neko-passport-card label { display:block;margin:7px 0;color:#cbd5e1;font-size:11px; }
      .qc-neko-passport-card input { box-sizing:border-box;width:100%;height:36px;margin-top:5px;padding:0 10px;border:1px solid #334155;border-radius:8px;background:#111827;color:white;font:inherit; }
      .qc-neko-passport-actions { display:flex;justify-content:flex-end;gap:7px;margin-top:12px; }
      .qc-neko-passport-actions button { padding:7px 10px;border:1px solid #334155;border-radius:8px;background:#1e293b;color:#e2e8f0;font:700 11px system-ui;cursor:pointer; }
      .qc-neko-passport-actions button.primary { border-color:#38bdf8;background:#38bdf8;color:#082f49; }
      .qc-neko-passport-error { min-height:15px;color:#fca5a5;font-size:10px;margin-top:6px; }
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
    const clockEl = document.getElementById('skyClock') || document.querySelector('[id*="Clock" i], .sky-clock');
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
      '    <span class="qc-neko-head-title">🐱 Neko-Orb <small>AI assistant</small></span>',
      '    <div class="qc-neko-head-actions">',
      '      <button type="button" id="qcNekoExport" title="Xuất Neko Passport" aria-label="Xuất bộ nhớ">⇩</button>',
      '      <button type="button" id="qcNekoImport" title="Nhập Neko Passport" aria-label="Nhập bộ nhớ">⇧</button>',
      '      <button type="button" id="qcNekoClose" title="Đóng" aria-label="Đóng trò chuyện">✕</button>',
      '    </div>',
      '  </div>',
      '  <div class="qc-neko-ai-strip"><span class="qc-neko-ai-state" id="qcNekoAIState">AI cục bộ chưa tải · chế độ dự phòng</span><button class="qc-neko-ai-toggle" id="qcNekoAIButton" type="button" title="Qwen3 1.7B chạy cục bộ bằng WebGPU; cần khoảng 2 GB VRAM và tải mô hình ở lần đầu.">Tải AI</button></div>',
      '  <div class="qc-neko-msgs" id="qcNekoMsgs"><div class="qc-neko-msg bot">Chào bạn! Mình là Neko-Orb. Bạn có thể hỏi mình về Quiz Craft hoặc bất kỳ chủ đề nào. Bật AI cục bộ để trò chuyện tự nhiên hơn nhé. ✨</div></div>',
      '  <div class="qc-neko-chips"></div>',
      '  <form class="qc-neko-form" id="qcNekoForm"><input type="text" id="qcNekoInput" placeholder="Nhắn tin cho Neko..." autocomplete="off"/><button type="submit">Gửi</button></form>',
      '  <input type="file" id="qcNekoPassportFile" accept=".neko,application/json" hidden/>',
      '</div>',
      `<button type="button" id="qcNekoBotBtn" title="Trợ lý Neko-Orb">${getNekoOrbSvg()}</button>`
    ].join('');
    const box = host.querySelector('#qcNekoChatBox');
    document.body.appendChild(box);
    document.body.appendChild(host);

    const btn = host.querySelector('#qcNekoBotBtn');
    const msgs = box.querySelector('#qcNekoMsgs');
    const inp = box.querySelector('#qcNekoInput');
    const aiButton = box.querySelector('#qcNekoAIButton');
    const aiState = box.querySelector('#qcNekoAIState');
    const passportFileInput = box.querySelector('#qcNekoPassportFile');
    const conversationHistory = [];
    let activeMemoryScope = null;
    let pendingPassportFile = null;

    const chipWrap = box.querySelector('.qc-neko-chips');
    const DEFAULT_CHIPS = [
      { label: '📤 Xuất bài tập', q: 'Mở xuất bài tập' },
      { label: '🩺 Soi lỗi đề', q: 'audit_exam' },
      { label: '🌐 Tra cứu mạng', q: 'Tìm kiếm trên mạng' }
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

    const updateAIStatus = (message, mode) => {
      if (!aiState) return;
      aiState.textContent = message;
      aiState.classList.toggle('is-ready', mode === 'ready');
      aiState.classList.toggle('is-loading', mode === 'loading');
      if (aiButton) {
        aiButton.textContent = mode === 'ready' ? 'AI sẵn sàng' : mode === 'loading' ? 'Đang tải…' : 'Tải AI';
        aiButton.disabled = mode === 'loading' || mode === 'ready';
      }
    };

    const showPassportDialog = (mode, file) => {
      pendingPassportFile = file || null;
      const isImport = mode === 'import';
      const shade = document.createElement('div');
      shade.className = 'qc-neko-passport-shade';
      shade.innerHTML = `
        <div class="qc-neko-passport-card" role="dialog" aria-modal="true" aria-label="Neko Passport">
          <h3>${isImport ? 'Nhập Neko Passport' : 'Xuất Neko Passport'}</h3>
          <p>${isImport ? 'Tệp sẽ được giải mã và gộp với hồ sơ đang hoạt động trên thiết bị này. Hãy đăng nhập đúng tài khoản trước khi nhập. Lịch sử trò chuyện không nằm trong tệp.' : 'Tạo bản sao lưu đã mã hóa của sở thích và ký ức được xác nhận trong hồ sơ hiện tại. Không xuất lịch sử trò chuyện.'}</p>
          <label>Mật khẩu mã hóa (ít nhất 8 ký tự)
            <input id="qcNekoPassportPassword" type="password" autocomplete="new-password" minlength="8" maxlength="128" placeholder="Nhập mật khẩu riêng…"/>
          </label>
          <div class="qc-neko-passport-error" id="qcNekoPassportError"></div>
          <div class="qc-neko-passport-actions">
            <button type="button" id="qcNekoPassportCancel">Hủy</button>
            <button type="button" class="primary" id="qcNekoPassportConfirm">${isImport ? 'Giải mã & nhập' : 'Mã hóa & tải xuống'}</button>
          </div>
        </div>`;
      document.body.appendChild(shade);
      const password = shade.querySelector('#qcNekoPassportPassword');
      const error = shade.querySelector('#qcNekoPassportError');
      const close = () => { shade.remove(); pendingPassportFile = null; };
      shade.querySelector('#qcNekoPassportCancel').onclick = close;
      shade.addEventListener('click', ev => { if (ev.target === shade) close(); });
      shade.querySelector('#qcNekoPassportConfirm').onclick = async () => {
        try {
          error.textContent = '';
          const pass = password.value;
          if (pass.length < 8) throw new Error('Mật khẩu cần ít nhất 8 ký tự.');
          const memory = global.QCNekoMemory;
          if (!memory) throw new Error('Bộ nhớ Neko chưa sẵn sàng.');
          if (isImport) {
            const result = await memory.importPassport(pendingPassportFile, pass);
            appendMsg(`Đã nhập Neko Passport thành công. Tổng cộng ${result.count} sở thích/ghi nhớ đang có trên thiết bị này. 🐾`, 'bot');
          } else {
            const blob = await memory.exportPassport(pass);
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = `Neko-Passport-${new Date().toISOString().slice(0,10)}.neko`;
            document.body.appendChild(a); a.click(); a.remove();
            global.setTimeout(() => URL.revokeObjectURL(url), 1500);
            appendMsg('Neko Passport đã được mã hóa và tải xuống. Hãy giữ mật khẩu riêng; Neko không thể khôi phục tệp nếu bạn quên mật khẩu. ✨', 'bot');
          }
          close();
        } catch (err) { error.textContent = err?.message || 'Có lỗi khi xử lý Neko Passport.'; }
      };
      password.focus();
    };

    const runLocalAI = async (question, typingNode) => {
      if (!global.QCRobotAI?.isReady?.()) return false;
      let profileData = null;
      try { profileData = await global.QCNekoMemory?.getData?.(); } catch (_) {}
      const contextParts = [];
      const localKnowledge = global.QCRobotLocal?.ask(question);
      if (localKnowledge) contextParts.push(`Kiến thức nội bộ Quiz Craft:\n${localKnowledge}`);

      const needsFreshInfo = /hôm nay|hiện nay|mới nhất|gần đây|tin tức|năm nay|giá (?:hiện tại|hôm nay)|thời tiết|lịch thi đấu|kết quả (?:hôm nay|mới nhất)|phiên bản mới|cập nhật mới/i.test(question);
      const asksForKnowledge = /^(?:ai|cái gì|là gì|vì sao|tại sao|ở đâu|khi nào|bao nhiêu|như thế nào|giải thích|what|who|why|where|when|how)\b/i.test(question.trim()) || /\b(?:định nghĩa|khái niệm|nguyên nhân|hậu quả|công thức|lịch sử|tiểu sử)\b/i.test(question);
      if ((needsFreshInfo || asksForKnowledge) && navigator.onLine) {
        try {
          const result = await global.QCRobotSearch?.search(question);
          if (result && !result.error && result.text) {
            contextParts.push(`Thông tin tra cứu tham khảo từ ${result.source || 'nguồn trực tuyến'}: ${result.title || 'Nguồn tham khảo'}\n${result.text}\nURL: ${result.url || 'Không có URL trực tiếp'}\nChỉ sử dụng khi phù hợp với câu hỏi; không suy diễn thông tin không có trong nguồn.`);
          } else {
            contextParts.push('Không lấy được nguồn cập nhật trực tiếp cho câu hỏi này. Hãy nói rõ chưa xác minh được dữ liệu mới nhất.');
          }
        } catch (_) {
          contextParts.push('Tra cứu trực tuyến thất bại. Không được khẳng định đây là thông tin mới nhất.');
        }
      }

      const system = global.QCNekoAdaptive?.buildSystemPrompt(profileData, question, contextParts.join('\n\n'))
        || 'Bạn là Neko-Orb, trợ lý AI đa dụng. Trả lời tự nhiên bằng ngôn ngữ người dùng.';
      const messages = [
        { role: 'system', content: system },
        ...conversationHistory.slice(-10),
        { role: 'user', content: question }
      ];
      const answer = await global.QCRobotAI.complete(messages, {
        onToken: full => { typingNode.innerHTML = renderAIText(full); msgs.scrollTop = msgs.scrollHeight; }
      });
      if (!answer) return false;
      typingNode.innerHTML = renderAIText(answer);
      conversationHistory.push({ role: 'user', content: question }, { role: 'assistant', content: answer });
      if (conversationHistory.length > 20) conversationHistory.splice(0, conversationHistory.length - 20);
      global.QCRobotFX?.setMood('happy', 1500);
      return true;
    };

    const askBot = async (text) => {
      const rawQ = String(text || '').trim();
      if (!rawQ) return;
      const q = normalizeUserQuery(rawQ);
      try {
        const scope = await global.QCNekoMemory?.getScope?.();
        if (scope && activeMemoryScope && scope !== activeMemoryScope) {
          conversationHistory.length = 0;
          msgs.replaceChildren();
          appendMsg('Đã chuyển sang hồ sơ Neko riêng của tài khoản/khách hiện tại. Hội thoại cũ không được dùng chung. 🐾', 'bot');
        }
        if (scope) activeMemoryScope = scope;
      } catch (_) {}
      appendMsg(rawQ.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c])), 'usr');

      const explicitPreference = global.QCNekoAdaptive?.explicitPreferenceCommand?.(q);
      if (explicitPreference) {
        try {
          await global.QCNekoMemory?.rememberPreference?.(explicitPreference);
          appendMsg('Neko đã lưu sở thích này trên thiết bị hiện tại. Bạn có thể chuyển sang máy khác bằng nút xuất Neko Passport. 🐱✨', 'bot');
        } catch (err) { appendMsg(escapeHTML(err?.message || 'Neko chưa lưu được sở thích này.'), 'bot'); }
        return;
      }

      if (q === 'Tìm kiếm trên mạng') {
        global.QCRobotFX?.setMood('happy', 1200);
        appendMsg('Meow~ Bạn muốn hỏi Neko điều gì nè? Cứ nhập câu hỏi vào ô bên dưới, Neko chạy đi tìm trên mạng cho bạn liền! 🔍✨', 'bot');
        inp.focus();
        return;
      }

      if (/^(về menu|quay lại|gợi ý ban đầu)/i.test(q)) {
        global.QCRobotSearch?.clearTopic();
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

      if (global.QCRobotAI?.isReady?.()) {
        try {
          const handled = await runLocalAI(q, typingNode);
          if (handled) return;
        } catch (err) {
          typingNode.textContent = `AI cục bộ gặp lỗi: ${err?.message || 'Không thể tạo câu trả lời.'} Neko sẽ thử chế độ dự phòng.`;
        }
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

      const chatAns = global.QCRobotBrain?.talk(q);
      if (chatAns) {
        typingNode.innerHTML = chatAns.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
        global.QCRobotFX?.setMood('happy', 1400);
        return;
      }

      const localAns = global.QCRobotLocal?.ask(q);
      if (localAns) {
        typingNode.textContent = localAns;
        global.QCRobotFX?.setMood('happy', 1400);
        renderChips([
          { label: '📄 Tách đề Word', q: 'Cách tách đề Word PDF?' },
          { label: '☁️ Lưu trữ Drive', q: 'Dữ liệu lưu ở đâu?' },
          { label: '🏠 Menu chính', q: 'Về menu' }
        ]);
        return;
      }

      const webRes = await global.QCRobotSearch?.search(q);
      if (webRes?.error) {
        typingNode.textContent = webRes.error;
        global.QCRobotFX?.setMood('', 0);
      } else if (webRes) {
        if (webRes.isWitty) {
          typingNode.innerHTML = webRes.text.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
          global.QCRobotFX?.setMood('happy', 1800);
          renderChips([{ label: '🌙 Hỏi về Mặt Trăng', q: 'Ai là người đầu tiên đặt chân lên mặt trăng?' }, { label: '🏠 Menu chính', q: 'Về menu' }]);
          return;
        }
        const linkedBody = linkifyTopics(webRes.text, webRes.topicLinks || []);
        typingNode.innerHTML = `<b>🌐 ${webRes.title}:</b><br>${linkedBody}`;
        global.QCRobotFX?.setMood('happy', 1500);
        const nextChips = [{ label: '📖 Chi tiết hơn', q: 'Tôi muốn biết thêm chi tiết' }];
        (webRes.related || []).slice(0, 1).forEach(rel => nextChips.push({ label: '🔗 ' + rel, q: rel }));
        nextChips.push({ label: '🏠 Menu chính', q: 'Về menu' });
        renderChips(nextChips);
      } else {
        const confusedLines = [
          'Meow~ Neko chưa hiểu rõ ý bạn nói gì nè, bạn thử diễn đạt ngắn gọn hoặc nêu rõ tên chủ đề cho Neko nha! 🐱❓',
          'Ủa ủa, câu này hơi khó đoán với bộ não mèo máy của Neko rồi! Bạn thử hỏi cụ thể hơn một chút nhé! 🐾💭'
        ];
        typingNode.textContent = confusedLines[Math.floor(Math.random() * confusedLines.length)];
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

    aiButton?.addEventListener('click', async () => {
      if (!global.QCRobotAI) { updateAIStatus('Không tìm thấy mô-đun AI cục bộ.', ''); return; }
      updateAIStatus('Đang chuẩn bị WebGPU…', 'loading');
      try {
        await global.QCRobotAI.load(({ progress, text }) => {
          const pct = Number.isFinite(progress) && progress > 0 ? ` ${Math.round(progress * 100)}%` : '';
          updateAIStatus(`${text || 'Đang tải mô hình'}${pct}`, 'loading');
        });
        updateAIStatus('AI cục bộ sẵn sàng · chạy trên thiết bị', 'ready');
        appendMsg('Neko đã sẵn sàng trò chuyện bằng AI cục bộ! Mô hình chạy trên thiết bị này; lần đầu tải có thể mất thời gian và cần WebGPU. 🧠✨', 'bot');
      } catch (err) {
        updateAIStatus('AI chưa khả dụng · đang dùng chế độ dự phòng', '');
        appendMsg(escapeHTML(err?.message || 'Không tải được AI cục bộ.') + ' Bạn vẫn có thể trò chuyện với Neko ở chế độ dự phòng.', 'bot');
      }
    });

    box.querySelector('#qcNekoExport')?.addEventListener('click', () => showPassportDialog('export'));
    box.querySelector('#qcNekoImport')?.addEventListener('click', () => passportFileInput?.click());
    passportFileInput?.addEventListener('change', () => {
      const file = passportFileInput.files?.[0];
      passportFileInput.value = '';
      if (file) showPassportDialog('import', file);
    });
    if (global.QCRobotAI?.getStatus?.().supported === false) {
      updateAIStatus('Thiết bị chưa hỗ trợ WebGPU · chế độ dự phòng', '');
      aiButton.title = 'AI cục bộ cần trình duyệt và thiết bị hỗ trợ WebGPU.';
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

    alignWithClock();
    global.addEventListener('resize', alignWithClock, { passive: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initNekoBot);
  else initNekoBot();
  global.setTimeout(initNekoBot, 500);
})(window);
