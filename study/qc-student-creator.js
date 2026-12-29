/* Quiz Craft — Tạo Prompt Chuẩn JSON Chia Lộ Trình & Nhập Lộ Trình Từ AI */
(function initStudentCustomCreator() {
  const CUSTOM_STAGES_KEY = 'qc_student_custom_stages_v1';
  const PROJECTS_KEY = 'quiz_craft_projects_v1';
  const questionUtils = window.QCStudyQuestionUtils;

  function buildStudentRoadmapPrompt(opts) {
    if (typeof window.buildQuizCraftStudyPrompt === 'function') {
      return window.buildQuizCraftStudyPrompt(opts);
    }
    return '';
  }

  function parseAiRoadmapJson(rawText) {
    const cleaned = String(rawText || '')
      .replace(/```json\s*/gi, '')
      .replace(/```\s*/g, '')
      .trim();

    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start === -1 || end === -1 || end <= start) {
      throw new Error('Không tìm thấy dữ liệu JSON hợp lệ. Hãy sao chép toàn bộ khối JSON từ ChatGPT dán vào đây.');
    }

    let data;
    try {
      data = JSON.parse(cleaned.slice(start, end + 1));
    } catch (_) {
      throw new Error('Cú pháp JSON bị lỗi (có thể AI xuất chưa hết câu). Hãy yêu cầu AI xuất lại trọn vẹn JSON.');
    }

    // Hỗ trợ cả cấu trúc mới (data.stages) lẫn cấu trúc projects của Quiz Craft (data.projects)
    let rawStages = [];
    if (Array.isArray(data.stages)) {
      rawStages = data.stages;
    } else if (Array.isArray(data.projects)) {
      rawStages = data.projects.map((p, i) => ({
        title: p.name || p.meta?.title || `Chặng ${i + 1}`,
        questions: p.questions || []
      }));
    }

    if (!rawStages.length) {
      throw new Error('JSON không chứa danh sách chặng học tập (stages) nào.');
    }

    return {
      roadmapTitle: String(data.roadmapTitle || data.title || '').trim(),
      stages: rawStages
    };
  }

  function saveImportedStages(parsedData, fallbackTitle) {
    const readArray = (key) => {
      try {
        const value = JSON.parse(localStorage.getItem(key) || '[]');
        return Array.isArray(value) ? value : [];
      } catch (_) { return []; }
    };
    const projs = readArray(PROJECTS_KEY);
    const customs = readArray(CUSTOM_STAGES_KEY);
    if (!questionUtils?.normalizeMcqQuestion) {
      throw new Error('Thiếu bộ chuẩn hóa câu hỏi Study. Hãy tải lại trang rồi thử lại.');
    }
    const now = Date.now();
    let addedCount = 0;

    parsedData.stages.forEach((st, idx) => {
      const validQs = (Array.isArray(st?.questions) ? st.questions : [])
        .map((q, qIdx) => {
          if (!q || typeof q !== 'object') return null;
          const prompt = questionUtils.getPrompt(q);
          const explanation = questionUtils.toText(q.explanation ?? q.explain ?? q.note);
          const isTrueFalseType = ['truefalse', 'tf', 'true_false', 'dungsai'].includes(String(q.type || '').toLowerCase());
          const rawStatements = [q.statements, q.assertions, q.tfStatements].find(list => Array.isArray(list) && list.length)
            ?? (isTrueFalseType && Array.isArray(q.options) ? q.options : null);
          const isTrueFalse = isTrueFalseType || (Array.isArray(rawStatements) && rawStatements.length > 0);

          if (isTrueFalse && Array.isArray(rawStatements) && rawStatements.length) {
            const statements = rawStatements.map(statement => {
              const text = questionUtils.toText(statement);
              const rawCorrect = statement && typeof statement === 'object'
                ? (statement.correct ?? statement.isCorrect ?? statement.is_correct ?? statement.answer)
                : undefined;
              return text ? {
                text,
                correct: questionUtils.toBoolean(rawCorrect)
              } : null;
            }).filter(Boolean);
            return prompt && statements.length >= 2 && statements.every(statement => statement.correct !== null) ? {
              id: `aiq-${now}-${idx}-${qIdx}`,
              question: prompt,
              type: 'truefalse',
              statements,
              explanation
            } : null;
          }
          if (isTrueFalseType) return null;

          const type = String(q.type || '').toLowerCase();
          if (['short', 'shortanswer', 'short_answer', 'short-answer', 'text', 'essay', 'fill', 'fill_blank'].includes(type)) {
            const answer = questionUtils.toText(q.answer ?? q.sampleAnswer ?? q.sample_answer ?? q.modelAnswer ?? q.model_answer);
            return prompt && answer ? {
              id: `aiq-${now}-${idx}-${qIdx}`,
              question: prompt,
              type: type === 'essay' ? 'essay' : 'short',
              answer,
              explanation
            } : null;
          }

          const normalized = questionUtils.normalizeMcqQuestion(q, qIdx);
          if (!normalized) return null;
          return {
            id: `aiq-${now}-${idx}-${qIdx}`,
            question: normalized.prompt,
            type: 'multiple',
            options: normalized.options,
            answer: normalized.answer,
            explanation: normalized.explanation
          };
        })
        .filter(Boolean);

      if (!validQs.length) return;

      const stageId = `ai-road-${now}-${idx}`;
      const baseLabel = parsedData.roadmapTitle || fallbackTitle || 'Lộ trình AI';
      const rawStageTitle = String(st.title || `${baseLabel} - Chặng ${idx + 1}`).replace(/^(chặng|thử thách)\s*\d+\s*[:.-]?\s*/i, '');
      const fullTitle = `Thử thách ${customs.length + 1}: ${rawStageTitle}`;

      projs.push({ id: stageId, name: fullTitle, questions: validQs });
      customs.push({
        id: stageId,
        title: fullTitle,
        minScore: Math.min(8, Number((5 + idx * 0.5).toFixed(1))),
        xpReward: 50 + idx * 20,
        questionCount: validQs.length
      });
      addedCount++;
    });

    if (!addedCount) {
      throw new Error('Không có câu hỏi hợp lệ nào trong JSON vừa dán. Hãy kiểm tra nội dung và đáp án của các câu hỏi.');
    }

    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projs));
    localStorage.setItem(CUSTOM_STAGES_KEY, JSON.stringify(customs));
    return addedCount;
  }

  window.__qcOpenStudentCreator = function () {
    const overlay = document.createElement('div');
    overlay.className = 'st-modal';
    overlay.style.zIndex = '10030';

    overlay.innerHTML = `
      <div class="st-modal-card" style="width:min(100%, 660px);max-height:90dvh;overflow-y:auto">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
          <div style="display:flex;align-items:center;gap:12px">
            <div style="width:44px;height:44px;border-radius:14px;background:linear-gradient(135deg,#38bdf8,#6366f1);color:#fff;display:grid;place-items:center;font-size:20px;font-weight:900">✨</div>
            <div>
              <small style="display:block;font-size:11px;font-weight:800;color:var(--primary);letter-spacing:.04em">LỘ TRÌNH HỌC TẬP AI</small>
              <strong style="font-size:17px">Tạo lộ trình từ Prompt &amp; Tài liệu</strong>
            </div>
          </div>
          <button type="button" id="scCloseBtn" class="st-icon-close">✕</button>
        </div>

        <div style="display:grid;gap:12px">
          <label style="display:grid;gap:6px;font-size:12.5px;font-weight:750">
            Tên lộ trình / thử thách
            <input id="scTitleInput" class="st-inp" placeholder="Ví dụ: Ôn tập Chương 1 Hàm số lớp 12" />
          </label>

          <label style="display:grid;gap:6px;font-size:12.5px;font-weight:750">
            <span>Chủ đề hoặc yêu cầu thêm <small style="color:var(--muted);font-weight:600">(không bắt buộc — nếu bỏ trống, AI sẽ nhắc bạn gửi file đề)</small></span>
            <textarea id="scAiPrompt" class="st-textarea" style="height:82px;font-family:inherit;font-size:13.5px;line-height:1.5" placeholder="Nhập chủ đề muốn ôn hoặc để trống nếu bạn chuẩn bị tải file Word/PDF đề thi lên ChatGPT..."></textarea>
          </label>

          <details id="scAiSettings" style="border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--paper)">
            <summary style="font-size:13px;font-weight:800;color:var(--primary);cursor:pointer;user-select:none">⚙️ Tùy chỉnh lộ trình</summary>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:10px;margin-top:12px">
              <label style="display:grid;gap:5px;font-size:12px;font-weight:750;color:var(--muted)">
                Số chặng đường
                <select id="scAiStages" class="st-inp" style="cursor:pointer">
                  <option value="3" selected>3 chặng (Ngắn gọn)</option>
                  <option value="4">4 chặng (Tiêu chuẩn)</option>
                  <option value="5">5 chặng (Chuyên sâu)</option>
                  <option value="6">6 chặng (Toàn diện)</option>
                </select>
              </label>
              <label style="display:grid;gap:5px;font-size:12px;font-weight:750;color:var(--muted)">
                Số câu mỗi chặng
                <select id="scAiPerStage" class="st-inp" style="cursor:pointer">
                  <option value="5" selected>5 câu / chặng</option>
                  <option value="8">8 câu / chặng</option>
                  <option value="10">10 câu / chặng</option>
                </select>
              </label>
              <label style="display:grid;gap:5px;font-size:12px;font-weight:750;color:var(--muted)">
                Mức độ lộ trình
                <select id="scAiLevel" class="st-inp" style="cursor:pointer">
                  <option value="progressive" selected>Tăng dần (Dễ → Khó)</option>
                  <option value="basic">Cơ bản &amp; Nền tảng</option>
                  <option value="exam">Vận dụng &amp; Ôn thi</option>
                </select>
              </label>
            </div>
          </details>

          <div style="display:flex;gap:8px;flex-wrap:wrap;padding:10px 12px;border-radius:14px;background:color-mix(in srgb,var(--primary) 8%,var(--paper));border:1px solid color-mix(in srgb,var(--primary) 26%,var(--line))">
            <button type="button" id="scCopyPromptBtn" class="st-btn st-btn-primary" style="flex:1 1 210px">📋 Sao chép Prompt chuẩn JSON</button>
            <a id="scOpenChatGptBtn" href="https://chatgpt.com" target="_blank" rel="noopener noreferrer" class="st-btn" style="flex:1 1 170px;border-color:#10b981;color:#34d399">🤖 Mở ChatGPT</a>
          </div>

          <div style="display:grid;gap:10px;padding-top:8px;border-top:1px dashed var(--line)">
            <span style="font-size:12.5px;font-weight:750">Tải lên tệp .json từ AI</span>

            <label id="scDropZone" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:20px 16px;border-radius:16px;border:2px dashed color-mix(in srgb,var(--primary) 45%,var(--line));background:color-mix(in srgb,var(--primary) 6%,var(--paper));text-align:center;cursor:pointer;transition:all .18s ease">
              <div style="width:42px;height:42px;border-radius:12px;background:color-mix(in srgb,var(--primary) 16%,var(--surface));color:var(--primary);display:grid;place-items:center;font-size:20px">📂</div>
              <strong id="scDropTitle" style="font-size:13.5px;color:var(--ink)">Kéo thả tệp .json vào đây hoặc bấm để chọn tệp</strong>
              <small style="font-size:11.5px;color:var(--muted)">Tự động dựng ngay các chặng học tập lên bản đồ sau khi chọn tệp</small>
              <input type="file" id="scJsonFileInp" accept=".json,application/json" hidden />
            </label>

            <details id="scPasteFallback" style="border:1px solid var(--line);border-radius:12px;padding:8px 12px;background:var(--paper)">
              <summary style="font-size:12px;font-weight:750;color:var(--muted);cursor:pointer;user-select:none">📋 Phương án 2: Dán trực tiếp đoạn mã JSON (nếu AI không xuất tệp)</summary>
              <div style="display:grid;gap:8px;margin-top:10px">
                <textarea id="scJsonInput" class="st-textarea" style="height:105px;font-size:12px;line-height:1.45" placeholder='Dán đoạn mã JSON mà ChatGPT trả về vào đây (bắt đầu bằng { "format": "quiz-craft-study-roadmap" ... })'></textarea>
                <button type="button" id="scImportJsonBtn" class="st-btn st-btn-primary" style="justify-self:end">🚀 Dựng lộ trình từ mã đã dán</button>
              </div>
            </details>
          </div>

          <div style="display:flex;justify-content:flex-end;gap:10px">
            <button type="button" id="scCancelBtn" class="st-btn">Đóng</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    const notify = window.__qcStudyToast || ((msg) => window.alert(msg));
    const close = () => overlay.remove();

    overlay.querySelector('#scCloseBtn')?.addEventListener('click', close);
    overlay.querySelector('#scCancelBtn')?.addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

    // Sao chép Prompt chuẩn JSON + đổi nút sang "✅ Đã sao chép!"
    const copyBtn = overlay.querySelector('#scCopyPromptBtn');
    let copyResetTimer = null;
    copyBtn?.addEventListener('click', async () => {
      const promptText = buildStudentRoadmapPrompt({
        roadmapName: (overlay.querySelector('#scTitleInput')?.value || '').trim(),
        topic: (overlay.querySelector('#scAiPrompt')?.value || '').trim(),
        stageCount: Number(overlay.querySelector('#scAiStages')?.value || 3),
        perStage: Number(overlay.querySelector('#scAiPerStage')?.value || 5),
        levelMode: overlay.querySelector('#scAiLevel')?.value || 'progressive'
      });

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(promptText).catch(() => {});
      } else {
        const tmp = document.createElement('textarea');
        tmp.value = promptText;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        tmp.remove();
      }

      copyBtn.textContent = '✅ Đã sao chép!';
      copyBtn.style.background = '#10b981';
      copyBtn.style.borderColor = '#10b981';
      copyBtn.style.color = '#ffffff';
      clearTimeout(copyResetTimer);
      copyResetTimer = setTimeout(() => {
        copyBtn.textContent = '📋 Sao chép Prompt chuẩn JSON';
        copyBtn.style.background = '';
        copyBtn.style.borderColor = '';
        copyBtn.style.color = '';
      }, 2500);
      notify('Đã sao chép Prompt chuẩn JSON!', 'success');
    });

    function processRawJsonAndBuild(rawText) {
      const parsed = parseAiRoadmapJson(rawText);
      const fallbackTitle = (overlay.querySelector('#scTitleInput')?.value || '').trim();
      const count = saveImportedStages(parsed, fallbackTitle);
      close();
      if (typeof window.__qcRefreshStudyHub === 'function') {
        window.__qcRefreshStudyHub();
      }
      notify(`Đã dựng thành công ${count} chặng học tập mới lên bản đồ!`, 'success');
    }

    function handleJsonFile(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          processRawJsonAndBuild(String(reader.result || ''));
        } catch (err) {
          notify(err?.message || 'Tệp JSON không hợp lệ.', 'warn');
        }
      };
      reader.readAsText(file, 'utf-8');
    }

    // Kéo thả hoặc chọn tệp .json -> tự động dựng lộ trình ngay lập tức
    const dropZone = overlay.querySelector('#scDropZone');
    const fileInp = overlay.querySelector('#scJsonFileInp');
    fileInp?.addEventListener('change', (e) => handleJsonFile(e.target.files?.[0]));

    dropZone?.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropZone.style.borderColor = '#38bdf8';
      dropZone.style.background = 'color-mix(in srgb,var(--primary) 16%,var(--paper))';
    });
    dropZone?.addEventListener('dragleave', () => {
      dropZone.style.borderColor = 'color-mix(in srgb,var(--primary) 45%,var(--line))';
      dropZone.style.background = 'color-mix(in srgb,var(--primary) 6%,var(--paper))';
    });
    dropZone?.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.style.borderColor = 'color-mix(in srgb,var(--primary) 45%,var(--line))';
      dropZone.style.background = 'color-mix(in srgb,var(--primary) 6%,var(--paper))';
      handleJsonFile(e.dataTransfer?.files?.[0]);
    });

    // Phương án 2: Dán trực tiếp mã JSON
    overlay.querySelector('#scImportJsonBtn')?.addEventListener('click', () => {
      try {
        const rawJson = overlay.querySelector('#scJsonInput')?.value || '';
        if (!rawJson.trim()) {
          notify('Hãy dán mã JSON mà AI đã tạo vào ô bên trên!', 'warn');
          overlay.querySelector('#scJsonInput')?.focus();
          return;
        }
        processRawJsonAndBuild(rawJson);
      } catch (err) {
        notify(err?.message || 'Không thể đọc dữ liệu JSON này.', 'warn');
      }
    });
  };
})();
