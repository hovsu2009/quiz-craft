/* Quiz Craft – Neko local conversation brain.
 * Rule-based context and account-local preferences; deliberately no LLM or paid API.
 */
(function (global) {
  'use strict';

  const state = {
    lastIntent: '',
    lastTopic: '',
    lastUserText: '',
    lastBotText: '',
    turnCount: 0,
    recentTurns: [],
    memory: null
  };

  const pick = items => items[Math.floor(Math.random() * items.length)];
  const clean = value => String(value ?? '').normalize('NFC').trim().replace(/\s+/g, ' ');
  const lower = value => clean(value).toLocaleLowerCase('vi-VN');
  const stripPunctuation = value => lower(value).replace(/^[\s,.;:!?…]+|[\s,.;:!?…🐱✨🗿]+$/gu, '').trim();
  const isCasual = value => /(?:\btui\b|\bmầy\b|\bmày\b|\btao\b|\bbro\b|\bê\b|🗿)/iu.test(String(value || ''));

  function normalizeForMatch(value) {
    return lower(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
      .replace(/[“”"'`]/g, '').replace(/[^\p{L}\p{N}\s+*/=.,%-]/gu, ' ').replace(/\s+/g, ' ').trim();
  }

  function pronouns(userText) {
    const allPrefs = (state.memory?.memories || []).map(m => String(m.text || '')).join(' ').toLocaleLowerCase('vi-VN');
    if (/xưng hô.*(?:tôi|bạn)|gọi tôi là bạn|trang trọng/i.test(allPrefs)) return { self: 'mình', user: 'bạn' };
    if (/xưng hô.*(?:tui|ông|mầy|mày)|nói chuyện.*thân mật/i.test(allPrefs) || isCasual(userText)) return { self: 'tui', user: 'ông' };
    return { self: 'mình', user: 'bạn' };
  }

  function rememberTurn(user, assistant, intent) {
    state.lastIntent = intent || state.lastIntent;
    if (user) state.lastUserText = clean(user).slice(0, 500);
    if (assistant) state.lastBotText = String(assistant).slice(0, 1600);
    if (user || assistant) {
      state.recentTurns.push({
        user: clean(user).slice(0, 300),
        assistant: String(assistant || '').slice(0, 800),
        intent: intent || state.lastIntent,
        at: Date.now()
      });
      state.recentTurns = state.recentTurns.slice(-10);
    }
  }

  function auditExam() {
    let bank = [];
    try { if (typeof questions !== 'undefined' && Array.isArray(questions)) bank = questions; } catch (_) {}
    if (!bank.length && Array.isArray(global.questions)) bank = global.questions;

    const flagged = [], missing = [], reasons = [];
    const checkSuspectFn = typeof global.isQuestionSuspect === 'function'
      ? global.isQuestionSuspect
      : (typeof isQuestionSuspect !== 'undefined' ? isQuestionSuspect : null);

    bank.forEach((q, index) => {
      if (!q || typeof q !== 'object') return;
      const num = index + 1;
      const isMiss = Boolean(
        q.missingAnswer ||
        (q.type === 'multiple' && (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= (q.options?.length || 0))) ||
        (q.type === 'truefalse' && (!Array.isArray(q.statements) || q.statements.length < 4)) ||
        (q.type === 'short' && !String(q.answer || '').trim())
      );
      const isSusp = Boolean(
        q.suspect || q.isSuspect || q.is_suspect ||
        (checkSuspectFn && checkSuspectFn(q))
      );

      if (isMiss) missing.push(num);
      if (isMiss || isSusp) {
        flagged.push(num);
        reasons.push(`Câu ${num}${isMiss ? ' (thiếu/lệch đáp án)' : ' (nghi lỗi nội dung)'}`);
      }
    });

    // Kiểm tra thêm thẻ cảnh báo trên giao diện DOM và nút lọc "⚠️ Nghi lỗi (X)"
    const uiCards = Array.from(document.querySelectorAll('#questionList .question-item')).filter((el) =>
      el.classList.contains('is-suspect') ||
      el.dataset.suspect === '1' ||
      /nghi lỗi|lỗi\?/i.test(el.textContent || '')
    );
    uiCards.forEach((el) => {
      const m = (el.querySelector('.question-number')?.textContent || '').match(/\d+/);
      const n = m ? Number(m[0]) : 0;
      if (n && !flagged.includes(n)) {
        flagged.push(n);
        reasons.push(`Câu ${n} (có cảnh báo trên thẻ)`);
      }
    });

    const filterBtnText = Array.from(document.querySelectorAll('button, .chip, .pill'))
      .map((b) => b.textContent || '')
      .find((t) => /nghi lỗi\s*\(\d+\)/i.test(t)) || '';
    const badgeNumMatch = filterBtnText.match(/nghi lỗi\s*\((\d+)\)/i);
    const badgeCount = badgeNumMatch ? Number(badgeNumMatch[1]) : 0;

    const total = Math.max(flagged.length, badgeCount);
    if (!bank.length && !total) return 'Tui chưa đọc được ngân hàng câu hỏi hiện tại. Ông mở trang soạn đề rồi thử lại nhé.';
    if (!total) return `Tui đã kiểm tra ${bank.length} câu và chưa thấy câu nào đang được gắn cờ lỗi. Ông vẫn nên rà soát lại nội dung và đáp án trước khi xuất đề nhé.`;

    const details = [];
    if (reasons.length) {
      details.push(`• Chi tiết: ${reasons.slice(0, 15).join(', ')}${reasons.length > 15 ? '…' : ''}.`);
    } else if (badgeCount > 0) {
      details.push(`• Bộ lọc giao diện đang báo có ${badgeCount} câu nghi lỗi (ông bấm nút "⚠️ Nghi lỗi (${badgeCount})" ở cột bên trái để lọc ra xem ngay).`);
    }
    return `Tui tìm thấy ${total} câu cần kiểm tra trong tổng số ${bank.length} câu:\n\n${details.join('\n')}\n\nÔng mở các câu đó để kiểm tra lại nội dung và đáp án nhé.`;
  }

  function getSavedPreferences() {
    return (state.memory?.memories || [])
      .filter(m => m && m.source === 'explicit' && m.text)
      .map(m => clean(m.text)).filter(Boolean).slice(-12);
  }

  function memoryReply() {
    const prefs = getSavedPreferences();
    if (!prefs.length) return 'Hiện tại tui chưa có sở thích giao tiếp nào được ông xác nhận lưu trên thiết bị này.';
    return `Những sở thích ông đã yêu cầu tui ghi nhớ:\n${prefs.map((p, i) => `${i + 1}. ${p}`).join('\n')}\n\nCác mục này chỉ nằm trong bộ nhớ cục bộ của hồ sơ hiện tại.`;
  }

  function followUpReply(text) {
    const q = normalizeForMatch(text);
    const last = clean(state.lastBotText);
    const exampleAsk = /^(vi du|cho vi du|vi du nua|minh hoa|lay vi du)( di| nhe| nha)?$/.test(q);
    const detailAsk = /^(noi ro hon|giai thich them|noi ky hon|chi tiet hon|tiep tuc|ke them|mo rong|noi ro|giai thich lai)( di| nhe| nha)?$/.test(q);
    const whyAsk = /^(tai sao|vi sao|sao lai the|sao lai vay|that a|that ha|the a|y la sao|sao co)( vay| nhi| the)?$/.test(q);
    const repeatAsk = /^(nhac lai|noi lai|nhac lai cau vua roi)( di| nhe| nha)?$/.test(q);
    if (!exampleAsk && !detailAsk && !whyAsk && !repeatAsk) return null;
    if (!last) return 'Ông đang muốn hỏi tiếp phần nào nhỉ? Gửi lại chủ đề hoặc câu trả lời trước đó để tui nối đúng mạch nhé.';
    const contextIsPrompt = ['help_request', 'study_support', 'coding_support', 'open_chat', 'share', 'bored', 'opinion_request', 'problem_report', 'greet', 'thanks', 'praise', 'search_error'].includes(state.lastIntent);
    if (contextIsPrompt) return 'Tui mới hỏi thêm thông tin để hiểu đúng vấn đề, nên chưa có nội dung cụ thể để giải thích tiếp. Ông gửi đề bài, chủ đề hoặc đoạn code nhé.';
    if (exampleAsk) {
      return `Ví dụ nhé: ${last.slice(0, 500)}${last.length > 500 ? '…' : ''}\n\nNếu ông muốn, hãy gửi một trường hợp cụ thể để tui minh họa sát hơn.`;
    }
    if (detailAsk) {
      return `Tui nói rõ hơn từ ý vừa rồi: ${last.slice(0, 750)}${last.length > 750 ? '…' : ''}\n\nÔng muốn đào sâu phần khái niệm, nguyên nhân hay cách thực hiện?`;
    }
    if (whyAsk && state.lastIntent === 'web_answer') return null;
    if (whyAsk) {
      return `Lý do nằm ở ý chính trong câu trước: ${last.slice(0, 650)}${last.length > 650 ? '…' : ''}\n\nTui chưa có đủ ngữ cảnh để suy ra một nguyên nhân khác ngoài phần đó. Ông chỉ rõ chi tiết đang thắc mắc, tui sẽ phân tích riêng.`;
    }
    if (repeatAsk) return `Tui nhắc lại ý vừa rồi nhé: ${last.slice(0, 650)}${last.length > 650 ? '…' : ''}`;
    return null;
  }

  const INTENTS = [
    {
      id: 'greet',
      test: /^(?:(?:hi+|hello+|hey+|h[eé]l[oô]+|alo+(?:\s+alo+)?|ch[aà]o|xin ch[aà]o)(?:\s+(?:bạn|bro|neko|m[eè]o))?(?:\s+(?:buổi\s+)?(?:s[aá]ng|trưa|chiều|tối))?|(?:[eê]\s*)?(?:neko|m[eè]o)\s*[ơơ]i|[eê](?:\s+(?:bro|mầy|mày|neko))?|c[oó]\s+ai\s+kh[oô]ng|test ne[kc]o)[\s!,.?…🐱✨🗿]*$/iu,
      reply: q => {
        const p = pronouns(q);
        return pick([
          `${p.self === 'tui' ? 'Tui' : 'Mình'} đây! 🐱 ${p.user} cần giải bài, tra cứu kiến thức, làm gì trong Quiz Craft hay chỉ muốn trò chuyện?`,
          `Có mặt! ${p.user} đang cần gì nào?`,
          'Neko nghe đây. Cứ hỏi tự nhiên, tui sẽ xử lý từng phần và nói rõ nếu có chỗ chưa chắc.'
        ]);
      }
    },
    {
      id: 'identity',
      test: /(?:bạn|mày|cậu|em|neko|tui)\s*(?:là ai|tên gì|từ đâu|làm gì|do ai tạo|ai tạo ra|ai làm ra|của ai)|(?:ai\s*(?:tạo ra|làm ra|viết ra|phát triển)\s*(?:bạn|mày|neko|quiz craft))|giới thiệu bản thân|bạn có phải (?:là )?(?:ai|trí tuệ nhân tạo)/iu,
      reply: () => 'Tui là **Neko-Orb**, trợ lý cá nhân được tích hợp trong nền tảng **Quiz Craft** do **Hồ Viết Sử (hovsu2009)** phát triển! Tui có thể hỗ trợ soạn đề, soi lỗi câu hỏi, giải toán và chạy mô hình AI cục bộ trực tiếp trên thiết bị của bạn. 🐱✨'
    },
    {
      id: 'capabilities',
      test: /(?:bạn|mày|cậu|neko|tui)\s*(?:có thể|làm được|biết)\s*(?:những gì|gì|được gì)|(?:làm được gì|giúp được gì|hỗ trợ được gì|có chức năng gì|biết làm gì)/iu,
      reply: () => 'Tui hỗ trợ Quiz Craft, soi các cờ cảnh báo câu hỏi, tính toán, giải một số phương trình và bài toán phổ biến, tra cứu kiến thức từ nguồn công khai và trò chuyện thông thường. Với câu hỏi cần dữ liệu mới, tui sẽ thử tra cứu; nếu kết quả không đủ đáng tin, tui sẽ nói rõ.'
    },
    {
      id: 'memory',
      test: /(?:bạn|mày|neko|tui)\s*(?:còn\s*)?(?:nhớ gì|nhớ những gì|đã nhớ gì|biết gì về tôi|biết gì về tui)|(?:sở thích|ghi nhớ)\s+của\s+(?:tôi|tui|mình)/iu,
      reply: memoryReply
    },
    {
      id: 'date_time',
      test: /(?:hôm nay|bây giờ|hiện tại)\s+(?:là\s+)?(?:ngày|thứ|mấy giờ|bao nhiêu giờ)|(?:mấy giờ rồi|hôm nay thứ mấy|hôm nay ngày mấy)/iu,
      reply: () => {
        const now = new Date();
        return `Theo đồng hồ của thiết bị, hiện là ${new Intl.DateTimeFormat('vi-VN', { dateStyle: 'full', timeStyle: 'short' }).format(now)}. Nếu giờ trên máy chưa chính xác thì kết quả cũng có thể lệch nhé.`;
      }
    },
    {
      id: 'open_chat',
      test: /^(?:n[oó]i\s*chuy[eệ]n(?:\s+(?:đi|với\s+(?:tôi|mình|tui)))?|k[eể]\s*g[iì]\s*nghe\s*đi|t[aá]m\s*chuy[eệ]n|n[oó]i\s*g[iì]\s*đi)(?:\s+(?:nha|nh[eé]))?[!. ]*$/iu,
      reply: q => `Được chứ. Dạo này ${pronouns(q).user} đang quan tâm chuyện gì nhất — học tập, công nghệ, game hay một chuyện linh tinh nào đó? Tui bắt chuyện theo chủ đề ông thích.`
    },
    {
      id: 'wellbeing',
      test: /^(?:(?:bạn|mày|neko)\s*)?(?:khỏe không|ổn không|thế nào rồi|đang làm gì|ăn cơm chưa|ngủ chưa)\??$/iu,
      reply: q => { const p = pronouns(q); return `${p.self === 'tui' ? 'Tui' : 'Mình'} không ăn hay ngủ như con người, nhưng vẫn sẵn sàng hỗ trợ đây. Còn ${p.user} hôm nay thế nào?`; }
    },
    {
      id: 'thanks',
      test: /^(?:cảm\s*ơn(?:\s+(?:nha|nhé|nhiều|bạn|bro|mầy))?|thanks|thank\s*you|tks|ty)(?:\s*[!.❤💖🐱]*)?$/iu,
      reply: () => pick(['Không có gì đâu, giúp được là tốt rồi!', 'Ừa, có gì cứ hỏi tiếp nha.', 'Rất vui vì giúp được ông.'])
    },
    {
      id: 'praise',
      test: /^(?:(?:neko|bạn|mày|tui)\s+)?(?:giỏi|thông minh|xịn|đỉnh|ngầu|tuyệt|hay quá|được đó)(?:\s+(?:đấy|đó|nha|á))?[!. ]*$/iu,
      reply: () => pick(['Hehe, cảm ơn nha! Tui vẫn còn phải cải thiện nhiều.', 'Cảm ơn ông. Có việc gì tiếp theo cứ giao tui.', 'Được khen rồi, tiếp tục nhiệm vụ thôi!'])
    },
    {
      id: 'criticism',
      test: /(?:ng[aá]o|ngu|sai bét|trả lời sai|chả hiểu gì|không hiểu ý|vô dụng|tệ quá)/iu,
      reply: () => 'Ừ, có vẻ câu trước tui xử lý chưa đúng ý ông. Xin lỗi nha. Ông chỉ giúp tui phần sai hoặc gửi lại yêu cầu rõ hơn một chút; tui sẽ sửa đúng trọng tâm, không cãi cố.'
    },
    {
      id: 'sorry',
      test: /^(?:xin lỗi|sorry|mình xin lỗi|tui xin lỗi)(?:\s+neko)?[!. ]*$/iu,
      reply: () => 'Không sao đâu, mình tiếp tục nhé.'
    },
    {
      id: 'agreement',
      test: /^(?:ok|oke|okay|ừ|ừa|được rồi|rồi|hiểu rồi|chuẩn|đúng rồi|tốt rồi|hợp lý|chính xác)(?:\s+(?:nha|nhé|đó|á))?[!. ]*$/iu,
      reply: () => 'Ừ, vậy mình tiếp tục nhé. Ông cứ nói phần tiếp theo cần làm.'
    },
    {
      id: 'disagreement',
      test: /^(?:không phải|sai rồi|không đúng|ý tôi là|ý tui là|ý mình là|không,? ý là)(?:\s+.*)?$/iu,
      reply: () => 'À, tui hiểu lệch ý ông rồi. Ông nói lại phần muốn nhấn mạnh hoặc cho một ví dụ ngắn nhé; tui sẽ theo đúng ý đó.'
    },
    {
      id: 'goodbye',
      test: /^(?:tạm biệt|bye|goodbye|ngủ ngon|hẹn gặp lại)(?:\s+neko)?[!. ]*$/iu,
      reply: () => pick(['Tạm biệt nha. Chúc ông một ngày tốt lành!', 'Hẹn gặp lại! Khi cần thì mở Neko lên nhé.', 'Ngủ ngon nha, hẹn gặp lại.'])
    },
    {
      id: 'joke',
      test: /(?:kể\s*(?:một\s*)?chuyện\s*cười|chọc\s*cười|nói\s*gì\s*vui|kể\s*truyện\s*vui|có\s*gì\s*hài)/iu,
      reply: () => pick([
        'Vì sao lập trình viên hay nhầm Halloween với Giáng sinh? Vì OCT 31 = DEC 25. 😄',
        'Một con bug bước vào quán cà phê. Chủ quán hỏi: “Bạn dùng gì?” Nó đáp: “Cho tôi một cốc Java, ít lỗi thôi!”',
        'Máy tính bảo với lập trình viên: “Tôi cần nghỉ ngơi”. Lập trình viên đáp: “Được, để tôi cho bạn sleep(1000)”.'
      ])
    },
    {
      id: 'story',
      test: /^(?:kể\s*(?:tui|tôi|mình)?\s*(?:một\s*)?(?:câu\s*)?chuyện|kể chuyện đi|kể gì nghe đi)$/iu,
      reply: () => 'Có một bạn học sinh cứ sợ làm sai nên mãi không dám bắt đầu. Một hôm, bạn ấy viết thử dòng đầu tiên, rồi sửa, rồi viết tiếp. Cuối cùng bài làm hoàn thành. Bạn ấy nhận ra: đôi khi bước tiến lớn nhất chỉ là chịu bắt đầu từ một bước nhỏ. ✨'
    },
    {
      id: 'bored',
      test: /(?:chán quá|buồn chán|buồn quá|không biết làm gì|rảnh quá|hơi nản|khó quá|mệt quá)/iu,
      reply: q => { const p = pronouns(q); return `Nghe có vẻ hôm nay ${p.user} hơi bí ý tưởng hoặc đuối sức rồi. ${p.self === 'tui' ? 'Tui' : 'Mình'} có thể đổi không khí một chút, làm một câu đố vui, hoặc chia việc đang khó thành vài bước nhỏ. ${p.user === 'ông' ? 'Ông' : 'Bạn'} muốn bắt đầu từ chuyện nào?`; }
    },
    {
      id: 'help_request',
      test: /^(?:giúp (?:tui|tôi|mình)(?: với)?|cứu (?:tui|tôi|mình)|help(?: me)?|neko giúp (?:tui|tôi|mình))(?: nha| với| đi)?[!. ]*$/iu,
      reply: q => `Có tui đây. ${pronouns(q).user} đang cần giúp chuyện gì? Gửi đề bài, đoạn code, ảnh hoặc mô tả lỗi; tui sẽ xem từng phần.`
    },
    {
      id: 'study_support',
      test: /(?:không hiểu bài|chưa hiểu bài|khó hiểu quá|mất gốc|ôn thi|học bài|học không vào|không biết học từ đâu)/iu,
      reply: q => { const p = pronouns(q); return `${p.self === 'tui' ? 'Tui' : 'Mình'} chia nhỏ ra xử lý nhé. ${p.user} đang học môn hoặc chủ đề nào? Gửi một câu cụ thể trước, tui sẽ giải thích từ ý cơ bản rồi làm ví dụ.`; }
    },
    {
      id: 'coding_support',
      test: /(?:code bị lỗi|lỗi code|javascript bị lỗi|html bị lỗi|css bị lỗi|trang web bị lỗi|không chạy được|console báo lỗi)/iu,
      reply: q => `Để tui kiểm tra đúng lỗi, ${pronouns(q).user} gửi đoạn code liên quan cùng thông báo trong Console nhé. Tui sẽ tìm nguyên nhân trước rồi mới đề xuất sửa, tránh thay đổi lan man.`
    },
    {
      id: 'opinion_request',
      test: /^(?:theo (?:bạn|mày|ông|tui)|bạn nghĩ sao|mày nghĩ sao|ông nghĩ sao|ý kiến của bạn)(?: về .+)?[?!. ]*$/iu,
      reply: q => state.lastTopic
        ? `Về ${state.lastTopic}, tui có thể phân tích ưu/nhược điểm dựa trên thông tin vừa tìm được. ${pronouns(q).user} muốn nghe góc độ thực tế, kỹ thuật hay học tập?`
        : 'Tui sẵn sàng nêu nhận xét, nhưng ông cho tui biết đang hỏi về vấn đề nào nhé. Tui sẽ phân biệt rõ dữ kiện với ý kiến.'
    },
    {
      id: 'celebrate',
      test: /(?:được điểm cao|đạt điểm tốt|đỗ rồi|thi tốt|hoàn thành rồi|làm xong rồi|được khen)/iu,
      reply: () => 'Ê, vậy là có tin vui rồi đó! 🎉 Chúc mừng nha. Phần nào khiến ông vui nhất — kết quả hay cảm giác hoàn thành được việc?'
    },
    {
      id: 'problem_report',
      test: /^(?:nó|cái đó|vẫn|vẫn bị|vẫn lỗi|không hoạt động|không được|chưa được)(?: .+)?$/iu,
      reply: q => `Tui chưa biết chính xác phần nào đang bị. ${pronouns(q).user} nói giúp tên nút/chức năng, thao tác vừa làm và kết quả nhận được nhé. Nếu là lỗi code thì gửi luôn Console để tui khoanh vùng.`
    },
    {
      id: 'share',
      test: /^(?:(?:tui|tôi|mình|hôm nay tôi|hôm nay tui|hôm nay mình)\s+)(?:đang|vừa|mới|thấy|cảm thấy|nghĩ|làm|học|chơi|ngồi|ở nhà|đi học|đi làm)\b(?!.*(?:muốn biết|hỏi|tìm hiểu|giải thích|tính|giải bài)).{0,220}$/iu,
      reply: q => {
        const p = pronouns(q);
        return pick([
          `Ừ, tui nghe đây. ${p.user} kể thêm một chút đi — chuyện đó diễn ra thế nào?`,
          `Ra vậy. ${p.user} muốn kể tiếp hay muốn tui góp ý một chút?`,
          `Tui hiểu sơ sơ rồi. Phần nào đang khiến ${p.user} chú ý nhất?`
        ]);
      }
    }
  ];

  // Trả lời trực tiếp từ đề đang mở: số câu, câu thiếu đáp án, nội dung và đáp án từng câu
  function examReply(raw) {
    let bank = [];
    try { if (typeof questions !== 'undefined' && Array.isArray(questions)) bank = questions; } catch (_) {}
    const q = normalizeForMatch(raw);
    const one = q.match(/^(?:(?:cho (?:tui|toi|minh) )?(?:xem |doc )?(?:dap an |noi dung )?)cau (?:so )?(\d{1,4})(?: (?:dap an (?:la )?(?:gi|nao)|la gi|chon gi|noi gi|dap an))?(?: vay| the| nhi)?\s*$/);
    const asksMissing = /(cau nao|nhung cau nao|con cau nao|bao nhieu cau).*(chua|thieu|khong) (co )?dap an|^(cau )?(chua|thieu) dap an/.test(q);
    const asksCount = /^(de|bai|du an)( nay| do)? (co )?(bao nhieu|may) cau|^co bao nhieu cau/.test(q);
    if (!one && !asksMissing && !asksCount) return null;
    if (!bank.length) return 'Đề đang mở chưa có câu hỏi nào.';
    if (asksMissing) {
      const nums = bank.map((item, i) => (item.missingAnswer ? i + 1 : 0)).filter(Boolean);
      return nums.length ? `Còn ${nums.length} câu chưa có đáp án: ${nums.join(', ')}.` : 'Câu nào cũng đã có đáp án rồi.';
    }
    if (asksCount) {
      const names = { multiple: 'trắc nghiệm', truefalse: 'đúng/sai', short: 'trả lời ngắn', essay: 'tự luận' };
      const parts = Object.keys(names).map(t => [bank.filter(i => i.type === t).length, names[t]]).filter(x => x[0]).map(x => x.join(' '));
      return `Đề có ${bank.length} câu: ${parts.join(', ')}.`;
    }
    const n = Number(one[1]), item = bank[n - 1];
    if (!item) return `Đề chỉ có ${bank.length} câu, không có câu ${n}.`;
    let answer;
    if (item.missingAnswer) answer = 'chưa có đáp án';
    else if (item.type === 'multiple') answer = `${'ABCD'[item.answer]}. ${item.options?.[item.answer] || ''}`;
    else if (item.type === 'truefalse') answer = (item.statements || []).filter(s => s.text).map((s, i) => `${'abcd'[i]}) ${s.correct ? 'Đúng' : 'Sai'}`).join(', ');
    else answer = item.answer || 'tự chấm';
    return `Câu ${n}: ${item.prompt}\nĐáp án: ${answer}`;
  }

  function talk(rawText) {
    const text = clean(rawText);
    if (!text) return null;
    state.turnCount++;
    state.lastUserText = text;
    const normalized = stripPunctuation(text);
    const fromExam = examReply(text);
    if (fromExam) {
      rememberTurn(text, fromExam, 'exam');
      return fromExam;
    }

    // Short follow-ups refer to the previous answer instead of becoming unrelated searches.
    const followUp = followUpReply(normalized);
    if (followUp) {
      rememberTurn(text, followUp, 'followup');
      return followUp;
    }

    for (const item of INTENTS) {
      if (item.test.test(normalized)) {
        const reply = item.reply(text);
        rememberTurn(text, reply, item.id);
        return reply;
      }
    }
    return null;
  }

  global.QCRobotBrain = {
    auditExam,
    talk,
    setMemory(data) { state.memory = data && typeof data === 'object' ? data : null; },
    setLastTopic(topic) { state.lastTopic = clean(topic).slice(0, 160); },
    setLastReply(text, intent = 'external_answer') { state.lastBotText = String(text || '').slice(0, 1600); state.lastIntent = intent || 'external_answer'; },
    getConversationState() { return { ...state, recentTurns: state.recentTurns.slice() }; },
    wrapWebAnswer(title, text) { return { opener: `Tui tìm được thông tin về **${title}**:`, text }; }
  };
})(window);
