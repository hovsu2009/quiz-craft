/* Quiz Craft – Module tìm kiếm trên mạng của Robot Neko-Orb */
(function (global) {
  'use strict';

  const WIKI_VI = ['https:/', 'vi.wikipedia' + '.org', 'w', 'api.php'].join('/');
  const WIKI_EN = ['https:/', 'en.wikipedia' + '.org', 'w', 'api.php'].join('/');
  const DDG_API = ['https:/', 'api.duckduckgo' + '.com', ''].join('/');
  let lastTopic = null;
  const searchFallback = () => ({
    title: 'Chưa tìm được nguồn phù hợp',
    text: 'Mình chưa lấy được nguồn đủ liên quan để trả lời chắc chắn câu này. Bạn thử thêm tên riêng, môn học hoặc vài từ khóa cụ thể hơn nhé. Mình không muốn đoán khi chưa có căn cứ.',
    url: '', related: [], source: '', isSearchFallback: true
  });

  async function fetchJson(url, timeoutMs = 8500) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const response = await fetch(url, controller ? { signal: controller.signal } : undefined);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function contextualizeQuery(raw) {
    const text = String(raw || '').trim();
    if (!lastTopic?.title) return text;
    if (/^(?:còn|vậy còn|thế còn|nó|điều đó|người đó|cái đó|như vậy)\b/i.test(text)
      || (text.length <= 70 && /^(?:tại sao|vì sao|giải thích|nghĩa là gì|cụ thể hơn)\b/i.test(text))) {
      return `${lastTopic.title} ${text}`;
    }
    return text;
  }

  async function queryWikiLang(apiBase, langHost, searchTerm, coreTopic, isFactQuestion, keywords) {
    const buildSearchUrl = term => `${apiBase}?action=query&list=search&srsearch=${encodeURIComponent(term)}&srlimit=8&utf8=1&format=json&origin=*`;
    let d1 = await fetchJson(buildSearchUrl(searchTerm));
    let hits = d1?.query?.search || [];
    if (!hits.length && coreTopic && coreTopic !== searchTerm) {
      d1 = await fetchJson(buildSearchUrl(coreTopic));
      hits = d1?.query?.search || [];
    }
    if (!hits.length) return null;
    const tokens = (keywords || []).filter(word => word.length >= 2);
    const rankedHits = hits.map((hit, index) => {
      const haystack = `${hit.title || ''} ${hit.snippet || ''}`.toLowerCase();
      const score = tokens.reduce((sum, word) => sum + (haystack.includes(word) ? 1 : 0), 0)
        + (String(hit.title || '').toLowerCase() === String(coreTopic || '').toLowerCase() ? 5 : 0)
        - index * 0.02;
      return { hit, score };
    }).sort((a, b) => b.score - a.score);
    const top = rankedHits[0]?.hit || hits[0];

    const eUrl = `${apiBase}?action=query&prop=extracts&explaintext=1&exchars=1600&pageids=${top.pageid}&format=json&origin=*`;
    const d2 = await fetchJson(eUrl);
    const fullText = (d2?.query?.pages?.[top.pageid]?.extract || '').replace(/==+[^=]+==+/g, ' ').trim();
    if (!fullText) return null;

    const sentences = fullText.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(s => s.length > 25);
    const rankedSentences = sentences.map((sentence, index) => {
      const low = sentence.toLowerCase();
      const score = (keywords || []).reduce((sum, word) => sum + (low.includes(word) ? 1 : 0), 0) - index * 0.035;
      return { sentence, score, index };
    }).sort((a, b) => b.score - a.score || a.index - b.index);
    const selected = (isFactQuestion && rankedSentences[0]?.score > 0)
      ? rankedSentences.slice(0, 4).sort((a, b) => a.index - b.index).map(item => item.sentence)
      : sentences.slice(0, 4);
    const bestText = selected.join(' ');
    const url = ['https:/', langHost, 'wiki', encodeURIComponent(top.title.replace(/ /g, '_'))].join('/');
    return { apiBase, pageid: top.pageid, title: top.title, text: bestText, url, related: hits.slice(1).map(h => h.title), source: langHost.startsWith('vi') ? 'Wikipedia VI' : 'Wikipedia EN' };
  }

  async function queryDuckDuckGo(searchTerm) {
    try {
      const url = `${DDG_API}?q=${encodeURIComponent(searchTerm)}&format=json&no_html=1&skip_disambig=1`;
      const data = await fetchJson(url, 7000);
      const related = (data?.RelatedTopics || []).flatMap(item => item.Topics || [item])
        .filter(item => item && item.Text && item.FirstURL)
        .slice(0, 4);
      const firstRelated = related[0];
      const text = String(data?.AbstractText || data?.Answer || firstRelated?.Text || '').trim();
      if (!text) return null;
      return {
        title: data.Heading || searchTerm,
        text: text.slice(0, 900),
        url: data.AbstractURL || firstRelated?.FirstURL || '',
        source: data.AbstractSource || 'DuckDuckGo',
        related: related.slice(1).map(item => item.Text.split(' - ')[0]).filter(Boolean)
      };
    } catch (_) { return null; }
  }

  const WITTY_RULES = [
    {
      test: /đặt\s*chân\s*lên\s*mặt\s*trời|lên\s*mặt\s*trời|sống\s*trên\s*mặt\s*trời/i,
      reply: 'Meow~ Bạn đùa Neko đấy à? 😼 Mặt Trời nóng tới ~5.500°C ở bề mặt, chưa lại gần đã bốc hơi rồi! Chỉ có **Neil Armstrong** đặt chân lên **Mặt Trăng** năm 1969 thôi nha! ☀️🚀'
    },
    {
      test: /ăn\s*cơm\s*chưa|ngủ\s*chưa|mệt\s*không|buồn\s*không/i,
      reply: 'Mình không ăn hay ngủ như con người, nhưng vẫn sẵn sàng hỗ trợ ông. Còn ông thì sao, hôm nay ổn chứ?'
    },
    {
      test: /(?:neko|bạn)\s+(?:dễ\s*thương|xinh|đáng\s*yêu)|dễ\s*thương\s*quá/i,
      reply: 'Cảm ơn ông nhé! Mình sẽ cố gắng hữu ích hơn nữa.'
    },
    {
      test: /số\s*lớn\s*nhất\s*(?:là\s*bao\s*nhiêu|là\s*số\s*mấy|là\s*gì)/i,
      reply: 'Không có số lớn nhất trong tập số tự nhiên hay số thực: với bất kỳ số nào n, ta luôn có n + 1 lớn hơn n. Ký hiệu +∞ biểu thị sự vô hạn, không phải một số thực cụ thể.'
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
        const d = await fetchJson(eUrl);
        const full = d?.query?.pages?.[lastTopic.pageid]?.extract?.trim() || '';
        const extra = full.slice(lastTopic.introLen || 0).replace(/^\s*==+[^=]+==+\s*/gm, '').trim();
        if (!extra) {
          return {
            title: lastTopic.title,
            text: 'Mình đã lấy hết phần nội dung phù hợp từ nguồn hiện tại. Ông có thể hỏi sâu hơn vào một ý cụ thể hoặc chọn một chủ đề liên quan nhé.',
            isEnd: true
          };
        }
        const chunk = extra.slice(0, 520);
        lastTopic.introLen = (lastTopic.introLen || 0) + chunk.length;
        return { title: `${lastTopic.title} (Chi tiết)`, text: chunk + (extra.length > 520 ? '...' : '') };
      } catch (_) { return null; }
    },
    async search(query) {
      const rawInput = String(query || '').replace(/[?!.]+$/g, '').trim();
      if (!rawInput) return null;
      const raw = contextualizeQuery(rawInput);
      if (/^(?:google|tìm kiếm(?:\s+trên)?\s+google|tra cứu(?:\s+trên)?\s+google|tìm kiếm trên mạng|tra cứu kiến thức|tìm kiếm kiến thức)$/i.test(raw)) {
        return { title: 'Tra cứu kiến thức', text: 'Bạn muốn tìm hiểu chủ đề nào? Cứ nhập câu hỏi hoặc khái niệm cụ thể, mình sẽ thử tra cứu và tóm tắt ngay trong khung chat.', related: [], source: '', isSearchPrompt: true };
      }
      const searchQuery = raw.replace(/^(?:tìm kiếm|tra cứu)(?:\s+(?:trên\s+)?(?:google|mạng|internet|kiến thức))?\s*/i, '').trim() || raw;

      const witty = checkWittyReply(raw);
      if (witty) {
        lastTopic = null;
        return { title: 'Neko-Orb bắt bài', text: witty, url: '', related: [], isWitty: true };
      }
      if (!navigator.onLine) return { error: 'Hiện không có kết nối Internet nên mình chưa tra cứu được kiến thức mới. Bạn vẫn có thể hỏi về Quiz Craft, tính toán và giải các phương trình cơ bản.' };

      const isFactQuestion = /^(?:ai|khi nào|năm nào|ở đâu|bao nhiêu|vì sao|tại sao|như thế nào|cách)\b/i.test(searchQuery) || /\b(?:là ai|đầu tiên|tạo ra|phát minh|sáng lập|được gọi là)\b/i.test(searchQuery);
      const coreTopic = searchQuery
        .replace(/^(?:bạn\s+có\s+biết|mày\s+có\s+biết|ông\s+có\s+biết|neko\s+có\s+biết|cho\s+mình\s+hỏi|cho\s+hỏi|hỏi|tìm|tra\s+cứu|giải\s+thích)\s+/i, '')
        .replace(/^ai\s+là\s+người\s+(?:đầu\s+tiên\s+)?(?:tạo\s+ra|sáng\s+tạo|phát\s+minh|viết\s+ra|làm\s+ra|đặt\s+chân\s+lên)?\s*/i, '')
        .replace(/^ai\s+(?:tạo\s+ra|phát\s+minh)\s+/i, '')
        .replace(/^(?:tại\s+sao|vì\s+sao|nguyên\s+nhân|lý\s+do|ở\s+đâu|khi\s+nào|năm\s+nào|bao\s+nhiêu|như\s+thế\s+nào|thế\s+nào)\s+/i, '')
        .replace(/^(?:về|chủ\s+đề)\s+/i, '')
        .replace(/\s+(?:là\s+gì|là\s+ai|nghĩa\s+là\s+gì|như\s+thế\s+nào|ở\s+đâu|khi\s+nào)$/i, '')
        .trim() || raw;

      try {
        const stopTokens = new Set(['ai', 'là', 'gì', 'người', 'của', 'và', 'ra', 'lên', 'cho', 'hỏi', 'nào', 'đâu', 'sao', 'thế', 'nào', 'vì', 'tại', 'khi', 'năm', 'bao', 'nhiêu', 'có', 'được', 'trong', 'về', 'những', 'các', 'một', 'cái', 'con']);
        const keywords = searchQuery.toLowerCase()
          .split(/[\s,?.!:"'()]+/)
          .filter(w => w.length >= 2 && !stopTokens.has(w));

        // Rút gọn câu hỏi thành cụm từ khóa cốt lõi (VD: "đặt chân đầu tiên mặt trăng") để Wikipedia bắt trúng bài viết
        const distilledQuery = keywords.join(' ') || coreTopic || searchQuery;

        const [viRes, ddgRes] = await Promise.allSettled([
          queryWikiLang(WIKI_VI, 'vi.wikipedia' + '.org', distilledQuery, coreTopic, isFactQuestion, keywords),
          queryDuckDuckGo(distilledQuery)
        ]);

        let primary = (viRes.status === 'fulfilled' && viRes.value)
          || (ddgRes.status === 'fulfilled' && ddgRes.value);

        // Thử tìm thêm theo 3 từ khóa quan trọng nhất nếu cụm dài chưa ra
        if (!primary && keywords.length > 3) {
          const shortKw = keywords.slice(-3).join(' ');
          primary = await queryWikiLang(WIKI_VI, 'vi.wikipedia' + '.org', shortKw, shortKw, isFactQuestion, keywords).catch(() => null);
        }

        // Lùi sang Wikipedia tiếng Anh nếu tiếng Việt chưa có
        if (!primary) {
          try { primary = await queryWikiLang(WIKI_EN, 'en.wikipedia' + '.org', distilledQuery, coreTopic, isFactQuestion, keywords); }
          catch (_) { primary = null; }
        }
        if (!primary) return searchFallback();

        // Kiểm tra độ liên quan linh hoạt giữa từ khóa câu hỏi và bài viết tìm được
        const titleLow = primary.title.toLowerCase();
        const bodyLow = primary.text.toLowerCase();
        const matchedCount = keywords.filter(t => titleLow.includes(t) || bodyLow.includes(t)).length;
        if (keywords.length >= 2 && matchedCount === 0) return searchFallback();

        // Chỉ tạo từ khóa gợi ý từ tiêu đề kết quả tìm kiếm; không đoán tên riêng
        // bằng chữ hoa trong đoạn văn vì dễ cắt nhầm từ tiếng Việt.
        const topicLinks = Array.from(new Set((primary.related || []).filter(Boolean))).slice(0, 5);

        lastTopic = primary.pageid ? { apiBase: primary.apiBase, pageid: primary.pageid, title: primary.title, introLen: primary.text.length, related: primary.related || [], topicLinks } : null;
        return { title: primary.title, text: primary.text, url: primary.url || '', source: primary.source || '', related: primary.related || [], topicLinks };
      } catch (_) { return searchFallback(); }
    }
  };
})(window);
