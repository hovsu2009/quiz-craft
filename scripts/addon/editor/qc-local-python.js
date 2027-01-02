(function () {
  const PUA_MAP = {
    '\uF02B': '+', '\uF02D': '−', '\uF03D': '=', '\uF0B1': '±', '\uF0B4': '×', '\uF0B8': '÷',
    '\uF0A3': '≤', '\uF0B3': '≥', '\uF0B9': '≠', '\uF0BB': '≈', '\uF0A5': '∞', '\uF0D6': '√',
    '\uF061': 'α', '\uF062': 'β', '\uF067': 'γ', '\uF064': 'δ', '\uF044': 'Δ', '\uF070': 'π',
    '\uF077': 'ω', '\uF057': 'Ω', '\uF06C': 'λ', '\uF06A': 'φ', '\uF071': 'θ', '\uF06D': 'μ',
    '\uF0CE': '∈', '\uF0CF': '∉', '\uF0CC': '⊂', '\uF0C8': '∪', '\uF0C7': '∩', '\uF0C6': '∅',
    '\uF0DE': '⇒', '\uF0DB': '⇔', '\uF0AE': '→', '\uF0B0': '°'
  };
  function fixPdfFont(str) {
    let s = String(str || '').replace(/[\uF000-\uF0FF]/g, ch => PUA_MAP[ch] || ' ');
    s = s.replace(/[\u2212\u2013\u2014]/g, '-').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFD\u25A0-\u25FF]/g, ' ');
    // Sửa lỗi font SmallCaps của PDF (vd: "CHỦ một trung tâm", "nHỏ nHất") thành chữ thường chuẩn
    s = s.replace(/\b([A-ZÀ-ỸĐa-zà-ỹđ]{2,})\b/g, (w) => {
      if (/^(A|B|C|D|I|II|III|IV|V|VI|Oxyz|Oxy|Oyz|Oxz|SA|SB|SC|SD|AB|BC|CD|DA|AC|BD|SM|SN|SH|SO|ABCD|SABC|MNPQ|ADN|ARN|NST|GDP|USD|THPT|QG)$/i.test(w)) return w;
      if (/[a-zà-ỹđ]/.test(w) && /[A-ZÀ-ỸĐ]/.test(w)) return w[0] + w.slice(1).toLowerCase();
      return w;
    });
    return s.replace(/\s{2,}/g, ' ').trim();
  }

  // ==================== 1. ĐỌC WORD (.DOCX) + EQUATION + ẢNH + ĐÁP ÁN ĐỎ ====================
  function ommlToText(node) {
    if (!node) return '';
    const tag = node.localName;
    if (tag === 't') return node.textContent || '';
    if (tag === 'f') {
      const num = ommlToText(node.getElementsByTagNameNS('*', 'num')[0]).trim();
      const den = ommlToText(node.getElementsByTagNameNS('*', 'den')[0]).trim();
      return num || den ? `(${num})/(${den})` : '';
    }
    if (tag === 'sSup') {
      const b = ommlToText(node.getElementsByTagNameNS('*', 'e')[0]).trim();
      const s = ommlToText(node.getElementsByTagNameNS('*', 'sup')[0]).trim();
      return `${b.length > 1 ? `(${b})` : b}^(${s})`;
    }
    if (tag === 'sSub') {
      const b = ommlToText(node.getElementsByTagNameNS('*', 'e')[0]).trim();
      const s = ommlToText(node.getElementsByTagNameNS('*', 'sub')[0]).trim();
      return `${b}_${s}`;
    }
    if (tag === 'rad') {
      const d = ommlToText(node.getElementsByTagNameNS('*', 'deg')[0]).trim();
      const b = ommlToText(node.getElementsByTagNameNS('*', 'e')[0]).trim();
      return d && d !== '2' ? `${d}√(${b})` : `√(${b})`;
    }
    let out = '';
    for (const ch of node.childNodes) out += ommlToText(ch);
    return out;
  }

  function isHighlightColorHex(hex) {
    let clean = String(hex || '').replace(/[^0-9A-Fa-f]/g, '');
    if (clean.length === 8) clean = clean.slice(-6); // Một số nguồn trả về mã ARGB.
    if (clean.length === 3) clean = clean.split('').map(ch => ch + ch).join('');
    if (clean.length !== 6) return false;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const chroma = max - min;
    // Hạ ngưỡng để nhận màu pastel/xanh nhạt/vàng nhạt, vẫn loại xám gần trung tính.
    if (max < 58 || min > 248 || chroma < 18) return false;
    return chroma / Math.max(max, 1) >= 0.075;
  }

  function isMarkedRun(rNode) {
    const rPr = rNode.getElementsByTagNameNS('*', 'rPr')[0];
    if (!rPr) return false;
    const col = rPr.getElementsByTagNameNS('*', 'color')[0];
    const cVal = col?.getAttribute('w:val') || col?.getAttribute('val') || '';
    const themeCol = String(col?.getAttribute('w:themeColor') || col?.getAttribute('themeColor') || '').toLowerCase();
    if (isHighlightColorHex(cVal)) return true;
    if (themeCol && !['text1', 'text2', 'background1', 'background2', 'dark1', 'dark2', 'light1', 'light2'].includes(themeCol)) return true;
    const u = rPr.getElementsByTagNameNS('*', 'u')[0];
    if (u && (u.getAttribute('w:val') || u.getAttribute('val') || 'single') !== 'none') return true;
    const hl = rPr.getElementsByTagNameNS('*', 'highlight')[0];
    const hlVal = String(hl?.getAttribute('w:val') || hl?.getAttribute('val') || 'none').toLowerCase();
    if (hl && hlVal !== 'none') return true;
    const shd = rPr.getElementsByTagNameNS('*', 'shd')[0];
    const fill = String(shd?.getAttribute('w:fill') || shd?.getAttribute('fill') || '').toUpperCase();
    const themeFill = String(shd?.getAttribute('w:themeFill') || shd?.getAttribute('themeFill') || '').toLowerCase();
    if (isHighlightColorHex(fill)) return true;
    if (themeFill && !['text1', 'text2', 'background1', 'background2', 'dark1', 'dark2', 'light1', 'light2'].includes(themeFill)) return true;
    return false;
  }

  async function readDocxOffline(file) {
    if (!window.JSZip) throw new Error('Thiếu thư viện JSZip.');
    const zip = await window.JSZip.loadAsync(await file.arrayBuffer());
    const relsMap = {};
    const relsXml = await zip.file('word/_rels/document.xml.rels')?.async('text');
    if (relsXml) {
      const relDoc = new DOMParser().parseFromString(relsXml, 'application/xml');
      for (const rel of relDoc.getElementsByTagName('Relationship')) {
        const id = rel.getAttribute('Id'), target = rel.getAttribute('Target') || '';
        if (id && target) relsMap[id] = target.startsWith('/') ? target.slice(1) : 'word/' + target.replace(/^\.?\//, '');
      }
    }
    const inlineImages = {}, imgCache = {};
    let imgSeq = 0;
    const getImgToken = async (rid) => {
      if (!rid || !relsMap[rid]) return '';
      if (imgCache[rid]) return imgCache[rid];
      const f = zip.file(relsMap[rid]);
      if (!f) return '';
      const b64 = await f.async('base64');
      if (b64.length < 450) return '';
      const ext = relsMap[rid].split('.').pop().toLowerCase();
      const mime = ext === 'png' ? 'image/png' : (ext === 'gif' ? 'image/gif' : 'image/jpeg');
      const tok = `[[IMG_${++imgSeq}]]`;
      inlineImages[tok] = `data:${mime};base64,${b64}`;
      imgCache[rid] = tok;
      return tok;
    };

    const docXml = await zip.file('word/document.xml')?.async('text');
    const doc = new DOMParser().parseFromString(docXml, 'application/xml');

    // Khôi phục nhãn danh sách tự động của Word (A., B., C., D.) vốn không nằm trong w:t.
    const abstractNumDefs = new Map();
    const numIdToAbstract = new Map();
    const listCounters = new Map();
    try {
      const numberingXml = await zip.file('word/numbering.xml')?.async('text');
      if (numberingXml) {
        const numDoc = new DOMParser().parseFromString(numberingXml, 'application/xml');
        for (const abs of numDoc.getElementsByTagNameNS('*', 'abstractNum')) {
          const absId = abs.getAttribute('w:abstractNumId') || abs.getAttribute('abstractNumId');
          const levels = new Map();
          for (const lvl of abs.getElementsByTagNameNS('*', 'lvl')) {
            const ilvl = Number(lvl.getAttribute('w:ilvl') || lvl.getAttribute('ilvl') || 0);
            const fmtNode = lvl.getElementsByTagNameNS('*', 'numFmt')[0];
            const textNode = lvl.getElementsByTagNameNS('*', 'lvlText')[0];
            const startNode = lvl.getElementsByTagNameNS('*', 'start')[0];
            levels.set(ilvl, {
              format: fmtNode?.getAttribute('w:val') || fmtNode?.getAttribute('val') || 'decimal',
              template: textNode?.getAttribute('w:val') || textNode?.getAttribute('val') || '%1.',
              start: Number(startNode?.getAttribute('w:val') || startNode?.getAttribute('val') || 1)
            });
          }
          if (absId != null) abstractNumDefs.set(String(absId), levels);
        }
        for (const num of numDoc.getElementsByTagNameNS('*', 'num')) {
          const numId = num.getAttribute('w:numId') || num.getAttribute('numId');
          const absNode = num.getElementsByTagNameNS('*', 'abstractNumId')[0];
          const absId = absNode?.getAttribute('w:val') || absNode?.getAttribute('val');
          if (numId != null && absId != null) numIdToAbstract.set(String(numId), String(absId));
        }
      }
    } catch (e) { console.warn('[QC Offline] Không đọc được numbering.xml:', e); }

    const toAlphaLabel = (n, upper) => {
      let value = Math.max(1, Number(n) || 1), out = '';
      while (value > 0) { value--; out = String.fromCharCode((upper ? 65 : 97) + (value % 26)) + out; value = Math.floor(value / 26); }
      return out;
    };
    const getParagraphListPrefix = (paragraph) => {
      const pPr = paragraph.getElementsByTagNameNS('*', 'pPr')[0];
      const numPr = pPr?.getElementsByTagNameNS('*', 'numPr')[0];
      if (!numPr) return '';
      const numIdNode = numPr.getElementsByTagNameNS('*', 'numId')[0];
      const ilvlNode = numPr.getElementsByTagNameNS('*', 'ilvl')[0];
      const numId = numIdNode?.getAttribute('w:val') || numIdNode?.getAttribute('val');
      const ilvl = Number(ilvlNode?.getAttribute('w:val') || ilvlNode?.getAttribute('val') || 0);
      if (numId == null) return '';
      const absId = numIdToAbstract.get(String(numId));
      const lvl = absId != null ? abstractNumDefs.get(absId)?.get(ilvl) : null;
      if (!lvl || !lvl.template) return '';
      const key = `${numId}:${ilvl}`;
      const current = (listCounters.get(key) || (lvl.start - 1)) + 1;
      listCounters.set(key, current);
      // Khi quay lại cấp danh sách cha, đặt lại bộ đếm của các cấp con.
      for (const counterKey of [...listCounters.keys()]) {
        const [counterNum, counterLvl] = counterKey.split(':');
        if (counterNum === String(numId) && Number(counterLvl) > ilvl) listCounters.delete(counterKey);
      }
      let label = lvl.template.replace(/%1/g, lvl.format === 'upperLetter' ? toAlphaLabel(current, true) : lvl.format === 'lowerLetter' ? toAlphaLabel(current, false) : String(current));
      if (lvl.format === 'bullet') return '';
      return label ? `${label} ` : '';
    };

    const WORD_HIGHLIGHT_COLORS = {
      yellow: 'FFFF00', brightgreen: '00FF00', turquoise: '00FFFF', pink: 'FF00FF',
      blue: '0000FF', red: 'FF0000', darkblue: '000080', teal: '008080', green: '008000',
      violet: '800080', darkred: '800000', darkyellow: '808000', darkgray: 'A0A0A0',
      lightgray: 'D3D3D3', black: '000000', white: 'FFFFFF'
    };
    const isThemeAccent = (value) => value && !['TEXT1', 'TEXT2', 'BACKGROUND1', 'BACKGROUND2', 'DARK1', 'DARK2', 'LIGHT1', 'LIGHT2'].includes(value);
    const getRunStyleSig = (rNode) => {
      const rPr = rNode.getElementsByTagNameNS('*', 'rPr')[0];
      if (!rPr) return { marked: false, sig: 'DEFAULT|u:0|h:0', hasU: false, hasHl: false, hasBold: false };
      const col = rPr.getElementsByTagNameNS('*', 'color')[0];
      const rawCol = String(col?.getAttribute('w:val') || col?.getAttribute('val') || 'auto').replace(/^#/, '').toUpperCase();
      const themeCol = String(col?.getAttribute('w:themeColor') || col?.getAttribute('themeColor') || '').toUpperCase();
      const fgColor = isHighlightColorHex(rawCol) ? rawCol : (isThemeAccent(themeCol) ? `THEME_${themeCol}` : '');
      const u = rPr.getElementsByTagNameNS('*', 'u')[0];
      const hasU = !!(u && (u.getAttribute('w:val') || u.getAttribute('val') || 'single') !== 'none');
      const hl = rPr.getElementsByTagNameNS('*', 'highlight')[0];
      const hlVal = String(hl?.getAttribute('w:val') || hl?.getAttribute('val') || 'none').toLowerCase();
      const hlColor = WORD_HIGHLIGHT_COLORS[hlVal] || (hlVal !== 'none' ? `HIGHLIGHT_${hlVal.toUpperCase()}` : '');
      const shd = rPr.getElementsByTagNameNS('*', 'shd')[0];
      const fill = String(shd?.getAttribute('w:fill') || shd?.getAttribute('fill') || '').replace(/^#/, '').toUpperCase();
      const themeFill = String(shd?.getAttribute('w:themeFill') || shd?.getAttribute('themeFill') || '').toUpperCase();
      const bgColor = isHighlightColorHex(fill) ? fill : (isThemeAccent(themeFill) ? `THEME_${themeFill}` : '');
      const hasHl = hlVal !== 'none' || Boolean(bgColor);
      // Lấy màu thực tế để PY1/PY3 nhận cả màu chữ, highlight và nền tô trong Word.
      const normCol = fgColor || (hlColor && hlColor !== '000000' && hlColor !== 'FFFFFF' ? hlColor : '') || bgColor || 'DEFAULT';
      const boldNode = rPr.getElementsByTagNameNS('*', 'b')[0];
      const boldVal = String(boldNode?.getAttribute('w:val') || boldNode?.getAttribute('val') || '1').toLowerCase();
      const hasBold = !!boldNode && !['0', 'false', 'off', 'none'].includes(boldVal);
      const highlightSig = hlColor || bgColor || '0';
      const extraBg = bgColor && bgColor !== normCol ? `|bg:${bgColor}` : '';
      return { marked: isMarkedRun(rNode), sig: `${normCol}|u:${hasU ? 1 : 0}|h:${hasHl ? highlightSig : 0}${extraBg}`, hasU, hasHl, hasBold };
    };

    const documentStyleCounts = new Map();
    const readP = async (p) => {
      let buf = '';
      const charMeta = [];
      const appendSegment = (str, meta) => {
        for (const ch of str) { buf += ch; charMeta.push(meta); }
      };
      const listPrefix = getParagraphListPrefix(p);
      if (listPrefix) appendSegment(listPrefix, { marked: false, sig: 'DEFAULT|u:0|h:0', hasU: false, hasHl: false });
      for (const node of p.childNodes) {
        if (node.localName === 'oMath' || node.localName === 'oMathPara') {
          appendSegment(ommlToText(node), { marked: false, sig: 'DEFAULT|u:0|h:0' });
        } else if (node.localName === 'r') {
          const meta = getRunStyleSig(node);
          let txt = '';
          for (const ch of node.childNodes) {
            if (ch.localName === 't') txt += ch.textContent || '';
            else if (ch.localName === 'tab') txt += '    ';
            else if (ch.localName === 'br' || ch.localName === 'cr') txt += '\n';
          }
          appendSegment(txt, meta);
          for (const blip of node.getElementsByTagNameNS('*', 'blip')) {
            const rid = blip.getAttribute('r:embed') || blip.getAttributeNS('http://schemas.' + 'openxmlformats.org/officeDocument/2006/relationships', 'embed');
            const tok = await getImgToken(rid);
            if (tok) appendSegment(` ${tok} `, { marked: false, sig: 'DEFAULT|u:0|h:0' });
          }
        }
      }
      for (const meta of charMeta) {
        const colorKey = String(meta?.sig || 'DEFAULT|u:0|h:0').split('|')[0].toUpperCase() || 'DEFAULT';
        documentStyleCounts.set(colorKey, (documentStyleCounts.get(colorKey) || 0) + 1);
      }
      const tags = [];
      const optMatches = [...buf.matchAll(/(?:^|\s)([*★☆✱✦✓✔☑]\s*)?([A-D])\s*([*★☆✱✦✓✔☑]?)\s*[.)]/g)];
      optMatches.forEach((m, i) => {
        const labelOffset = m.index + m[0].lastIndexOf(m[2]);
        const labelEnd = m.index + m[0].length;
        const contentEnd = i + 1 < optMatches.length ? optMatches[i + 1].index : buf.length;
        const labelMeta = summarizeRunMeta(charMeta.slice(labelOffset, labelEnd));
        const bodyMeta = summarizeRunMeta(charMeta.slice(labelOffset, contentEnd));
        const hasU = labelMeta.hasU || bodyMeta.hasU;
        const hasHl = labelMeta.hasHl || bodyMeta.hasHl;
        const marked = labelMeta.marked || bodyMeta.marked || Boolean(m[1] || m[3]);
        const sig = labelMeta.sig !== 'DEFAULT|u:0|h:0' ? labelMeta.sig : bodyMeta.sig;
        tags.push(`[[OPTSTYLE:${m[2].toUpperCase()}:${hasU ? 1 : 0}:${hasHl ? 1 : 0}:${marked ? 1 : 0}:${sig}]]`);
        const hasBold = labelMeta.hasBold || bodyMeta.hasBold;
        if (hasBold || m[1] || m[3]) tags.push(`[[QCFMT:${m[2].toUpperCase()}:${hasBold ? 1 : 0}:${(m[1] || m[3]) ? 1 : 0}]]`);
      });
      const domMeta = summarizeRunMeta(charMeta);
      if (!optMatches.length && (domMeta.hasU || domMeta.hasHl || domMeta.marked || domMeta.sig !== 'DEFAULT|u:0|h:0')) {
        tags.push(`[[RUNSTYLE:${domMeta.hasU ? 1 : 0}:${domMeta.hasHl ? 1 : 0}:${domMeta.marked ? 1 : 0}:${domMeta.sig}]]`);
      }
      const line = buf.trim();
      return tags.length && line ? `${line} ${tags.join(' ')}` : line;
    };

    const lines = [];
    const body = doc.getElementsByTagNameNS('*', 'body')[0];
    for (const blk of body.childNodes) {
      if (blk.localName === 'p') {
        const l = await readP(blk);
        if (l) lines.push(l);
      } else if (blk.localName === 'tbl') {
        const rowsData = [];
        let hasTextInTbl = false;
        for (const tr of blk.getElementsByTagNameNS('*', 'tr')) {
          const cells = [];
          for (const tc of tr.getElementsByTagNameNS('*', 'tc')) {
            const ps = [];
            for (const p of tc.getElementsByTagNameNS('*', 'p')) { const t = await readP(p); if (t) ps.push(t); }
            if (ps.some(x => x.replace(/\[\[IMG_\d+\]\]|\[\[MARKED:[^\]]+\]\]/g, '').trim())) hasTextInTbl = true;
            cells.push(ps.join('\n'));
          }
          if (cells.some(Boolean)) rowsData.push(cells);
        }
        const plainRows = rowsData.map(r => r.map(c => String(c || '')
          .replace(/\[\[IMG_\d+\]\]/g, '')
          .replace(/\[\[(?:MARKED|OPTSTYLE|RUNSTYLE|STAR|QCFMT|QCDOCSTYLE):[^\]]+\]\]/g, '')
          .replace(/\s+/g, ' ').trim()));
        const recentDocText = lines.slice(-6).join(' ');
        const answerKeyContext = /(?:bảng\s+đáp\s+án|đáp\s*án(?:\s+(?:trắc\s+nghiệm|phần\s*[i1-3]|tham\s+khảo|tóm\s+tắt))?|answer\s*key)/i.test(recentDocText);
        const numCell = v => /^(?:câu\s*)?\d{1,3}[.)]?$/.test(String(v || '').trim());
        const letterCell = v => /^[A-D][.)]?$/.test(String(v || '').trim());
        let answerTableText = '';
        for (let ri = 0; ri + 1 < plainRows.length; ri++) {
          const top = plainRows[ri], bottom = plainRows[ri + 1];
          if (top.length >= 2 && top.length === bottom.length && top.every(numCell) && bottom.every(letterCell)) {
            answerTableText = top.map((n, j) => `${String(n).replace(/^câu\s*/i, '').replace(/[.)]$/, '')}. ${bottom[j].charAt(0).toUpperCase()}`).join(' | ');
            break;
          }
        }
        if (!answerTableText && plainRows.length >= 2 && plainRows.every(r => r.length >= 2 && numCell(r[0]) && letterCell(r[1]))) {
          answerTableText = plainRows.map(r => `${String(r[0]).replace(/^câu\s*/i, '').replace(/[.)]$/, '')}. ${r[1].charAt(0).toUpperCase()}`).join(' | ');
        }
        const isAnswerKeyTable = Boolean(answerTableText) || (answerKeyContext && plainRows.some(r => r.some(cell => /(?:^|\s)(?:câu\s*)?\d{1,3}\s*[:.)\-–]\s*[A-D](?:$|\s)/i.test(cell))));
        if (isAnswerKeyTable) {
          if (answerTableText) lines.push(answerTableText);
          else plainRows.forEach(r => { const line = r.filter(Boolean).join(' | '); if (line) lines.push(line); });
          continue;
        }
        const tfTableRows = plainRows.filter(r => /^[a-d]\s*[.)]?$/i.test(String(r[0] || '').trim()) && String(r[1] || '').trim());
        if (tfTableRows.length >= 2) {
          const inlineMarks = [];
          tfTableRows.forEach(r => {
            const lbl = String(r[0] || '').trim().toLowerCase().replace(/[.)]?$/, ')');
            const stText = String(r[1] || '').trim();
            const col2 = String(r[2] || '').trim().toUpperCase();
            const col3 = String(r[3] || '').trim().toUpperCase();
            if (/^[ĐD✓✔X]$/.test(col2) && !col3) inlineMarks.push('Đ');
            else if (/^[S✓✔X]$/.test(col3) && !col2) inlineMarks.push('S');
            else if (/^[ĐDS]$/.test(col2)) inlineMarks.push(col2 === 'S' ? 'S' : 'Đ');
            lines.push(`${lbl} ${stText}`);
          });
          if (inlineMarks.length === tfTableRows.length) {
            lines.push(inlineMarks.join(''));
          }
          continue;
        }
        const isLayoutBox = rowsData.length === 1 && rowsData[0].length <= 2 && rowsData[0].some(c => /(?:^|\n)\s*[A-Da-d]\s*[.)]/.test(c));
        if (!isLayoutBox && hasTextInTbl && rowsData.length >= 2) {
          const canvas = document.createElement('canvas');
          const cols = Math.max(...rowsData.map(r => r.length));
          const colW = Math.max(120, Math.min(260, Math.floor(780 / Math.max(1, cols))));
          const rowH = 38;
          canvas.width = cols * colW + 2; canvas.height = rowsData.length * rowH + 2;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.5; ctx.font = '600 14px Arial, sans-serif'; ctx.textBaseline = 'middle';
          rowsData.forEach((r, ri) => {
            for (let ci = 0; ci < cols; ci++) {
              const x = 1 + ci * colW, y = 1 + ri * rowH;
              ctx.strokeRect(x, y, colW, rowH);
              const val = String(r[ci] || '').replace(/\[\[IMG_\d+\]\]|\[\[MARKED:[^\]]+\]\]/g, '').replace(/\s+/g, ' ').trim();
              ctx.fillStyle = ri === 0 ? '#0f172a' : '#1e293b';
              ctx.fillText(val.slice(0, 34), x + 10, y + rowH / 2, colW - 18);
            }
          });
          const tok = `[[IMG_${++imgSeq}]]`;
          inlineImages[tok] = canvas.toDataURL('image/png');
          lines.push(tok);
        } else {
          for (const r of rowsData) for (const c of r) if (c.trim()) lines.push(c.trim());
        }
      }
    }
    const profileTags = [...documentStyleCounts.entries()].map(([color, count]) => `[[QCDOCSTYLE:${color}:${count}]]`).join(' ');
    return { text: `${lines.join('\n')}\n${profileTags}`, inlineImages, title: file.name.replace(/\.[^.]+$/, '') };
  }
  // ==================== 2. ĐỌC PDF (.PDF) + CẮT ẢNH GỐC + LỌC WATERMARK ====================
  async function readPdfOffline(file) {
    if (!window.pdfjsLib) throw new Error('Thiếu thư viện PDF.js.');
    const pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
    const inlineImages = {}, pagesText = [], pdfPageUrls = [];
    let imgSeq = 0;
    const pdfStyleCounts = new Map();

    for (let pNo = 1; pNo <= pdf.numPages; pNo++) {
      const page = await pdf.getPage(pNo);
      const vp = page.getViewport({ scale: 1.4 }); // Giảm chi phí raster/cắt vùng ảnh trên tài liệu nhiều trang.
      const pw = vp.width, ph = vp.height;
      const items = []; // { y, x, width, fontSize, val, styleTag }

      // 1. Lấy các dòng chữ theo tọa độ thực trên trang & lọc lỗi font
      const tc = await page.getTextContent();
      for (const it of tc.items) {
        const s = fixPdfFont(it.str);
        if (!s) continue;
        const [x, y] = vp.convertToViewportPoint(it.transform[4], it.transform[5]);
        if (y < ph * 0.045 || y > ph * 0.955) continue;
        const fontSize = Math.max(7, Math.hypot(Number(it.transform?.[0]) || 0, Number(it.transform?.[1]) || 0) * vp.scale, Math.abs(Number(it.height) || 0) * vp.scale);
        const width = Math.max(0, Math.abs(Number(it.width) || 0) * vp.scale);
        items.push({ y, x, width, fontSize, val: s, hasEOL: !!it.hasEOL, isText: true, styleTag: '' });
      }

      // 2. Quét ma trận biến đổi của PDF để tìm & cắt đúng vùng ảnh gốc nhúng trong trang
      const ops = await page.getOperatorList();
      const OPS = window.pdfjsLib.OPS;
      const imgBoxes = [];
      const hasOptionText = tc.items.some(it => /(?:^|\s)[A-D]\s*[.)]/i.test(String(it.str || ''))) || tc.items.some(it => /^[A-D][.)]?$/.test(String(it.str || '').trim()));
      let ctm = new Array(1, 0, 0, 1, 0, 0);
      const stack = [];
      const mul = (m1, m2) => [
        m1[0] * m2[0] + m1[2] * m2[1], m1[1] * m2[0] + m1[3] * m2[1],
        m1[0] * m2[2] + m1[2] * m2[3], m1[1] * m2[2] + m1[3] * m2[3],
        m1[0] * m2[4] + m1[2] * m2[5] + m1[4], m1[1] * m2[4] + m1[3] * m2[5] + m1[5]
      ];

      for (let i = 0; i < ops.fnArray.length; i++) {
        const fn = ops.fnArray[i], args = ops.argsArray[i];
        if (fn === OPS.save) stack.push(ctm.slice());
        else if (fn === OPS.restore && stack.length) ctm = stack.pop();
        else if (fn === OPS.transform) ctm = mul(ctm, args);
        else if (fn === OPS.constructPath && Array.isArray(args?.[1])) {
          const coords = args[1], xs = [], ys = [];
          for (let k = 0; k + 1 < coords.length; k += 2) {
            if (typeof coords[k] === 'number' && typeof coords[k + 1] === 'number') {
              const [px, py] = vp.convertToViewportPoint(ctm[0] * coords[k] + ctm[2] * coords[k + 1] + ctm[4], ctm[1] * coords[k] + ctm[3] * coords[k + 1] + ctm[5]);
              xs.push(px); ys.push(py);
            }
          }
          if (xs.length >= 2) {
            const x0 = Math.max(0, Math.min(...xs) - 16), x1 = Math.min(pw, Math.max(...xs) + 16);
            const y0 = Math.max(0, Math.min(...ys) - 16), y1 = Math.min(ph, Math.max(...ys) + 16);
            const rw = x1 - x0, rh = y1 - y0;
            // Chỉ cắt từng hình/bảng riêng lẻ, không cho gộp phình quá 24% chiều cao trang
            const maxSingleH = ph * 0.24;
            if (rw >= 135 && rh >= 62 && rw < pw * 0.82 && rh <= maxSingleH && y0 > ph * 0.06 && y1 < ph * 0.94) {
              const near = imgBoxes.find(b => !(x1 + 8 < b.x0 || x0 - 8 > b.x0 + b.rw || y1 + 8 < b.y0 || y0 - 8 > b.y0 + b.rh));
              if (near) {
                const nx0 = Math.min(near.x0, x0), ny0 = Math.min(near.y0, y0);
                const nrw = Math.max(near.x0 + near.rw, x1) - nx0;
                const nrh = Math.max(near.y0 + near.rh, y1) - ny0;
                if (nrh <= maxSingleH && nrw < pw * 0.84) {
                  near.x0 = nx0; near.y0 = ny0; near.rw = nrw; near.rh = nrh;
                }
              } else imgBoxes.push({ x0, y0, rw, rh });
            }
          }
        } else if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject) {
          const pts = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) =>
            vp.convertToViewportPoint(ctm[0] * u + ctm[2] * v + ctm[4], ctm[1] * u + ctm[3] * v + ctm[5])
          );
          const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
          const x0 = Math.max(0, Math.min(...xs)), x1 = Math.min(pw, Math.max(...xs));
          const y0 = Math.max(0, Math.min(...ys)), y1 = Math.min(ph, Math.max(...ys));
          const rw = x1 - x0, rh = y1 - y0;
          // Lọc bỏ kẻ ngang mảnh, logo mép trang, watermark nền và ảnh trùng tọa độ với vùng đã cắt
          if (rw >= 115 && rh >= 56 && rw / rh < 7 && rh / rw < 7 && rw < pw * 0.85 && rh < ph * 0.62 && y0 > ph * 0.05 && y1 < ph * 0.95) {
            const dupBox = imgBoxes.find(b => !(x1 + 12 < b.x0 || x0 - 12 > b.x0 + b.rw || y1 + 12 < b.y0 || y0 - 12 > b.y0 + b.rh));
            if (dupBox) {
              const nx0 = Math.min(dupBox.x0, x0), ny0 = Math.min(dupBox.y0, y0);
              dupBox.rw = Math.max(dupBox.x0 + dupBox.rw, x1) - nx0;
              dupBox.rh = Math.max(dupBox.y0 + dupBox.rh, y1) - ny0;
              dupBox.x0 = nx0; dupBox.y0 = ny0;
            } else {
              imgBoxes.push({ x0, y0, rw, rh });
            }
          }
        }
      }

      let pageCanvas = null, pageCtx = null;
      {
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(pw);
        canvas.height = Math.ceil(ph);
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        pageCanvas = canvas;
        pageCtx = ctx;
        pdfPageUrls.push(canvas.toDataURL('image/jpeg', 0.85));

        for (const b of imgBoxes) {
          const cut = document.createElement('canvas');
          cut.width = Math.max(1, Math.round(b.rw));
          cut.height = Math.max(1, Math.round(b.rh));
          cut.getContext('2d').drawImage(canvas, b.x0, b.y0, b.rw, b.rh, 0, 0, cut.width, cut.height);
          const url = cut.toDataURL('image/jpeg', 0.88);
          if (url.length > 900) {
            const tok = `[[IMG_${++imgSeq}]]`;
            inlineImages[tok] = url;
            items.push({ y: b.y0 + b.rh * 0.45, x: b.x0, val: ` ${tok} ` });
          }
        }
      }

      // Nhận diện màu/đường gạch chân trong PDF bằng pixel vùng chữ của từng text item.
      // Chỉ quét các trang có phương án A/B/C/D và tái sử dụng canvas đang dùng để cắt ảnh.
      if (pageCanvas && pageCtx && hasOptionText) {
        const hasMarkedPixels = (it) => {
          const w = Math.max(1, Math.min(pageCanvas.width, Math.ceil(it.width || it.fontSize * Math.max(2, it.val.length * 0.5))));
          const h = Math.max(5, Math.min(32, Math.ceil(it.fontSize || 12)));
          const left = Math.max(0, Math.min(pageCanvas.width - 1, Math.floor(it.x)));
          const top = Math.max(0, Math.min(pageCanvas.height - h, Math.floor(it.y - h * 0.88)));
          const rw = Math.max(1, Math.min(w, pageCanvas.width - left));
          if (rw < 2 || h < 4) return { color: false, underline: false };
          let data;
          try { data = pageCtx.getImageData(left, top, rw, h).data; } catch (e) { return { color: false, underline: false }; }
          let vivid = 0, underline = false;
          const vividColors = new Map();
          const rowDark = new Uint16Array(h);
          for (let yy = 0; yy < h; yy++) {
            for (let xx = 0; xx < rw; xx++) {
              const at = (yy * rw + xx) * 4;
              const r = data[at], g = data[at + 1], b = data[at + 2], a = data[at + 3];
              if (a < 90) continue;
              const max = Math.max(r, g, b), min = Math.min(r, g, b);
              const chroma = max - min;
              // Nhận cả màu nhạt/pastel và nền tô sáng; không yêu cầu màu quá bão hòa như bản cũ.
              if (chroma >= 16 && max >= 78 && min <= 248 && chroma / Math.max(max, 1) >= 0.075) {
                vivid++;
                const quantize = value => Math.max(0, Math.min(255, Math.round(value / 16) * 16));
                const key = [r, g, b].map(quantize).map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
                vividColors.set(key, (vividColors.get(key) || 0) + 1);
              }
              if (r < 82 && g < 82 && b < 82) rowDark[yy]++;
            }
          }
          const lowerStart = Math.max(0, Math.floor(h * 0.72));
          const lowerEnd = Math.min(h, Math.ceil(h * 0.98));
          const minLine = Math.max(7, Math.floor(rw * 0.22));
          for (let yy = lowerStart; yy < lowerEnd && !underline; yy++) {
            if (rowDark[yy] < minLine) continue;
            // Xác nhận có một nét ngang liên tục, tránh nhầm chân chữ đơn lẻ.
            let run = 0, best = 0;
            for (let xx = 0; xx < rw; xx++) {
              const at = (yy * rw + xx) * 4;
              if (data[at] < 82 && data[at + 1] < 82 && data[at + 2] < 82) { run++; best = Math.max(best, run); }
              else run = 0;
            }
            if (best >= minLine) underline = true;
          }
          const dominantColor = [...vividColors.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
          return { color: vivid >= Math.max(2, Math.floor(rw * h * 0.00035)), underline, colorHex: dominantColor };
        };
        for (const item of items) {
          if (!item.isText || item.width <= 0 || String(item.val || '').length > 240) continue;
          const mark = hasMarkedPixels(item);
          const profileColor = mark.color && mark.colorHex ? mark.colorHex : 'DEFAULT';
          pdfStyleCounts.set(profileColor, (pdfStyleCounts.get(profileColor) || 0) + Math.max(1, String(item.val || '').length));
          if (mark.color || mark.underline) {
            const sig = `${profileColor}|u:${mark.underline ? 1 : 0}|h:0`;
            item.styleTag = `[[RUNSTYLE:${mark.underline ? 1 : 0}:${mark.color ? 1 : 0}:1:${sig}]]`;
          }
        }
      }

      // Gom tử số & mẫu số nằm thẳng cột CHỈ KHI cả hai là biểu thức toán hợp lệ (không phải dấu +, -, = đơn lẻ hay chữ cái tiêu đề)
      items.sort((a, b) => a.y - b.y);
      const isValidFracPart = (v) => {
        const s = String(v || '').trim();
        if (!s || s.length > 14) return false;
        if (/^[+\-=×÷*/.,;:()\[\]]+$/.test(s)) return false;
        if (/^[a-d]\)$/i.test(s)) return false;
        return /^(?:\d+|[a-zA-Zπ√](?:[\d+\-a-zA-Z()√]*))$/.test(s);
      };
      const usedFrac = new Set();
      const mergedItems = [];
      for (let i = 0; i < items.length; i++) {
        if (usedFrac.has(i)) continue;
        const top = items[i];
        let botIdx = -1;
        if (isValidFracPart(top.val)) {
          for (let j = i + 1; j < items.length; j++) {
            if (usedFrac.has(j)) continue;
            const dy = items[j].y - top.y;
            if (dy > 24) break;
            if (dy >= 10 && Math.abs(items[j].x - top.x) <= 9 && isValidFracPart(items[j].val)) {
              // Kiểm tra không có dấu +, -, = nằm chen ngang cùng hàng với tử số
              const hasInlineOp = items.some((other, k) => k !== i && k !== j && Math.abs(other.y - top.y) <= 5 && Math.abs(other.x - top.x) <= 26 && /^[+\-=]$/.test(other.val.trim()));
              if (!hasInlineOp) {
                botIdx = j;
                break;
              }
            }
          }
        }
        if (botIdx !== -1) {
          usedFrac.add(botIdx);
          mergedItems.push({ y: (top.y + items[botIdx].y) * 0.5, x: Math.min(top.x, items[botIdx].x), val: `(${top.val})/(${items[botIdx].val})` });
        } else {
          mergedItems.push(top);
        }
      }
      items.length = 0;
      items.push(...mergedItems);
      // Gom dòng ổn định theo baseline; ghép các mảnh chữ bằng khoảng cách tọa độ thay vì chèn dấu cách sau từng glyph.
      const sortedItems = items.slice().sort((a, b) => a.y - b.y || a.x - b.x);
      const rows = [];
      for (const it of sortedItems) {
        let row = rows.length ? rows[rows.length - 1] : null;
        const tol = Math.max(5.5, Math.min(10, (it.fontSize || 12) * 0.48));
        if (!row || Math.abs(it.y - row.anchorY) > tol) {
          row = { anchorY: it.y, items: [] };
          rows.push(row);
        }
        row.items.push(it);
      }
      const pageLines = [];
      const flushRow = (rList) => {
        if (!rList.length) return;
        rList.sort((a, b) => a.x - b.x);
        let lineStr = '';
        for (let k = 0; k < rList.length; k++) {
          const cur = rList[k];
          const value = String(cur.val || '') + (cur.styleTag ? ` ${cur.styleTag}` : '');
          if (k === 0) { lineStr = value; continue; }
          const prev = rList[k - 1];
          const dy = cur.y - prev.y;
          // Số mũ / độ: giữ sát ký tự cơ sở.
          if (dy <= -3.5 && dy >= -9.5 && /^[0-9n+\-]+$/.test(cur.val.trim()) && cur.val.trim().length <= 4) {
            if (cur.val.trim() === '0' || cur.val.trim() === 'o') lineStr += '°' + (cur.styleTag ? ` ${cur.styleTag}` : '');
            else lineStr += `^(${cur.val.trim()})` + (cur.styleTag ? ` ${cur.styleTag}` : '');
          } else {
            const prevWidth = prev.width > 0 ? prev.width : Math.max(0, (prev.fontSize || 12) * String(prev.val || '').length * 0.5);
            const gap = cur.x - (prev.x + prevWidth);
            const explicitSpace = /\s$/.test(String(prev.val || '')) || /^\s/.test(String(cur.val || ''));
            const shortFragments = String(prev.val || '').trim().length <= 2 && String(cur.val || '').trim().length <= 2;
            const threshold = Math.max(1.1, Math.min(4.2, (Math.max(prev.fontSize || 12, cur.fontSize || 12)) * (shortFragments ? 0.20 : 0.12)));
            const prevTrim = String(prev.val || '').trim();
            const curTrim = String(cur.val || '').trim();
            const brokenDiacritic = (
              /^(?:ngh|ng|nh|ch|tr|th|ph|kh|gh|gi|qu|[bcdfghklmnpqrstvwxzđ])$/i.test(prevTrim)
              || /(?:đư|trư|như|thư|chư|khư|lư|mư|nư|sư|tư|vư|xư|bi|di|gi|ki|li|mi|ni|pi|ti|vi|qu)$/i.test(prevTrim)
            ) && /^[à-ỹ]/i.test(curTrim) && gap < Math.max(9.5, (cur.fontSize || 12) * 0.85);
            const needsSpace = !explicitSpace && !brokenDiacritic && gap > threshold;
            lineStr += (needsSpace ? ' ' : '') + value;
          }
          if (cur.hasEOL && k < rList.length - 1) lineStr += '\n';
        }
        pageLines.push(lineStr.replace(/[ \t]{2,}/g, ' ').trim());
      };
      rows.forEach(r => flushRow(r.items));
      if (pageLines.length) pagesText.push(pageLines.join('\n'));
      page.cleanup?.();
      if (pNo % 2 === 0) await new Promise(resolve => setTimeout(resolve, 0));
    }

    window.__qcLastPdfPages = pdfPageUrls;
    const profileTags = [...pdfStyleCounts.entries()].map(([color, count]) => `[[QCDOCSTYLE:${color}:${count}]]`).join(' ');
    return { text: `${pagesText.join('\n')}\n${profileTags}`, inlineImages, title: file.name.replace(/\.[^.]+$/, '') };
  }
  // ==================== 3A. TỪ ĐIỂN VIẾT TẮT FASTER_TEXT & TÁCH CÂU ====================
  const ABBR_DICT = {
    'pt': 'phương trình', 'bpt': 'bất phương trình', 'hpt': 'hệ phương trình',
    'hs': 'hàm số', 'đths': 'đồ thị hàm số', 'txđ': 'tập xác định', 'txd': 'tập xác định',
    'gtln': 'giá trị lớn nhất', 'gtnn': 'giá trị nhỏ nhất', 'ct': 'cực trị',
    'cđ': 'cực đại', 'ctiều': 'cực tiểu', 'đb': 'đồng biến', 'nb': 'nghịch biến',
    'tcđ': 'tiệm cận đứng', 'tcn': 'tiệm cận ngang', 'tcx': 'tiệm cận xiên',
    'csc': 'cấp số cộng', 'csn': 'cấp số nhân', 'nsc': 'nhiễm sắc thể', 'nst': 'nhiễm sắc thể',
    'ptđt': 'phương trình đường thẳng', 'ptdt': 'phương trình đường thẳng',
    'ptmp': 'phương trình mặt phẳng', 'ptmc': 'phương trình mặt cầu',
    'vtpt': 'vectơ pháp tuyến', 'vtcp': 'vectơ chỉ phương',
    'hh': 'hỗn hợp', 'dd': 'dung dịch', 'kt': 'kết tủa', 'spư': 'sau phản ứng', 'spu': 'sau phản ứng',
    'ptpư': 'phương trình phản ứng', 'ptpu': 'phương trình phản ứng', 'đkc': 'điều kiện chuẩn',
    'đktc': 'điều kiện tiêu chuẩn', 'kl': 'kim loại', 'pk': 'phi kim', 'oxh': 'oxi hóa',
    'dđđh': 'dao động điều hòa', 'đxc': 'điện xoay chiều', 'sđđ': 'suất điện động',
    'ptbđ': 'phương thức biểu đạt', 'ttll': 'thao tác lập luận', 'bptt': 'biện pháp tu từ', 'pcnn': 'phong cách ngôn ngữ'
  };
  const LOADED_KW_DICT = new Map();
  let kwLoaded = false;

  async function ensureFasterTextLoaded() {
    if (kwLoaded) return;
    kwLoaded = true;
    const files = ['all', 'math', 'phys', 'chem', 'bio', 'lit', 'tin', 'hist', 'geo', 'eng', 'civic'];
    for (const sub of files) {
      try {
        const res = await fetch(`./faster_text/keywords_${sub}.txt`);
        if (!res.ok) continue;
        const raw = await res.text();
        const body = (raw.match(/window\.QC_KEYWORDS\s*=\s*`([\s\S]*?)`/)?.[1] || raw);
        body.split(/\r?\n/).forEach(ln => {
          const clean = ln.trim();
          if (!clean || clean.startsWith('#')) return;
          const m = clean.match(/^(?:\[([a-z]+)\]\s*)?([^:]+):\s*(.+)$/i);
          if (m) {
            const k = m[2].trim().toLowerCase(), v = m[3].trim();
            if (k.length >= 2 && k.length <= 18 && !k.includes(' ') && v.length <= 45) {
              LOADED_KW_DICT.set(k, v);
            }
          }
        });
      } catch (e) {}
    }
  }

  function expandKeywordsAndAbbr(text) {
    return String(text || '').replace(/\b([A-Za-zÀ-Ỹà-ỹĐđ]{2,12})\b/g, (tok) => {
      const low = tok.toLowerCase();
      if (/^(hay|khi|cho|với|tại|trên|dưới|trong|ngoài|của|các|một|hai|ba|bốn|năm|sau|trước|đến|từ|về|theo|như|nên|thì|mà|để|bởi|vì|do|và|hoặc|nếu|giả|sử|tìm|tính|gọi|biết|hỏi|câu|ý|phần|đúng|sai|lớn|nhỏ|nhất|bằng|khác|thuộc|đoạn|khoảng|hàm|số|điểm|đường|mặt|hình|khối|thể|tích|diện|góc|cạnh|đáy|cao|mực|nước|bể|xả|lít|phút|giây|giờ|tháng|năm|đồng|triệu|tỷ)$/i.test(low)) return tok;
      const hit = ABBR_DICT[low];
      if (!hit) return tok;
      return tok[0] === tok[0].toUpperCase() ? (hit[0].toUpperCase() + hit.slice(1)) : hit;
    });
  }

  // Tiêu đề câu chấp nhận cả nhãn mức độ/loại câu nằm giữa số câu và dấu hai chấm.
  // Ví dụ: "Câu 9 [NB]:", "Câu 2 (Trắc nghiệm) [VD]:", "Câu 3."
  const QUESTION_HEAD_LINE_RE = /^\s*(?:Câu|Bài)\s+(\d{1,4})(?:(?:\s*\[[^\]\r\n]{1,48}\])|(?:\s*\([^()\r\n]{1,48}\))|(?:\s*<[^>\r\n]{1,48}>))*\s*[:.)\-–]\s*/i;
  const QUESTION_HEAD_SPLIT_RE = /(?=(?:^|\n)\s*(?:Câu|Bài)\s+\d{1,4}(?:(?:\s*\[[^\]\r\n]{1,48}\])|(?:\s*\([^()\r\n]{1,48}\))|(?:\s*<[^>\r\n]{1,48}>))*\s*[:.)\-–])/i;
  const QUESTION_ONE_START_RE = /(?:^|\n)\s*(?:Câu|Bài)\s+1(?:(?:\s*\[[^\]\r\n]{1,48}\])|(?:\s*\([^()\r\n]{1,48}\))|(?:\s*<[^>\r\n]{1,48}>))*\s*[:.)\-–]/i;
  const ANSWER_MARK_RE = /[*★☆✱✦✓✔☑]/;

  function summarizeRunMeta(metaList) {
    const list = (metaList || []).filter(Boolean);
    if (!list.length) return { marked: false, hasU: false, hasHl: false, hasBold: false, sig: 'DEFAULT|u:0|h:0' };
    const colorCounts = new Map();
    const highlightCounts = new Map();
    for (const meta of list) {
      const parts = String(meta.sig || 'DEFAULT|u:0|h:0').split('|');
      const color = String(parts[0] || 'DEFAULT').toUpperCase();
      if (color !== 'DEFAULT' && meta.marked) colorCounts.set(color, (colorCounts.get(color) || 0) + 1);
      const hlPart = parts.find(part => /^h:/i.test(part));
      const hl = hlPart ? hlPart.slice(2) : '0';
      if (hl && hl !== '0') highlightCounts.set(hl, (highlightCounts.get(hl) || 0) + 1);
    }
    const rankedColors = [...colorCounts.entries()].sort((a, b) => b[1] - a[1]);
    const rankedHighlights = [...highlightCounts.entries()].sort((a, b) => b[1] - a[1]);
    const dominantColor = rankedColors[0]?.[0] || 'DEFAULT';
    const dominantHighlight = rankedHighlights[0]?.[0] || '0';
    return {
      marked: list.some(m => m.marked),
      hasU: list.some(m => m.hasU),
      hasHl: list.some(m => m.hasHl),
      hasBold: list.some(m => m.hasBold),
      sig: `${dominantColor}|u:${list.some(m => m.hasU) ? 1 : 0}|h:${dominantHighlight}`
    };
  }

  function chooseUniqueMarkedOption(styles) {
    if (!Array.isArray(styles) || !styles.length) return null;
    const explicit = styles.filter(x => x.hasU || x.hasHl);
    const explicitIndexes = [...new Set(explicit.map(x => x.index))];
    if (explicitIndexes.length === 1) return explicitIndexes[0];
    if (explicitIndexes.length > 1) return null;
    const strong = styles.filter(x => x.marked);
    const strongIndexes = [...new Set(strong.map(x => x.index))];
    if (strongIndexes.length === 1) return strongIndexes[0];
    if (strongIndexes.length > 1) return null;
    if (styles.length === 1) {
      const only = styles[0];
      return only.sig && !String(only.sig).startsWith('DEFAULT') ? only.index : null;
    }
    if (styles.length < 2) return null;
    const freq = new Map();
    styles.forEach(x => freq.set(x.sig, (freq.get(x.sig) || 0) + 1));
    const unique = styles.filter(x => x.sig && x.sig !== 'DEFAULT|u:0|h:0' && freq.get(x.sig) === 1);
    return unique.length === 1 ? unique[0].index : null;
  }

  function hasStarAnswerMarker(optionText, headerText = '') {
    const s = String(optionText || '')
      .replace(/\[\[(?:MARKED|OPTSTYLE|RUNSTYLE|STAR|QCFMT|QCDOCSTYLE):[^\]]+\]\]/g, '')
      .trim();
    const h = String(headerText || '');
    return ANSWER_MARK_RE.test(h) ||
      /^[*★☆✱✦✓✔☑]\s*/.test(s) ||
      /[*★☆✱✦✓✔☑]\s*$/.test(s) ||
      /\[\[STAR:[A-D]\]\]/i.test(s);
  }

  function formatMultiClauseLines(text) {
    let s = String(text || '').trim();
    s = s.replace(/\s+(?=\(\d+\)\s+[A-ZÀ-ỸĐ])/g, '\n');
    s = s.replace(/\s+(?=[•▪➢\-–]\s+[A-ZÀ-ỸĐ])/g, '\n');
    return s;
  }

  function cleanAndMedia(raw, inlineImages, subj, preserveNewlines = false) {
    if (window.QCVnRepair) raw = window.QCVnRepair.repair(raw);
    const media = [], seenImgUrl = new Set();
    let txt = String(raw || '').replace(/\[\[IMG_\d+\]\]/g, (tok) => {
      const u = inlineImages[tok];  
      if (u && !seenImgUrl.has(u)) {
        seenImgUrl.add(u);
        media.push({ type: 'image', url: u });
      }
      return ' ';
    }).replace(/\[\[(?:MARKED|OPTSTYLE|RUNSTYLE|STAR|QCFMT|QCDOCSTYLE):[^\]]+\]\]/g, '');
    txt = txt.replace(/(?:^|\n|\s+)P\s*H\s*[ẦA]\s*N\s*(?:I(?:\s*I){0,2}|I\s*V|[1-4])\b[\s\S]*$/i, '');
    txt = txt.replace(/(?:^|\n|\s+)T\s*h\s*í\s+s\s*i\s*n\s*h\s+t\s*r\s*ả\s+l\s*ờ\s*i[\s\S]*$/i, '');
    // Chỉ khôi phục ngoặc [a; b) khi đứng sau từ khóa khoảng/đoạn, tuyệt đối không chèn vào trong tọa độ A(2; -1; 4)
    txt = txt.replace(/\b(đoạn|trên|∈)\s+(\d+(?:[.,]\d+)?\s*;\s*\d+(?:[.,]\d+)?)\)/gi, '$1 [$2)');
    // Sửa lỗi PDF đảo dấu chấm phẩy trong tọa độ: (a b c; ; ) -> (a; b; c)
    txt = txt.replace(/\(\s*([a-zA-Z0-9+\-−]+)\s+([a-zA-Z0-9+\-−]+)\s+([a-zA-Z0-9+\-−]+)\s*;\s*;\s*\)/g, '($1; $2; $3)');
    // Tách trả lại 2 hàng bảng số liệu bị nhận nhầm thành phân số: (0 6 18 6 0)/(3 6 12 6 3)
    txt = txt.replace(/\(\s*((?:\d+(?:[.,]\d+)?\s+){2,}\d+(?:[.,]\d+)?)\s*\)\s*\/\s*\(\s*((?:\d+(?:[.,]\d+)?\s+){2,}\d+(?:[.,]\d+)?)\s*\)/g, '\n$1\n$2');
    txt = txt.replace(/\?\s+(?:\d{1,2}\s+){1,}\d{1,2}\s*$/, '?');
    if (preserveNewlines) {
      txt = txt.split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).filter(Boolean).join('\n');
    } else {
      txt = txt.replace(/\s+/g, ' ').trim();
    }
    txt = txt.replace(/\b(\d+)\s+o\b/g, '$1°');
    txt = txt.replace(/\b(sin|cos|tan|cot)\s+([2-9])\s*([a-zA-Zαβγφθ])/gi, '($1)^($2) $3');
    txt = txt.replace(/\b([xyzat])\s+([2-9])\b/g, '($1)^($2)');
    txt = txt.replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/\s*;\s*/g, '; ');
    txt = txt.replace(/\blog\s*\(([^()]+)\)\s*([≤≥<>]=?)\s*log\s*\(([^()]+)\)([\s\S]*?)(\(\d+\)\/\(\d+\)|\d+)\s+(\(\d+\)\/\(\d+\)|\d+)\s*$/gi,
      (_, a, op, b, mid, base1, base2) => `log_${base1}(${a}) ${op} log_${base2}(${b})${mid}`
    );
    txt = txt.replace(/\blog\s*\(([^()]+)\)([\s\S]*?)(\(\d+\)\/\(\d+\))\s*$/gi,
      (_, a, mid, base1) => `log_${base1}(${a})${mid}`
    );
    txt = expandKeywordsAndAbbr(txt);
    txt = txt.replace(/(^|[.?!:]\s+|\n)([a-zà-ỹđ])/g, (_, p1, p2) => p1 + p2.toUpperCase());
    if (typeof window.__qcNormalizeMathChemText === 'function') {
      const safeSubj = (!subj || subj === 'auto') ? 'math' : subj;
      txt = txt.split('\n').map(line => window.__qcNormalizeMathChemText(line, safeSubj)).join('\n');
    }
    if (preserveNewlines) txt = formatMultiClauseLines(txt);
    return { text: txt.trim(), media };
  }

  function splitExamOffline(rawText, inlineImages, fallbackTitle) {
    const text = String(rawText || '').replace(/\r/g, '');
    const subj = typeof window.__qcDetectSubjectFromText === 'function' ? window.__qcDetectSubjectFromText(text) : 'auto';

    // Tách riêng: (1) Bảng đáp án đầu file trước Câu 1, (2) Phần thân đề, (3) Bảng đáp án/Lời giải cuối file
    const firstQIdx = text.search(QUESTION_ONE_START_RE);
    const preHeadText = firstQIdx > 0 ? text.slice(0, firstQIdx) : '';
    const mainAndTail = firstQIdx >= 0 ? text.slice(firstQIdx) : text;

    const parts = mainAndTail.split(/(-{3,}\s*Hết\s*-{3,}|(?:^|\n)\s*(?:BẢNG\s+(?:ĐÁP\s+ÁN|TRẢ\s+LỜI)(?:\s+(?:TRẮC\s+NGHIỆM|THAM\s+KHẢO))?|ĐÁP\s*ÁN(?:\s+(?:TRẮC\s+NGHIỆM|ĐÚNG\s*\/?\s*SAI|TỰ\s*LUẬN|TRẢ\s+LỜI\s+NGẮN|PHẦN\s*(?:I{1,3}|[1-3])|CHI\s+TIẾT|THAM\s+KHẢO|TÓM\s+TẮT|NHANH|CỦA\s+ĐỀ|TỪ\s+CÂU\s+\d+(?:\s+ĐẾN\s+CÂU\s+\d+)?))?|ĐÁP\s*ÁN\s*(?:VÀ|&)\s*(?:LỜI\s+GIẢI|HƯỚNG\s+DẪN\s+GIẢI)|ANSWER\s*KEY|KEY\s*ANSWERS|HƯỚNG\s+DẪN\s+GIẢI|LỜI\s+GIẢI\s+CHI\s+TIẾT)\s*[:\-–]?\s*(?=\n|$))/i);
    const bodyText = (preHeadText ? preHeadText.replace(/(?:^|\n)[^\n]*\b1\s*[:.\-–)]\s*(?:[A-D]|[ĐSTF]{4}|[\-0-9.,\/]+)[\s\S]*$/i, '') + '\n' : '') + (parts[0] || '');
    const keyText = [preHeadText, ...parts.slice(1)].filter(Boolean).join('\n');

    // Tự động phân loại mức độ tư duy (nb: Nhận biết, th: Thông hiểu, vd: Vận dụng)
    const detectQuestionLevel = (prompt, opts = [], qType = 'multiple') => {
      const full = [prompt, ...opts].join(' ').toLowerCase();
      if (/(?:có bao nhiêu phát biểu|có bao nhiêu nhận định|có bao nhiêu mệnh đề|tham số\s*m|giá trị lớn nhất|giá trị nhỏ nhất|thực tế|bài toán|tối ưu|tổng tất cả các nghiệm|lãi suất|diện tích hình phẳng|thể tích khối tròn xoay|bài học kinh nghiệm)/i.test(full)) return 'vd';
      if (qType === 'short') return 'vd';
      if (qType === 'truefalse') return /(?:tính|tìm|sau\s+\d+|tại\s+t\s*=|hàm\s+số|đồ\s+thị)/i.test(full) ? 'vd' : 'th';
      if (/(?:tính\s+(?:giá\s+trị|tổng|tích|diện\s+tích|thể\s+tích|xác\s+suất|khối\s+lượng|nồng\s+độ|công\s+suất|tần\s+số)|giải\s+thích|nguyên\s+nhân|ý\s+nghĩa|vai\s+trò|điểm\s+khác\s+biệt|so\s+sánh|dựa\s+vào\s+(?:bảng|sơ\s+đồ|biểu\s+đồ|đoạn)|nghiệm\s+của\s+phương\s+trình|đạo\s+hàm\s+của|nguyên\s+hàm\s+của)/i.test(full)) return 'th';
      return 'nb';
    };

    // Phân vùng keyText theo từng Phần (I: Trắc nghiệm, II: Đúng/Sai, III: Trả lời ngắn) để không đè số câu
    const mcqKey = {}, tfKey = {}, shortKey = {};
    let keyPart = 'multiple';
    for (const kSec of keyText.split(/(?=(?:^|\n|\s{2,})(?:PHẦN|Phần)\s*(?:I{1,3}|[1-3])\b)/i)) {
      const keyHeadingContext = kSec.slice(0, 180);
      if (/(?:^|\b)(?:PHẦN|Phần)\s*(?:III|3)\b/i.test(keyHeadingContext)) keyPart = 'short';
      else if (/(?:^|\b)(?:PHẦN|Phần)\s*(?:II|2)\b/i.test(keyHeadingContext)) keyPart = 'truefalse';
      else if (/(?:^|\b)(?:PHẦN|Phần)\s*(?:I|1)\b/i.test(keyHeadingContext)) keyPart = 'multiple';

      // Chỉ lấy đáp án dạng bảng tóm tắt ("1) A", "1. A") hoặc dòng kết luận ("Chọn A", "Đáp án: A"), tránh bắt nhầm số thứ tự trong lời giải
      const summaryZone = kSec.split(/(?:^|\n)\s*Câu\s+1(?:(?:\s*\[[^\]\r\n]{1,48}\])|(?:\s*\([^()\r\n]{1,48}\)))*\s*[:.)\-–]/i)[0] || '';
      if (keyPart === 'multiple') {
        const putMcqKey = (n, letter) => {
          const idx = String(letter || '').toUpperCase().charCodeAt(0) - 65;
          if (Number.isInteger(+n) && +n > 0 && idx >= 0 && idx <= 3 && !(+n in mcqKey)) mcqKey[+n] = idx;
        };
        // Bảng đáp án hai dòng phải được xử lý trước để không ghép nhầm số ở dòng 1 với chữ ở dòng 2.
        const keyLines = summaryZone.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
        const isNumberRow = line => /^[\d\s|,;.:()]+$/.test(line) && (line.match(/\d{1,3}/g) || []).length >= 2;
        const isLetterRow = line => /^[A-Da-d\s|,;.:()]+$/.test(line) && (line.match(/[A-D]/gi) || []).length >= 2;
        for (let li = 0; li + 1 < keyLines.length; li++) {
          if (!isNumberRow(keyLines[li]) || !isLetterRow(keyLines[li + 1])) continue;
          const ns = keyLines[li].match(/\d{1,3}/g) || [];
          const as = keyLines[li + 1].match(/[A-D]/gi) || [];
          if (ns.length === as.length) ns.forEach((n, j) => putMcqKey(n, as[j]));
        }
        // Dạng phổ biến: "1. A", "Câu 2: B", "3-C" và bảng rút gọn "1A 2B 3C".
        for (const m of summaryZone.matchAll(/(?:^|[\s|;,])(?:Câu\s*)?(\d{1,3})\s*(?:(?:[:.=\-–)]\s*)|\s*)?([A-D])(?=$|[\s|;,])/gi)) putMcqKey(m[1], m[2]);
        for (const qSeg of kSec.split(QUESTION_HEAD_SPLIT_RE)) {
          const qm = qSeg.match(/^\s*Câu\s+(\d+)(?:(?:\s*\[[^\]\r\n]{1,48}\])|(?:\s*\([^()\r\n]{1,48}\)))*\s*[:.)\-–]\s*([\s\S]*)/i);
          if (!qm) continue;
          const n = +qm[1];
          const ansM = qm[2].match(/(?:Chọn|Đáp\s*án)\s*[:.\-–]?\s*([A-D])\b/i) || qm[2].match(/^([A-D])\b/);
          if (ansM && !(n in mcqKey)) mcqKey[n] = ansM[1].toUpperCase().charCodeAt(0) - 65;
        }
      } else if (keyPart === 'truefalse') {
        const normDS = (raw) => [...String(raw || '').replace(/\u00D0/g, 'Đ').replace(/\u00F0/g, 'đ').replace(/[^ĐđÐðSs]/g, '')]
          .map(c => c.toLocaleUpperCase('vi-VN') === 'Đ');
        for (const m of summaryZone.matchAll(/(?:^|[\s|;])(?:Câu\s*)?(\d{1,3})\s*[:.\-–)]\s*([ĐđÐðSs](?:[\s,;|/\-]*[ĐđÐðSs]){3})(?![a-zA-ZÀ-ỹ0-9])/g)) {
          const n = +m[1];
          if (!(n in tfKey)) tfKey[n] = normDS(m[2]);
        }
        for (const qSeg of kSec.split(QUESTION_HEAD_SPLIT_RE)) {
          const qm = qSeg.match(/^\s*Câu\s+(\d+)(?:(?:\s*\[[^\]\r\n]{1,48}\])|(?:\s*\([^()\r\n]{1,48}\)))*\s*[:.)\-–]\s*([\s\S]*)/i);
          if (!qm) continue;
          const n = +qm[1];
          const tfM = qm[2].match(/(?:^|[\s:.\-–)])([ĐđÐðSs](?:[\s,;|/\-]*[ĐđÐðSs]){3})(?![a-zA-ZÀ-ỹ0-9])/);
          if (tfM && !(n in tfKey)) {
            tfKey[n] = normDS(tfM[1]);
          } else if (!(n in tfKey)) {
            // Bắt dạng lời giải từng ý: "a) Đúng ... b) Sai ... c) Đúng ... d) Sai"
            const perSt = [null, null, null, null];
            for (const sm of qm[2].matchAll(/(?:^|\n|\s+)([a-dA-D])\s*[.)]\s*[^\n]{0,140}?\b(Đúng|Sai)\b/gi)) {
              const idxSt = sm[1].toLowerCase().charCodeAt(0) - 97;
              if (idxSt >= 0 && idxSt < 4 && perSt[idxSt] === null) perSt[idxSt] = sm[2].toLowerCase() === 'đúng';
            }
            if (perSt.filter(x => x !== null).length >= 2) tfKey[n] = perSt.map(Boolean);
          }
        }
      } else if (keyPart === 'short') {
        for (const m of summaryZone.matchAll(/(?:^|[\s|;])(?:Câu\s*)?(\d{1,2})\s*[:.\-–)]\s*([\-−+]?\d+(?:[.,\/]\d+)?)(?=\s|$|[|;])/g)) {
          const n = +m[1];
          if (!(n in shortKey)) shortKey[n] = m[2].replace('−', '-').trim();
        }
        for (const qSeg of kSec.split(QUESTION_HEAD_SPLIT_RE)) {
          const qm = qSeg.match(/^\s*Câu\s+(\d+)(?:(?:\s*\[[^\]\r\n]{1,48}\])|(?:\s*\([^()\r\n]{1,48}\)))*\s*[:.)\-–]\s*([\s\S]*)/i);
          if (!qm) continue;
          const n = +qm[1];
          const shM = qm[2].match(/(?:Đáp\s*án|ĐS|KQ)\s*[:.\-–]?\s*([\-−+]?\d+(?:[.,\/]\d+)?)/i) || qm[2].match(/^([\-−+]?\d+(?:[.,\/]\d+)?)\s*(?:\n|$)/);
          if (shM && !(n in shortKey)) shortKey[n] = shM[1].replace('−', '-').trim();
        }
      }
    }
    const expByPart = { multiple: {}, truefalse: {}, short: {} };
    let curPart = 'multiple';
    for (const seg of keyText.split(/(?=(?:^|\n|\s{2,})(?:Phần\s*(?:I{1,3}|[123])\b|Câu\s+\d+(?:(?:\s*\[[^\]\r\n]{1,48}\])|(?:\s*\([^()\r\n]{1,48}\)))*\s*[:.)\-–]))/i)) {
      if (/Phần\s*III\b|Phần\s*3\b/i.test(seg)) { curPart = 'short'; continue; }
      if (/Phần\s*II\b|Phần\s*2\b/i.test(seg)) { curPart = 'truefalse'; continue; }
      if (/Phần\s*I\b|Phần\s*1\b/i.test(seg)) { curPart = 'multiple'; continue; }
      const hm = seg.match(/^\s*Câu\s+(\d+)(?:(?:\s*\[[^\]\r\n]{1,48}\])|(?:\s*\([^()\r\n]{1,48}\)))*\s*[:.)\-–]\s*([\s\S]*)/i);
      if (hm) {
        let sol = hm[2].trim();
        const cutSol = sol.search(/(?:Phương\s*pháp|Cách\s*giải|Lời\s*giải|Hướng\s*dẫn\s*giải)\s*[:.]/i);
        if (cutSol !== -1) sol = sol.slice(cutSol).trim();
        expByPart[curPart][+hm[1]] = sol;
      }
    }

    const sectionChunks = bodyText.split(/(?=(?:^|\n)\s*(?:PHẦN|Phần)\s*(?:I{1,3}|IV|[1-4])\b)/i);
    const taggedBlocks = [];
    let currentSectionType = 'auto';
    for (const sec of sectionChunks) {
      if (/^\s*(?:PHẦN|Phần)\s*(?:IV|4)\b/i.test(sec) || /tự\s*luận/i.test(sec.slice(0, 80))) currentSectionType = 'essay';
      else if (/^\s*(?:PHẦN|Phần)\s*(?:III|3)\b/i.test(sec) || /trả\s*lời\s*ngắn/i.test(sec.slice(0, 80))) currentSectionType = 'short';
      else if (/^\s*(?:PHẦN|Phần)\s*(?:II|2)\b/i.test(sec) || /đúng\s*sai/i.test(sec.slice(0, 80))) currentSectionType = 'truefalse';
      else if (/^\s*(?:PHẦN|Phần)\s*(?:I|1)\b/i.test(sec) || /nhiều\s*phương\s*án/i.test(sec.slice(0, 80))) currentSectionType = 'multiple';

      const fixedSec = sec
        .replace(/((?:\[\[IMG_\d+\]\]\s*)+)(?=\n?\s*(?:Câu|Bài)\s+\d+(?:(?:\s*\[[^\]\r\n]{1,48}\])|(?:\s*\([^()\r\n]{1,48}\))|(?:\s*<[^>\r\n]{1,48}>))*\s*[:.)\-–])/gi, '\n$1\n')
        .replace(/\n((?:\[\[IMG_\d+\]\]\s*)+)\n(\s*(?:Câu|Bài)\s+\d+(?:(?:\s*\[[^\]\r\n]{1,48}\])|(?:\s*\([^()\r\n]{1,48}\))|(?:\s*<[^>\r\n]{1,48}>))*\s*[:.)\-–]\s*)/gi, '\n$2$1 ');
      const qBlocks = fixedSec.split(QUESTION_HEAD_SPLIT_RE).map(b => b.trim()).filter(b => QUESTION_HEAD_LINE_RE.test(b));
      for (const qb of qBlocks) taggedBlocks.push({ blk: qb, secHint: currentSectionType });
    }

    const questions = [];

    taggedBlocks.forEach(({ blk, secHint }, idx) => {
      const hm = blk.match(QUESTION_HEAD_LINE_RE);
      const qNum = hm ? +hm[1] : idx + 1;
      let rest = hm ? blk.slice(hm[0].length).trim() : blk;
      rest = rest.replace(/(?:^|\n|\s+)(?:PHẦN|Phần)\s*(?:I{1,3}|IV|[1-4])\b[\s\S]*$/i, '').trim();
      let inlineExp = '';
      const expM = rest.match(/(?:^|\n)\s*(?:Lời\s+giải|Hướng\s+dẫn|Giải)\s*[:.\-–]\s*/i);
      if (expM) { inlineExp = rest.slice(expM.index + expM[0].length).trim(); rest = rest.slice(0, expM.index).trim(); }
      const optStyles = [...blk.matchAll(/\[\[OPTSTYLE:([A-D]):([01]):([01]):([01]):([^\]]+)\]\]/g)].map(m => ({
        index: m[1].charCodeAt(0) - 65, letter: m[1], hasU: m[2] === '1', hasHl: m[3] === '1', marked: m[4] === '1', sig: m[5]
      }));
      const formatStyles = [...blk.matchAll(/\[\[QCFMT:([A-D]):([01]):([01])\]\]/g)].map(m => ({
        index: m[1].charCodeAt(0) - 65, hasBold: m[2] === '1', star: m[3] === '1'
      }));
      const getCleanExp = (qType) => {
        let rawExp = inlineExp || (expByPart[qType] && expByPart[qType][qNum]) || '';
        rawExp = rawExp
          .replace(/(?:\b[\d+\-−=⇒⇔]\s+){4,}[\d+\-−=⇒⇔]?\b/g, ' ')
          .replace(/(?:Chọn|Đáp\s*án)\s*[A-D]\b[\s\S]*$/i, '')
          .replace(/\s+[A-Z0-9]{1,2}\s+[A-D]\.\s*$/, '.')
          .replace(/(\d),\s+(\d)/g, '$1,$2')
          .replace(/\b([QSuvx])\s+(\d)\b/g, '$1_$2')
          .replace(/\s{2,}/g, ' ')
          .trim();
        const cleaned = cleanAndMedia(rawExp, {}, subj).text;
        // Rút gọn lời giải dài: giữ câu Phương pháp + câu kết luận/tính toán cuối
        if (cleaned.length > 260) {
          const sents = cleaned.split(/(?<=[.?!])\s+/).map(s => s.trim()).filter(Boolean);
          const methodSent = sents.find(s => /^Phương\s*pháp\s*:/i.test(s));
          const finalSent = [...sents].reverse().find(s => /(?:Vậy|Do\s*đó|Suy\s*ra|Kết\s*luận|=)/i.test(s) && s !== methodSent) || sents[sents.length - 1];
          const compact = [methodSent, finalSent].filter(Boolean).join(' ');
          if (compact.length >= 35) return compact;
        }
        return cleaned;
      };
      const explanation = getCleanExp('multiple');

      const hasLowerTf = /(?:^|\n|\s+)a\s*[.):\-–]\s+/.test(rest) && /(?:^|\n|\s+)b\s*[.):\-–]\s+/.test(rest);
      const hasUpperParenTf = (secHint === 'truefalse') && /(?:^|\n|\s+)A\s*[.):\-–]\s+/.test(rest) && /(?:^|\n|\s+)B\s*[.):\-–]\s+/.test(rest);
      const tfRegexStart = hasLowerTf ? /(?:^|\n|\s+)a\s*[.):\-–]\s+/ : (hasUpperParenTf ? /(?:^|\n|\s+)A\s*[.):\-–]\s+/ : /(?:^|\n)\s*a\s*[.):\-–]\s+/);
      const tfRegexSplit = hasLowerTf ? /(?:^|\n|\s+)[a-d]\s*[.):\-–]\s+/ : (hasUpperParenTf ? /(?:^|\n|\s+)[A-D]\s*[.):\-–]\s+/ : /(?:^|\n)\s*[a-d]\s*[.):\-–]\s+/);
      const tfM = rest.match(tfRegexStart);
      if (tfM && (hasLowerTf || hasUpperParenTf || /(?:^|\n)\s*b\s*[.):\-–]\s+/.test(rest))) {
        let rawPrompt = rest.slice(0, tfM.index).replace(/(?:^|\n)\s*(?:Đáp\s*án|Lời\s*giải|Hướng\s*dẫn)\s*[:.\-–]?\s*$/i, '').trim();
        let tfBody = rest.slice(tfM.index);
        let inlineTfArr = null;
        const inlineTfM = tfBody.match(/(?:^|\n)\s*(?:Đáp\s*án\s*[:.\-–]?\s*)?([ĐđÐðSs](?:[\s,;|/\-]*[ĐđÐðSs]){3})\s*(?:\[\[[^\]]+\]\])*\s*$/);
        if (inlineTfM) {
          inlineTfArr = [...inlineTfM[1].replace(/\u00D0/g, 'Đ').replace(/\u00F0/g, 'đ').replace(/[^ĐđSs]/g, '')]
            .map(c => c.toLocaleUpperCase('vi-VN') === 'Đ');
          tfBody = tfBody.slice(0, inlineTfM.index).trim();
        }
        const stParts = tfBody.split(tfRegexSplit).map(s => s.trim()).filter(Boolean).slice(0, 4);
        if (stParts.length >= 2) {
          const tfDecision = window.QCImportPY4 && typeof window.QCImportPY4.resolve === 'function'
            ? window.QCImportPY4.resolve({ questionType: 'truefalse', questionNumber: qNum, legacyKey: inlineTfArr || tfKey[qNum] || null, keyText, documentText: text })
            : { status: 'error', error: 'Không tải được bộ phân tích PY4.' };
          const hasTfAns = tfDecision.status === 'found' && Array.isArray(tfDecision.answer) && tfDecision.answer.length === 4;
          const kArr = hasTfAns ? tfDecision.answer : [false, false, false, false];
          const statements = stParts.map((sp, j) => {
            const st = cleanAndMedia(sp, inlineImages, subj, true);
            return { text: st.text, correct: Boolean(kArr[j]), media: st.media };
          });
          // Loại bỏ các dòng gạch đầu dòng (- / •) ở cuối đề bài nếu nội dung đã lặp lại trong các ý a, b, c, d
          const normKey = s => String(s || '').toLowerCase().replace(/^[\s\-–—•▪➢*+a-d.)]+/i, '').replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 45);
          const stKeys = statements.map(st => normKey(st.text)).filter(k => k.length >= 8);
          if (stKeys.length >= 2) {
            const pLines = rawPrompt.split('\n');
            while (pLines.length > 1) {
              const lastLine = pLines[pLines.length - 1].trim();
              if (!/^[\-–—•▪➢*+]/.test(lastLine)) break;
              const lk = normKey(lastLine);
              if (lk.length >= 8 && stKeys.some(sk => sk.startsWith(lk.slice(0, 25)) || lk.startsWith(sk.slice(0, 25)))) {
                pLines.pop();
              } else break;
            }
            rawPrompt = pLines.join('\n').trim();
          }
          const pr = cleanAndMedia(rawPrompt, inlineImages, subj, true);
          const qObj = { type: 'truefalse', level: detectQuestionLevel(pr.text, statements.map(s => s.text), 'truefalse'), prompt: pr.text, statements, explanation: getCleanExp('truefalse'), missingAnswer: !hasTfAns, answerDetectionStatus: tfDecision.status, answerDetectionSource: tfDecision.evidence || '', answerDetectionError: tfDecision.error || '' };
          if (pr.media.length) { qObj.media = pr.media[0]; qObj.mediaItems = pr.media; }
          questions.push(qObj);
          return;
        }
      }

      const optionHeaderRegex = /(?:^|\n|\s+)([*★☆✱✦✓✔☑]\s*)?([A-D])\s*([*★☆✱✦✓✔☑]?)\s*[.)]\s*([*★☆✱✦✓✔☑]?)(?=\S)/g;
      const optionHeaders = [...rest.matchAll(optionHeaderRegex)];
      if (optionHeaders.length >= 2 && optionHeaders[0][2].toUpperCase() === 'A' && optionHeaders.some(m => m[2].toUpperCase() === 'B')) {
        const firstHeader = optionHeaders[0];
        const pr = cleanAndMedia(rest.slice(0, firstHeader.index), inlineImages, subj);
        const rawOpts = optionHeaders.slice(0, 4).map((m, i, arr) => {
          const begin = m.index + m[0].length;
          const finish = i + 1 < arr.length ? arr[i + 1].index : rest.length;
          return { text: rest.slice(begin, finish).trim(), header: m[0], letter: m[2].toUpperCase(), headerMarked: Boolean(m[1] || m[3] || m[4]) };
        });
        if (rawOpts.length >= 2) {
          const options = [], optionMedia = [];
          rawOpts.forEach((entry) => {
            let cleanRaw = entry.text
              .replace(/^\s*[*★☆✱✦✓✔☑]\s*/, '')
              .replace(/[*★☆✱✦✓✔☑]\s*$/, '')
              .replace(/\[\[STAR:[A-D]\]\]/gi, '');
            const o = cleanAndMedia(cleanRaw, inlineImages, subj);
            options.push(o.text || (o.media.length ? 'Hình ảnh' : ''));
            optionMedia.push(o.media[0] || { type: 'none', url: '' });
          });

          const perOptStyles = rawOpts.map((entry, index) => {
            const letter = entry.letter || String.fromCharCode(65 + index);
            const parsed = optStyles.filter(x => x.letter === letter);
            const fmt = formatStyles.filter(x => x.index === index || x.index === letter.charCodeAt(0) - 65);
            const runTags = [...(String(entry.header || '') + '\n' + String(entry.text || '')).matchAll(/\[\[RUNSTYLE:([01]):([01]):([01]):([^\]]+)\]\]/g)];
            const runTagStyles = runTags.map(m => ({ hasU: m[1] === '1', hasHl: m[2] === '1', marked: m[3] === '1', sig: m[4] }));
            const runColorCounts = new Map();
            runTagStyles.forEach(item => {
              const color = String(item.sig || '').split('|')[0].toUpperCase();
              if (item.marked && color && color !== 'DEFAULT') runColorCounts.set(color, (runColorCounts.get(color) || 0) + 1);
            });
            const dominantRunColor = [...runColorCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
            const runStyle = runTagStyles.find(item => dominantRunColor && String(item.sig || '').split('|')[0].toUpperCase() === dominantRunColor) || runTagStyles[0] || {};
            const inlineStars = hasStarAnswerMarker(entry.text, entry.header);
            const style = parsed[0] || runStyle;
            return {
              index, letter,
              hasU: parsed.some(x => x.hasU) || runTagStyles.some(item => item.hasU),
              hasHl: parsed.some(x => x.hasHl) || runTagStyles.some(item => item.hasHl),
              marked: parsed.some(x => x.marked) || runTagStyles.some(item => item.marked),
              hasBold: fmt.some(x => x.hasBold), star: inlineStars || fmt.some(x => x.star),
              headerMarked: entry.headerMarked,
              sig: style.sig || 'DEFAULT|u:0|h:0'
            };
          });
          const decision = window.QCImportPY4 && typeof window.QCImportPY4.resolve === 'function'
            ? window.QCImportPY4.resolve({
                questionType: 'multiple', questionNumber: qNum, options, optionStyles: perOptStyles,
                keyText, documentText: text, legacyKey: (qNum in mcqKey) ? mcqKey[qNum] : null
              })
            : { status: 'error', error: 'Không tải được bộ phân tích PY4.' };
          const hasMcqAns = decision.status === 'found' && Number.isInteger(decision.answer);
          const ans = hasMcqAns && decision.answer >= 0 && decision.answer < options.length ? decision.answer : 0;
          const qObj = { type: 'multiple', level: detectQuestionLevel(pr.text, options, 'multiple'), prompt: pr.text, options, answer: ans, explanation, missingAnswer: !hasMcqAns, answerDetectionStatus: decision.status, answerDetectionSource: decision.evidence || '', answerDetectionError: decision.error || '' };
          if (pr.media.length) { qObj.media = pr.media[0]; qObj.mediaItems = pr.media; }
          else if (/(?:như\s+hình|hình\s+(?:vẽ|bên|dưới|sau|minh\s+họa)|đồ\s+thị\s+(?:sau|bên|trong\s+hình)|bảng\s+(?:biến\s+thiên|xét\s+dấu|số\s+liệu)|sơ\s+đồ|biểu\s+đồ)/i.test(pr.text)) {
            qObj.needImage = true;
          }
          if (optionMedia.some(m => m.type === 'image')) qObj.optionMedia = optionMedia;
          questions.push(qObj);
          return;
        }
      }

      let inlineShortAns = '';
      const restCleanForAns = rest.replace(/\u00A0/g, ' ').replace(/\[\[(?:MARKED|OPTSTYLE|RUNSTYLE|STAR|QCFMT|QCDOCSTYLE):[^\]]+\]\]/g, '').trim();
      const inlineShortM = restCleanForAns.match(/(?:^|\n|\s+)(?:ĐÁP\s*ÁN|ĐS|KQ|KẾT\s*QUẢ)\s*[:.\-–]?\s*([\-−+]?\d+(?:[.,\/]\d+)?)\b[^\n]{0,18}$/i)
        || (secHint === 'short' ? restCleanForAns.match(/\n\s*([\-−+]?\d+(?:[.,\/]\d+)?)\b[^\n]{0,18}$/) : null);
      if (inlineShortM) {
        inlineShortAns = inlineShortM[1].replace('−', '-').trim();
        rest = rest.replace(/\u00A0/g, ' ')
                   .replace(/(?:^|\n|\s+)(?:ĐÁP\s*ÁN|ĐS|KQ|KẾT\s*QUẢ)\s*[:.\-–]?\s*[\-−+]?\d+(?:[.,\/]\d+)?\b[^\n]*$/i, '')
                   .replace(/\n\s*[\-−+]?\d+(?:[.,\/]\d+)?\b[^\n]*$/, '').trim();
      }
      let inlineEssayAns = '';
      const essayAnsM = rest.match(/(?:^|\n)\s*(?:Đáp\s*án|Trả\s*lời|Gợi\s*ý\s*(?:trả\s*lời|chấm)?)\s*[:.\-–]\s*([\s\S]*)$/i);
      if (essayAnsM && !inlineShortAns) {
        inlineEssayAns = essayAnsM[1].trim();
        rest = rest.slice(0, essayAnsM.index).trim();
      }
      const pr = cleanAndMedia(rest, inlineImages, subj);
      const ansShort = inlineShortAns || shortKey[qNum] || '';
      const isShortSec = secHint === 'short';
      const qType = (ansShort || isShortSec) ? 'short' : 'essay';
      const shortDecision = qType === 'short'
        ? (window.QCImportPY4 && typeof window.QCImportPY4.resolve === 'function'
            ? window.QCImportPY4.resolve({ questionType: 'short', questionNumber: qNum, legacyKey: ansShort || null, keyText, documentText: text })
            : { status: 'error', error: 'Không tải được bộ phân tích PY4.' })
        : { status: 'not_applicable' };
      const finalAns = qType === 'short'
        ? (shortDecision.status === 'found' ? String(shortDecision.answer || '') : ansShort)
        : cleanAndMedia(inlineEssayAns || inlineExp || (expByPart.essay && expByPart.essay[qNum]) || '', inlineImages, subj, true).text;
      const qObj = { type: qType, level: detectQuestionLevel(pr.text, [], qType), prompt: pr.text, answer: finalAns, explanation: qType === 'essay' ? '' : getCleanExp(qType), missingAnswer: qType === 'short' && !finalAns, answerDetectionStatus: qType === 'short' ? shortDecision.status : 'not_applicable', answerDetectionSource: shortDecision.evidence || '', answerDetectionError: shortDecision.error || '' };
      if (pr.media.length) { qObj.media = pr.media[0]; qObj.mediaItems = pr.media; }
      questions.push(qObj);
    });

    // Trích xuất tiêu đề đề thi & thông tin mô tả từ phần đầu văn bản
    const headLines = bodyText.split('\n').map(l => l.replace(/\[\[IMG_\d+\]\]|\[\[MARKED:[^\]]+\]\]/g, '').trim()).filter(Boolean).slice(0, 8);
    let detectedTitle = '';
    const descParts = [];
    for (const ln of headLines) {
      if (/^Câu\s+\d+/i.test(ln)) break;
      if (!detectedTitle && /(?:ĐỀ\s*(?:THI|KIỂM\s*TRA|KHẢO\s*SÁT|ÔN\s*TẬP|MINH\s*HỌA|CHÍNH\s*THỨC)|KIỂM\s*TRA\s*(?:GIỮA|CUỐI|ĐỊNH\s*KỲ))/i.test(ln) && ln.length <= 130) {
        detectedTitle = ln.replace(/\s{2,}/g, ' ').trim();
      } else if (/(?:Môn|Thời\s*gian|Mã\s*đề|Năm\s*học|SỞ\s*GD|TRƯỜNG\s*THPT)/i.test(ln) && ln.length <= 110) {
        descParts.push(ln.replace(/\s{2,}/g, ' ').trim());
      }
    }
    const cleanFallback = String(fallbackTitle || 'Đề tách Offline').replace(/[-_]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
    const rawTitle = detectedTitle || cleanFallback;
    const finalTitle = /^ĐỀ\s/i.test(rawTitle) ? rawTitle.toLocaleUpperCase('vi-VN') : rawTitle;

    const SUBJ_NAMES = { math: 'Toán học', phys: 'Vật lí', chem: 'Hóa học', bio: 'Sinh học', lit: 'Ngữ văn', eng: 'Tiếng Anh', hist: 'Lịch sử', geo: 'Địa lí', civic: 'GDKT & PL', tin: 'Tin học' };
    const cMcq = questions.filter(q => q.type === 'multiple').length;
    const cTf = questions.filter(q => q.type === 'truefalse').length;
    const cSh = questions.filter(q => q.type === 'short').length;
    const cEs = questions.filter(q => q.type === 'essay').length;
    const structStr = [cMcq && `${cMcq} Trắc nghiệm`, cTf && `${cTf} Đúng/Sai`, cSh && `${cSh} Trả lời ngắn`, cEs && `${cEs} Tự luận`].filter(Boolean).join(', ');
    const autoSummary = [SUBJ_NAMES[subj] ? `Môn ${SUBJ_NAMES[subj]}` : '', `${questions.length} câu (${structStr})`].filter(Boolean).join(' · ');
    const finalDesc = descParts.length ? `${descParts.slice(0, 2).join(' · ')} — ${autoSummary}` : autoSummary;

    return {
      format: 'quiz-craft-project',
      title: finalTitle,
      examTitle: finalTitle,
      subject: subj,
      project: { name: finalTitle, meta: { title: finalTitle, description: finalDesc } },
      questions
    };
  }
  // ==================== 3B. GIAO DIỆN TAB THỨ 3 & CHỌN TỪNG CÂU ====================
  let parsedExamCache = null;

  window.QCOfflineParser = { readPdfOffline, splitExamOffline };

  function setupOfflineTab() {
    const panel = document.getElementById('autoJsonPanel');
    const switchBar = panel?.querySelector('.qc-auto-mode-switch');
    if (!panel || !switchBar) return;
    switchBar.style.gridTemplateColumns = 'repeat(2, 1fr)';
    switchBar.style.cssText += ';border:1px solid color-mix(in srgb,var(--primary) 42%,var(--line));box-shadow:0 6px 20px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.06)';
    panel.classList.add('qc-orbit-card');
    panel.style.position = 'relative';
    if (typeof qcAttachSmartBorderGlow === 'function') qcAttachSmartBorderGlow(panel);
    if (document.getElementById('qcOfflineTabBtn')) return;
    const tabBtn = document.createElement('button');
    tabBtn.type = 'button';
    tabBtn.id = 'qcOfflineTabBtn';
    tabBtn.className = 'qc-auto-mode-tab is-active';
    tabBtn.dataset.sub = 'offline';
    tabBtn.textContent = '⚡ Tách đề Offline';
    switchBar.prepend(tabBtn);

    const pane = document.createElement('div');
    pane.id = 'qcOfflinePane';
    pane.hidden = false;
    pane.style.cssText = 'display:grid;gap:10px;margin-top:8px';
    pane.innerHTML = `
      <label class="file-button" style="width:100%;min-height:148px;padding:24px 18px;flex-direction:column;justify-content:center;align-items:center;gap:8px;border:2px dashed #38bdf8;border-radius:16px;background:rgba(56,189,248,0.09);color:#7dd3fc;font-size:14px;font-weight:800;cursor:pointer;margin:0;text-align:center">
        <span style="font-size:32px;line-height:1">📂</span>
        <span>Kéo thả file Word (.docx) hoặc PDF vào đây</span>
        <small style="font-size:12px;font-weight:600;color:var(--muted)">Hoặc bấm vào khung này để chọn tệp từ máy tính</small>
        <input type="file" id="qcOfflineFileInput" accept=".docx,.pdf,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden />
      </label>
      <div id="qcOfflinePickerBox" hidden style="border:1px solid var(--line);border-radius:12px;padding:10px;background:var(--surface);display:grid;gap:8px">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px">
          <strong id="qcOfflineSummary" style="color:#34d399">Đã tìm thấy 0 câu</strong>
          <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0;font-size:12px">
            <input type="checkbox" id="qcOfflineSelectAll" checked style="width:15px;height:15px;margin:0" /> Chọn tất cả
          </label>
        </div>
        <div id="qcOfflineQList" style="max-height:230px;overflow-y:auto;display:grid;gap:6px;padding-right:2px"></div>
        <button type="button" id="qcOfflineApplyBtn" class="button button-primary button-wide" style="min-height:40px">✅ Nạp các câu đã chọn vào bộ đề</button>
      </div>
    `;
    panel.append(pane);

    const buildGuideVideoCard = (id, titleText, videoEmbedUrl) => {
      const box = document.createElement('div');
      box.id = id;
      box.style.cssText = 'margin-top:8px;padding:11px;border:1px solid var(--line);border-radius:13px;background:var(--surface)';
      box.innerHTML = `
        <strong style="display:block;margin-bottom:8px;font-size:12px;color:var(--primary)">🎬 ${titleText}</strong>
        <div class="json-video-frame">
          <iframe loading="lazy" src="${videoEmbedUrl}" title="${titleText}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
        </div>
      `;
      return box;
    };
    const offlineVidCard = buildGuideVideoCard('qcOfflineVideoGuide', 'Video hướng dẫn: Tách đề Offline từ Word / PDF', 'https://youtube.com');
    const jsonVidCard = buildGuideVideoCard('qcJsonVideoGuide', 'Video hướng dẫn: Nhập đề bằng mã JSON', 'https://youtube.com');
    pane.append(offlineVidCard);

    const filePane = [...panel.children].find(ch => ch !== switchBar && ch !== pane && ch.id !== 'qcSmartDropZone');
    if (filePane && !document.getElementById('qcJsonVideoGuide')) {
      filePane.append(jsonVidCard);
    }

    const syncVisibility = (activeMode) => {
      switchBar.querySelectorAll('[data-sub]').forEach(b => b.classList.toggle('is-active', b.dataset.sub === activeMode));
      const aiPane = document.getElementById('qcSmartDropZone');
      if (aiPane) aiPane.hidden = activeMode !== 'ai';
      [...panel.children].forEach(ch => {
        if (ch !== switchBar && ch !== aiPane && ch !== pane) ch.hidden = activeMode !== 'file';
      });
      pane.hidden = activeMode !== 'offline';
    };

    switchBar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sub]');
      if (!btn) return;
      e.stopImmediatePropagation();
      syncVisibility(btn.dataset.sub);
    }, true);
    syncVisibility('offline');

    syncVisibility('offline');

    let pendingExamRaw = null;
    const getAnswerStats = (exam) => {
      const objective = (exam?.questions || []).filter(q => ['multiple', 'truefalse', 'short'].includes(q.type));
      const answered = objective.filter(q => !q.missingAnswer && (q.type !== 'short' || String(q.answer || '').trim()));
      const errors = objective.filter(q => q.answerDetectionStatus === 'error').length;
      const review = objective.filter(q => q.answerDetectionStatus === 'review').length;
      return { total: objective.length, answered: answered.length, missing: Math.max(0, objective.length - answered.length), errors, review };
    };
    const showNoAnswerDialog = () => {
      let modal = document.getElementById('qcNoAnswerModal');
      if (!modal) {
        modal = document.createElement('div'); modal.id = 'qcNoAnswerModal';
        modal.style.cssText = 'position:fixed;inset:0;z-index:100000;display:grid;place-items:center;padding:18px;background:rgba(2,8,20,.78);backdrop-filter:blur(7px)';
        modal.innerHTML = `<section role="dialog" aria-modal="true" aria-labelledby="qcNoAnswerTitle" style="width:min(480px,100%);padding:22px;border:1px solid var(--line);border-radius:18px;background:var(--surface);box-shadow:0 24px 80px #0009;display:grid;gap:13px">
          <div style="font-size:30px;text-align:center">📄</div><h3 id="qcNoAnswerTitle" style="margin:0;text-align:center">Chưa tìm thấy đáp án</h3>
          <p style="margin:0;color:var(--muted);text-align:center;font-size:13px;line-height:1.6">Tệp đề này chưa có khóa đáp án. Bạn có thể tải tệp đáp án riêng lên hoặc tiếp tục nhập đề trước.</p>
          <label id="qcAnswerDrop" style="display:grid;gap:6px;place-items:center;padding:18px;border:2px dashed #38bdf8;border-radius:13px;background:rgba(56,189,248,.07);cursor:pointer;text-align:center"><b>📂 Tải tệp đáp án lên</b><small style="color:var(--muted)">Kéo thả hoặc bấm để chọn Word / PDF / TXT</small><input id="qcAnswerFile" type="file" accept=".docx,.pdf,.txt" hidden></label>
          <div style="display:flex;gap:8px;justify-content:flex-end">
            <button id="qcCancelNoAnswer" type="button" class="button button-ghost" style="border-color:rgba(239,68,68,.42);color:#fca5a5">Hủy bỏ</button>
            <button id="qcContinueNoAnswer" type="button" class="button button-primary" style="flex:1">Tiếp tục không có đáp án</button>
          </div>
        </section>`;
        document.body.append(modal);
        const drop = modal.querySelector('#qcAnswerDrop');
        ['dragenter','dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.style.background='rgba(56,189,248,.18)'; }));
        ['dragleave','drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.style.background='rgba(56,189,248,.07)'; if(ev==='drop' && e.dataTransfer?.files?.[0]) handleAnswerFile(e.dataTransfer.files[0]); }));
        modal.querySelector('#qcAnswerFile').addEventListener('change', e => { const f=e.target.files?.[0]; e.target.value=''; if(f) handleAnswerFile(f); });
        modal.querySelector('#qcCancelNoAnswer').addEventListener('click', () => { modal.remove(); pendingExamRaw = null; });
        modal.querySelector('#qcContinueNoAnswer').addEventListener('click', () => {
          modal.remove();
          if (pendingExamRaw) {
            const parsed = splitExamOffline(pendingExamRaw.text, pendingExamRaw.inlineImages, pendingExamRaw.title);
            pendingExamRaw = null;
            renderOfflineExam(parsed, true);
          }
        });
      }
      modal.hidden = false;
    };
    const renderOfflineExam = (exam, allowMissing = false) => {
      window.__qcSkipSecondMissingModal = Boolean(allowMissing);
      parsedExamCache = exam;
      const qs = parsedExamCache.questions;
      const listEl = document.getElementById('qcOfflineQList');
      document.getElementById('qcOfflineSummary').textContent = `Tìm thấy ${qs.length} câu (tích chọn câu muốn lấy):`;
      document.getElementById('qcOfflineSelectAll').checked = true;
      const detectSuspect = (q) => {
        const reasons = [];
        if (q.answerDetectionStatus === 'error') reasons.push('lỗi phân tích đáp án');
        else if (q.answerDetectionStatus === 'review') reasons.push('các bộ máy bất đồng, cần xác nhận');
        else if (q.missingAnswer) reasons.push('chưa tìm thấy đáp án');
        const full = [q.prompt || '', ...(q.options || []), ...(q.statements || []).map(s => s.text || '')].join(' ');
        if (/\blog\s*\(|∫|lim\s*\(|^\s*[;,]|\(\d+\)\/(\d+)\s*$/.test(full)) reasons.push('công thức/ký hiệu');
        if (q.type === 'multiple' && ((q.options || []).length !== 4 || (q.options || []).some(o => !o || /^[;.,\]]/.test(o.trim())))) reasons.push('phương án cần kiểm tra');
        if (q.type === 'truefalse' && (q.statements || []).filter(x => String(x?.text || '').trim()).length !== 4) reasons.push('thiếu ý Đúng/Sai');
        return reasons;
      };
      let warnCount = 0;
      const partCnt = { multiple: 0, truefalse: 0, short: 0, essay: 0 };
      const partLbl = { multiple: 'Phần I', truefalse: 'Phần II', short: 'Phần III', essay: 'Phần IV' };
      const fragment = document.createDocumentFragment();
      qs.forEach((q, i) => {
        const t = q.type || 'multiple';
        partCnt[t] = (partCnt[t] || 0) + 1;
        const hasImg = q.media || (q.optionMedia && q.optionMedia.some(m => m.type === 'image'));
        const warns = detectSuspect(q); if (warns.length) warnCount++;
        const label = document.createElement('label');
        label.style.cssText = `display:flex;align-items:flex-start;gap:8px;padding:7px 9px;border:1px solid ${warns.length?'rgba(245,158,11,.5)':'var(--line)'};border-radius:9px;background:var(--paper);font-size:12px;cursor:pointer;margin:0`;
        const cb=document.createElement('input'); cb.type='checkbox'; cb.className='qc-off-qchk'; cb.dataset.idx=String(i); cb.dataset.warn=warns.length?'1':'0'; cb.checked=true; cb.style.cssText='width:16px;height:16px;margin-top:2px;flex:none';
        const span=document.createElement('span'); span.style.cssText='flex:1;min-width:0';
        const b=document.createElement('b'); b.textContent=`${partLbl[t] || ''} · Câu ${partCnt[t]}`; span.append(b, document.createTextNode(`${hasImg?' 🖼️':''}${warns.length?' ⚠️ '+warns.join(', '):''}: ${(q.prompt||'(Câu hỏi hình ảnh)').slice(0,110)}`));
        label.append(cb,span); fragment.append(label);
      });
      listEl.replaceChildren(fragment);
      const sumEl=document.getElementById('qcOfflineSummary');
      sumEl.textContent = `${qs.length} câu · ${warnCount ? `${warnCount} câu cần kiểm tra` : 'Đã tách xong'}`;
      if(warnCount){ const btn=document.createElement('button'); btn.type='button'; btn.textContent=`Bỏ chọn ${warnCount} câu cần kiểm tra`; btn.style.cssText='margin-left:8px;padding:2px 7px;border-radius:6px;border:1px solid #f59e0b;background:rgba(245,158,11,.14);color:#fbbf24;font-size:11px;font-weight:750;cursor:pointer'; btn.addEventListener('click',()=>listEl.querySelectorAll('.qc-off-qchk[data-warn="1"]').forEach(cb=>cb.checked=false)); sumEl.append(btn); }
      document.getElementById('qcOfflinePickerBox').hidden = false;
      if (typeof toast === 'function') toast(`✅ Đã tách ${qs.length} câu. ${warnCount ? `Có ${warnCount} câu cần kiểm tra.` : ''}`);
    };
    const handleAnswerFile = async (file) => {
      if (!pendingExamRaw) return;
      try {
        const ext=file.name.split('.').pop().toLowerCase();
        const answerRaw=ext==='docx'?await readDocxOffline(file):(ext==='pdf'?await readPdfOffline(file):{text:await file.text(),inlineImages:{}});
        const combined=`${pendingExamRaw.text}\n\nĐÁP ÁN\n${answerRaw.text}`;
        const reparsed=splitExamOffline(combined,{...(pendingExamRaw.inlineImages||{}),...(answerRaw.inlineImages||{})},pendingExamRaw.title);
        const stats=getAnswerStats(reparsed);
        if(!stats.answered){ if(typeof toast==='function') toast('Chưa đọc được khóa đáp án trong tệp này. Bạn hãy kiểm tra lại định dạng đáp án hoặc bấm "Tiếp tục không có đáp án".'); return; }
        document.getElementById('qcNoAnswerModal')?.remove();
        pendingExamRaw=null; renderOfflineExam(reparsed);
      } catch(err){ if(typeof toast==='function') toast('Không đọc được tệp đáp án: '+(err.message||'Lỗi không xác định')); }
    };
    const dropLabel = pane.querySelector('label.file-button');
    let offlineImportBusy = false;
    const handleOfflineFile = async (file) => {
      if (!file || offlineImportBusy) return;
      offlineImportBusy = true;
      if (typeof toast === 'function') toast(`⚡ Đang quét & cắt ảnh "${file.name}"...`);
      try {
        await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
        await ensureFasterTextLoaded();
        const ext = file.name.split('.').pop().toLowerCase();
        if (ext !== 'docx') window.__qcLastPdfPages = [];
        // PDF tô màu đáp án: dùng bộ đọc theo tỷ lệ chữ màu, không được thì quay về bộ cũ
        if (ext === 'pdf' && window.QCPdfColor) {
          const colorExam = await window.QCPdfColor.parse(file).catch((err) => { console.warn('[QC PdfColor]', err); return null; });
          if (colorExam) { renderOfflineExam(colorExam); return; }
        }
        const raw = ext === 'docx' ? await readDocxOffline(file) : (ext === 'pdf' ? await readPdfOffline(file) : { text: await file.text(), inlineImages: {}, title: file.name.replace(/\.[^.]+$/, '') });
        pendingExamRaw = raw;
        const parsed = splitExamOffline(raw.text, raw.inlineImages, raw.title);
        if (!parsed.questions.length) throw new Error('Không tìm thấy câu hỏi có số thứ tự rõ ràng. Hãy kiểm tra file hoặc dùng file Word/PDF có thể chọn văn bản.');
        const answerStats = getAnswerStats(parsed);
        if (answerStats.errors > 0 || answerStats.review > 0) { if (typeof toast === 'function') toast(`Có ${answerStats.errors} câu lỗi kỹ thuật và ${answerStats.review} câu có kết quả nhận diện xung đột. Các câu này được giữ lại để kiểm tra, không bị kết luận là đề thiếu đáp án.`); renderOfflineExam(parsed); return; }
        if (answerStats.total > 0 && answerStats.answered === 0) { showNoAnswerDialog(); return; }
        renderOfflineExam(parsed);
      } catch (err) {
        if (typeof toast === 'function') toast('❌ ' + (err.message || 'Lỗi đọc file.'));
      } finally { offlineImportBusy = false; }
    };
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(ev => {
      panel.addEventListener(ev, (e) => {
        if (pane.hidden) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        panel.classList.remove('is-dragging');
        if (ev === 'dragenter' || ev === 'dragover') dropLabel?.classList.add('is-dragging');
        if (ev === 'dragleave' || ev === 'drop') dropLabel?.classList.remove('is-dragging');
        if (ev === 'drop') handleOfflineFile(e.dataTransfer?.files?.[0]);
      }, true);
    });
    document.getElementById('qcOfflineFileInput').addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      e.target.value = '';
      handleOfflineFile(f);
    });
    /* cleaned */

    document.getElementById('qcOfflineSelectAll').addEventListener('change', (e) => {
      document.querySelectorAll('.qc-off-qchk').forEach(cb => { cb.checked = e.target.checked; });
    });

    document.getElementById('qcOfflineApplyBtn').addEventListener('click', () => {
      if (!parsedExamCache) return;
      const pickedIdx = [...document.querySelectorAll('.qc-off-qchk:checked')].map(cb => +cb.dataset.idx);
      if (!pickedIdx.length) return typeof toast === 'function' && toast('⚠️ Hãy chọn ít nhất 1 câu hỏi!');
      const filtered = { ...parsedExamCache, questions: pickedIdx.map(i => parsedExamCache.questions[i]) };
      const jsonBox = document.getElementById('jsonImportText');
      if (jsonBox) jsonBox.value = JSON.stringify(filtered, null, 2);
      syncVisibility('file');
      if (typeof parseJsonImport === 'function') parseJsonImport();
      if (typeof applyJsonImport === 'function') applyJsonImport();
    });
  }

  function initOfflineObserver() {
    setupOfflineTab();
    if (document.getElementById('qcOfflineFileInput')) return;
    const obs = new MutationObserver(() => {
      setupOfflineTab();
      if (document.getElementById('qcOfflineFileInput')) obs.disconnect();
    });
    obs.observe(document.body, { childList: true });
    document.addEventListener('click', (e) => {
      if (e.target.closest('#autoModeBtn')) setTimeout(setupOfflineTab, 20);
    });
  }
  function setupBankErrorFilter() {
    const sel = document.getElementById('bankGroupMode');
    const filtersBar = document.getElementById('bankFilters');
    const bankHeading = document.querySelector('.bank-heading');
    if (!sel || !filtersBar || !bankHeading || document.getElementById('qcPrettyFilterStyle')) return;

    const st = document.createElement('style');
    st.id = 'qcPrettyFilterStyle';
    st.textContent = `
      .bank-heading { display: flex !important; flex-direction: column !important; align-items: stretch !important; gap: 10px !important; }
      .bank-heading-main { display: flex !important; flex-direction: column !important; align-items: stretch !important; gap: 10px !important; width: 100% !important; }
      .qc-bank-top-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
      .bank-filters { display: grid !important; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)) !important; gap: 8px !important; width: 100% !important; padding: 10px; border-radius: 13px; background: var(--paper); border: 1px solid var(--line); }
      .bank-filters select, .qc-bank-search-inp { width: 100% !important; min-width: 0 !important; max-width: none !important; height: 36px !important; margin: 0 !important; padding: 0 28px 0 11px !important; border-radius: 9px !important; font-size: 12px !important; font-weight: 700 !important; background-color: var(--surface) !important; border: 1px solid var(--line) !important; }
      .qc-bank-search-inp { padding-right: 10px !important; }
      .qc-type-pills-row { grid-column: 1 / -1; display: flex; align-items: center; justify-content: space-between; gap: 5px; padding-top: 2px; }
      .qc-type-pill { flex: 1 1 auto; display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-height: 32px; padding: 0 7px; border-radius: 9px; border: 1px solid var(--line); background: var(--surface); color: var(--muted); font-size: 11px; font-weight: 750; white-space: nowrap; cursor: pointer; user-select: none; transition: all .16s ease; }
      .qc-type-pill:hover { border-color: var(--primary); color: var(--ink); }
      .qc-type-pill.is-checked { border-color: var(--primary); background: color-mix(in srgb, var(--primary) 16%, var(--surface)); color: var(--primary); }
      .qc-type-pill input { width: 13px; height: 13px; margin: 0; accent-color: var(--primary); cursor: pointer; flex: none; }
      .qc-err-pill-btn { height: 36px; padding: 0 11px; border-radius: 9px; border: 1px solid rgba(245,158,11,0.45); background: rgba(245,158,11,0.12); color: #fbbf24; font-size: 11.5px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; gap: 5px; cursor: pointer; transition: all .18s ease; }
      .qc-err-pill-btn:hover { background: rgba(245,158,11,0.26); border-color: #fbbf24; color: #fde68a; }
      .qc-err-pill-btn.is-active, .qc-err-pill-btn.is-active:hover { background: #f59e0b !important; color: #0b0f19 !important; border-color: #fbbf24 !important; box-shadow: 0 4px 16px rgba(245,158,11,0.45) !important; }
      .question-item.qc-suspect-card { border-color: rgba(245,158,11,0.72) !important; background: linear-gradient(165deg, rgba(245,158,11,0.08), var(--paper)) !important; }
      .question-item.qc-suspect-card:hover { border-color: #fbbf24 !important; box-shadow: 0 10px 26px rgba(245,158,11,0.2) !important; }
      .question-navigator { display: grid !important; grid-template-columns: 1fr auto 1fr !important; align-items: center !important; padding: 12px 14px !important; gap: 10px !important; }
      .question-navigator select { grid-column: 1 / -1 !important; order: -1 !important; width: 100% !important; min-width: 0 !important; padding: 0 36px 0 14px !important; height: 42px !important; }
      .question-navigator button { width: 100% !important; justify-content: center !important; padding: 0 16px !important; height: 38px !important; white-space: nowrap !important; }
      .question-navigator > span { padding: 0 12px !important; text-align: center !important; white-space: nowrap !important; }
    `;
    document.head.append(st);

    const h2 = bankHeading.querySelector('h2');
    const actBar = bankHeading.querySelector('.bank-heading-actions');
    if (h2 && actBar && !bankHeading.querySelector('.qc-bank-top-row')) {
      const topRow = document.createElement('div');
      topRow.className = 'qc-bank-top-row';
      topRow.append(h2, actBar);
      bankHeading.querySelector('.bank-heading-main')?.prepend(topRow);
    }

    // Xóa mục thừa & chỉ hiện "Câu hỏi cần ảnh" khi thực sự có câu cần bổ sung ảnh
    sel.querySelector('option[value="type"]')?.remove();
    sel.querySelector('option[value="media"]')?.remove();
    const imgSortOpt = document.querySelector('#bankSort option[value="hasImage"]');
    if (imgSortOpt) imgSortOpt.textContent = 'Có ảnh lên đầu';

    const syncDynamicFilterOptions = () => {
      const qArr = (typeof questions !== 'undefined' && Array.isArray(questions)) ? questions : [];
      const needImgOpt = sel.querySelector('option[value="needImage"]');
      if (needImgOpt) {
        const hasNeedImg = qArr.some(q => !questionHasImage?.(q) && (q.needImage === true || Boolean(String(q.imageSuggestion || q.image_suggestion || '').trim())));
        needImgOpt.hidden = !hasNeedImg;
        if (!hasNeedImg && sel.value === 'needImage') {
          sel.value = 'none';
          sel.dispatchEvent(new Event('change'));
        }
      }
      if (![...sel.options].some(o => o.value === sel.value && !o.hidden)) {
        sel.value = 'none';
        sel.dispatchEvent(new Event('change'));
      }
    };
    syncDynamicFilterOptions();
    setTimeout(syncDynamicFilterOptions, 250);

    const searchInp = document.createElement('input');
    searchInp.type = 'search';
    searchInp.id = 'qcBankSearchInput';
    searchInp.className = 'qc-bank-search-inp';
    searchInp.placeholder = '🔍 Tìm nhanh...';
    filtersBar.prepend(searchInp);

    let onlySuspect = false;
    const errQuickBtn = document.createElement('button');
    errQuickBtn.type = 'button';
    errQuickBtn.id = 'qcQuickErrorToggleBtn';
    errQuickBtn.className = 'qc-err-pill-btn';
    errQuickBtn.textContent = '⚠️ Nghi lỗi (0)';
    filtersBar.append(errQuickBtn);

    // Hàng 1 dòng 4 nút tick chọn nhiều: Trắc nghiệm | Đ/S | Trả lời ngắn | Tự luận
    const typeRow = document.createElement('div');
    typeRow.className = 'qc-type-pills-row';
    const pickedTypes = new Set();
    const TYPE_META = [
      ['multiple', 'Trắc nghiệm'],
      ['truefalse', 'Đ/S'],
      ['short', 'Trả lời ngắn'],
      ['essay', 'Tự luận']
    ];
    TYPE_META.forEach(([val, lbl]) => {
      const pill = document.createElement('label');
      pill.className = 'qc-type-pill';
      pill.dataset.qtype = val;
      pill.innerHTML = `<input type="checkbox" value="${val}" /><span>${lbl}</span><b class="qc-tcnt"></b>`;
      const cb = pill.querySelector('input');
      cb.addEventListener('change', () => {
        if (cb.checked) pickedTypes.add(val);
        else pickedTypes.delete(val);
        pill.classList.toggle('is-checked', cb.checked);
        filterCards();
      });
      typeRow.append(pill);
    });
    filtersBar.append(typeRow);

    const openManualPdfCropModal = (qObj, card) => {
      const pages = window.__qcLastPdfPages || [];
      if (!pages.length) return typeof toast === 'function' && toast('Chỉ dùng được sau khi vừa nạp file PDF.');
      document.getElementById('qcManualCropModal')?.remove();
      let pageIdx = 0, zoom = 100, rotateDeg = 0, croppedDataUrl = '', magicMode = false;
      const modal = document.createElement('div');
      modal.id = 'qcManualCropModal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:300000;display:grid;place-items:center;padding:16px;background:rgba(2,8,20,.84);backdrop-filter:blur(6px)';
      modal.innerHTML = [
        '<section style="width:min(95vw,840px);max-height:92vh;display:flex;flex-direction:column;gap:10px;padding:18px;border-radius:18px;border:1px solid var(--line);background:var(--surface);box-shadow:0 24px 80px #000b">',
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">',
        '<strong id="qcCropModeTitle" style="font-size:14px;color:var(--primary)">Kéo chuột khoanh vùng hình trên trang PDF</strong>',
        '<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">',
        '<button type="button" class="button button-ghost" id="qcCropMagicBtn" style="padding:5px 12px;font-size:12px;font-weight:800;border-color:rgba(56,189,248,.65);background:linear-gradient(135deg,rgba(56,189,248,.22),rgba(168,85,247,.22));color:#e0f2fe;box-shadow:0 0 14px rgba(56,189,248,.28)">✨ Cắt nhanh</button>',
        '<button type="button" class="button button-ghost" id="qcCropZoomOut" style="padding:4px 9px;font-size:12px">-</button>',
        '<span id="qcCropZoomLbl" style="font-size:11.5px;font-weight:750;min-width:42px;text-align:center">100%</span>',
        '<button type="button" class="button button-ghost" id="qcCropZoomIn" style="padding:4px 9px;font-size:12px">+</button>',
        '<button type="button" class="button button-ghost" id="qcCropRotate" style="padding:4px 9px;font-size:12px">Xoay 90°</button>',
        '<button type="button" class="button button-ghost" id="qcCropReset" style="padding:4px 9px;font-size:12px">Mặc định</button>',
        '<button type="button" class="button button-ghost" id="qcCropPrevPg" style="padding:4px 9px;font-size:12px">Trước</button>',
        '<span id="qcCropPgLbl" style="font-size:12px;font-weight:700">1 / ' + pages.length + '</span>',
        '<button type="button" class="button button-ghost" id="qcCropNextPg" style="padding:4px 9px;font-size:12px">Sau</button>',
        '<button type="button" class="button button-ghost" id="qcCropClose" style="padding:4px 9px;font-size:12px">Đóng</button>',
        '</div></div>',
        '<div id="qcCropStage" style="position:relative;overflow:auto;max-height:70vh;border:1px solid var(--line);border-radius:12px;background:#0b0f19;user-select:none;cursor:crosshair">',
        '<div id="qcCropWrap" style="position:relative;width:100%;transform-origin:top left">',
        '<img id="qcCropImg" src="' + pages[0] + '" draggable="false" style="display:block;width:100%;height:auto">',
        '<div id="qcCropBox" hidden style="position:absolute;border:2px solid #38bdf8;background:rgba(56,189,248,.18);pointer-events:none"></div>',
        '</div></div>',
        '<div id="qcCropConfirmBar" hidden style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--paper);flex-wrap:wrap">',
        '<div style="display:flex;align-items:center;gap:10px">',
        '<img id="qcCropPreviewThumb" style="max-height:64px;max-width:180px;border-radius:8px;border:1px solid var(--line);background:#fff">',
        '<span style="font-size:12px;color:var(--muted)">Xem trước ảnh vừa cắt</span>',
        '</div>',
        '<div style="display:flex;gap:8px">',
        '<button type="button" class="button button-ghost" id="qcCropRetryBtn">Cắt lại</button>',
        '<button type="button" class="button button-primary" id="qcCropAcceptBtn">Xác nhận</button>',
        '</div></div></section>'
      ].join('');
      document.body.append(modal);
      const img = modal.querySelector('#qcCropImg');
      const wrap = modal.querySelector('#qcCropWrap');
      const box = modal.querySelector('#qcCropBox');
      const stage = modal.querySelector('#qcCropStage');
      const pgLbl = modal.querySelector('#qcCropPgLbl');
      const zoomLbl = modal.querySelector('#qcCropZoomLbl');
      const confirmBar = modal.querySelector('#qcCropConfirmBar');
      const thumb = modal.querySelector('#qcCropPreviewThumb');

      const rotateDataUrl = (srcUrl, deg) => new Promise((res) => {
        if (!deg) return res(srcUrl);
        const im = new Image();
        im.onload = () => {
          const c = document.createElement('canvas');
          const swap = deg % 180 !== 0;
          c.width = swap ? im.height : im.width;
          c.height = swap ? im.width : im.height;
          const ctx = c.getContext('2d');
          ctx.translate(c.width / 2, c.height / 2);
          ctx.rotate((deg * Math.PI) / 180);
          ctx.drawImage(im, -im.width / 2, -im.height / 2);
          res(c.toDataURL('image/jpeg', 0.92));
        };
        im.src = srcUrl;
      });

      const applyView = async () => {
        wrap.style.width = zoom + '%';
        zoomLbl.textContent = zoom + '%';
        img.src = await rotateDataUrl(pages[pageIdx], rotateDeg);
        pgLbl.textContent = (pageIdx + 1) + ' / ' + pages.length;
        box.hidden = true;
      };

      let sx = 0, sy = 0, dragging = false;
      const onMove = (e) => {
        if (!dragging) return;
        const rect = img.getBoundingClientRect();
        const cx = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
        const cy = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
        box.style.left = Math.min(sx, cx) + 'px';
        box.style.top = Math.min(sy, cy) + 'px';
        box.style.width = Math.abs(cx - sx) + 'px';
        box.style.height = Math.abs(cy - sy) + 'px';
      };
      const onUp = () => {
        if (!dragging) return;
        dragging = false;
        const rect = img.getBoundingClientRect();
        const bx = parseFloat(box.style.left), by = parseFloat(box.style.top);
        const bw = parseFloat(box.style.width), bh = parseFloat(box.style.height);
        if (bw < 18 || bh < 18 || !rect.width || !rect.height) return;
        const scaleX = img.naturalWidth / rect.width, scaleY = img.naturalHeight / rect.height;
        const c = document.createElement('canvas');
        c.width = Math.round(bw * scaleX); c.height = Math.round(bh * scaleY);
        c.getContext('2d').drawImage(img, bx * scaleX, by * scaleY, c.width, c.height, 0, 0, c.width, c.height);
        croppedDataUrl = c.toDataURL('image/jpeg', 0.9);
        thumb.src = croppedDataUrl;
        confirmBar.hidden = false;
      };
      const closeModal = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        modal.remove();
      };

      const magicBtn = modal.querySelector('#qcCropMagicBtn');
      const modeTitle = modal.querySelector('#qcCropModeTitle');
      const syncMagicUi = () => {
        stage.style.cursor = magicMode ? 'cell' : 'crosshair';
        modeTitle.textContent = magicMode ? '✨ Bấm 1 chạm vào bảng hoặc hình để tự động bao khung' : 'Kéo chuột khoanh vùng hình trên trang PDF';
        magicBtn.style.background = magicMode
          ? 'linear-gradient(135deg,#0284c7,#7c3aed)'
          : 'linear-gradient(135deg,rgba(56,189,248,.22),rgba(168,85,247,.22))';
        magicBtn.style.color = '#ffffff';
        magicBtn.style.boxShadow = magicMode ? '0 0 18px rgba(56,189,248,.6)' : '0 0 14px rgba(56,189,248,.28)';
      };
      magicBtn.onclick = () => { magicMode = !magicMode; syncMagicUi(); };

      const runMagicDetectAt = (clientX, clientY) => {
        const rect = img.getBoundingClientRect();
        if (!rect.width || !rect.height || !img.naturalWidth) return;
        const scaleX = img.naturalWidth / rect.width, scaleY = img.naturalHeight / rect.height;
        const seedX = Math.round((clientX - rect.left) * scaleX);
        const seedY = Math.round((clientY - rect.top) * scaleY);

        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = img.naturalWidth; srcCanvas.height = img.naturalHeight;
        const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
        sctx.drawImage(img, 0, 0);
        const w = srcCanvas.width, h = srcCanvas.height;
        const data = sctx.getImageData(0, 0, w, h).data;

        const isInk = (x, y) => {
          if (x < 0 || y < 0 || x >= w || y >= h) return false;
          const i = (y * w + x) * 4;
          return data[i] < 236 || data[i + 1] < 236 || data[i + 2] < 236;
        };

        let startX = -1, startY = -1;
        for (let r = 0; r <= 28 && startX < 0; r += 2) {
          for (let dy = -r; dy <= r && startX < 0; dy += 2) {
            for (let dx = -r; dx <= r; dx += 2) {
              if (isInk(seedX + dx, seedY + dy)) { startX = seedX + dx; startY = seedY + dy; break; }
            }
          }
        }
        if (startX < 0) {
          if (typeof toast === 'function') toast('Hãy bấm trúng vào nét vẽ hoặc chữ bên trong bảng/hình.');
          return;
        }

        // Quét theo lưới bước 3px với bán kính nối 12px để gom trọn các ô/chữ trong cùng 1 bảng
        const step = 3, bridge = 12;
        const gw = Math.ceil(w / step), gh = Math.ceil(h / step);
        const visited = new Uint8Array(gw * gh);
        const qx = [Math.floor(startX / step)], qy = [Math.floor(startY / step)];
        visited[qy[0] * gw + qx[0]] = 1;
        let minX = startX, maxX = startX, minY = startY, maxY = startY, head = 0;

        while (head < qx.length) {
          const gx = qx[head], gy = qy[head++];
          const px = gx * step, py = gy * step;
          if (px < minX) minX = px;
          if (px > maxX) maxX = px;
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;
          if (maxY - minY > h * 0.42) break; // Chặn tràn sang câu khác

          const rCells = Math.ceil(bridge / step);
          for (let ny = gy - rCells; ny <= gy + rCells; ny++) {
            if (ny < 0 || ny >= gh) continue;
            for (let nx = gx - rCells; nx <= gx + rCells; nx++) {
              if (nx < 0 || nx >= gw) continue;
              const idx = ny * gw + nx;
              if (visited[idx]) continue;
              if (isInk(nx * step, ny * step)) {
                visited[idx] = 1;
                qx.push(nx); qy.push(ny);
              }
            }
          }
        }

        const pad = 10;
        const fx0 = Math.max(0, minX - pad), fy0 = Math.max(0, minY - pad);
        const fw = Math.min(w - fx0, (maxX - minX) + pad * 2);
        const fh = Math.min(h - fy0, (maxY - minY) + pad * 2);
        if (fw < 24 || fh < 24) return;

        box.style.left = (fx0 / scaleX) + 'px';
        box.style.top = (fy0 / scaleY) + 'px';
        box.style.width = (fw / scaleX) + 'px';
        box.style.height = (fh / scaleY) + 'px';
        box.hidden = false;

        const out = document.createElement('canvas');
        out.width = Math.round(fw); out.height = Math.round(fh);
        out.getContext('2d').drawImage(srcCanvas, fx0, fy0, fw, fh, 0, 0, out.width, out.height);
        croppedDataUrl = out.toDataURL('image/jpeg', 0.9);
        thumb.src = croppedDataUrl;
        confirmBar.hidden = false;
      };

      stage.addEventListener('mousedown', (e) => {
        if (e.target !== img && e.target !== wrap && e.target !== box) return;
        if (magicMode) {
          e.preventDefault();
          runMagicDetectAt(e.clientX, e.clientY);
          return;
        }
        const rect = img.getBoundingClientRect();
        sx = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
        sy = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
        dragging = true;
        box.style.left = sx + 'px'; box.style.top = sy + 'px'; box.style.width = '0px'; box.style.height = '0px';
        box.hidden = false;
      });
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);

      modal.querySelector('#qcCropZoomIn').onclick = () => { zoom = Math.min(240, zoom + 25); wrap.style.width = zoom + '%'; zoomLbl.textContent = zoom + '%'; box.hidden = true; };
      modal.querySelector('#qcCropZoomOut').onclick = () => { zoom = Math.max(60, zoom - 25); wrap.style.width = zoom + '%'; zoomLbl.textContent = zoom + '%'; box.hidden = true; };
      modal.querySelector('#qcCropRotate').onclick = async () => {
        rotateDeg = (rotateDeg + 90) % 360;
        if (!confirmBar.hidden && croppedDataUrl) {
          croppedDataUrl = await rotateDataUrl(croppedDataUrl, 90);
          thumb.src = croppedDataUrl;
        } else {
          await applyView();
        }
      };
      modal.querySelector('#qcCropReset').onclick = async () => { zoom = 100; rotateDeg = 0; croppedDataUrl = ''; confirmBar.hidden = true; await applyView(); };
      modal.querySelector('#qcCropPrevPg').onclick = async () => { if (pageIdx > 0) { pageIdx--; confirmBar.hidden = true; await applyView(); } };
      modal.querySelector('#qcCropNextPg').onclick = async () => { if (pageIdx + 1 < pages.length) { pageIdx++; confirmBar.hidden = true; await applyView(); } };
      modal.querySelector('#qcCropClose').onclick = closeModal;
      modal.querySelector('#qcCropRetryBtn').onclick = () => { croppedDataUrl = ''; confirmBar.hidden = true; box.hidden = true; };

      modal.querySelector('#qcCropAcceptBtn').onclick = () => {
        if (!croppedDataUrl) return;
        qObj.media = { type: 'image', url: croppedDataUrl };
        qObj.mediaItems = [{ type: 'image', url: croppedDataUrl }];
        qObj.needImage = false;
        if (typeof questions !== 'undefined' && Array.isArray(questions)) {
          const hit = questions.find(item => String(item.id) === String(qObj.id));
          if (hit) { hit.media = qObj.media; hit.mediaItems = qObj.mediaItems; hit.needImage = false; }
        }
        if (typeof activeProjectId !== 'undefined' && typeof projects !== 'undefined') {
          const proj = projects.find(p => String(p.id) === String(activeProjectId));
          if (proj?.questions) {
            const pHit = proj.questions.find(item => String(item.id) === String(qObj.id));
            if (pHit) { pHit.media = qObj.media; pHit.mediaItems = qObj.mediaItems; pHit.needImage = false; }
          }
        }
        closeModal();
        if (typeof renderBank === 'function') renderBank();
        else if (typeof renderQuestions === 'function') renderQuestions();
        else if (typeof renderQuestionList === 'function') renderQuestionList();
        card.click();
        if (typeof saveProjects === 'function') saveProjects();
else if (typeof persistState === 'function') persistState();
else if (typeof saveState === 'function') saveState();
if (typeof toast === 'function') toast('Đã cập nhật ảnh cho câu hỏi!');
};
};

    const isSuspectItem = (q, cardText) => {
      if (q) {
        if (q.missingAnswer || (q.needImage && !q.media)) return true;
        const full = [q.prompt || '', ...(q.options || []), ...(q.statements || []).map(s => s.text || '')].join(' ');
        if (/\blog\s*\(|∫|lim\s*\(|^\s*[;,]|\(\d+\)\/\(\d+\)\s*$/.test(full)) return true;
        if (q.type === 'multiple' && ((q.options || []).length < 2 || (q.options || []).some(o => !o || /^[;.,\]]/.test(o.trim()) || /\b\d+\s*;\s*\d+\b/.test(o)))) return true;
        if (q.type === 'truefalse' && (q.statements || []).filter(s => String(s?.text || '').trim()).length < 4) return true;
        if (q.type === 'short' && (!q.answer || String(q.answer).trim() === '0' || String(q.answer).length > 20)) return true;
      }
      const cleanTxt = String(cardText || '').replace(/Sửa|Xóa|Đã có giải thích riêng cho đáp án/g, ' ');
      return /\blog\s*\(|∫|lim\s*\(|Đúng:\s*[A-D]\s*—\s*(?:[;.,\]]|\d+\s*;)|Đáp án:\s*0\s*$/.test(cleanTxt);
    };

    const filterCards = () => {
      const qList = document.getElementById('questionList');
      if (!qList) return;
      const cards = [...qList.querySelectorAll('.question-item')];
      const kw = searchInp.value.trim().toLocaleLowerCase();
      let qArr = [];
      try { if (typeof questions !== 'undefined' && Array.isArray(questions)) qArr = questions; } catch (e) {}
      if (!qArr.length && Array.isArray(window.questions)) qArr = window.questions;
      const qById = new Map(qArr.map(item => [String(item.id), item]));

      // Ẩn mục "Theo mức độ" nếu chưa có câu nào gán mức độ
      const hasAnyLevel = qArr.some(q => String(q.level || '').trim());
      const lvlOpt = sel.querySelector('option[value="level"]');
      if (lvlOpt) lvlOpt.hidden = !hasAnyLevel;

      const typeCounts = { multiple: 0, truefalse: 0, short: 0, essay: 0 };
      let errTotal = 0, shownCount = 0;

      cards.forEach((card) => {
        const qObj = qById.get(String(card.dataset.questionId || ''));
        const qType = qObj?.type || 'multiple';
        if (qType in typeCounts) typeCounts[qType]++;
        const bad = isSuspectItem(qObj, card.textContent);
        if (bad) errTotal++;

        const matchType = pickedTypes.size === 0 || pickedTypes.has(qType);
        const matchErr = !onlySuspect || bad;
        const matchKw = !kw || (card.textContent || '').toLocaleLowerCase().includes(kw);
        const show = matchType && matchErr && matchKw;

        card.classList.toggle('qc-suspect-card', bad);
        card.style.removeProperty('border-color');
        if (qObj?.missingAnswer) {
          card.querySelectorAll('div, span, p, small, li').forEach((node) => {
            if (node.children.length === 0 && /^Đúng:\s*[A-D]\s*—/.test((node.textContent || '').trim())) {
              node.textContent = 'Chưa xác định đáp án';
              node.style.color = '#fbbf24';
            }
          });
        }
        const hasActiveFilter = onlySuspect || Boolean(kw) || pickedTypes.size > 0;
        if (show) {
          shownCount++;
          if (card.dataset.qcFilteredOut === '1') {
            card.style.removeProperty('display');
            delete card.dataset.qcFilteredOut;
          }
        } else if (hasActiveFilter) {
          card.dataset.qcFilteredOut = '1';
          card.style.setProperty('display', 'none', 'important');
        }
      });

      typeRow.querySelectorAll('.qc-type-pill').forEach(p => {
        const cntEl = p.querySelector('.qc-tcnt');
        if (cntEl) cntEl.textContent = `(${typeCounts[p.dataset.qtype] || 0})`;
      });

      errQuickBtn.textContent = `⚠️ Nghi lỗi (${errTotal})`;
      errQuickBtn.classList.toggle('is-active', onlySuspect);
      const isFiltered = onlySuspect || kw || pickedTypes.size > 0 || sel.value !== 'none';
      const countPill = document.getElementById('bankCount');
      if (countPill) countPill.textContent = isFiltered ? `${shownCount} / ${cards.length}` : String(cards.length);

      // Hiện video hướng dẫn ngay dưới thanh lọc khi bộ câu hỏi đang trống (0 câu), tự ẩn khi đã có câu hỏi
      let emptyGuide = document.getElementById('qcEmptyBankVideoGuide');
      if (!emptyGuide) {
        emptyGuide = document.createElement('div');
        emptyGuide.id = 'qcEmptyBankVideoGuide';
        emptyGuide.style.cssText = 'margin-top:12px;padding:14px;border:1px solid var(--line);border-radius:15px;background:var(--paper);display:grid;gap:10px';
        emptyGuide.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <strong style="font-size:13px;color:var(--primary)">🎬 Video hướng dẫn tạo &amp; nhập đề nhanh trên Quiz Craft</strong>
            <span style="font-size:11px;color:var(--muted)">Tự động ẩn khi bạn thêm câu hỏi</span>
          </div>
          <div class="json-video-frame">
            <iframe loading="lazy" src="https://youtube.com" title="Video hướng dẫn sử dụng Quiz Craft" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
          </div>
        `;
        bankHeading.after(emptyGuide);
      }
      emptyGuide.style.display = cards.length > 0 ? 'none' : 'grid';
    };

    errQuickBtn.addEventListener('click', () => {
      onlySuspect = !onlySuspect;
      filterCards();
    });
    searchInp.addEventListener('input', filterCards);
    sel.addEventListener('change', () => setTimeout(filterCards, 40));
    const qList = document.getElementById('questionList');
    if (qList) {
      let filterTimer = 0;
      new MutationObserver((muts) => {
        if (!muts.some((m) => m.addedNodes.length > 0)) return;
        clearTimeout(filterTimer);
        filterTimer = setTimeout(filterCards, 30);
      }).observe(qList, { childList: true });
    }
    setTimeout(filterCards, 120);
  }

  if (new URLSearchParams(location.search).has('qcImportDiagnostics')) {
    window.__QC_IMPORT_DIAGNOSTICS__ = Object.freeze({ splitExamOffline, fixPdfFont, summarizeRunMeta, chooseUniqueMarkedOption });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { initOfflineObserver(); setupBankErrorFilter(); });
  else { initOfflineObserver(); setupBankErrorFilter(); }
})();
