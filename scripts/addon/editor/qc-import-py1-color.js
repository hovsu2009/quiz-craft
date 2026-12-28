(function (global) {
  'use strict';

  const WORD_HIGHLIGHTS = Object.freeze({
    yellow: 'FFFF00', brightgreen: '00FF00', turquoise: '00FFFF',
    pink: 'FF00FF', blue: '0000FF', red: 'FF0000', darkblue: '000080',
    teal: '008080', green: '008000', violet: '800080', darkred: '800000',
    darkyellow: '808000', darkgray: 'A0A0A0', lightgray: 'D3D3D3',
    black: '000000', white: 'FFFFFF'
  });
  const NAMED_COLORS = Object.freeze({
    red: 'FF0000', green: '008000', blue: '0000FF', yellow: 'FFFF00',
    orange: 'FFA500', purple: '800080', violet: '800080', magenta: 'FF00FF',
    cyan: '00FFFF', aqua: '00FFFF', teal: '008080', lime: '00FF00',
    pink: 'FFC0CB', gold: 'FFD700', brown: 'A52A2A', navy: '000080',
    maroon: '800000', olive: '808000', black: '000000', white: 'FFFFFF',
    gray: '808080', grey: '808080', silver: 'C0C0C0'
  });

  function parseColorToken(value) {
    let raw = String(value || '').trim();
    if (!raw || /^(?:DEFAULT|AUTO|NONE|0|BLACK|WHITE|TRANSPARENT)$/i.test(raw)) return null;
    raw = raw.replace(/^\s*(?:fg|bg|h|color|highlight|fill)\s*[:=]\s*/i, '').trim();
    if (!raw || /^(?:DEFAULT|AUTO|NONE|0)$/i.test(raw)) return null;

    const theme = raw.match(/^THEME[_-]([A-Z0-9_]+)$/i);
    if (theme) return 'THEME_' + theme[1].toUpperCase();
    const highlight = raw.match(/^HIGHLIGHT[_-](.+)$/i);
    if (highlight) raw = highlight[1];
    const wordName = raw.replace(/[^a-z]/gi, '');
    if (Object.prototype.hasOwnProperty.call(WORD_HIGHLIGHTS, wordName.toLowerCase())) raw = WORD_HIGHLIGHTS[wordName.toLowerCase()];
    else if (Object.prototype.hasOwnProperty.call(NAMED_COLORS, wordName.toLowerCase())) raw = NAMED_COLORS[wordName.toLowerCase()];

    const rgb = raw.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i);
    if (rgb) raw = [rgb[1], rgb[2], rgb[3]].map(v => Number(v).toString(16).padStart(2, '0')).join('');
    raw = raw.replace(/^#/, '').replace(/[^0-9a-f]/gi, '').toUpperCase();
    if (raw.length === 3) raw = raw.split('').map(ch => ch + ch).join('');
    if (raw.length === 8) raw = raw.slice(-6); // Word/Office may expose ARGB; compare RGB only.
    if (!/^[0-9A-F]{6}$/.test(raw)) return null;

    const r = parseInt(raw.slice(0, 2), 16);
    const g = parseInt(raw.slice(2, 4), 16);
    const b = parseInt(raw.slice(4, 6), 16);
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    // Black, white and gray are treated as neutral so they can form the common 3/4 group.
    if (chroma < 18 || Math.min(r, g, b) > 248 || Math.max(r, g, b) < 58) return null;
    return raw;
  }

  function normalizeColor(style) {
    const raw = [style && style.color, style && style.sig].filter(Boolean).join('|').trim();
    if (!raw) return null;
    const parts = raw.split(/[|;]/).map(part => part.trim()).filter(Boolean);
    // Prefer explicit foreground color, then a shading/highlight color encoded in the signature.
    for (const part of parts) {
      const color = parseColorToken(part);
      if (color) return color;
    }
    return null;
  }

  function hexToLab(hex) {
    const rgb = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v =>
      v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
    );
    const [r, g, b] = rgb;
    let x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
    let y = (r * 0.2126729 + g * 0.7151522 + b * 0.0721750);
    let z = (r * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883;
    const f = v => v > 0.0088564517 ? Math.cbrt(v) : (7.787037 * v + 16 / 116);
    x = f(x); y = f(y); z = f(z);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }

  function colorDistance(a, b) {
    if (a === b) return 0;
    if (a.startsWith('THEME_') || b.startsWith('THEME_')) return Infinity;
    const la = hexToLab(a), lb = hexToLab(b);
    return Math.hypot(la[0] - lb[0], la[1] - lb[1], la[2] - lb[2]);
  }

  function buildColorGroups(rows) {
    const groups = [];
    for (const row of rows) {
      const color = row.color;
      let group = null;
      for (const candidate of groups) {
        if (!color && !candidate.color) { group = candidate; break; }
        if (color && candidate.color && colorDistance(color, candidate.color) <= 20) { group = candidate; break; }
      }
      if (!group) {
        group = { color: color || null, indexes: [], label: color || 'màu trung tính' };
        groups.push(group);
      }
      group.indexes.push(row.index);
    }
    return groups.sort((a, b) => b.indexes.length - a.indexes.length);
  }

  function analyze(ctx) {
    if (!ctx || ctx.questionType !== 'multiple') return { engine: 'PY1', status: 'not_applicable', confidence: 0, evidence: 'Chỉ phân tích câu trắc nghiệm nhiều lựa chọn.' };
    const styles = Array.isArray(ctx.optionStyles) ? ctx.optionStyles : [];
    const options = Array.isArray(ctx.options) ? ctx.options : [];
    if (styles.length < 4 || options.length < 4) return { engine: 'PY1', status: 'none', confidence: 0, evidence: 'Không đủ bốn phương án để so sánh màu.' };

    const rows = styles.slice(0, 4).map((style, index) => ({ index, color: normalizeColor(style) }));
    const groups = buildColorGroups(rows);
    if (groups.length < 2 || groups[0].indexes.length !== 3 || groups.slice(1).reduce((n, group) => n + group.indexes.length, 0) !== 1) {
      return { engine: 'PY1', status: 'none', confidence: 0, evidence: 'Không có nhóm màu khác biệt duy nhất theo tỷ lệ 3-1.' };
    }

    const outlier = groups[1];
    const answerIndex = outlier.indexes[0];
    const commonColor = groups[0].label;
    const outlierColor = outlier.label;
    const explanation = `Ba phương án thuộc nhóm ${commonColor}; phương án ${String.fromCharCode(65 + answerIndex)} có màu khác biệt (${outlierColor}).`;
    return {
      engine: 'PY1', status: 'found', answer: answerIndex, confidence: 0.93,
      evidence: explanation, colorGroups: groups.map(group => ({ color: group.label, indexes: group.indexes.slice() }))
    };
  }

  global.QCImportPY1 = Object.freeze({ analyze, normalizeColor, parseColorToken, colorDistance });
})(window);
