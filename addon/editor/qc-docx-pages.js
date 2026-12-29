(function () {
  if (window.__qcDocxPagesReady) return;
  window.__qcDocxPagesReady = true;

  function loadImageObj(dataUrl) {
    return new Promise((resolve) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = dataUrl;
    });
  }

  function wrapCanvasText(ctx, text, maxWidth) {
    const rawLines = String(text || '').split(/\r?\n/);
    const out = [];
    rawLines.forEach((raw) => {
      const words = raw.split(/\s+/).filter(Boolean);
      if (!words.length) {
        out.push('');
        return;
      }
      let line = words[0];
      for (let i = 1; i < words.length; i++) {
        const test = line + ' ' + words[i];
        if (ctx.measureText(test).width <= maxWidth) {
          line = test;
        } else {
          out.push(line);
          line = words[i];
        }
      }
      out.push(line);
    });
    return out;
  }

  async function extractDocxBlocks(file) {
    if (typeof JSZip === 'undefined') return [];
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const docXml = await zip.file('word/document.xml')?.async('string');
    if (!docXml) return [];

    const relsMap = {};
    const relsXml = await zip.file('word/_rels/document.xml.rels')?.async('string');
    if (relsXml) {
      const rDoc = new DOMParser().parseFromString(relsXml, 'application/xml');
      rDoc.querySelectorAll('Relationship').forEach((rel) => {
        const id = rel.getAttribute('Id');
        const target = rel.getAttribute('Target') || '';
        if (id && target) {
          relsMap[id] = target.startsWith('/') ? target.slice(1) : ('word/' + target.replace(/^\.?\//, ''));
        }
      });
    }

    const mediaCache = {};
    const getMediaImage = async (rId) => {
      const path = relsMap[rId];
      if (!path) return null;
      if (mediaCache[path]) return mediaCache[path];
      const entry = zip.file(path);
      if (!entry) return null;
      const ext = path.split('.').pop().toLowerCase();
      const mime = ext === 'png' ? 'image/png' : (ext === 'gif' ? 'image/gif' : 'image/jpeg');
      const b64 = await entry.async('base64');
      const im = await loadImageObj('data:' + mime + ';base64,' + b64);
      mediaCache[path] = im;
      return im;
    };

    const xmlDoc = new DOMParser().parseFromString(docXml, 'application/xml');
    const body = xmlDoc.getElementsByTagNameNS('*', 'body')[0];
    if (!body) return [];

    const readParagraph = async (pEl) => {
      const jcEl = pEl.getElementsByTagNameNS('*', 'jc')[0];
      const align = jcEl?.getAttribute('w:val') || jcEl?.getAttribute('val') || 'left';
      let hasBold = false;
      let textBuf = '';
      const images = [];

      const walk = async (node) => {
        if (!node || node.nodeType !== 1) return;
        const ln = node.localName;
        if (ln === 'rPr') {
          if (node.getElementsByTagNameNS('*', 'b').length) hasBold = true;
          return;
        }
        if (ln === 't') {
          textBuf += node.textContent || '';
          return;
        }
        if (ln === 'tab') {
          textBuf += '    ';
          return;
        }
        if (ln === 'br') {
          const brType = node.getAttribute('w:type') || node.getAttribute('type');
          if (brType === 'page') textBuf += '\f';
          else textBuf += '\n';
          return;
        }
        if (ln === 'blip') {
          const rId = node.getAttribute('r:embed') || node.getAttribute('embed');
          const im = rId ? await getMediaImage(rId) : null;
          if (im) images.push(im);
          return;
        }
        if (ln === 'imagedata') {
          const rId = node.getAttribute('r:id') || node.getAttribute('id');
          const im = rId ? await getMediaImage(rId) : null;
          if (im) images.push(im);
          return;
        }
        for (let i = 0; i < node.childNodes.length; i++) {
          await walk(node.childNodes[i]);
        }
      };

      await walk(pEl);
      return { type: 'p', text: textBuf, bold: hasBold, align, images };
    };

    const blocks = [];
    for (let i = 0; i < body.childNodes.length; i++) {
      const child = body.childNodes[i];
      if (child.nodeType !== 1) continue;
      if (child.localName === 'p') {
        blocks.push(await readParagraph(child));
      } else if (child.localName === 'tbl') {
        const rows = [];
        const trNodes = Array.from(child.childNodes).filter((n) => n.nodeType === 1 && n.localName === 'tr');
        for (const tr of trNodes) {
          const cells = [];
          const tcNodes = Array.from(tr.childNodes).filter((n) => n.nodeType === 1 && n.localName === 'tc');
          for (const tc of tcNodes) {
            const pNodes = Array.from(tc.childNodes).filter((n) => n.nodeType === 1 && n.localName === 'p');
            const cellLines = [];
            const cellImgs = [];
            for (const p of pNodes) {
              const pData = await readParagraph(p);
              if (pData.text.trim()) cellLines.push(pData.text.trim());
              if (pData.images.length) cellImgs.push(...pData.images);
            }
            cells.push({ text: cellLines.join('\n'), images: cellImgs });
          }
          if (cells.length) rows.push(cells);
        }
        if (rows.length) blocks.push({ type: 'tbl', rows });
      }
    }
    return blocks;
  }
  async function renderDocxToA4Pages(file) {
    const blocks = await extractDocxBlocks(file);
    if (!blocks.length) return [];

    const PAGE_W = 1240;
    const PAGE_H = 1754;
    const PAD_X = 88;
    const PAD_Y = 86;
    const CONTENT_W = PAGE_W - PAD_X * 2;
    const LINE_H = 34;

    const pageCanvases = [];
    let cvs = null;
    let ctx = null;
    let curY = PAD_Y;

    const newPage = () => {
      cvs = document.createElement('canvas');
      cvs.width = PAGE_W;
      cvs.height = PAGE_H;
      ctx = cvs.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, PAGE_W, PAGE_H);
      ctx.fillStyle = '#0f172a';
      ctx.textBaseline = 'top';
      pageCanvases.push(cvs);
      curY = PAD_Y;
    };

    newPage();

    for (const blk of blocks) {
      if (blk.type === 'p') {
        const fontStr = (blk.bold ? '700 ' : '400 ') + '23px "Times New Roman", Georgia, serif';
        ctx.font = fontStr;
        ctx.fillStyle = '#0f172a';

        const segments = String(blk.text || '').split('\f');
        segments.forEach((seg, sIdx) => {
          if (sIdx > 0) newPage();
          const lines = wrapCanvasText(ctx, seg, CONTENT_W);
          lines.forEach((ln) => {
            if (curY + LINE_H > PAGE_H - PAD_Y) newPage();
            ctx.font = fontStr;
            ctx.fillStyle = '#0f172a';
            let drawX = PAD_X;
            if (blk.align === 'center') {
              drawX = PAD_X + Math.max(0, (CONTENT_W - ctx.measureText(ln).width) / 2);
            } else if (blk.align === 'right') {
              drawX = PAD_X + Math.max(0, CONTENT_W - ctx.measureText(ln).width);
            }
            ctx.fillText(ln, drawX, curY);
            curY += LINE_H;
          });
        });

        for (const im of blk.images) {
          const maxImgW = CONTENT_W * 0.92;
          const scale = im.width > maxImgW ? (maxImgW / im.width) : 1;
          const dw = Math.round(im.width * scale);
          const dh = Math.round(im.height * scale);
          if (curY + dh > PAGE_H - PAD_Y && curY > PAD_Y + 40) newPage();
          ctx.drawImage(im, PAD_X + Math.round((CONTENT_W - dw) / 2), curY, dw, dh);
          curY += dh + 14;
        }
        curY += 6;
      } else if (blk.type === 'tbl') {
        curY += 8;
        ctx.font = '400 21px "Times New Roman", Georgia, serif';
        for (const row of blk.rows) {
          const colCount = row.length;
          const colW = Math.floor(CONTENT_W / colCount);
          const cellPad = 10;

          const wrappedCols = row.map((cell) => wrapCanvasText(ctx, cell.text, colW - cellPad * 2));
          const maxLines = Math.max(1, ...wrappedCols.map((l) => l.length));
          const rowH = maxLines * 29 + cellPad * 2;

          if (curY + rowH > PAGE_H - PAD_Y) newPage();

          row.forEach((cell, cIdx) => {
            const cx = PAD_X + cIdx * colW;
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(cx, curY, colW, rowH);

            ctx.font = '400 21px "Times New Roman", Georgia, serif';
            ctx.fillStyle = '#0f172a';
            wrappedCols[cIdx].forEach((ln, lIdx) => {
              ctx.fillText(ln, cx + cellPad, curY + cellPad + lIdx * 29);
            });
          });
          curY += rowH;
        }
        curY += 14;
      }
    }

    return pageCanvases.map((c) => c.toDataURL('image/jpeg', 0.9));
  }

  const handleDocxFile = async (file) => {
    if (!file || !/\.docx$/i.test(file.name)) return;
    try {
      const pages = await renderDocxToA4Pages(file);
      if (pages.length) {
        window.__qcLastPdfPages = pages;
      }
    } catch (e) {
      console.warn('[qc-docx-pages]', e);
    }
  };

  document.addEventListener('change', (e) => {
    const inp = e.target;
    if (inp && inp.id === 'qcOfflineFileInput' && inp.files?.[0]) {
      void handleDocxFile(inp.files[0]);
    }
  }, true);

  document.addEventListener('drop', (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (file && /\.docx$/i.test(file.name)) {
      void handleDocxFile(file);
    }
  }, true);
})();
