(function (global) {
  'use strict';

  function analyze(ctx) {
    if (!ctx || ctx.questionType !== 'multiple') return { engine: 'PY2', status: 'not_applicable', confidence: 0, evidence: 'Câu không thuộc dạng trắc nghiệm nhiều lựa chọn.' };
    const styles = Array.isArray(ctx.optionStyles) ? ctx.optionStyles : [];
    const options = Array.isArray(ctx.options) ? ctx.options : [];
    if (!styles.length || !options.length) return { engine: 'PY2', status: 'none', confidence: 0, evidence: 'Không có dữ liệu định dạng phương án.' };
    const features = ['hasU', 'hasHl', 'hasBold', 'hasItalic', 'star', 'headerMarked'];
    const uniqueEvidence = [];
    for (const feature of features) {
      const ids = styles.slice(0, 4).filter(s => s && s[feature]).map(s => Number(s.index)).filter(Number.isInteger);
      // Một định dạng xuất hiện ở nhiều phương án thường là nhấn mạnh thông thường,
      // không đủ để kết luận đó là đáp án. Chỉ xét dấu hiệu độc nhất.
      if (ids.length === 1) uniqueEvidence.push({ index: ids[0], feature });
    }
    const uniqueIds = [...new Set(uniqueEvidence.map(x => x.index))];
    if (uniqueIds.length === 1) {
      const style = styles.find(s => Number(s && s.index) === uniqueIds[0]) || {};
      const reasons = uniqueEvidence.filter(x => x.index === uniqueIds[0]).map(x => ({hasU:'gạch chân',hasHl:'tô sáng',hasBold:'in đậm',hasItalic:'in nghiêng',star:'ký hiệu ngôi sao',headerMarked:'ký hiệu đánh dấu'}[x.feature]));
      return { engine: 'PY2', status: 'found', answer: uniqueIds[0], confidence: style.star || style.hasU || style.hasHl ? 0.94 : 0.78, evidence: `Phương án ${String.fromCharCode(65 + uniqueIds[0])} có định dạng độc nhất: ${reasons.join(', ')}.` };
    }
    if (uniqueIds.length > 1) return { engine: 'PY2', status: 'none', confidence: 0, conflict: true, evidence: 'Nhiều phương án có những dấu hiệu định dạng độc nhất khác nhau.' };
    return { engine: 'PY2', status: 'none', confidence: 0, evidence: 'Không phát hiện định dạng đánh dấu riêng biệt.' };
  }

  global.QCImportPY2 = Object.freeze({ analyze });
})(window);
