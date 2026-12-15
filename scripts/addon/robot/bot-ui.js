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
      '  <div class="qc-neko-head"><span>🐱 Neko-Orb AI</span><button type="button" id="qcNekoClose" style="background:none;border:0;color:#94a3b8;font-weight:900;cursor:pointer">✕</button></div>',
      '  <div class="qc-neko-msgs" id="qcNekoMsgs"><div class="qc-neko-msg bot">Meow! Hỏi mình về <b>Quiz Craft</b> hoặc tra cứu kiến thức trên mạng nhé! ✨</div></div>',
      '  <div class="qc-neko-chips">',
      '    <button type="button" class="qc-neko-chip" data-q="Mở xuất bài tập">📤 Xuất bài tập</button>',
      '    <button type="button" class="qc-neko-chip" data-q="Tìm câu hỏi lỗi">⚠️ Câu hỏi lỗi</button>',
      '    <button type="button" class="qc-neko-chip" data-q="Định luật Ôm là gì?">🌐 Tra cứu mạng</button>',
      '  </div>',
      '  <form class="qc-neko-form" id="qcNekoForm"><input type="text" id="qcNekoInput" placeholder="Nhập câu hỏi..." autocomplete="off"/><button type="submit">Gửi</button></form>',
      '</div>',
      `<button type="button" id="qcNekoBotBtn" title="Trợ lý Neko-Orb">${getNekoOrbSvg()}</button>`
    ].join('');
    const box = host.querySelector('#qcNekoChatBox');
    document.body.appendChild(box);
    document.body.appendChild(host);

    const btn = host.querySelector('#qcNekoBotBtn');
    const msgs = box.querySelector('#qcNekoMsgs');
    const inp = box.querySelector('#qcNekoInput');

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

    const askBot = async (text) => {
      const rawQ = String(text || '').trim();
      if (!rawQ) return;
      appendMsg(rawQ.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c])), 'usr');
      const q = normalizeUserQuery(rawQ);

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
    let dragX = 0, dragY = 0;
    if (headEl) {
      headEl.onpointerdown = (ev) => {
        if (ev.target.closest('button')) return;
        ev.preventDefault();
        headEl.setPointerCapture(ev.pointerId);
        const startX = ev.clientX - dragX, startY = ev.clientY - dragY;
        const rect = box.getBoundingClientRect();
        const minDx = 8 - (rect.left - dragX);
        const maxDx = window.innerWidth - rect.width - 8 - (rect.left - dragX);
        const minDy = 8 - (rect.top - dragY);
        const maxDy = window.innerHeight - rect.height - 8 - (rect.top - dragY);
        const onDrag = (e) => {
          dragX = Math.max(minDx, Math.min(maxDx, e.clientX - startX));
          dragY = Math.max(minDy, Math.min(maxDy, e.clientY - startY));
          box.style.transform = `translate3d(${dragX}px, ${dragY}px, 0)`;
        };
        const stopDrag = () => {
          headEl.onpointermove = null;
          headEl.onpointerup = null;
          headEl.onpointercancel = null;
        };
        headEl.onpointermove = onDrag;
        headEl.onpointerup = stopDrag;
        headEl.onpointercancel = stopDrag;
      };
    }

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
    btn.onclick = () => {
      if (box.hidden) {
        box.classList.remove('is-closing');
        box.hidden = false;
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
