/* Đọc đề PDF đánh dấu đáp án bằng chữ màu.
 * Mỗi ký tự mang một cờ "có màu"; đáp án được quyết định theo TỶ LỆ chữ màu của cả phương án,
 * nên vài chữ ghi chú màu đỏ không làm phương án bị tính là đúng, và chữ không bị tách rời.
 */
(function (root) {
  'use strict';

  const Q_HEAD = /^\s*Câu\s+0*(\d{1,3})\s*[:.]\s*/i;
  const TF_PART = /^\s*(?:PHẦN\s*(?:2|II)\b.*|.*ĐÚNG\s*[-–\/]?\s*SAI\s*)$/i;
  const MC_PART = /^\s*(?:PHẦN\s*(?:1|I)\b.*)$/i;
  const ESSAY_PART = /^\s*(?:(?:I{1,3}|IV)\s*[.)]\s*)?(?:PHẦN\s*\S+\s*[:;.\-]?\s*)?TỰ\s*LUẬN\s*[:.]?\s*$/i;

  const lineText = (line) => line.map((c) => c[0]).join('');
  const plain = (chars) => chars.map((c) => c[0]).join('').replace(/\s+/g, ' ').trim().normalize('NFC');
  function coloredRatio(chars) {
    let total = 0, colored = 0;
    for (const [ch, flag] of chars) {
      if (!/[\p{L}\p{N}]/u.test(ch)) continue;
      total++;
      if (flag) colored++;
    }
    return total ? colored / total : 0;
  }
  const joinLines = (lines) => lines.reduce((all, line) => all.concat(all.length ? [[' ', false]] : [], line), []);

  // Tìm lần lượt A, B, C, D (hoặc a, b, c, d) kể cả khi nằm chung một dòng
  function splitMarkers(chars, lower) {
    const text = chars.map((c) => c[0]).join('');
    const letters = lower ? 'abcd' : 'ABCD';
    const found = [];
    let from = 0;
    for (const letter of letters) {
      const re = new RegExp('(^|[\\s.;?!)])(' + letter + ')\\s*[.)]', 'g');
      re.lastIndex = from;
      const m = re.exec(text);
      if (!m) break;
      const start = m.index + m[1].length;
      found.push({ start, end: m.index + m[0].length });
      from = m.index + m[0].length;
    }
    if (!found.length) return null;
    return {
      stem: chars.slice(0, found[0].start),
      parts: found.map((f, i) => chars.slice(f.end, i + 1 < found.length ? found[i + 1].start : chars.length))
    };
  }

  function formatPassage(lines) {
    let out = '';
    lines.forEach((line, i) => {
      const t = plain(line);
      if (!t) return;
      const prev = i ? plain(lines[i - 1]) : '';
      out += (out ? (/:$/.test(prev) || /^[("“]/.test(t) ? '\n' : ' ') : '') + t;
    });
    return out;
  }

  /** lines: mảng dòng, mỗi dòng là mảng [ký tự, cóMàu] */
  function parseLines(lines, title) {
    const questions = [];
    let part = 'multiple', block = null, essayHeading = '';
    const flush = () => {
      if (!block) return;
      const current = block; block = null;
      const head = lineText(current.lines[0]).match(Q_HEAD);
      current.lines[0] = current.lines[0].slice(head[0].length);
      const all = joinLines(current.lines);
      let split = splitMarkers(all, false);
      if (current.part === 'truefalse') {
        const lower = splitMarkers(all, true);
        if (lower && lower.parts.length >= 2) split = lower;
      }
      if (current.part === 'truefalse' && split && split.parts.length >= 2) {
        // Phần đề bài giữ xuống dòng theo đoạn
        let used = 0;
        const stemLines = [];
        for (const line of current.lines) {
          if (used >= split.stem.length) break;
          stemLines.push(line.slice(0, split.stem.length - used));
          used += line.length + 1;
        }
        const marked = split.parts.map((p) => coloredRatio(p) >= 0.6);
        const any = marked.some(Boolean);
        questions.push({
          type: 'truefalse', level: '', prompt: formatPassage(stemLines), explanation: '',
          statements: split.parts.map((p, i) => ({ text: plain(p), correct: marked[i], media: [] })),
          missingAnswer: !any, answerDetectionStatus: any ? 'found' : 'none'
        });
        return;
      }
      if (split && split.parts.length >= 2) {
        const ratios = split.parts.map(coloredRatio);
        const hits = ratios.map((r, i) => (r >= 0.6 ? i : -1)).filter((i) => i >= 0);
        const ok = hits.length === 1;
        questions.push({
          type: 'multiple', level: '', prompt: plain(split.stem), explanation: '',
          options: split.parts.map(plain), answer: ok ? hits[0] : -1,
          missingAnswer: !ok, answerDetectionStatus: ok ? 'found' : (hits.length ? 'review' : 'none')
        });
        return;
      }
      questions.push({ type: 'essay', level: '', prompt: formatPassage(current.lines), answer: '', explanation: '', missingAnswer: false });
    };

    for (const line of lines) {
      const text = lineText(line).replace(/\s+/g, ' ').trim().normalize('NFC');
      if (!text || /^\d{1,3}$/.test(text)) continue;
      if (ESSAY_PART.test(text)) { flush(); part = 'essay'; continue; }
      if (text.length < 40 && TF_PART.test(text)) { flush(); part = 'truefalse'; continue; }
      if (text.length < 40 && MC_PART.test(text)) { flush(); part = 'multiple'; continue; }
      if (Q_HEAD.test(lineText(line))) { flush(); block = { part, lines: [line] }; continue; }
      if (part === 'essay' && !block) {
        const item = text.match(/^(?:[-–•+]|\*{1,3})\s*(.+)$/);
        if (item) {
          questions.push({ type: 'essay', level: '', prompt: (essayHeading ? essayHeading + '\n' : '') + item[1], answer: '', explanation: '', missingAnswer: false });
        } else if (/^(?:Bài|Chủ đề)\s+\d+/i.test(text)) essayHeading = text;
        else if (questions.length && questions[questions.length - 1].type === 'essay') questions[questions.length - 1].prompt += ' ' + text;
        continue;
      }
      if (block) block.lines.push(line);
    }
    flush();
    return { title: title || 'Đề thi', examTitle: title || 'Đề thi', questions };
  }

  async function extractLines(file) {
    const pdfjs = root.pdfjsLib;
    if (!pdfjs.GlobalWorkerOptions.workerSrc) {
      pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
    }
    const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    const lines = [], pages = [];
    let hasImages = false;
    for (let no = 1; no <= pdf.numPages; no++) {
      const page = await pdf.getPage(no);
      const vp = page.getViewport({ scale: 2 });
      const ops = await page.getOperatorList();
      if (ops.fnArray.some((fn) => fn === pdfjs.OPS.paintImageXObject || fn === pdfjs.OPS.paintInlineImageXObject)) hasImages = true;
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(vp.width); canvas.height = Math.ceil(vp.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      pages.push(canvas.toDataURL('image/jpeg', 0.8));

      const items = (await page.getTextContent()).items.filter((it) => it.str).map((it) => {
        const [x, y] = vp.convertToViewportPoint(it.transform[4], it.transform[5]);
        const size = Math.max(8, Math.hypot(it.transform[0], it.transform[1]) * vp.scale);
        const width = it.width * vp.scale;
        let colored = false;
        if (it.str.trim() && width >= 1) {
          const left = Math.max(0, Math.floor(x)), top = Math.max(0, Math.floor(y - size * 0.8));
          const data = ctx.getImageData(left, top, Math.max(1, Math.ceil(width)), Math.ceil(size)).data;
          let ink = 0, vivid = 0;
          for (let i = 0; i < data.length; i += 4) {
            const max = Math.max(data[i], data[i + 1], data[i + 2]), min = Math.min(data[i], data[i + 1], data[i + 2]);
            if (min > 190) continue; // nền giấy và nét mờ
            ink++;
            if (max - min > 70) vivid++;
          }
          colored = ink > 0 && vivid / ink > 0.5;
        }
        return { str: it.str, x, y, width, size, colored };
      });
      items.sort((a, b) => a.y - b.y || a.x - b.x);
      const rows = [];
      for (const it of items) {
        const row = rows[rows.length - 1];
        if (row && Math.abs(it.y - row.y) <= it.size * 0.45) row.items.push(it);
        else rows.push({ y: it.y, items: [it] });
      }
      for (const row of rows) {
        row.items.sort((a, b) => a.x - b.x);
        const chars = [];
        let end = null;
        for (const it of row.items) {
          if (end !== null && it.x - end > it.size * 0.18 && chars.length && !/\s/.test(chars[chars.length - 1][0])) chars.push([' ', false]);
          for (const ch of it.str.replace(/ƣ/g, 'ư').replace(/Ƣ/g, 'Ư')) chars.push([ch, it.colored]);
          end = it.x + it.width;
        }
        if (lineText(chars).trim()) lines.push(chars);
      }
      page.cleanup?.();
    }
    return { lines, pages, hasImages };
  }

  /** Trả về null nếu không phải đề tô màu đáp án (hoặc có ảnh) để bộ quét cũ xử lý */
  async function parse(file) {
    const { lines, pages, hasImages } = await extractLines(file);
    if (hasImages) return null;
    const exam = parseLines(lines, file.name.replace(/\.[^.]+$/, ''));
    const mc = exam.questions.filter((q) => q.type === 'multiple');
    if (mc.length < 3 || mc.filter((q) => !q.missingAnswer).length < mc.length * 0.6) return null;
    root.__qcLastPdfPages = pages;
    return exam;
  }

  root.QCPdfColor = { parse, parseLines };
})(window);
