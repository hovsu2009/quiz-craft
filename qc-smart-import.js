(function () {
  const GEMINI_KEY_STORAGE = 'qc-user-gemini-api-key-v1';
  let smartAttachments = [];

  const getKeyInp = () => document.getElementById('qcUserGeminiKeyInput');
  const getStatusEl = () => document.getElementById('qcGeminiKeyStatus');
  const getStripEl = () => document.getElementById('qcSmartMediaStrip');
  const getTextEl = () => document.getElementById('qcSmartRawText');

  function findOptionSequence(source) {
    const candidates = [...String(source || '').matchAll(/(?<![A-Za-z0-9])([A-D])[.)]\s*/g)];
    // Trong Word, nội dung của một lựa chọn đôi khi chính là "A." hoặc "B.".
    // Chọn chuỗi nhãn A → B → C → D thay vì cắt nhầm chữ cái nằm trong nội dung.
    for (let i = 0; i < candidates.length; i++) {
      if (candidates[i][1] !== 'A') continue;
      const sequence = [candidates[i]];
      let cursor = i + 1;
      for (const expected of ['B', 'C', 'D']) {
        const found = candidates.find((candidate, index) => index >= cursor && candidate[1] === expected);
        if (!found) break;
        const foundIndex = candidates.indexOf(found);
        sequence.push(found);
        cursor = foundIndex + 1;
      }
      if (sequence.length === 4) return sequence;
    }
    return candidates.slice(0, 4);
  }

  function detectAiProvider(key) {
    const k = String(key || '').trim();
    if (k.startsWith('sk-or-')) return 'openrouter';
    if (k.startsWith('gsk_')) return 'groq';
    if (k.startsWith('AIza') || k.startsWith('AQ.')) return 'gemini';
    return '';
  }

  function syncKeyStatus() {
    let saved = '';
    try { saved = localStorage.getItem(GEMINI_KEY_STORAGE) || ''; } catch (e) {}
    const inp = getKeyInp(), st = getStatusEl();
    if (inp && saved && !inp.value) inp.value = saved;
    const prov = detectAiProvider(saved);
    const names = { openrouter: 'OpenRouter AI', groq: 'Groq AI', gemini: 'Google Gemini' };
    if (st) st.textContent = prov ? `✅ Đã lưu API Key (${names[prov]}) — sẵn sàng chạy!` : 'Chưa lưu API Key cá nhân.';
  }

  function renderAttachments() {
    const strip = getStripEl();
    if (!strip) return;
    strip.replaceChildren();
    smartAttachments.forEach((att, idx) => {
      const chip = document.createElement('div');
      chip.style.cssText = 'display:inline-flex;align-items:center;gap:6px;padding:4px 9px;border-radius:9px;border:1px solid var(--line);background:var(--surface);font-size:11.5px;color:var(--ink)';
      chip.innerHTML = `<span>${att.kind === 'pdf' ? '📕' : '🖼️'} ${escapeHtml(att.name)}</span><button type="button" style="border:0;background:transparent;color:var(--danger);font-weight:900;cursor:pointer;padding:0 2px">×</button>`;
      chip.querySelector('button').onclick = () => { smartAttachments.splice(idx, 1); renderAttachments(); };
      strip.append(chip);
    });
  }

  function pushToJsonPreview(questionsArr, sourceLabel) {
    document.getElementById('qcAiPreviewModal')?.remove();
    const ov = document.createElement('div');
    ov.id = 'qcAiPreviewModal';
    ov.className = 'modal';
    ov.style.zIndex = '285000';

    const typeMap = { multiple: 'Trắc nghiệm', truefalse: 'Đúng / Sai', short: 'Trả lời ngắn', essay: 'Tự luận' };
    const autoTitle = String(window.__qcLastDetectedExamTitle || '').trim();
    const cardsHtml = questionsArr.map((q, idx) => {
      const qImg = q.media?.url || q.mediaItems?.[0]?.url || '';
      let bodyHtml = '';
      if (q.type === 'multiple' && Array.isArray(q.options)) {
        bodyHtml = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:6px;margin-top:8px">` +
          q.options.map((opt, oi) => {
            const isAns = oi === Number(q.answer);
            const oImg = q.optionMedia?.[oi]?.url || '';
            return `<div style="padding:7px 10px;border-radius:9px;border:1px solid ${isAns ? '#34d399' : 'var(--line)'};background:${isAns ? 'var(--success-soft)' : 'var(--paper)'};font-size:12px">
              <div style="font-weight:${isAns ? '800' : '600'};color:${isAns ? '#6ee7b7' : 'var(--ink)'}"><b>${LETTERS[oi]}.</b> ${renderRichText(opt)} ${isAns ? '✓' : ''}</div>
              ${oImg ? `<img src="${oImg}" style="display:block;max-height:85px;margin-top:5px;border-radius:6px;border:1px solid var(--line)">` : ''}
            </div>`;
          }).join('') + `</div>`;
      } else if (q.type === 'truefalse' && Array.isArray(q.statements)) {
        bodyHtml = `<div style="display:grid;gap:5px;margin-top:8px">` +
          q.statements.map((st, si) => {
            const sImg = st.media?.[0]?.url || '';
            return `<div style="padding:6px 10px;border-radius:8px;border:1px solid var(--line);background:var(--paper);font-size:12px;display:flex;justify-content:space-between;align-items:center;gap:8px">
              <div><b>${TF_LETTERS[si]})</b> ${renderRichText(st.text)}${sImg ? `<img src="${sImg}" style="display:block;max-height:80px;margin-top:4px;border-radius:6px">` : ''}</div>
              <span style="font-weight:800;color:${st.correct===null||q.missingAnswer?'#fbbf24':(st.correct?'#34d399':'#f87171')};white-space:nowrap">${st.correct===null||q.missingAnswer?'Chưa rõ':(st.correct?'Đúng':'Sai')}</span>
            </div>`;
          }).join('') + `</div>`;
      } else if (q.answer) {
        bodyHtml = `<div style="margin-top:7px;padding:6px 10px;border-radius:8px;background:var(--success-soft);color:#6ee7b7;font-size:12px;font-weight:750">Đáp án: ${renderRichText(q.answer)}</div>`;
      }

      return `<div style="padding:13px 15px;border-radius:14px;border:1px solid var(--line);background:var(--surface)">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap">
          <span style="padding:2px 8px;border-radius:6px;background:color-mix(in srgb,var(--primary) 16%,transparent);color:var(--primary);font-size:11px;font-weight:800">Câu ${idx + 1} · ${typeMap[q.type] || 'Trắc nghiệm'}</span>
          ${qImg ? '<span style="font-size:11px;color:#38bdf8;font-weight:750">🖼️ Ảnh câu hỏi</span>' : ''}
          ${q.optionMedia?.some(m => m.url) ? '<span style="font-size:11px;color:#34d399;font-weight:750">🖼️ Ảnh đáp án</span>' : ''}
          ${q.missingAnswer ? '<span style="font-size:11px;color:#fbbf24;font-weight:800">⚠ Chưa xác định đáp án</span>' : ''}
        </div>
        <div style="font-size:13px;line-height:1.5;color:var(--ink)">${renderRichText(q.prompt)}</div>
        ${qImg ? `<img src="${qImg}" style="display:block;max-height:150px;margin-top:8px;border-radius:9px;border:1px solid var(--line)">` : ''}
        ${bodyHtml}
      </div>`;
    }).join('');

    ov.innerHTML = `<div class="modal-backdrop"></div>
      <section class="settings-card qc-orbit-card" role="dialog" aria-modal="true" style="width:min(100%,860px);max-height:90vh;display:flex;flex-direction:column;padding:24px">
        <button type="button" class="modal-close" aria-label="Đóng">×</button>
        <h2 style="font-family:'Be Vietnam Pro',sans-serif;font-size:20px;margin-bottom:4px;color:var(--primary)">✨ Xem trước đề (${questionsArr.length} câu)</h2>
        <p class="auth-intro" style="margin-bottom:12px;font-size:12.5px">Nguồn: <b>${escapeHtml(sourceLabel)}</b>${autoTitle ? ` · Tên đề: <b style="color:var(--ink)">${escapeHtml(autoTitle)}</b>` : ''}</p>
        <div style="flex:1;overflow-y:auto;display:grid;gap:10px;padding-right:4px">${cardsHtml}</div>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px;padding-top:12px;border-top:1px solid var(--line)">
          <button type="button" class="button button-ghost" id="qcAiPrevCancel">Hủy bỏ</button>
          <button type="button" class="button button-primary" id="qcAiPrevConfirm" style="min-width:190px">✅ Thêm ${questionsArr.length} câu vào bộ đề</button>
        </div>
      </section>`;
    document.body.append(ov);
    const close = () => ov.remove();
    ov.querySelector('.modal-close').onclick = close;
    ov.querySelector('.modal-backdrop').onclick = close;
    ov.querySelector('#qcAiPrevCancel').onclick = close;
    const applyAnswerTextToQuestions = (qs, rawAns) => {
      const txt = String(rawAns || '').replace(/\r/g, '');
      const mcq = {}, tf = {}, sh = {};
      for (const m of txt.matchAll(/(?:^|[\s|;,])(?:Câu\s*)?(\d{1,4})\s*[:.=?\-–)]?\s*([A-D])(?=$|[\s|;,])/gi)) {
        mcq[Number(m[1])] = m[2].toUpperCase().charCodeAt(0) - 65;
      }
      for (const line of txt.split(/\n/)) {
        const id = line.match(/(?:Câu\s*)?(\d{1,4})\s*[:.\-–)]/i);
        if (!id) continue;
        const labels = {};
        for (const m of line.matchAll(/(?:^|[\s,;|])([a-d])[.)]\s*([ĐđSsTtFf])(?=$|[\s,;|.])/gi)) labels[m[1].toLowerCase()] = /[ĐđTt]/.test(m[2]);
        if (['a','b','c','d'].every(k=>Object.prototype.hasOwnProperty.call(labels,k))) tf[Number(id[1])] = ['a','b','c','d'].map(k=>labels[k]);
        else { const marks=line.match(/[ĐđSsTtFf]/g)||[]; if(marks.length===4) tf[Number(id[1])] = marks.map(c=>/[ĐđTt]/i.test(c)); }
      }
      for (const m of txt.matchAll(/(?:^|\n)\s*(?:Câu\s*)?(\d{1,4})\s*[:.\-–]\s*([+\-−]?\d+(?:[.,/]\d+)?)\s*(?=$|\n)/g)) {
        sh[Number(m[1])] = m[2].replace('−', '-').trim();
      }
      let matched = 0;
      qs.forEach((q, idx) => {
        const n = idx + 1;
        if (q.type === 'multiple' && Number.isInteger(mcq[n]) && mcq[n] < (q.options?.length || 0)) {
          q.answer = mcq[n];
          q.missingAnswer = false;
          matched++;
        } else if (q.type === 'truefalse' && Array.isArray(tf[n]) && Array.isArray(q.statements)) {
          q.statements.forEach((st, si) => { if (si < tf[n].length) st.correct = tf[n][si]; });
          q.missingAnswer = false;
          matched++;
        } else if (q.type === 'short' && sh[n]) {
          q.answer = sh[n];
          q.missingAnswer = false;
          matched++;
        }
      });
      return matched;
    };

    const askMissingAnswerModal = (missingCount) => new Promise((resolve) => {
      const m = document.createElement('div');
      m.className = 'modal';
      m.style.zIndex = '290000';
      m.innerHTML = `<div class="modal-backdrop"></div>
        <section class="settings-card" role="dialog" aria-modal="true" style="width:min(100%,520px);padding:22px">
          <h3 style="margin:0 0 6px;color:var(--primary)">Đề chưa có đủ đáp án (${missingCount} câu)</h3>
          <p class="auth-intro" style="margin:0 0 10px;font-size:12.5px">Bạn có thể tải file đáp án (.docx, .txt) hoặc dán nhanh bảng đáp án (ví dụ: <code>1A 2B 3C</code>) rồi bấm ghép và tiếp tục.</p>
          <input type="file" id="qcMissAnsFile" accept=".docx,.txt" style="margin-bottom:8px;font-size:12px">
          <textarea id="qcMissAnsText" rows="4" placeholder="1. A | 2. B | 3. C&#10;Hoặc: 1. Đ-S-Đ-S" style="width:100%;padding:9px;border-radius:10px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font-size:12.5px"></textarea>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;flex-wrap:wrap">
            <button type="button" class="button button-ghost" id="qcMissSkip">Tiếp tục không cần đáp án</button>
            <button type="button" class="button button-primary" id="qcMissApply">Ghép đáp án & tiếp tục</button>
          </div>
        </section>`;
      document.body.append(m);
      const ta = m.querySelector('#qcMissAnsText');
      m.querySelector('#qcMissAnsFile').onchange = async (ev) => {
        const f = ev.target.files?.[0];
        if (!f) return;
        try {
          if (/\.docx$/i.test(f.name)) {
            const res = await extractDocxWithImages(f);
            ta.value = res.text || '';
          } else {
            ta.value = await f.text();
          }
        } catch (err) {
          toast(err.message || 'Không đọc được file đáp án.');
        }
      };
      m.querySelector('#qcMissSkip').onclick = () => { m.remove(); resolve(''); };
      m.querySelector('#qcMissApply').onclick = () => { const v = ta.value; m.remove(); resolve(v); };
    });

    ov.querySelector('#qcAiPrevConfirm').onclick = async () => {
      const missingCount = questionsArr.filter(q => q.missingAnswer === true).length;
      if (missingCount > 0) {
        const ansRaw = await askMissingAnswerModal(missingCount);
        if (ansRaw && ansRaw.trim()) {
          const updated = applyAnswerTextToQuestions(questionsArr, ansRaw);
          toast(`Đã ghép đáp án cho ${updated} câu.`);
        }
      }
      close();
      if (autoTitle && typeof projects !== 'undefined') {
        projectName = autoTitle;
        if (typeof meta === 'object') meta.title = autoTitle;
        const curProj = projects.find(p => String(p.id) === String(activeProjectId));
        if (curProj) {
          curProj.name = autoTitle;
          curProj.meta = { ...(curProj.meta || {}), title: autoTitle };
        }
        if (typeof applyMeta === 'function') applyMeta();
        if (typeof renderProjects === 'function') renderProjects();
      }
      el.jsonImportText.value = JSON.stringify({ questions: questionsArr }, null, 2);
      parseJsonImport();
      if (el.applyJsonImportBtn && !el.applyJsonImportBtn.disabled) {
        await applyJsonImport();
      }
    };
  }

  async function extractDocxWithImages(file) {
    if (typeof window.JSZip === 'undefined') throw new Error('Thư viện đọc Word đang tải, thử lại sau 2 giây.');
    const zip = await window.JSZip.loadAsync(await file.arrayBuffer());
    const docXml = await zip.file('word/document.xml')?.async('string');
    if (!docXml) throw new Error('Không đọc được file Word (.docx).');
    const relsMap = {};
    const relsXml = await zip.file('word/_rels/document.xml.rels')?.async('string');
    if (relsXml) new DOMParser().parseFromString(relsXml, 'text/xml').querySelectorAll('Relationship').forEach(rel => {
      const id = rel.getAttribute('Id'), target = rel.getAttribute('Target');
      if (id && target) relsMap[id] = target.startsWith('/') ? target.slice(1) : ('word/' + target.replace(/^\.\//, ''));
    });
    const imgCache = {};
    const getEmbedUrl = async (rId) => {
      if (imgCache[rId]) return imgCache[rId];
      const path = relsMap[rId], zFile = path && zip.file(path);
      if (!zFile) return '';
      const ext = path.split('.').pop().toLowerCase();
      const mime = ext === 'png' ? 'image/png' : ext === 'gif' ? 'image/gif' : ext === 'svg' ? 'image/svg+xml' : 'image/jpeg';
      imgCache[rId] = `data:${mime};base64,${await zFile.async('base64')}`;
      return imgCache[rId];
    };
    const xmlDoc = new DOMParser().parseFromString(docXml, 'text/xml');
    const lines = [], inlineImages = {}, colorCounts = {};
    let imgSeq = 0;
    const runStyle = (run) => {
      const props = run.getElementsByTagName('w:rPr')[0];
      const attrVal = (el, attr='val') => el?.getAttribute('w:'+attr) || el?.getAttribute(attr) || '';
      const propEl = tag => props?.getElementsByTagName('w:'+tag)[0] || null;
      const val = (tag, attr='val') => attrVal(propEl(tag), attr);
      const color = String(val('color') || 'DEFAULT').toUpperCase();
      const underlineVal = val('u');
      const highlightVal = val('highlight');
      const shadeFill = val('shd', 'fill');
      const highlight = Boolean(highlightVal && !['none','white'].includes(highlightVal.toLowerCase())) || Boolean(shadeFill && !['auto','FFFFFF','ffffff'].includes(shadeFill));
      const enabled = tag => {
        const el = props?.getElementsByTagName('w:'+tag)[0];
        if (!el) return false;
        const v = el.getAttribute('w:val') || el.getAttribute('val');
        return v !== '0' && v !== 'false' && v !== 'off';
      };
      return { color, hasU: !!underlineVal && underlineVal !== 'none', hasHl: highlight, hasBold: enabled('b'), hasItalic: enabled('i') };
    };
    for (const para of Array.from(xmlDoc.getElementsByTagName('w:p'))) {
      let lineText = '';
      const runs = [];
      for (const r of Array.from(para.getElementsByTagName('w:r'))) {
        const style = runStyle(r);
        let txt = '';
        Array.from(r.getElementsByTagName('w:t')).forEach(t => { txt += t.textContent || ''; });
        if (txt) {
          runs.push({ start: lineText.length, end: lineText.length + txt.length, style });
          if (style.color !== 'DEFAULT' && style.color !== 'AUTO') colorCounts[style.color] = (colorCounts[style.color] || 0) + txt.length;
          lineText += txt;
        }
        for (const b of Array.from(r.getElementsByTagName('a:blip'))) {
          const url = await getEmbedUrl(b.getAttribute('r:embed'));
          if (url) { const tok = `[[IMG_${++imgSeq}]]`; inlineImages[tok] = url; lineText += ` ${tok} `; }
        }
      }
      if (!lineText.trim()) continue;
      // Chèn metadata định dạng cho từng phương án; giữ nguyên nội dung để bộ tách đề xử lý sau.
      const optionRx = /(?<![A-Za-z0-9])([A-Da-d])[.)]\s*/g;
      const markers = findOptionSequence(lineText);
      const inserts = [];
      markers.forEach((m, ix) => {
        const contentStart = m.index + m[0].length;
        const contentEnd = ix + 1 < markers.length ? markers[ix + 1].index : lineText.length;
        const overlapping = runs.filter(r => r.end > contentStart && r.start < contentEnd);
        const spanLength = Math.max(1, contentEnd - contentStart);
        const coverage = predicate => overlapping.reduce((sum, r) => {
          if (!predicate(r.style)) return sum;
          return sum + Math.max(0, Math.min(contentEnd, r.end) - Math.max(contentStart, r.start));
        }, 0) / spanLength;
        const colorWeights = new Map();
        overlapping.forEach(r => {
          const c = String(r.style.color || 'DEFAULT').toUpperCase();
          const amount = Math.max(0, Math.min(contentEnd, r.end) - Math.max(contentStart, r.start));
          colorWeights.set(c, (colorWeights.get(c) || 0) + amount);
        });
        const rankedColors = [...colorWeights.entries()].sort((a,b)=>b[1]-a[1]);
        const color = rankedColors[0] && rankedColors[0][1] / spanLength >= 0.55 ? rankedColors[0][0] : 'DEFAULT';
        const st = {
          color,
          hasU: coverage(x=>x.hasU) >= 0.45,
          hasHl: coverage(x=>x.hasHl) >= 0.65,
          hasBold: coverage(x=>x.hasBold) >= 0.65,
          hasItalic: coverage(x=>x.hasItalic) >= 0.65
        };
        const sig = `${st.color}|u:${+st.hasU}|h:${+st.hasHl}|b:${+st.hasBold}|i:${+st.hasItalic}`;
        inserts.push({ at: contentEnd, token: ` [[OPTSTYLE:${m[1]}:${sig}]]` });
      });
      for (const x of inserts.sort((a,b)=>b.at-a.at)) lineText = lineText.slice(0,x.at) + x.token + lineText.slice(x.at);
      lines.push(lineText.trim());
    }
    const profile = Object.entries(colorCounts).map(([color,count]) => `[[QCDOCSTYLE:${color}:${count}]]`).join('');
    return { text: (profile ? profile + '\n' : '') + lines.join('\n'), inlineImages };
  }

  async function extractPdfText(file) {
    if (typeof window.pdfjsLib === 'undefined') throw new Error('Thư viện đọc PDF đang tải, thử lại sau 2 giây.');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = ['https:/', 'cdn.jsdelivr' + '.net', 'npm', 'pdfjs-dist@3.11.174', 'build', 'pdf.worker.min.js'].join('/');
    const pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
    const pages = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const tc = await (await pdf.getPage(p)).getTextContent();
      let lastY = null, str = '';
      tc.items.forEach(it => {
        const y = it.transform ? it.transform[5] : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) str += '\n';
        else if (str && !str.endsWith(' ') && !str.endsWith('\n')) str += ' ';
        str += it.str || '';
        lastY = y;
      });
      pages.push(str);
    }
    return pages.join('\n');
  }

  function parseStructuredExamText(rawText, inlineImages = {}) {
    const text = String(rawText || '').replace(/\r/g, '');
    if (!text.trim()) throw new Error('Chưa có nội dung đề thi để bóc tách.');
    const headingRx = /(?:^|\n)\s*(?:BẢNG\s+ĐÁP\s+ÁN|ĐÁP\s+ÁN\s*(?:CHI\s+TIẾT|THAM\s+KHẢO)?|HƯỚNG\s+DẪN\s+CHẤM)\s*[:\-]?\s*(?:\n|$)/i;
    const ansSplit = text.split(headingRx);
    const bodyText = ansSplit[0] || text, keyText = ansSplit.slice(1).join('\n');
    const mcqKey = {}, tfKey = {}, shortKey = {};
    const parseTfLine = raw => {
      const text = String(raw || '').replace(/\[\[OPTSTYLE:[^\]]+\]\]/g, '');
      const labeled = {};
      for (const m of text.matchAll(/(?:^|[:\s,;|])([a-d])[.)]\s*([ĐđSsTtFf])(?=$|[\s,;|.])/gi)) labeled[m[1].toLowerCase()] = /[ĐđTt]/.test(m[2]);
      if (['a','b','c','d'].every(k => Object.prototype.hasOwnProperty.call(labeled,k))) return ['a','b','c','d'].map(k=>labeled[k]);
      const compact = text.match(/(?:^|[:=\s])([ĐđSsTtFf](?:[\s,;|/\-–]*[ĐđSsTtFf]){3})(?![a-zA-ZÀ-ỹ0-9])/i);
      const chars = compact && (compact[1].match(/[ĐđSsTtFf]/g) || []);
      return chars?.length === 4 ? chars.map(c => /[ĐđTt]/i.test(c)) : null;
    };
    if (keyText) {
      for (const m of keyText.matchAll(/(?:Câu\s*)?(\d{1,3})\s*[:.\-–]?\s*([A-D])(?![a-zA-ZÀ-ỹ])/g)) mcqKey[Number(m[1])] = m[2].toUpperCase().charCodeAt(0) - 65;
      for (const m of keyText.matchAll(/(?:Câu\s*)?(\d{1,3})[^\n]{0,50}/g)) {
        const n = Number(m[1]), line = m[0];
        const tf = parseTfLine(line);
        if (tf) tfKey[n] = tf;
        const short = line.match(/(?:Đáp\s*án\s*[:：]?\s*)?([+\-−]?\d+(?:[.,/]\d+)?)(?:\s*(?:nu|nucleotide|%|điểm))?/i);
        if (short && !/[A-D]\s*[.)]/i.test(line)) shortKey[n] = short[1].replace('−','-');
      }
    }
    const extractTokens = (str) => {
      const mediaItems = [], optionStyles = {};
      let value = String(str || '').replace(/\[\[OPTSTYLE:([A-Da-d]):([^\]]+)\]\]/g, (_all, letter, sig) => {
        const parts = sig.split('|');
        const color = parts[0] || 'DEFAULT';
        optionStyles[letter] = { color, sig, hasU: /(?:^|\|)u:1/.test(sig), hasHl: /(?:^|\|)h:1/.test(sig), hasBold: /(?:^|\|)b:1/.test(sig), hasItalic: /(?:^|\|)i:1/.test(sig), star: false };
        return '';
      });
      const visibleForMarks = value.replace(/\[\[(?:OPTSTYLE|QCDOCSTYLE):[^\]]+\]\]/g, '');
      const starMark = /(?:^|[\s([{])(?:\*|★|☆|✓|✔|☑)(?=$|[\s)\]},.;:])/u.test(visibleForMarks);
      if (starMark) Object.values(optionStyles).forEach(style => { style.star = true; });
      const clean = value.replace(/\[\[QCDOCSTYLE:[^\]]+\]\]/g,'').replace(/\[\[IMG_(\d+)\]\]/g, tok => {
        if (inlineImages[tok]) mediaItems.push({ type: 'image', url: inlineImages[tok] });
        return '';
      }).replace(/\s+/g, ' ').trim();
      return { clean, mediaItems, optionStyles };
    };
    const qMarker = /(?:^|\n)\s*Câu\s+\d+\s*(?:<(?:B|H|VD)>\s*)?[:.)\-–]/i;
    const starts = [...bodyText.matchAll(/(?<![\p{L}\p{N}])(?=Câu\s+\d+\s*(?:<(?:B|H|VD)>\s*)?[:.)\-–])/giu)].map(m=>m.index);
    const blocks = starts.length ? starts.map((st,i)=>bodyText.slice(st, starts[i+1] ?? bodyText.length).trim()).filter(Boolean) : [];
    if (!blocks.length) throw new Error('Không thấy mẫu "Câu 1...", "Câu 2...". Hãy dùng Tầng 2 (AI Gemini) cho đề tự do!');
    const out = [];
    blocks.forEach((blk, idx) => {
      const nm = blk.match(/^Câu\s+(\d+)\s*(?:<(B|H|VD)>\s*)?[:.)\-–]\s*/i);
      const qNum = nm ? Number(nm[1]) : idx + 1;
      const level = nm?.[2] || '';
      let rest = blk.slice(nm ? nm[0].length : 0).trim();
      const inlineTf = parseTfLine((rest.match(/Đáp\s*án\s*[:：]?[^\n]*/i)||[])[0] || '');
      const shortInline = rest.match(/Đáp\s*án\s*[:：]\s*([^\n]+)/i);
      // T/F labels are lower-case a)–d); MCQ A)–D) must never be mistaken for them.
      // Tabs are accepted because Word often places two statements in one paragraph.
      const tfMarkerRx = /(?<![A-Za-z0-9])([a-d])[.)]\s+/g;
      const tfMarkerHits = [...rest.matchAll(tfMarkerRx)];
      let tfStart = -1;
      for (let i = 0; i + 3 < tfMarkerHits.length; i++) {
        if (tfMarkerHits.slice(i, i + 4).map(x => x[1]).join('') === 'abcd') {
          tfStart = tfMarkerHits[i].index;
          break;
        }
      }
      if (tfStart >= 0) {
        let tfSection = rest.slice(tfStart);
        tfSection = tfSection.replace(/Đáp\s*án\s*[:：]?[\s\S]*$/i, '');
        const promptPart = rest.slice(0, tfStart).replace(/Đáp\s*án\s*[:：]?[\s\S]*$/i,'');
        const { clean: prompt, mediaItems } = extractTokens(promptPart);
        const markerRx = /(?<![A-Za-z0-9])([a-d])[.)]\s*/g;
        const markers = [...tfSection.matchAll(markerRx)];
        const statements = markers.map((m,i)=>{
          const st = m.index + m[0].length, en = markers[i+1]?.index ?? tfSection.length;
          const pt = tfSection.slice(st,en).trim();
          const e = extractTokens(pt);
          return { label:m[1].toLowerCase(), text:e.clean, correct:null, media:e.mediaItems, style:e.optionStyles[m[1].toLowerCase()]||null };
        }).filter(x=>x.text || x.media.length).slice(0,4);
        const statementStyles = statements.map((st,j)=>({index:j,label:st.label,...(st.style||{})}));
        const py4 = globalThis.QCImportPY4?.resolve?.({questionType:'truefalse',questionNumber:qNum,legacyKey:tfKey[qNum]||inlineTf,keyText,documentText:text,statementStyles});
        const kArr = Array.isArray(tfKey[qNum]) ? tfKey[qNum] : (Array.isArray(inlineTf) ? inlineTf : (py4?.status==='found' && Array.isArray(py4.answer) ? py4.answer : null));
        const finalStatements = statements.map((st,j)=>({ ...st, correct:Array.isArray(kArr)&&j<kArr.length?kArr[j]:null }));
        const missingAnswer = !Array.isArray(kArr);
        const decision = py4 || (missingAnswer ? {status:'none',evidence:'Không tìm thấy khóa Đúng/Sai.'} : {status:'found',answer:kArr,evidence:'Đã đọc đáp án Đúng/Sai theo nhãn a–d.'});
        out.push({ type:'truefalse', prompt, level, mediaItems, statements:finalStatements, missingAnswer, answerDetectionStatus:missingAnswer?decision.status:'found', answerDetectionEvidence:decision.evidence||'Đã đọc đáp án Đúng/Sai theo nhãn a–d.', explanation:'' });
        return;
      }
      const optRx = /(?<![A-Za-z0-9])([A-D])[.)]\s*/g;
      const optMatches = findOptionSequence(rest);
      if (optMatches.length >= 2) {
        const first = optMatches[0].index + optMatches[0][0].length - optMatches[0][1].length - 2;
        const optStart = optMatches[0].index;
        const promptPart = rest.slice(0,optStart).replace(/(?:^|\n)\s*Đáp\s*án\s*[:：]?[^\n]*/i,'');
        const { clean: prompt, mediaItems } = extractTokens(promptPart);
        const options = [], optionMedia = [], optionStyles = [];
        optMatches.slice(0,4).forEach((m,i)=>{
          const contentStart = m.index + m[0].length;
          const contentEnd = optMatches[i+1]?.index ?? rest.length;
          const e = extractTokens(rest.slice(contentStart,contentEnd));
          options.push(e.clean || 'Hình ảnh');
          optionMedia.push(e.mediaItems[0] || {type:'none',url:''});
          optionStyles.push({ index:i, ...(e.optionStyles[m[1].toUpperCase()] || {color:'DEFAULT',sig:'DEFAULT',hasU:false,hasHl:false,hasBold:false,star:false}) });
        });
        const legacyKey = Number.isInteger(mcqKey[qNum]) ? mcqKey[qNum] : null;
        const py4 = globalThis.QCImportPY4?.resolve?.({questionType:'multiple',questionNumber:qNum,legacyKey,keyText,documentText:text,options,optionStyles});
        const detected = py4?.status === 'found' && Number.isInteger(py4.answer) ? py4.answer : null;
        const missingAnswer = detected === null;
        out.push({ type:'multiple', prompt, level, mediaItems, options, optionMedia, optionStyles, answer:missingAnswer?-1:detected, missingAnswer, answerDetectionStatus:py4?.status || 'none', answerDetectionEvidence:py4?.evidence || 'Không tìm thấy đáp án đáng tin cậy.', explanation:'' });
        return;
      }
      const cleanRest = rest.replace(/Đáp\s*án\s*[:：]?[\s\S]*$/i,'');
      const { clean: prompt, mediaItems } = extractTokens(cleanRest);
      const shortAnswer = shortKey[qNum] || (shortInline ? shortInline[1].trim() : '');
      if (shortAnswer) {
        out.push({type:'short',prompt,level,mediaItems,answer:shortAnswer,missingAnswer:false,answerDetectionStatus:'found',answerDetectionEvidence:'Tìm thấy đáp án ngắn trong nội dung tài liệu.',explanation:''});
      } else {
        const type = /tự\s*luận|trình\s*bày|phân\s*tích|giải\s*thích/i.test(prompt) ? 'essay' : 'short';
        out.push({type,prompt,level,mediaItems,answer:'',missingAnswer:type==='short',answerDetectionStatus:type==='short'?'none':'not_applicable',answerDetectionEvidence:type==='short'?'Không tìm thấy đáp án ngắn.':'Câu tự luận không yêu cầu khóa đáp án.',explanation:''});
      }
    });
    return out;
  }
  window.QCSmartParseText = parseStructuredExamText;

  async function cropImageFromAttachment(att, box) {
    if (!att || att.kind !== 'image' || !Array.isArray(box) || box.length !== 4) return '';
    const [ymin, xmin, ymax, xmax] = box.map(Number);
    if (![ymin, xmin, ymax, xmax].every(Number.isFinite) || ymax <= ymin || xmax <= xmin) return '';
    if ((ymax - ymin) > 360 || ((ymax - ymin) * (xmax - xmin)) > 260000) return '';
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const sx = Math.max(0, Math.floor((xmin / 1000) * img.width) - 8);
        const sy = Math.max(0, Math.floor((ymin / 1000) * img.height) - 8);
        const sw = Math.min(img.width - sx, Math.ceil(((xmax - xmin) / 1000) * img.width) + 16);
        const sh = Math.min(img.height - sy, Math.ceil(((ymax - ymin) / 1000) * img.height) + 16);
        if (sw < 15 || sh < 15) return resolve('');
        const c = document.createElement('canvas');
        c.width = sw; c.height = sh;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, sw, sh);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        resolve(c.toDataURL('image/jpeg', 0.88));
      };
      img.onerror = () => resolve('');
      img.src = `data:${att.mime};base64,${att.base64}`;
    });
  }

  async function renderPdfBase64ToImages(base64Pdf, maxPages = 5, onProgress) {
    if (typeof window.pdfjsLib === 'undefined') throw new Error('Thư viện đọc PDF đang tải, thử lại sau 2 giây.');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = ['https:/', 'cdn.jsdelivr' + '.net', 'npm', 'pdfjs-dist@3.11.174', 'build', 'pdf.worker.min.js'].join('/');
    const bin = atob(base64Pdf);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const pdf = await window.pdfjsLib.getDocument({ data: bytes }).promise;
    const imgs = [];
    const total = Math.min(pdf.numPages, maxPages);
    for (let p = 1; p <= total; p++) {
      if (onProgress) onProgress(`⏳ Đang chuyển trang PDF ${p}/${total} sang ảnh...`);
      const page = await pdf.getPage(p);
      const vp = page.getViewport({ scale: 1.25 });
      const canvas = document.createElement('canvas');
      canvas.width = vp.width; canvas.height = vp.height;
      await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      const b64 = canvas.toDataURL('image/jpeg', 0.78).split(',')[1] || '';
      if (b64) imgs.push({ kind: 'image', mime: 'image/jpeg', base64: b64, name: `Trang-${p}.jpg` });
    }
    return imgs;
  }

  async function runGeminiDirectParse(apiKey, rawText, attachments, onProgress) {
    const provider = detectAiProvider(apiKey);
    if (!provider) throw new Error('API Key không hợp lệ. Mã phải bắt đầu bằng "sk-or-" (OpenRouter), "gsk_" (Groq) hoặc "AIza" / "AQ." (Gemini).');

    const sysInstruction = [
      'Bạn là bộ trích xuất đề thi chuyên nghiệp cho Quiz Craft.',
      'Hãy đọc toàn bộ tài liệu/hình ảnh và trả về DUY NHẤT một JSON hợp lệ theo mẫu:',
      '{"examTitle":"Tên tiêu đề chính xác của đề thi (nếu không thấy thì để chuỗi rỗng)","questions":[{"type":"multiple|truefalse|short|essay","level":"nb|th|vd","prompt":"nội dung câu hỏi","options":["A","B","C","D"],"answer":0,"statements":[{"text":"ý a","correct":true}],"explanation":"lời giải ngắn gọn","imgIndex":0,"cropBox":[ymin,xmin,ymax,xmax]}]}',
      'Quy tắc bắt buộc:',
      '1. Công thức toán/lý/hóa viết chuẩn ký hiệu dễ đọc, GIỮ NGUYÊN ngoặc đoạn/khoảng như [-2; 2], (0; +∞) và khoảng trắng tiếng Việt chuẩn (ví dụ: nhỏ nhất, x^2, H2O, √(x+1)).',
  '1b. cropBox [ymin,xmin,ymax,xmax] CHỈ được ôm sát DUY NHẤT hình vẽ/bảng biến thiên thuộc chính câu hỏi đó (thường cao 80..260 trên thang 1000). Tuyệt đối KHÔNG cắt dính chữ câu trước, câu sau hay đáp án A/B/C/D.',
      '2. multiple: 2-4 options (bỏ tiền tố A. B. C. D.), answer là chỉ số 0..3.',
      '3. truefalse: 4 statements {text, correct} (bỏ tiền tố a), a -). Nếu đề bài gốc liệt kê các ý bằng gạch đầu dòng (- / •) trùng với các ý a, b, c, d ở phần đáp án thì XÓA các dòng gạch đầu dòng đó khỏi prompt, chỉ giữ lại lời dẫn để không bị nhân đôi nội dung.',
      '4. short: answer là đáp án ngắn gọn chuẩn hóa.',
      '5. Nếu đề không ghi đáp án, hãy tự giải chính xác để điền answer/correct và explanation.',
      '6. SUY LUẬN KỸ VỊ TRÍ HÌNH ẢNH (CỰC KỲ QUAN TRỌNG): Phải phân biệt chính xác đâu là ảnh của CÂU HỎI và đâu là ảnh của ĐÁP ÁN:',
      '- Nếu ảnh thuộc đề bài (nằm trên các đáp án A/B/C/D hoặc nằm cạnh lời dẫn câu hỏi): dùng "cropBox":[ymin,xmin,ymax,xmax] (với PDF/ảnh) hoặc "wordImg":"[[IMG_x]]" (với Word).',
      '- Nếu ảnh thuộc từng lựa chọn A, B, C, D (thường xếp thành hàng ngang/lưới 2x2 ngay sau chữ A., B., C., D.): KHÔNG gộp vào ảnh câu hỏi! Phải tách riêng từng ảnh vào mảng "optionCropBoxes":[[ymin,xmin,ymax,xmax],...] (đủ 4 phần tử tương ứng A,B,C,D, phần tử nào không có ảnh thì để null) hoặc "optionWordImgs":["[[IMG_x]]",...] (tương ứng A,B,C,D, không có thì để ""). Nếu đáp án chỉ có hình không có chữ thì ghi text là "Hình ảnh".',
      '- Nếu ảnh thuộc từng phát biểu a, b, c, d của câu Đúng/Sai: gán vào "cropBox" hoặc "wordImg" bên trong object statement tương ứng.',
      '- Mọi thẻ [[IMG_x]] phải được xóa sạch khỏi nội dung chữ (prompt, options, statements).',
      'Chỉ xuất JSON thuần, không markdown.'

    ].join(' ');

    const userPrompt = sysInstruction + (rawText.trim() ? ('\n\nNội dung đề thi:\n' + rawText.trim()) : '\n\nTrích xuất toàn bộ câu hỏi từ hình ảnh/tài liệu đính kèm:');
    let outText = '';
    let workingAttachments = attachments.slice();

    if (provider === 'gemini') {
      const expandedGemini = [];
      for (const att of workingAttachments) {
        if (att.kind === 'pdf') {
          const pageImgs = await renderPdfBase64ToImages(att.base64, 8, onProgress);
          expandedGemini.push(...pageImgs);
        } else {
          expandedGemini.push(att);
        }
      }
      workingAttachments = expandedGemini;
      const parts = [{ text: userPrompt }];
      workingAttachments.forEach(att => parts.push({ inline_data: { mime_type: att.mime, data: att.base64 } }));
      const geminiModels = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
      let lastGeminiErr = 'Lỗi kết nối Gemini API.';
      for (let i = 0; i < geminiModels.length; i++) {
        const mName = geminiModels[i];
        if (onProgress) onProgress(`⏳ Đang gọi Gemini (${mName})...`);
        const url = ['https:/', 'generativelanguage.googleapis' + '.com', 'v1beta', 'models', `${mName}:generateContent?key=`].join('/') + encodeURIComponent(apiKey);
        try {
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { temperature: 0.1, responseMimeType: 'application/json' } })
          });
          const data = await res.json();
          if (res.ok && data?.candidates?.[0]?.content?.parts?.[0]?.text) {
            outText = data.candidates[0].content.parts[0].text;
            break;
          }
          lastGeminiErr = data?.error?.message || `Lỗi Gemini (${res.status})`;
        } catch (err) {
          lastGeminiErr = err.message || lastGeminiErr;
        }
      }
      if (!outText) throw new Error(lastGeminiErr);
    }
 else {
      // Chuyển PDF sang ảnh trang nếu dùng OpenRouter hoặc Groq
      const expanded = [];
      for (const att of workingAttachments) {
        if (att.kind === 'pdf') {
          const pageImgs = await renderPdfBase64ToImages(att.base64, 5, onProgress);
          expanded.push(...pageImgs);
        } else {
          expanded.push(att);
        }
      }
      workingAttachments = expanded;
      const hasImages = workingAttachments.some(a => a.kind === 'image');
      const contentArr = [{ type: 'text', text: userPrompt }];
      workingAttachments.forEach(att => {
        if (att.kind === 'image') contentArr.push({ type: 'image_url', image_url: { url: `data:${att.mime};base64,${att.base64}` } });
      });

      if (provider === 'openrouter') {
        if (onProgress) onProgress('⏳ Đang tìm model AI miễn phí...');
        const baseApi = ['https:/', 'openrouter' + '.ai', 'api', 'v1'].join('/');
        let models = ['openrouter/free'];
        try {
          const mRes = await fetch(baseApi + '/models');
          if (mRes.ok) {
            const mData = await mRes.json();
            const allFree = (Array.isArray(mData?.data) ? mData.data : []).filter(m => String(m.id || '').endsWith(':free'));
            const matched = hasImages
              ? allFree.filter(m => Array.isArray(m.architecture?.input_modalities) && m.architecture.input_modalities.includes('image'))
              : allFree;
            const rankScore = (id) => /gemini|qwen.*vl|gemma|mistral|llama/i.test(id) ? 0 : 1;
            const picked = matched.map(m => m.id).sort((a, b) => rankScore(a) - rankScore(b)).slice(0, 4);
            if (picked.length) models = [...picked, 'openrouter/free'];
          }
        } catch (e) {}
        let lastErr = 'Không gọi được OpenRouter AI.';
        for (let idx = 0; idx < models.length; idx++) {
          const model = models[idx];
          if (onProgress) onProgress(`⏳ Đang đọc bằng AI (${idx + 1}/${models.length}: ${model.split('/').pop().replace(':free', '')})...`);
          const ctrl = new AbortController();
          const tId = setTimeout(() => ctrl.abort(), 25000);
          try {
            const res = await fetch(baseApi + '/chat/completions', {
              method: 'POST',
              signal: ctrl.signal,
              headers: { 'Authorization': 'Bearer ' + apiKey, 'Content-Type': 'application/json', 'HTTP-Referer': location.origin, 'X-Title': 'Quiz Craft' },
              body: JSON.stringify({ model, messages: [{ role: 'user', content: hasImages ? contentArr : userPrompt }], temperature: 0.1 })
            });
            const data = await res.json();
            if (res.ok && data?.choices?.[0]?.message?.content) {
              outText = data.choices[0].message.content;
              break;
            }
            lastErr = data?.error?.message || `Lỗi OpenRouter (${res.status})`;
          } catch (err) {
            lastErr = err.name === 'AbortError' ? `Model ${model} phản hồi quá 25s, đang chuyển model khác...` : (err.message || lastErr);
          } finally {
            clearTimeout(tId);
          }
        }
        if (!outText) throw new Error(lastErr);
      }
 else if (provider === 'groq') {
        const ep = ['https:/', 'api.groq' + '.com', 'openai', 'v1', 'chat', 'completions'].join('/');
        const model = hasImages ? 'meta-llama/llama-4-scout-17b-16e-instruct' : 'llama-3.3-70b-versatile';
        const res = await fetch(ep, {
          method: 'POST',
          headers: { 'Authorization': 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model, messages: [{ role: 'user', content: hasImages ? contentArr : userPrompt }], temperature: 0.1 })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error?.message || `Lỗi Groq API (${res.status}).`);
        outText = data?.choices?.[0]?.message?.content || '';
      }
    }

    if (!outText) throw new Error('AI không trả về dữ liệu.');
    const parsed = parseFlexibleJson(outText);
    const list = Array.isArray(parsed) ? parsed : (parsed?.questions || []);
    if (!list.length) throw new Error('AI không tìm thấy câu hỏi nào.');
    const rawFileName = (attachments[0]?.name || '').replace(/\.[^.]+$/, '').replace(/-\d{8,}$/, '').replace(/[-_]+/g, ' ').trim();
    window.__qcLastDetectedExamTitle = String(parsed?.examTitle || rawFileName || '').trim();

    const wordImgs = window.__qcLastInlineImages || {};
    const imageAtts = workingAttachments.filter(a => a.kind === 'image');
    const cleanImgTok = (s) => String(s || '').replace(/\[\[IMG_\d+\]\]/g, '').trim();

    for (const q of list) {
      const pageIdx = Number.isInteger(Number(q.imgIndex)) ? Number(q.imgIndex) : 0;
      const targetAtt = imageAtts[pageIdx] || imageAtts[0];

      // 1. Ảnh của phần CÂU HỎI (Word hoặc PDF/Ảnh)
      const qTok = String(q.wordImg || q.prompt || '').match(/\[\[IMG_\d+\]\]/);
      if (qTok && wordImgs[qTok[0]]) {
        q.media = { type: 'image', url: wordImgs[qTok[0]] };
        q.mediaItems = [{ type: 'image', url: wordImgs[qTok[0]] }];
      } else if (Array.isArray(q.cropBox) && q.cropBox.length === 4 && targetAtt) {
        const croppedUrl = await cropImageFromAttachment(targetAtt, q.cropBox);
        if (croppedUrl) {
          q.media = { type: 'image', url: croppedUrl };
          q.mediaItems = [{ type: 'image', url: croppedUrl }];
        }
      }
      q.prompt = cleanImgTok(q.prompt);

      // 2. Ảnh của từng ĐÁP ÁN A, B, C, D (Trắc nghiệm)
      if (q.type === 'multiple' && Array.isArray(q.options)) {
        const optMedia = [];
        for (let i = 0; i < q.options.length; i++) {
          let mUrl = '';
          const wTok = String(q.optionWordImgs?.[i] || q.options[i] || '').match(/\[\[IMG_\d+\]\]/);
          if (wTok && wordImgs[wTok[0]]) {
            mUrl = wordImgs[wTok[0]];
          } else if (Array.isArray(q.optionCropBoxes?.[i]) && q.optionCropBoxes[i].length === 4 && targetAtt) {
            mUrl = await cropImageFromAttachment(targetAtt, q.optionCropBoxes[i]);
          }
          q.options[i] = cleanImgTok(q.options[i]) || (mUrl ? 'Hình ảnh' : '');
          optMedia.push(mUrl ? { type: 'image', url: mUrl } : { type: 'none', url: '' });
        }
        if (optMedia.some(m => m.url)) q.optionMedia = optMedia;
      }

      // 3. Ảnh của từng Ý ĐÚNG/SAI (a, b, c, d)
      if (q.type === 'truefalse' && Array.isArray(q.statements)) {
        for (const st of q.statements) {
          let sUrl = '';
          const sTok = String(st.wordImg || st.text || '').match(/\[\[IMG_\d+\]\]/);
          if (sTok && wordImgs[sTok[0]]) {
            sUrl = wordImgs[sTok[0]];
          } else if (Array.isArray(st.cropBox) && st.cropBox.length === 4 && targetAtt) {
            sUrl = await cropImageFromAttachment(targetAtt, st.cropBox);
          }
          st.text = cleanImgTok(st.text);
          if (sUrl) st.media = [{ type: 'image', url: sUrl }];
          delete st.wordImg;
          delete st.cropBox;
        }
      }

      delete q.wordImg;
      delete q.cropBox;
      delete q.imgIndex;
      delete q.optionWordImgs;
      delete q.optionCropBoxes;
    }
    return list;
  }

  document.addEventListener('DOMContentLoaded', () => {
    syncKeyStatus();

    document.getElementById('qcSaveGeminiKeyBtn')?.addEventListener('click', () => {
      const val = String(getKeyInp()?.value || '').trim();
      if (val && !detectAiProvider(val)) return toast('Mã Key phải bắt đầu bằng "sk-or-" (OpenRouter), "gsk_" (Groq) hoặc "AIza" / "AQ." (Gemini).');
      try {
        if (val) localStorage.setItem(GEMINI_KEY_STORAGE, val);
        else localStorage.removeItem(GEMINI_KEY_STORAGE);
      } catch (e) {}
      syncKeyStatus();
      toast(val ? '✅ Đã lưu API Key trên trình duyệt của bạn!' : 'Đã xóa API Key.');
    });

    const addFiles = async (files) => {
      for (const f of Array.from(files || [])) {
        if (/\.docx$/i.test(f.name)) {
          toast('⏳ Đang đọc file Word (.docx) và trích xuất ảnh...');
          const { text, inlineImages } = await extractDocxWithImages(f);
          window.__qcLastInlineImages = { ...(window.__qcLastInlineImages || {}), ...inlineImages };
          const ta = getTextEl();
          if (ta) ta.value = (ta.value ? ta.value + '\n\n' : '') + text;
          toast(`📄 Đã nạp "${f.name}" (${Object.keys(inlineImages).length} ảnh đi kèm).`);
        } else if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') {
          const b64 = await new Promise((res, rej) => {
            const r = new FileReader();
            r.onload = () => res(String(r.result || '').split(',')[1] || '');
            r.onerror = () => rej(new Error('Không đọc được file PDF.'));
            r.readAsDataURL(f);
          });
          if (b64) {
            smartAttachments.push({ kind: 'pdf', mime: 'application/pdf', base64: b64, name: f.name });
            renderAttachments();
            toast(`📕 Đã đính kèm "${f.name}" — bấm "✨ AI Tự Động Chia Câu" để AI đọc chuẩn cả công thức & hình vẽ!`);
          }
        } else if (f.type.startsWith('image/')) {
          const dataUrl = await fileData(f);
          const b64 = dataUrl.split(',')[1] || '';
          if (b64) {
            smartAttachments.push({ kind: 'image', mime: 'image/jpeg', base64: b64, name: f.name || 'Ảnh chụp đề' });
            renderAttachments();
            toast(`🖼️ Đã đính kèm ảnh "${f.name || 'Ảnh dán'}" cho Tầng 2 (AI).`);
          }
        } else if (/\.txt$/i.test(f.name)) {
          const ta = getTextEl();
          if (ta) ta.value = (ta.value ? ta.value + '\n\n' : '') + await f.text();
        }
      }
    };

    document.getElementById('qcSmartDocInput')?.addEventListener('change', async (e) => {
      try { await addFiles(e.target.files); } catch (err) { toast(err.message || 'Lỗi đọc file.'); }
      e.target.value = '';
    });

    const dropZone = document.getElementById('qcSmartDropZone');
    if (dropZone) {
      dropZone.addEventListener('dragover', (e) => {
        if (!Array.from(e.dataTransfer?.types || []).includes('Files')) return;
        e.preventDefault();
        e.stopPropagation();
        dropZone.style.boxShadow = '0 0 0 3px color-mix(in srgb,var(--primary) 35%,transparent)';
        dropZone.style.background = 'color-mix(in srgb,var(--primary) 16%,var(--paper))';
      });
      dropZone.addEventListener('dragleave', (e) => {
        if (dropZone.contains(e.relatedTarget)) return;
        dropZone.style.boxShadow = '';
        dropZone.style.background = 'color-mix(in srgb,var(--primary) 7%,var(--paper))';
      });
      dropZone.addEventListener('drop', async (e) => {
        document.querySelectorAll('.is-dragging').forEach(n => n.classList.remove('is-dragging'));
        const files = Array.from(e.dataTransfer?.files || []);
        if (!files.length) return;
        e.preventDefault();
        e.stopPropagation();
        dropZone.style.boxShadow = '';
        dropZone.style.background = 'color-mix(in srgb,var(--primary) 7%,var(--paper))';
        try { await addFiles(files); } catch (err) { toast(err.message || 'Lỗi đọc file.'); }
      });
    }

    getTextEl()?.addEventListener('paste', async (e) => {
      const items = Array.from(e.clipboardData?.items || []);
      const imgs = items.filter(it => it.type.startsWith('image/')).map(it => it.getAsFile()).filter(Boolean);
      if (imgs.length) {
        e.preventDefault();
        await addFiles(imgs);
      }
    });

    document.getElementById('qcSmartOfflineParseBtn')?.addEventListener('click', () => {
      try {
        const list = parseStructuredExamText(getTextEl()?.value || '', window.__qcLastInlineImages || {});
        pushToJsonPreview(list, 'Tầng 1 (Offline)');
      } catch (err) {
        toast(err.message || 'Không tách được đề ở Tầng 1.');
      }
    });

    document.getElementById('qcSmartAiParseBtn')?.addEventListener('click', async () => {
      let apiKey = String(getKeyInp()?.value || '').trim();
      if (!apiKey) {
        try { apiKey = localStorage.getItem(GEMINI_KEY_STORAGE) || ''; } catch (e) {}
      }
      if (!apiKey) {
        const det = document.querySelector('#autoJsonPanel details');
        if (det) det.open = true;
        getKeyInp()?.focus();
        return toast('Vui lòng dán Gemini API Key miễn phí của bạn vào mục cài đặt bên dưới trước khi chạy Tầng 2.');
      }
      const raw = getTextEl()?.value || '';
      if (!raw.trim() && !smartAttachments.length) {
        return toast('Hãy dán văn bản, chọn file PDF/Word hoặc dán ảnh chụp đề thi trước.');
      }
      const btn = document.getElementById('qcSmartAiParseBtn'), orig = btn.textContent;
      btn.disabled = true; btn.classList.add('is-running'); btn.textContent = '⏳ AI đang đọc & chia câu...';
      try {
        const list = await runGeminiDirectParse(apiKey, raw, smartAttachments, (msg) => { btn.textContent = msg; });
        pushToJsonPreview(list, 'AI Bóc Tách');
      } catch (err) {
        toast(err.message || 'Lỗi khi gọi AI.');
      } finally {
        btn.disabled = false; btn.classList.remove('is-running'); btn.textContent = orig;
      }
    });
  });
})();
