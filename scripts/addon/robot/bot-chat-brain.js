/* Quiz Craft – Bộ não trò chuyện cảm xúc & ngữ cảnh thuần JS (0 API, 0 Server) */
(function (global) {
  'use strict';

  const memory = { lastIntent: '', turnCount: 0, userMood: 'normal' };

  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function getTimeGreeting() {
    const h = new Date().getHours();
    if (h >= 5 && h < 11) return 'Chào buổi sáng tràn đầy năng lượng nha! ☀️';
    if (h >= 11 && h < 14) return 'Trưa rồi đó, soạn đề xong nhớ nghỉ ngơi ăn trưa nha! 🍱';
    if (h >= 14 && h < 18) return 'Chào buổi chiều! Cần Neko phụ một tay soạn đề không nè? 🌤️';
    if (h >= 18 && h < 23) return 'Buổi tối vui vẻ nha! Neko vẫn đang thức canh đồng hồ cùng bạn nè! 🌙';
    return 'Khuya lắm rồi đó! Cú đêm soạn đề nhớ giữ sức khỏe nha, Neko thức cùng bạn! 🦉✨';
  }

  function tryMathChat(raw) {
    const low = String(raw || '').toLowerCase();

    // 1. Toán đố chia hết của tích N số tự nhiên/nguyên liên tiếp
    const mDiv = low.match(/tích\s*(?:của\s*)?(\d+)\s*số\s*(?:tự\s*nhiên|nguyên)\s*liên\s*tiếp\s*(?:có\s*)?chia\s*hết\s*cho\s*(\d+)/i);
    if (mDiv) {
      const n = parseInt(mDiv[1], 10), k = parseInt(mDiv[2], 10);
      if (k > 0 && n >= k) {
        return `Meow~ **Có** nha! Trong **${n} số tự nhiên liên tiếp** chắc chắn có ít nhất một số chia hết cho **${k}** (thậm chí chia hết cho ${k}!), nên tích của chúng luôn chia hết cho **${k}**! 🧮✨`;
      }
      if (k > 0) return `Meow~ Chưa chắc chắn đâu nha, vì **${n} số liên tiếp** có thể không chứa bội nào của **${k}**! 🐱📐`;
    }

    // 2. Tổng từ 1 đến N hoặc tổng N số tự nhiên liên tiếp đầu tiên
    const mSum1N = low.match(/tổng\s*(?:các\s*số\s*)?từ\s*1\s*đến\s*(\d+)/i);
    if (mSum1N) {
      const n = parseInt(mSum1N[1], 10);
      const sum = (n * (n + 1)) / 2;
      return `Meow~ Áp dụng công thức Gauss $n(n+1)/2$, tổng từ 1 đến ${n} bằng **${sum.toLocaleString('vi-VN')}** nha! 🧮⚡`;
    }

    // 3. Giải phương trình bậc nhất: ax + b = c
    const mEq = low.match(/(-?\d+(?:[.,]\d+)?)?\s*x\s*([+-]\s*\d+(?:[.,]\d+)?)?\s*=\s*(-?\d+(?:[.,]\d+)?)/i);
    if (mEq && !/x\s*\^|x²/.test(low)) {
      const a = mEq[1] ? parseFloat(mEq[1].replace(',', '.')) : 1;
      const b = mEq[2] ? parseFloat(mEq[2].replace(/\s+/g, '').replace(',', '.')) : 0;
      const c = parseFloat(mEq[3].replace(',', '.'));
      if (a !== 0) {
        const x = String(Math.round(((c - b) / a) * 10000) / 10000).replace('.', ',');
        return `Meow~ Giải nhanh phương trình này ta được **x = ${x}** nha! 🐱🎯`;
      }
    }

    // 4. Biểu thức tính toán nhiều phép tính (cộng, trừ, nhân, chia, lũy thừa, căn, ngoặc)
    let expr = low.replace(/(\d)\s*[xX]\s*(\d)/g, '$1*$2').replace(/nhân|×|·/g, '*').replace(/chia|÷|:/g, '/').replace(/cộng/g, '+').replace(/trừ/g, '-').replace(/mũ/g, '^').replace(/,/g, '.');
    expr = expr.replace(/^(?:tính|cho\s*hỏi|kết\s*quả|giá\s*trị\s*của)\s*/i, '').replace(/(?:bằng\s*(?:mấy|bao\s*nhiêu)|là\s*(?:mấy|bao\s*nhiêu))?[?.!\s]*$/i, '').trim();
    if (/[+\-*/^]/.test(expr) && /^[0-9+\-*/^().\s]+$/.test(expr)) {
      try {
        const val = new Function(`return (${expr.replace(/\^/g, '**')});`)();
        if (typeof val === 'number' && Number.isFinite(val)) {
          const ans = String(Math.round(val * 10000) / 10000).replace('.', ',');
          return pick([
            `Meow~ Tính nhẩm trong 0.001 giây: kết quả là **${ans}** nha! 🧮✨`,
            `Dễ ợt với bộ não mèo máy! Đáp án chính xác là **${ans}** đó! 🐱💡`,
            `Ting ting! Neko tính ra **${ans}** rồi nè, chuẩn không cần chỉnh! 🎯`
          ]);
        }
      } catch (_) {}
    }
    return null;
  }


  function auditExam() {
    let bank = [];
    // `questions` may be a global lexical binding (`let questions`), not a window property.
    try { if (typeof questions !== 'undefined' && Array.isArray(questions)) bank = questions; } catch (_) {}
    if (!bank.length && Array.isArray(global.questions)) bank = global.questions;

    const markedQuestions = [];
    const missingAnswers = [];
    bank.forEach((q, index) => {
      if (!q || typeof q !== 'object') return;
      const missing = Boolean(q.missingAnswer);
      const suspect = Boolean(q.suspect || q.isSuspect || q.is_suspect || q.classList?.contains?.('is-suspect'));
      if (missing) missingAnswers.push(index + 1);
      if (missing || suspect) markedQuestions.push(index + 1);
    });

    const markedCards = document.querySelectorAll('.is-suspect');
    const uiCount = markedCards.length;
    const total = Math.max(markedQuestions.length, uiCount);
    if (!bank.length && !uiCount) {
      return 'Neko chưa đọc được ngân hàng câu hỏi hiện tại. Hãy mở trang soạn đề và thử lại nhé. 🐾';
    }
    if (!total) {
      return `🩺 **Neko đã kiểm tra ${bank.length || uiCount} câu:** chưa phát hiện câu nào đang được gắn cờ lỗi (.is-suspect / suspect / missingAnswer).

Lưu ý: đây là kiểm tra các cờ lỗi hiện có, không thay thế việc giáo viên rà soát nội dung và đáp án.`;
    }
    const details = [];
    if (markedQuestions.length) details.push(`Vị trí câu được đánh dấu trong dữ liệu: ${markedQuestions.slice(0, 12).join(', ')}${markedQuestions.length > 12 ? '…' : ''}.`);
    if (missingAnswers.length) details.push(`Câu có cờ thiếu đáp án (missingAnswer): ${missingAnswers.slice(0, 12).join(', ')}${missingAnswers.length > 12 ? '…' : ''}.`);
    if (uiCount) details.push(`Thẻ câu hỏi đang gắn class .is-suspect trên giao diện: ${uiCount}.`);
    return `🩺 **Neko phát hiện ${total} câu cần xem lại** trong ${bank.length || '—'} câu.

${details.join('\n')}

Bạn nên mở các câu được đánh dấu và kiểm tra lại nội dung, đáp án cùng lời giải trước khi xuất đề.`;
  }

  const DIALOGUE_INTENTS = [
    {
      id: 'greet',
      rx: /^(?:hi|hello|hé lô|chào|xin chào|neko ơi|mèo ơi|alo)\b/i,
      reply: () => `${pick(['Meowww! 🐱', 'Chào bạn nha! ✨', 'Neko nghe đây! 🐾'])} ${getTimeGreeting()}`
    },
    {
      id: 'identity',
      rx: /(?:bạn|mày|cậu|em|neko)\s*(?:là ai|tên gì|từ đâu|làm gì)|giới thiệu bản thân/i,
      reply: () => pick([
        'Mình là **Neko-Orb** — linh vật mèo máy của **Quiz Craft**, chạy 100% bằng năng lượng sáng tạo và ngồi canh đồng hồ giúp bạn soạn đề siêu tốc! 🐱🚀',
        'Meow~ Gọi mình là **Neko**! Mình phụ trách chỉ nút trên màn hình, giải đáp về Quiz Craft và chạy đi tìm kiến thức trên mạng cho bạn đó! ✨'
      ])
    },
    {
      id: 'tired',
      rx: /mệt|buồn ngủ|chán|áp lực|stress|oải|khó quá/i,
      reply: () => pick([
        'Meow... Thương quá à! 🫂 Bạn hít thở sâu, uống một ngụm nước rồi từ từ làm tiếp nha, có Neko ở đây cổ vũ nè! 💖',
        'Đừng căng thẳng quá nha! Cứ làm từng câu một, chỗ nào bí cứ bấm Neko chỉ cho! 🐾✨'
      ])
    },
    {
      id: 'praise',
      rx: /giỏi|thông minh|xịn|đỉnh|ngầu|tuyệt|hay quá|cảm ơn|thanks|tks/i,
      reply: () => pick([
        'Hehe nghe khen mà ăng-ten tai mèo của Neko rung bần bật luôn nè! (⁄ ⁄>⁄ ▽ ⁄<⁄ ⁄) 💖',
        'Không có gì đâu nè! Giúp được bạn là Neko vui cả ngày rồi! 🐱🎉',
        'Meow~ Bạn cũng đỉnh không kém đâu nha, soạn đề chuyên nghiệp cực! 🌟'
      ])
    },
    {
      id: 'joke',
      rx: /kể chuyện cười|chọc cười|vui vẻ|hát đi|kêu đi|meo/i,
      reply: () => pick([
        'Meow meowww~ 🎵 Con mèo nào không biết bắt chuột? Là con mèo máy Neko chỉ biết bắt lỗi đề thi thôi nè! 😹',
        'Chuyện cười IT: Tại sao lập trình viên thích bóng tối? Vì ánh sáng thu hút... Bug (bọ)! 🐛💡'
      ])
    },
    {
      id: 'followup_why',
      rx: /^(?:tại sao|vì sao|thật à|thật hả|thế à|ủa vậy hả|kể tiếp đi)\??$/i,
      reply: () => {
        if (memory.lastIntent === 'joke') return 'Haha tại vì code chạy ban đêm ít bị phân tâm nhất đó mà! 😹';
        if (memory.lastIntent === 'tired') return 'Vì sức khỏe của bạn quan trọng nhất mà, nghỉ 5 phút rồi quay lại năng suất gấp đôi luôn! 💪🐱';
        return 'Meow~ Bạn muốn Neko giải thích rõ hơn về phần nào thì gõ tên chủ đề đó ra cho Neko biết nha! 🐾';
      }
    }
  ];

  global.QCRobotBrain = {
    auditExam,
    talk(rawText) {
      const clean = String(rawText || '').trim();
      if (!clean) return null;
      memory.turnCount++;

      const mathAns = tryMathChat(clean);
      if (mathAns) { memory.lastIntent = 'math'; return mathAns; }

      for (const item of DIALOGUE_INTENTS) {
        if (item.rx.test(clean)) {
          memory.lastIntent = item.id;
          return item.reply();
        }
      }
      return null;
    },
    wrapWebAnswer(title, text) {
      const openers = [
        `À há! Neko vừa tìm được về **${title}** nè:`,
        `Meow~ Theo thông tin Neko tra được về **${title}**:`,
        `Ting ting! Đây là những gì Neko biết về **${title}**:`
      ];
      return { opener: pick(openers), text };
    }
  };
})(window);
