(function (global) {
  'use strict';

  function parseLetter(raw) {
    const match = String(raw || '').match(/\b([A-D])\b/i);
    return match ? match[1].toUpperCase().charCodeAt(0) - 65 : null;
  }

  function parseTf(raw) {
    const text = String(raw || '').replace(/\u00D0/g, 'Đ').replace(/\u00F0/g, 'đ');
    const labeled = {};
    for (const m of text.matchAll(/(?:^|[:\s,;|])([a-d])[.)]\s*([ĐđSsTtFf])(?=$|[\s,;|.])/gi)) labeled[m[1].toLowerCase()] = /[ĐđTt]/.test(m[2]);
    if (['a','b','c','d'].every(k => Object.prototype.hasOwnProperty.call(labeled,k))) return ['a','b','c','d'].map(k=>labeled[k]);
    const chars = text.match(/[ĐđÐðSsTtFf]/g) || [];
    return chars.length === 4 ? chars.map(ch => /[ĐđTt]/i.test(ch)) : null;
  }

  function parseProfile(text) {
    const counts = new Map();
    for (const m of String(text || '').matchAll(/\[\[QCDOCSTYLE:([^:\]]+):(\d+)\]\]/g)) {
      const key = m[1].trim().toUpperCase();
      counts.set(key, (counts.get(key) || 0) + Number(m[2] || 0));
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }

  function analyze(ctx) {
    const type = ctx && ctx.questionType;
    const number = Number(ctx && ctx.questionNumber);
    const legacy = ctx && ctx.legacyKey;
    if (type === 'multiple') {
      if (Number.isInteger(legacy) && legacy >= 0 && legacy <= 3) return { engine: 'PY3', status: 'found', answer: legacy, confidence: 0.99, evidence: 'Khớp khóa đáp án tách riêng trong tài liệu.' };
      const text = String(ctx && ctx.keyText || '');
      const qrx = new RegExp('(?:^|[\\s|;,])(?:Câu\\s*)?' + number + '\\s*(?:[:.=\\-–)]\\s*|\\s*)([A-D])(?=$|[\\s|;,])', 'i');
      const hit = text.match(qrx);
      if (hit) return { engine: 'PY3', status: 'found', answer: parseLetter(hit[1]), confidence: 0.99, evidence: 'Tìm thấy khóa đáp án riêng cho câu ' + number + '.' };

      // Quét màu/chữ ký style toàn tài liệu để xác định màu nền tảng.
      const profile = parseProfile(ctx && ctx.documentText);
      const dominant = profile[0] && profile[0][0];
      const styles = Array.isArray(ctx && ctx.optionStyles) ? ctx.optionStyles : [];
      if (dominant && styles.length >= 4) {
        const normalizedDominant = dominant.split('|')[0];
        const sigs = styles.slice(0, 4).map(s => String(s && s.sig || '').split('|')[0].toUpperCase());
        const common = sigs.filter(sig => sig === normalizedDominant).length;
        const other = sigs.map((sig, i) => ({ sig, i })).filter(x => x.sig && x.sig !== normalizedDominant);
        if (common >= 3 && other.length === 1) return { engine: 'PY3', status: 'found', answer: other[0].i, confidence: 0.78, evidence: `Đối chiếu màu chủ đạo toàn tài liệu (${normalizedDominant}) với bốn phương án.` };
      }
      return { engine: 'PY3', status: 'none', confidence: 0, evidence: 'Không tìm thấy khóa đáp án hoặc dấu hiệu cấu trúc phù hợp.' };
    }
    if (type === 'truefalse') {
      if (Array.isArray(legacy) && legacy.length === 4) return { engine: 'PY3', status: 'found', answer: legacy.map(Boolean), confidence: 0.99, evidence: 'Tìm thấy khóa Đúng/Sai riêng theo từng ý.' };
      const text = String(ctx && ctx.keyText || '');
      const qrx = new RegExp('(?:^|[\\s|;])(?:Câu\\s*)?' + number + '[^\\n]{0,100}', 'i');
      const hit = text.match(qrx);
      const parsed = hit ? parseTf(hit[0]) : null;
      if (parsed) return { engine: 'PY3', status: 'found', answer: parsed, confidence: 0.99, evidence: 'Tìm thấy chuỗi bốn đáp án Đúng/Sai cho từng ý.' };
      return { engine: 'PY3', status: 'none', confidence: 0, evidence: 'Không tìm thấy khóa Đúng/Sai tường minh.' };
    }
    if (type === 'short') {
      if (String(legacy || '').trim()) return { engine: 'PY3', status: 'found', answer: String(legacy).trim(), confidence: 0.99, evidence: 'Tìm thấy đáp án ngắn trong khóa đáp án.' };
      const rx = new RegExp('(?:^|[\\s|;])(?:Câu\\s*)?' + number + '\\s*[:.\\-–)]\\s*([\\-−+]?\\d+(?:[.,/]\\d+)?)(?=\\s|$|[|;])', 'i');
      const hit = String(ctx && ctx.keyText || '').match(rx);
      if (hit) return { engine: 'PY3', status: 'found', answer: hit[1].replace('−', '-'), confidence: 0.99, evidence: 'Tìm thấy đáp án số trong khóa đáp án.' };
      return { engine: 'PY3', status: 'none', confidence: 0, evidence: 'Không tìm thấy đáp án ngắn trong tài liệu.' };
    }
    return { engine: 'PY3', status: 'not_applicable', confidence: 0, evidence: 'Không cần khóa đáp án cho dạng câu hỏi này.' };
  }

  global.QCImportPY3 = Object.freeze({ analyze, parseProfile, parseTf });
})(window);
