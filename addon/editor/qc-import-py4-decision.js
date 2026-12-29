(function (global) {
  'use strict';

  function runOne(ctx, retrying) {
    const engines = [global.QCImportPY1, global.QCImportPY2, global.QCImportPY3];
    const failures = [];
    // Chạy đủ cả ba bộ máy, kể cả khi một bộ máy lỗi; sau đó mới kích hoạt phục hồi toàn bộ.
    const results = engines.map((engine, index) => {
      try {
        if (!engine || typeof engine.analyze !== 'function') throw new Error('Thiếu bộ phân tích PY' + (index + 1));
        const result = engine.analyze(ctx);
        if (!result || !['found', 'none', 'not_applicable'].includes(result.status)) throw new Error('PY' + (index + 1) + ' trả về trạng thái không hợp lệ');
        return result;
      } catch (error) {
        failures.push('PY' + (index + 1) + ': ' + String(error && error.message || error));
        return null;
      }
    });
    if (failures.length) throw new Error(failures.join('; '));

    const found = results.filter(r => r.status === 'found');
    if (!found.length) {
      const ambiguous = results.some(r => r.conflict === true);
      return { status: ambiguous ? 'review' : 'none', answer: null, engines: results, conflict: ambiguous, retrying: Boolean(retrying), evidence: ambiguous ? 'Có nhiều dấu hiệu đáp án cùng xuất hiện; cần kiểm tra thủ công, không kết luận đề thiếu đáp án.' : 'Các bộ phân tích hoàn tất nhưng không tìm thấy đáp án.' };
    }

    const groups = new Map();
    found.forEach(r => {
      const key = JSON.stringify(r.answer);
      if (!groups.has(key)) groups.set(key, { answer: r.answer, results: [] });
      groups.get(key).results.push(r);
    });
    const ranked = [...groups.values()];
    // Một đáp án tường minh trong bảng khóa riêng được ưu tiên khi tài liệu có dấu hiệu khác.
    const authoritativeKey = found.filter(r => r.engine === 'PY3' && /kh[oó]a [đd]áp [áa]n/i.test(String(r.evidence || '')));
    const ambiguousEvidence = results.some(r => r.conflict === true);
    if (ambiguousEvidence && !authoritativeKey.length) {
      return { status: 'review', answer: null, engines: results, conflict: true, retrying: Boolean(retrying), evidence: 'Có nhiều lựa chọn cùng mang dấu hiệu đáp án; cần kiểm tra thủ công, không tự chọn một phương án.' };
    }
    if (ranked.length > 1) {
      if (authoritativeKey.length) {
        const keyAnswers = new Set(authoritativeKey.map(r => JSON.stringify(r.answer)));
        if (keyAnswers.size === 1) {
          const chosen = authoritativeKey[0];
          return { status: 'found', answer: chosen.answer, confidence: 0.99, engines: results, conflict: true, resolvedBy: 'PY3-explicit-key', retrying: Boolean(retrying), evidence: chosen.evidence + ' Ưu tiên khóa đáp án tường minh khi các dấu hiệu định dạng khác nhau.' };
        }
      }
      return { status: 'review', answer: null, engines: results, conflict: true, retrying: Boolean(retrying), evidence: 'Các bộ phân tích chỉ ra những đáp án khác nhau; PY4 không tự chọn theo đa số khi còn mâu thuẫn.' };
    }

    const first = ranked[0];
    const strongSingle = first.results.some(r => r.engine === 'PY3' || (r.engine === 'PY2' && r.confidence >= 0.9) || (r.engine === 'PY1' && r.confidence >= 0.85));
    const consensus = first.results.length >= 2;
    if (consensus || strongSingle) {
      return { status: 'found', answer: first.answer, confidence: Math.min(0.99, 0.62 + first.results.length * 0.1 + (first.results.some(r => r.engine === 'PY3') ? 0.12 : 0)), engines: results, conflict: false, retrying: Boolean(retrying), evidence: first.results.map(r => r.evidence).join(' | ') };
    }
    return { status: 'review', answer: null, engines: results, conflict: true, retrying: Boolean(retrying), evidence: 'Chỉ có một dấu hiệu yếu, chưa đủ tin cậy để tự xác nhận đáp án.' };
  }

  function resolve(ctx) {
    try {
      return runOne(ctx, false);
    } catch (firstError) {
      // Nếu bất kỳ bộ máy nào hỏng, chạy lại toàn bộ bộ phân tích một lần.
      try {
        const recovery = runOne(ctx, true);
        return Object.assign({}, recovery, { recovered: true, firstError: String(firstError && firstError.message || firstError) });
      } catch (retryError) {
        return { status: 'error', answer: null, engines: [], recovered: false, error: String(retryError && retryError.message || retryError), firstError: String(firstError && firstError.message || firstError) };
      }
    }
  }

  global.QCImportPY4 = Object.freeze({ resolve });
})(window);
