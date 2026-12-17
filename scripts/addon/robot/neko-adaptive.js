/* Neko-Orb — nhận diện sở thích giao tiếp được người dùng chủ động yêu cầu lưu. */
(function (global) {
  'use strict';

  function explicitPreferenceCommand(text) {
    const raw = String(text || '').trim();
    const match = raw.match(/^(?:neko[, ]*)?(?:hãy\s+)?(?:nhớ(?:\s+rằng|\s+là)?|ghi\s+nhớ(?:\s+rằng)?|lưu\s+sở\s+thích(?:\s+rằng)?|từ\s+nay\s+(?:hãy\s+)?)(?:\s*[:,-]?\s*)(.+)$/i);
    if (!match) return null;
    const preference = match[1].trim().replace(/[.!?]+$/, '');
    if (!preference || preference.length > 240) return null;
    if (!/(?:trả\s*lời|giải\s*thích|nói\s*chuyện|xưng\s*hô|dùng\s*emoji|không\s*dùng\s*emoji|ngôn\s*ngữ|tiếng\s*(?:việt|anh|nhật|trung|hàn)|ngắn\s*(?:gọn|thôi)?|chi\s*tiết|từng\s*bước|ví\s*dụ|code|mã\s*nguồn|phong\s*cách|hài\s*hước|nghiêm\s*túc|gọi\s*tôi|gọi\s*tui)/i.test(preference)) return null;
    if (global.QCNekoMemory?.isSensitivePreference(preference)) return null;
    return preference;
  }

  function conversationStyle(text) {
    const q = String(text || '').toLowerCase();
    const styles = [];
    if (/(?:ngắn gọn|ngắn thôi|đừng dài|súc tích|tóm tắt)/i.test(q)) styles.push('Ưu tiên ngắn gọn và đi thẳng vào ý chính trong lượt này.');
    if (/(?:chi tiết|đầy đủ|từng bước|giải thích kỹ|đừng bỏ qua)/i.test(q)) styles.push('Giải thích theo từng bước, không bỏ qua bước quan trọng trong lượt này.');
    if (/(?:nghiêm túc|chuyên nghiệp|trang trọng)/i.test(q)) styles.push('Giữ giọng điệu chuyên nghiệp, không đùa trong lượt này.');
    if (/(?:hài hước|cà khịa|vui vẻ|nói chuyện tự nhiên)/i.test(q)) styles.push('Có thể thân thiện, vui vẻ và hài hước nhẹ nếu phù hợp.');
    if (/(?:bài tập|giải toán|giải phương trình|tính|chứng minh|học bài)/i.test(q)) styles.push('Đây là ngữ cảnh học tập; nêu cách làm dễ hiểu và kiểm tra kết quả.');
    return styles.join('\n');
  }

  global.QCNekoAdaptive = { explicitPreferenceCommand, conversationStyle };
})(window);
