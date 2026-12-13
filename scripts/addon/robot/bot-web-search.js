/* Quiz Craft – Module tìm kiếm trên mạng của Robot Neko-Orb */
(function (global) {
  'use strict';

  const WIKI_VI = ['https:/', 'vi.wikipedia' + '.org', 'w', 'api.php'].join('/');
  const WIKI_EN = ['https:/', 'en.wikipedia' + '.org', 'w', 'api.php'].join('/');
  const DDG_API = ['https:/', 'api.duckduckgo' + '.com', ''].join('/');
  let lastTopic = null;

  async function queryWikiLang(apiBase, langHost, searchTerm, coreTopic, isFactQuestion, keywords) {
    const sUrl = `${apiBase}?action=query&list=search&srsearch=${encodeURIComponent(searchTerm)}&srlimit=4&utf8=1&format=json&origin=*`;
    const d1 = await (await fetch(sUrl)).json();
    const hits = d1?.query?.search || [];
    const top = (!isFactQuestion && hits.find(h => h.title.toLowerCase() === coreTopic.toLowerCase())) || hits[0];
    if (!top) return null;

    const eUrl = `${apiBase}?action=query&prop=extracts&explaintext=1&exchars=1600&pageids=${top.pageid}&format=json&origin=*`;
    const d2 = await (await fetch(eUrl)).json();
    const fullText = (d2?.query?.pages?.[top.pageid]?.extract || '').replace(/==+[^=]+==+/g, ' ').trim();
    if (!fullText) return null;

    const sentences = fullText.split(/(?<=[.!?])\s+/).filter(s => s.length > 20);
    let bestText = sentences.slice(0, 3).join(' ');
    if (isFactQuestion && sentences.length > 1) {
      const ranked = sentences.map((s, idx) => {
        const low = s.toLowerCase();
        const score = keywords.reduce((acc, kw) => acc + (low.includes(kw) ? 1 : 0), 0) - idx * 0.05;
        return { s, score };
      }).sort((a, b) => b.score - a.score);
      if (ranked[0] && ranked[0].score > 0) bestText = ranked.slice(0, 2).map(x => x.s).join(' ');
    }
    const url = ['https:/', langHost, 'wiki', encodeURIComponent(top.title.replace(/ /g, '_'))].join('/');
    return { apiBase, pageid: top.pageid, title: top.title, text: bestText, url, related: hits.slice(1).map(h => h.title), source: langHost.startsWith('vi') ? 'Wikipedia VI' : 'Wikipedia EN' };
  }

  async function queryDuckDuckGo(searchTerm) {
    try {
      const url = `${DDG_API}?q=${encodeURIComponent(searchTerm)}&format=json&no_html=1&skip_disambig=1`;
      const data = await (await fetch(url)).json();
      const text = (data?.AbstractText || data?.Answer || '').trim();
      if (!text) return null;
      return { title: data.Heading || searchTerm, text: text.slice(0, 480), url: data.AbstractURL || '', source: data.AbstractSource || 'DuckDuckGo' };
    } catch (_) { return null; }
  }

  const WITTY_RULES = [
    {
      test: /đặt\s*chân\s*lên\s*mặt\s*trời|lên\s*mặt\s*trời|sống\s*trên\s*mặt\s*trời/i,
      reply: 'Meow~ Bạn đùa Neko đấy à? 😼 Mặt Trời nóng tới ~5.500°C ở bề mặt, chưa lại gần đã bốc hơi rồi! Chỉ có **Neil Armstrong** đặt chân lên **Mặt Trăng** năm 1969 thôi nha! ☀️🚀'
    },
    {
      test: /ăn\s*cơm\s*chưa|ngủ\s*chưa|mệt\s*không|buồn\s*không/i,
      reply: 'Meow! Neko chạy bằng điện và code của bạn nên lúc nào cũng tràn đầy năng lượng, chỉ cần bạn đừng bắt Neko tìm người lên Mặt Trời là được! ⚡🐱'
    },
    {
      test: /yêu\s*em|thích\s*mình|cưới\s*nhau|dễ\s*thương|xinh\s*quá/i,
      reply: 'Meowww~ Nghe khen mà tai Neko đỏ hết cả đèn LED rồi nè! (⁄ ⁄>⁄ ▽ ⁄<⁄ ⁄) 💖'
    },
    {
      test: /^(?:viết|làm|sáng\s*tác|kể)\s+(?:cho\s+(?:tôi|mình|em)\s+)?(?:1|một)?\s*(?:bài\s*văn|văn\s*mẫu|bài\s*thơ|truyện|đoạn\s*văn)/i,
      reply: 'Meow~ Neko là mèo máy tra cứu kiến thức và trợ lý Quiz Craft chứ chưa biết làm nhà văn viết bài mẫu đâu nè! 😿 Bạn thử hỏi Neko về tác giả, tác phẩm hoặc tra cứu kiến thức nhé! 📚'
    },
    {
      test: /số\s*lớn\s*nhất\s*(?:là\s*bao\s*nhiêu|là\s*số\s*mấy|là\s*gì)/i,
      reply: 'Meow~ Trong toán học làm gì có số lớn nhất đâu nè, vì số nào cộng thêm 1 cũng to hơn nữa mà — người ta gọi là **dương vô cực (+∞)** đó! 😼∞'
    }
  ];

  function checkWittyReply(raw) {
    for (const r of WITTY_RULES) {
      if (r.test.test(raw)) return r.reply;
    }
    return null;
  }

  global.QCRobotSearch = {
    getLastTopic() { return lastTopic; },
    clearTopic() { lastTopic = null; },
    async getMoreDetail() {
      if (!lastTopic || !lastTopic.apiBase) return null;
      try {
        const eUrl = `${lastTopic.apiBase}?action=query&prop=extracts&explaintext=1&exchars=3200&pageids=${lastTopic.pageid}&format=json&origin=*`;
        const d = await (await fetch(eUrl)).json();
        const full = d?.query?.pages?.[lastTopic.pageid]?.extract?.trim() || '';
        const extra = full.slice(lastTopic.introLen || 0).replace(/^\s*==+[^=]+==+\s*/gm, '').trim();
        if (!extra) {
          return {
            title: lastTopic.title,
            text: 'Meow~ Neko chưa biết nhiều thông tin sâu hơn về mục này đâu, bạn thử hỏi Neko sang chủ đề khác hoặc bấm vào từ khóa màu xanh nhé! 🐱✨',
            isEnd: true
          };
        }
        const chunk = extra.slice(0, 520);
        lastTopic.introLen = (lastTopic.introLen || 0) + chunk.length;
        return { title: `${lastTopic.title} (Chi tiết)`, text: chunk + (extra.length > 520 ? '...' : '') };
      } catch (_) { return null; }
    },
    async search(query) {
      const raw = String(query || '').replace(/[?!.]+$/g, '').trim();
      if (!raw) return null;

      const witty = checkWittyReply(raw);
      if (witty) {
        lastTopic = null;
        return { title: 'Neko-Orb bắt bài', text: witty, url: '', related: [], isWitty: true };
      }
      if (!navigator.onLine) return { error: 'Meow~ Mất mạng mất rồi, hiện Neko chỉ trả lời được câu hỏi về Quiz Craft thôi nha! 📡' };

      const isFactQuestion = /^(?:ai|khi nào|năm nào|ở đâu|bao nhiêu|vì sao|tại sao)\b/i.test(raw) || /\b(?:là ai|đầu tiên|tạo ra|phát minh|sáng lập)\b/i.test(raw);
      const coreTopic = raw
        .replace(/^(?:cho\s+hỏi|hỏi|tìm|tra\s+cứu|giải\s+thích)\s+/i, '')
        .replace(/^(?:ai\s+là\s+người\s+(?:đầu\s+tiên\s+)?(?:tạo\s+ra|sáng\s+tạo|phát\s+minh|viết\s+ra|làm\s+ra|đặt\s+chân\s+lên)?|ai\s+(?:tạo\s+ra|phát\s+minh))\s+/i, '')
        .replace(/\s+(?:là\s+gì|là\s+ai|nghĩa\s+là\s+gì|như\s+thế\s+nào|ở\s+đâu|khi\s+nào)$/i, '')
        .trim() || raw;

      try {
        const hasViAccent = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(raw);
        const searchTerm = isFactQuestion ? raw : coreTopic;
        const keywords = raw.toLowerCase().split(/[\s,?.!]+/).filter(w => w.length >= 2 && !['ai', 'là', 'gì', 'người', 'của', 'và', 'ra', 'lên', 'cho', 'hỏi'].includes(w));
        const [viRes, ddgRes, enRes] = await Promise.allSettled([
          queryWikiLang(WIKI_VI, 'vi.wikipedia' + '.org', searchTerm, coreTopic, isFactQuestion, keywords),
          queryDuckDuckGo(coreTopic),
          hasViAccent ? Promise.resolve(null) : queryWikiLang(WIKI_EN, 'en.wikipedia' + '.org', coreTopic, coreTopic, isFactQuestion, keywords)
        ]);

        const primary = (viRes.status === 'fulfilled' && viRes.value)
          || (ddgRes.status === 'fulfilled' && ddgRes.value)
          || (enRes.status === 'fulfilled' && enRes.value);
        if (!primary) return null;

        // Kiểm tra xem tiêu đề hoặc nội dung có thực sự khớp từ khóa lõi của người hỏi không
        const coreTokens = coreTopic.toLowerCase().split(/[\s,?.!]+/).filter(w => w.length >= 2 && !['số', 'cái', 'con', 'người', 'là', 'bao', 'nhiêu', 'nhất', 'những', 'các', 'một'].includes(w));
        const titleLow = primary.title.toLowerCase();
        const bodyLow = primary.text.toLowerCase();
        const matchedCount = coreTokens.filter(t => titleLow.includes(t) || bodyLow.includes(t)).length;
        if (coreTokens.length > 0 && matchedCount === 0) return null;
        if (isFactQuestion && coreTokens.length > 0 && !coreTokens.some(t => titleLow.includes(t)) && matchedCount < Math.ceil(coreTokens.length * 0.6)) return null;

        const stopStarts = /^(?:Trong|Ban|Theo|Khi|Nếu|Tuy|Ngoài|Sau|Trước|Hiện|Với|Đây|Đó|Các|Những|Một|Hai|Người|Tác)\b/;
        const properNouns = Array.from(new Set(
          (primary.text.match(/(?<![.!?]\s)\b[A-ZÀ-Ỹ][a-zà-ỹ0-9-]+(?:\s+[A-ZÀ-Ỹ][a-zà-ỹ0-9-]+){1,3}\b/g) || [])
            .filter(w => w.length >= 4 && !stopStarts.test(w) && w.toLowerCase() !== primary.title.toLowerCase())
        )).slice(0, 5);
        const topicLinks = Array.from(new Set([...(primary.related || []), ...properNouns]));

        lastTopic = primary.pageid ? { apiBase: primary.apiBase, pageid: primary.pageid, title: primary.title, introLen: primary.text.length, related: primary.related || [], topicLinks } : null;
        return { title: primary.title, text: primary.text, related: primary.related || [], topicLinks };
      } catch (_) { return null; }
    }
  };
})(window);
