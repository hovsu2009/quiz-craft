(function (global) {
  'use strict';

  function normalizeColor(style) {
    const raw = String(style && (style.color || style.sig || '') || '').split('|')[0].trim().toUpperCase();
    if (!raw || raw === 'DEFAULT' || raw === 'AUTO' || raw === 'BLACK' || raw === '000000' || raw === 'THEME_TEXT1' || raw === 'THEME_TEXT2') return null;
    const hex = raw.replace(/^#/, '');
    return /^[0-9A-F]{6}$/.test(hex) ? hex : (/^THEME_[A-Z0-9_]+$/.test(raw) ? raw : null);
  }

  function analyze(ctx) {
    if (!ctx || ctx.questionType !== 'multiple') return { engine: 'PY1', status: 'not_applicable', confidence: 0, evidence: 'Chỉ phân tích câu trắc nghiệm nhiều lựa chọn.' };
    const styles = Array.isArray(ctx.optionStyles) ? ctx.optionStyles : [];
    const options = Array.isArray(ctx.options) ? ctx.options : [];
    if (styles.length < 4 || options.length < 4) return { engine: 'PY1', status: 'none', confidence: 0, evidence: 'Không đủ bốn phương án để so sánh màu.' };

    const rows = styles.slice(0, 4).map((s, index) => ({ index, color: normalizeColor(s) }));
    // Màu đen/mặc định là màu nền trung tính, dù Word ghi chúng thành 000000 hoặc DEFAULT.
    // Vì vậy 3 phương án trung tính + 1 phương án đỏ/xanh nổi bật cũng là mẫu 3:1 hợp lệ.
    const colorGroups = rows.map(row => row.color || 'NEUTRAL');
    const counts = new Map();
    colorGroups.forEach(color => counts.set(color, (counts.get(color) || 0) + 1));
    const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    if (!ranked.length || ranked[0][1] < 3) return { engine: 'PY1', status: 'none', confidence: 0, evidence: 'Không có mẫu màu khác biệt theo tỷ lệ 3-1.' };
    const [commonColor, commonCount] = ranked[0];
    const outliers = colorGroups.map((color, index) => ({ color, index })).filter(row => row.color !== commonColor);
    if (commonCount === 3 && outliers.length === 1) {
      const label = outliers[0].color === 'NEUTRAL' ? 'màu trung tính' : outliers[0].color;
      return { engine: 'PY1', status: 'found', answer: outliers[0].index, confidence: 0.87, evidence: `Ba phương án có màu ${commonColor}; phương án ${String.fromCharCode(65 + outliers[0].index)} có ${label}.` };
    }
    return { engine: 'PY1', status: 'none', confidence: 0, evidence: 'Không có mẫu màu khác biệt theo tỷ lệ 3-1.' };
  }

  global.QCImportPY1 = Object.freeze({ analyze, normalizeColor });
})(window);
