/* Quiz Craft — Tạo Prompt Chuẩn JSON Chia Lộ Trình & Nhập Lộ Trình Từ AI */
(function initStudentCustomCreator() {
  const CUSTOM_STAGES_KEY = 'qc_student_custom_stages_v1';
  const PROJECTS_KEY = 'quiz_craft_projects_v1';
  const LESSON_SETS_KEY = 'qc_student_lesson_sets_v1';
  const ACTIVE_SET_KEY = 'qc_student_active_lesson_set_v1';
  const questionUtils = window.QCStudyQuestionUtils;
  const escapeHtml = value => String(value ?? '').replace(/[&<>\"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', "'": '&#39;' })[ch]);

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
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('Dữ liệu JSON phải là một đối tượng lộ trình hợp lệ.');
    }

    // Hỗ trợ cả cấu trúc mới (data.stages) lẫn cấu trúc projects của Quiz Craft (data.projects)
    let rawStages = [];
    const stageCandidates = [data.stages, data.roadmap?.stages, data.data?.stages, data.lesson?.stages];
    const foundStages = stageCandidates.find(Array.isArray);
    if (foundStages) {
      rawStages = foundStages;
    } else {
      const projectCandidates = [data.projects, data.data?.projects, data.lessons, data.challenges];
      const foundProjects = projectCandidates.find(Array.isArray);
      if (foundProjects) rawStages = foundProjects.map((project, i) => ({
        title: project.name || project.title || project.meta?.title || `Chặng ${i + 1}`,
        questions: project.questions || project.items || []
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

  function readStoredArray(key) {
    try { const value = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(value) ? value : []; }
    catch (_) { return []; }
  }

  function saveImportedStages(parsedData, fallbackTitle, mode) {
    let projs = readStoredArray(PROJECTS_KEY);
    let customs = readStoredArray(CUSTOM_STAGES_KEY);
    let sets = readStoredArray(LESSON_SETS_KEY).filter(x => x && typeof x === 'object' && x.id);
    // Khôi phục liên kết bộ bài học từ metadata dự phòng nếu danh sách set từng bị lưu thiếu.
    const bySet = new Map(sets.map(set => [String(set.id), set]));
    [...projs, ...customs].forEach(item => {
      const setId = item?.lessonSetId;
      if (!setId) return;
      if (!bySet.has(String(setId))) {
        const recovered = { id: String(setId), title: item.lessonSetTitle || 'Bài học đã nhập', stageIds: [], createdAt: item.createdAt || Date.now(), updatedAt: item.updatedAt || Date.now() };
        bySet.set(String(setId), recovered); sets.push(recovered);
      }
      const set = bySet.get(String(setId));
      if (!Array.isArray(set.stageIds)) set.stageIds = [];
      if (item.id != null && !set.stageIds.some(id => String(id) === String(item.id))) set.stageIds.push(String(item.id));
    });
    if (!questionUtils?.normalizeMcqQuestion) throw new Error('Thiếu bộ chuẩn hóa câu hỏi Study. Hãy tải lại trang rồi thử lại.');

    const activeId = localStorage.getItem(ACTIVE_SET_KEY) || sets.at(-1)?.id || '';
    let target = sets.find(x => String(x.id) === String(activeId)) || null;
    if (mode === 'replace' && !target) mode = 'new';
    if (mode === 'merge' && !target) mode = 'new';
    if (mode === 'new' || !target) {
      target = { id: 'lesson-set-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), title: parsedData.roadmapTitle || fallbackTitle || 'Bài học mới', stageIds: [], createdAt: Date.now(), updatedAt: Date.now() };
      sets.push(target);
    }

    if (mode === 'replace') {
      const oldIds = new Set(Array.isArray(target.stageIds) ? target.stageIds.map(String) : []);
      projs = projs.filter(project => !oldIds.has(String(project?.id)));
      customs = customs.filter(stage => !oldIds.has(String(stage?.id)));
      target.stageIds = [];
      target.title = parsedData.roadmapTitle || fallbackTitle || target.title || 'Bài học';
    }

    const now = Date.now();
    let addedCount = 0;
    const baseLabel = parsedData.roadmapTitle || fallbackTitle || target.title || 'Bài học';
    parsedData.stages.forEach((st, idx) => {
      const validQs = (Array.isArray(st?.questions) ? st.questions : []).map((q, qIdx) => {
        if (!q || typeof q !== 'object') return null;
        const prompt = questionUtils.getPrompt(q);
        const explanation = questionUtils.toText(q.explanation ?? q.explain ?? q.note);
        const isTrueFalseType = ['truefalse', 'tf', 'true_false', 'dungsai'].includes(String(q.type || '').toLowerCase());
        const rawStatements = [q.statements, q.assertions, q.tfStatements].find(list => Array.isArray(list) && list.length) ?? (isTrueFalseType && Array.isArray(q.options) ? q.options : null);
        const isTrueFalse = isTrueFalseType || (Array.isArray(rawStatements) && rawStatements.length > 0);
        if (isTrueFalse && Array.isArray(rawStatements) && rawStatements.length) {
          const statements = rawStatements.map(statement => {
            const text = questionUtils.toText(statement);
            const rawCorrect = statement && typeof statement === 'object' ? (statement.correct ?? statement.isCorrect ?? statement.is_correct ?? statement.answer) : undefined;
            return text ? { text, correct: questionUtils.toBoolean(rawCorrect) } : null;
          }).filter(Boolean);
          return prompt && statements.length >= 2 && statements.every(statement => statement.correct !== null)
            ? { id: `aiq-${now}-${idx}-${qIdx}`, question: prompt, type: 'truefalse', statements, explanation } : null;
        }
        if (isTrueFalseType) return null;
        const type = String(q.type || '').toLowerCase();
        if (['short', 'shortanswer', 'short_answer', 'short-answer', 'text', 'essay', 'fill', 'fill_blank'].includes(type)) {
          const answer = questionUtils.toText(q.answer ?? q.sampleAnswer ?? q.sample_answer ?? q.modelAnswer ?? q.model_answer);
          return prompt && answer ? { id: `aiq-${now}-${idx}-${qIdx}`, question: prompt, type: type === 'essay' ? 'essay' : 'short', answer, explanation } : null;
        }
        const normalized = questionUtils.normalizeMcqQuestion(q, qIdx);
        return normalized ? { id: `aiq-${now}-${idx}-${qIdx}`, question: normalized.prompt, type: 'multiple', options: normalized.options, answer: normalized.answer, explanation: normalized.explanation } : null;
      }).filter(Boolean);
      if (!validQs.length) return;
      const stageId = `ai-road-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
      const rawTitle = String(st.title || `${baseLabel} - Chặng ${idx + 1}`).replace(/^(chặng|thử thách)\s*\d+\s*[:.-]?\s*/i, '');
      const fullTitle = `Thử thách ${target.stageIds.length + 1}: ${rawTitle}`;
      projs.push({ id: stageId, name: fullTitle, questions: validQs, lessonSetId: target.id });
      customs.push({ id: stageId, title: fullTitle, lessonSetId: target.id, minScore: Math.min(8, Number((5 + target.stageIds.length * 0.5).toFixed(1))), xpReward: 50 + target.stageIds.length * 20, questionCount: validQs.length });
      target.stageIds.push(stageId);
      addedCount++;
    });
    if (!addedCount) throw new Error('Không có câu hỏi hợp lệ nào trong JSON vừa nhập. Hãy kiểm tra nội dung và đáp án.');
    target.updatedAt = Date.now();
    if (!target.title || target.title === 'Bài học mới') target.title = baseLabel;
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projs));
    localStorage.setItem(CUSTOM_STAGES_KEY, JSON.stringify(customs));
    localStorage.setItem(LESSON_SETS_KEY, JSON.stringify(sets));
    localStorage.setItem(ACTIVE_SET_KEY, target.id);
    return { count: addedCount, title: target.title, mode, setId: target.id };
  }

  function showImportModeDialog(parsed, fallbackTitle, notify, closeCreator) {
    let sets = readStoredArray(LESSON_SETS_KEY);
    if (!sets.length) {
      const teacherIds = new Set(readStoredArray('qc_teacher_study_roadmap_v1').map(item => String(item.id)));
      const legacyIds = readStoredArray(PROJECTS_KEY).filter(project => project?.id != null && !teacherIds.has(String(project.id))).map(project => String(project.id));
      if (legacyIds.length) {
        sets = [{ id: 'lesson-set-legacy', title: 'Bài học đã nhập trước đây', stageIds: legacyIds, createdAt: Date.now(), updatedAt: Date.now() }];
        localStorage.setItem(LESSON_SETS_KEY, JSON.stringify(sets));
        localStorage.setItem(ACTIVE_SET_KEY, sets[0].id);
      }
    }
    const activeId = localStorage.getItem(ACTIVE_SET_KEY) || sets.at(-1)?.id || '';
    const active = sets.find(x => String(x.id) === String(activeId));
    const dialog = document.createElement('div');
    dialog.className = 'st-modal qc-import-mode-modal';
    dialog.style.zIndex = '10050';
    const activeLabel = active?.title || 'bộ bài học hiện tại';
    dialog.innerHTML = '<section class="st-modal-card qc-import-mode-card" role="dialog" aria-modal="true">' +
      '<div class="qc-import-mode-head"><span>📥</span><div><h2>Nhập bài học JSON</h2><p>Chọn cách xử lý dữ liệu mới. Không có nội dung cũ nào bị thay đổi nếu bạn chưa xác nhận.</p></div></div>' +
      '<div class="qc-import-mode-target">Bộ đang chọn: <strong>' + escapeHtml(activeLabel) + '</strong></div>' +
      '<div class="qc-import-mode-options">' +
        '<button type="button" data-mode="merge"><b>➕ Chắp vào</b><small>Giữ nguyên bài hiện có và thêm các chặng mới vào bộ đang chọn.</small></button>' +
        '<button type="button" data-mode="replace"><b>♻️ Thay thế</b><small>Thay các chặng trong bộ đang chọn bằng JSON mới.</small></button>' +
        '<button type="button" data-mode="new"><b>✨ Tạo mới</b><small>Tạo một bộ bài học độc lập, không ảnh hưởng bộ cũ.</small></button>' +
      '</div><button type="button" class="st-btn" data-cancel>Hủy</button></section>';
    document.body.appendChild(dialog);
    const close = () => dialog.remove();
    dialog.addEventListener('click', event => {
      if (event.target === dialog || event.target.closest('[data-cancel]')) return close();
      const choice = event.target.closest('[data-mode]');
      if (!choice) return;
      try {
        const result = saveImportedStages(parsed, fallbackTitle, choice.dataset.mode);
        close(); closeCreator();
        window.__qcRefreshStudyHub?.();
        notify(`Đã ${choice.dataset.mode === 'merge' ? 'chắp' : choice.dataset.mode === 'replace' ? 'thay thế' : 'tạo mới'} ${result.count} chặng trong “${result.title}”.`, 'success');
      } catch (error) { notify(error?.message || 'Không thể nhập dữ liệu JSON.', 'warn'); }
    });
  }

  window.__qcOpenMyLessons = function () {
    let sets = readStoredArray(LESSON_SETS_KEY).filter(set => set && set.id);
    const projects = readStoredArray(PROJECTS_KEY);
    const customs = readStoredArray(CUSTOM_STAGES_KEY);
    const teacherIds = new Set(readStoredArray('qc_teacher_study_roadmap_v1').map(item => String(item.id)));
    const setMap = new Map(sets.map(set => [String(set.id), set]));
    const customSetByStageId = new Map(customs.filter(item => item?.id != null && item.lessonSetId).map(item => [String(item.id), String(item.lessonSetId)]));
    // Tự khôi phục thư viện từ dữ liệu bài học đã nhập hoặc lộ trình giáo viên giao.
    const teacherStages = readStoredArray('qc_teacher_study_roadmap_v1');
    [...projects, ...customs, ...teacherStages].forEach(item => {
      if (!item || item.id == null) return;
      const isTeacher = teacherIds.has(String(item.id));
      let setId = item.lessonSetId
        ? String(item.lessonSetId)
        : (customSetByStageId.get(String(item.id)) || (isTeacher ? 'lesson-set-teacher' : 'lesson-set-legacy'));
      if (!setMap.has(setId)) {
        const defaultTitle = setId === 'lesson-set-teacher'
          ? 'Lộ trình giáo viên giao'
          : (setId === 'lesson-set-legacy' ? 'Bài học đã nhập trước đây' : 'Bài học đã khôi phục');
        const recovered = { id: setId, title: item.lessonSetTitle || defaultTitle, stageIds: [], createdAt: item.createdAt || Date.now(), updatedAt: item.updatedAt || Date.now() };
        setMap.set(setId, recovered); sets.push(recovered);
      }
      const set = setMap.get(setId);
      if (!Array.isArray(set.stageIds)) set.stageIds = [];
      if (!set.stageIds.some(id => String(id) === String(item.id))) set.stageIds.push(String(item.id));
    });
    sets = sets.filter(set => Array.isArray(set.stageIds) && set.stageIds.some(id => projects.some(project => String(project?.id) === String(id))));
    try { localStorage.setItem(LESSON_SETS_KEY, JSON.stringify(sets)); } catch (_) {}
    const activeId = localStorage.getItem(ACTIVE_SET_KEY) || '';
    const modal = document.createElement('div');
    modal.className = 'st-modal qc-my-lessons-modal'; modal.style.zIndex = '10040';
    const rows = sets.map(set => {
      const count = set.stageIds.filter(id => projects.some(project => String(project?.id) === String(id))).length;
      return '<label class="qc-my-lesson-row"><input type="checkbox" class="qc-lesson-select" value="' + escapeHtml(set.id) + '" aria-label="Chọn ' + escapeHtml(set.title || 'bài học') + '"><div><strong>' + escapeHtml(set.title || 'Bài học chưa đặt tên') + '</strong><small>' + count + ' chặng · ' + new Date(Number(set.updatedAt || set.createdAt || Date.now())).toLocaleDateString('vi-VN') + '</small></div><button type="button" class="st-btn ' + (String(set.id) === String(activeId) ? 'st-btn-primary' : '') + '" data-open-set="' + escapeHtml(set.id) + '">' + (String(set.id) === String(activeId) ? 'Đang mở' : 'Mở bộ này') + '</button></label>';
    }).join('');
    modal.innerHTML = '<section class="st-modal-card qc-my-lessons-card" role="dialog" aria-modal="true"><header><div><small>THƯ VIỆN STUDY</small><h2>📚 Bài học của tôi</h2><p>Các bộ JSON đã nhập và lưu trên thiết bị này.</p></div><button type="button" class="st-btn" data-close>Đóng</button></header>' +
      '<div class="qc-my-lessons-toolbar"><label><input type="checkbox" data-select-all> Chọn tất cả</label><span data-selected-count>0 được chọn</span><button type="button" class="st-btn qc-delete-lessons" data-delete-selected disabled>🗑️ Xóa đã chọn</button></div>' +
      '<div class="qc-my-lessons-list">' + (rows || '<p class="qc-my-lessons-empty">Chưa tìm thấy bộ bài học đã nhập. Hãy thử nhập lại JSON hoặc kiểm tra xem bạn đang dùng đúng trình duyệt/thiết bị không.</p>') + '</div></section>';
    document.body.appendChild(modal);
    const updateSelection = () => {
      const checks = [...modal.querySelectorAll('.qc-lesson-select')];
      const selected = checks.filter(input => input.checked);
      const selectAll = modal.querySelector('[data-select-all]');
      if (selectAll) { selectAll.checked = checks.length > 0 && selected.length === checks.length; selectAll.indeterminate = selected.length > 0 && selected.length < checks.length; }
      modal.querySelector('[data-selected-count]').textContent = selected.length + ' được chọn';
      modal.querySelector('[data-delete-selected]').disabled = selected.length === 0;
    };
    modal.addEventListener('change', event => {
      if (event.target.matches('[data-select-all]')) modal.querySelectorAll('.qc-lesson-select').forEach(input => input.checked = event.target.checked);
      updateSelection();
    });
    modal.addEventListener('click', event => {
      if (event.target === modal || event.target.closest('[data-close]')) return modal.remove();
      const open = event.target.closest('[data-open-set]');
      if (open) {
        localStorage.setItem(ACTIVE_SET_KEY, open.dataset.openSet);
        modal.remove(); window.__qcRefreshStudyHub?.();
        (window.__qcStudyToast || (() => {}))('Đã mở bộ bài học được chọn.', 'success');
        return;
      }
      if (event.target.closest('[data-delete-selected]')) {
        const selectedIds = [...modal.querySelectorAll('.qc-lesson-select:checked')].map(input => String(input.value));
        if (!selectedIds.length) return;
        const selectedSets = sets.filter(set => selectedIds.includes(String(set.id)));
        const stageIds = new Set(selectedSets.flatMap(set => Array.isArray(set.stageIds) ? set.stageIds.map(String) : []));
        const titleText = selectedSets.length === sets.length ? 'toàn bộ ' + selectedSets.length + ' bộ bài học' : selectedSets.length + ' bộ bài học';
        const confirmBox = document.createElement('div');
        confirmBox.className = 'st-modal qc-delete-confirm'; confirmBox.style.zIndex = '10060';
        confirmBox.innerHTML = '<section class="st-modal-card" role="dialog" aria-modal="true"><h3>🗑️ Xác nhận xóa</h3><p>Bạn có chắc muốn xóa ' + escapeHtml(titleText) + ' và các chặng thuộc những bộ này không? Thao tác này không thể hoàn tác.</p><div><button type="button" class="st-btn" data-cancel>Hủy</button><button type="button" class="st-btn qc-delete-confirm-btn" data-confirm>Đồng ý xóa</button></div></section>';
        document.body.appendChild(confirmBox);
        confirmBox.addEventListener('click', e => {
          if (e.target === confirmBox || e.target.closest('[data-cancel]')) return confirmBox.remove();
          if (!e.target.closest('[data-confirm]')) return;
          const teacherRoadmap = readStoredArray('qc_teacher_study_roadmap_v1');
          const nextTeacherRoadmap = teacherRoadmap.filter(stage => !stageIds.has(String(stage?.id)));
          const nextProjects = projects.filter(project => !stageIds.has(String(project?.id)));
          const nextCustoms = customs.filter(stage => !stageIds.has(String(stage?.id)));
          const nextSets = sets.filter(set => !selectedIds.includes(String(set.id)));
          try {
            localStorage.setItem(PROJECTS_KEY, JSON.stringify(nextProjects));
            localStorage.setItem(CUSTOM_STAGES_KEY, JSON.stringify(nextCustoms));
            localStorage.setItem(LESSON_SETS_KEY, JSON.stringify(nextSets));
            if (nextTeacherRoadmap.length && nextSets.length) {
              localStorage.setItem('qc_teacher_study_roadmap_v1', JSON.stringify(nextTeacherRoadmap));
            } else {
              localStorage.removeItem('qc_teacher_study_roadmap_v1');
            }
            const currentActive = localStorage.getItem(ACTIVE_SET_KEY) || '';
            if (selectedIds.includes(String(currentActive)) || !nextSets.length) {
              if (nextSets.length) localStorage.setItem(ACTIVE_SET_KEY, String(nextSets.at(-1).id));
              else localStorage.removeItem(ACTIVE_SET_KEY);
            }
            confirmBox.remove(); modal.remove(); window.__qcRefreshStudyHub?.();
            (window.__qcStudyToast || (() => {}))('Đã xóa ' + selectedSets.length + ' bộ bài học.', 'success');
          } catch (_) {
            (window.__qcStudyToast || (() => {}))('Không thể xóa do bộ nhớ trình duyệt không đủ dung lượng.', 'warn');
          }
        });
      }
    });
    updateSelection();
  };

  window.__qcOpenStudentCreator = function () {
    const overlay = document.createElement('div');
    overlay.className = 'st-modal';
    overlay.style.zIndex = '10030';

    overlay.innerHTML = `
      <div class="st-modal-card qc-creator-card">
        <div class="qc-creator-head">
          <div class="qc-creator-brand">
            <div class="qc-creator-badge" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z"/>
              </svg>
            </div>
            <div>
              <span class="qc-creator-kicker">TRỢ LÝ TẠO BÀI HỌC AI</span>
              <h2 class="qc-creator-title">Tạo lộ trình từ Prompt &amp; Tài liệu</h2>
            </div>
          </div>
          <button type="button" id="scCloseBtn" class="st-icon-close" title="Đóng">✕</button>
        </div>

        <div class="qc-creator-body">
          <section class="qc-creator-section">
            <div class="qc-step-banner">
              <span class="qc-step-num">1</span>
              <div>
                <strong>Thiết lập thông số &amp; Lấy Prompt gửi AI</strong>
                <small>Sao chép Prompt bên dưới rồi dán kèm tệp đề Word/PDF vào ChatGPT</small>
              </div>
            </div>

            <div class="qc-creator-fields">
              <label class="qc-field">
                <span>Tên lộ trình / thử thách</span>
                <input id="scTitleInput" class="st-inp" placeholder="Ví dụ: Ôn tập Chương 1 Hàm số lớp 12" />
              </label>

              <label class="qc-field">
                <span>Chủ đề hoặc yêu cầu thêm <small>(không bắt buộc — nếu bỏ trống, AI sẽ nhắc gửi file đề)</small></span>
                <textarea id="scAiPrompt" class="st-textarea qc-creator-textarea" placeholder="Nhập chủ đề muốn ôn hoặc để trống nếu bạn chuẩn bị tải file Word/PDF đề thi lên ChatGPT..."></textarea>
              </label>

              <details id="scAiSettings" class="qc-creator-accordion">
                <summary>
                  <span>⚙️ Tùy chỉnh số chặng, số câu &amp; độ khó</span>
                  <small>Mặc định: 3 chặng × 5 câu</small>
                </summary>
                <div class="qc-creator-grid-3">
                  <label class="qc-field-sm">
                    <span>Số chặng đường</span>
                    <select id="scAiStages" class="st-inp">
                      <option value="3" selected>3 chặng (Ngắn gọn)</option>
                      <option value="4">4 chặng (Tiêu chuẩn)</option>
                      <option value="5">5 chặng (Chuyên sâu)</option>
                      <option value="6">6 chặng (Toàn diện)</option>
                      <option value="custom">✏️ Tùy chỉnh...</option>
                    </select>
                    <input type="number" id="scAiStagesCustom" class="st-inp" min="1" max="30" placeholder="Nhập số chặng (VD: 8)" hidden />
                  </label>
                  <label class="qc-field-sm">
                    <span>Số câu mỗi chặng</span>
                    <select id="scAiPerStage" class="st-inp">
                      <option value="5" selected>5 câu / chặng</option>
                      <option value="8">8 câu / chặng</option>
                      <option value="10">10 câu / chặng</option>
                      <option value="custom">✏️ Tùy chỉnh...</option>
                    </select>
                    <input type="number" id="scAiPerStageCustom" class="st-inp" min="1" max="100" placeholder="Nhập số câu (VD: 15)" hidden />
                  </label>
                  <label class="qc-field-sm">
                    <span>Mức độ lộ trình</span>
                    <select id="scAiLevel" class="st-inp">
                      <option value="progressive" selected>Tăng dần (Dễ → Khó)</option>
                      <option value="basic">Cơ bản &amp; Nền tảng</option>
                      <option value="exam">Vận dụng &amp; Ôn thi</option>
                    </select>
                  </label>
                </div>
              </details>
            </div>

            <div class="qc-creator-cta-row">
              <button type="button" id="scCopyPromptBtn" class="st-btn st-btn-primary qc-btn-copy">📋 Sao chép Prompt chuẩn JSON</button>
              <a id="scOpenChatGptBtn" href="https://chatgpt.com" target="_blank" rel="noopener noreferrer" class="st-btn qc-btn-gpt">🤖 Mở ChatGPT ↗</a>
            </div>
          </section>

          <section class="qc-creator-section">
            <div class="qc-step-banner">
              <span class="qc-step-num is-step2">2</span>
              <div>
                <strong>Nhập tệp JSON kết quả từ AI</strong>
                <small>Tự động dựng thành bộ lộ trình học tập mới ngay sau khi tải lên</small>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px">
              <div id="scDocDropZone" class="qc-dropzone" role="button" tabindex="0" style="border-color:color-mix(in srgb,#10b981 55%,var(--line));background:color-mix(in srgb,#10b981 7%,var(--surface))">
                <div class="qc-dropzone-icon" style="background:rgba(16,185,129,.16);color:#34d399" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                    <line x1="12" y1="18" x2="12" y2="12"/>
                    <polyline points="9 15 12 12 15 15"/>
                  </svg>
                </div>
                <strong id="scDocDropTitle">📄 Tải lên đề Word (.docx) / PDF</strong>
                <small>Tự động quét câu hỏi, công thức &amp; đáp án tạo lộ trình</small>
                <input type="file" id="scDocFileInp" accept=".docx,.pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf" style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none" />
              </div>

              <div id="scDropZone" class="qc-dropzone" role="button" tabindex="0">
                <div class="qc-dropzone-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="17 8 12 3 7 8"/>
                    <line x1="12" y1="3" x2="12" y2="15"/>
                  </svg>
                </div>
                <strong id="scDropTitle">📦 Nhập tệp .json từ AI</strong>
                <small>Kéo thả hoặc bấm để chọn tệp .json xuất từ ChatGPT / Gemini</small>
                <input type="file" id="scJsonFileInp" accept=".json,application/json" style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none" />
              </div>
            </div>

            <details id="scPasteFallback" class="qc-creator-accordion is-paste">
              <summary>
                <span>📋 Phương án dự phòng: Dán trực tiếp đoạn mã JSON</span>
                <small>Dùng khi AI không xuất tệp tải về</small>
              </summary>
              <div class="qc-paste-box">
                <textarea id="scJsonInput" class="st-textarea qc-json-textarea" placeholder='Dán đoạn mã JSON mà AI trả về vào đây (bắt đầu bằng { "format": "quiz-craft-study-roadmap" ... })'></textarea>
                <button type="button" id="scImportJsonBtn" class="st-btn st-btn-primary">🚀 Dựng lộ trình từ mã đã dán</button>
              </div>
            </details>
          </section>
        </div>

        <div class="qc-creator-foot">
          <button type="button" id="scCancelBtn" class="st-btn">Đóng</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    const notify = window.__qcStudyToast || ((msg) => window.alert(msg));
    const close = () => overlay.remove();

    overlay.querySelector('#scCloseBtn')?.addEventListener('click', close);
    overlay.querySelector('#scCancelBtn')?.addEventListener('click', close);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) { close(); return; }
      if (e.target.closest('#scDropZone')) {
        const inp = overlay.querySelector('#scJsonFileInp');
        if (inp) { inp.value = ''; inp.click(); }
      }
    });

    const stagesSel = overlay.querySelector('#scAiStages');
    const stagesCustomInp = overlay.querySelector('#scAiStagesCustom');
    const perStageSel = overlay.querySelector('#scAiPerStage');
    const perStageCustomInp = overlay.querySelector('#scAiPerStageCustom');

    stagesSel?.addEventListener('change', () => {
      const isCustom = stagesSel.value === 'custom';
      if (stagesCustomInp) {
        stagesCustomInp.hidden = !isCustom;
        if (isCustom) stagesCustomInp.focus();
      }
    });

    perStageSel?.addEventListener('change', () => {
      const isCustom = perStageSel.value === 'custom';
      if (perStageCustomInp) {
        perStageCustomInp.hidden = !isCustom;
        if (isCustom) perStageCustomInp.focus();
      }
    });

    // Sao chép Prompt chuẩn JSON + đổi nút sang "✅ Đã sao chép!"
    const copyBtn = overlay.querySelector('#scCopyPromptBtn');
    let copyResetTimer = null;
    copyBtn?.addEventListener('click', async () => {
      const rawStages = stagesSel?.value === 'custom'
        ? Number(stagesCustomInp?.value)
        : Number(stagesSel?.value);
      const rawPerStage = perStageSel?.value === 'custom'
        ? Number(perStageCustomInp?.value)
        : Number(perStageSel?.value);

      const promptText = buildStudentRoadmapPrompt({
        roadmapName: (overlay.querySelector('#scTitleInput')?.value || '').trim(),
        topic: (overlay.querySelector('#scAiPrompt')?.value || '').trim(),
        stageCount: Number.isFinite(rawStages) && rawStages >= 1 ? Math.round(rawStages) : 3,
        perStage: Number.isFinite(rawPerStage) && rawPerStage >= 1 ? Math.round(rawPerStage) : 5,
        levelMode: overlay.querySelector('#scAiLevel')?.value || 'progressive'
      });

      if (!promptText.trim()) {
        notify('Không tạo được Prompt. Hãy tải lại trang rồi thử lại.', 'warn');
        return;
      }
      let copied = false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(promptText);
          copied = true;
        }
      } catch (_) {}
      if (!copied) {
        const tmp = document.createElement('textarea');
        tmp.value = promptText;
        tmp.setAttribute('readonly', '');
        tmp.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
        document.body.appendChild(tmp);
        tmp.select();
        try { copied = document.execCommand('copy'); } catch (_) {}
        tmp.remove();
      }
      if (!copied) {
        notify('Trình duyệt chưa cho phép sao chép tự động. Hãy thử lại hoặc sao chép Prompt thủ công.', 'warn');
        return;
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
      const existingSets = readStoredArray(LESSON_SETS_KEY).filter(x => x && x.id);
      const existingProjects = readStoredArray(PROJECTS_KEY).filter(p => p && p.id != null);
      if (!existingSets.length && !existingProjects.length) {
        const result = saveImportedStages(parsed, fallbackTitle, 'new');
        close();
        window.__qcRefreshStudyHub?.();
        notify(`Đã tạo mới ${result.count} chặng trong “${result.title}”.`, 'success');
        return;
      }
      showImportModeDialog(parsed, fallbackTitle, notify, close);
    }

    async function handleDocOrPdfFile(file) {
      const dropTitle = overlay.querySelector('#scDropTitle');
      const prevTitle = dropTitle ? dropTitle.textContent : '';
      if (dropTitle) dropTitle.textContent = `⏳ Đang quét đề "${file.name}" bằng Python...`;

      const rawStages = stagesSel?.value === 'custom'
        ? Number(stagesCustomInp?.value)
        : Number(stagesSel?.value);
      const stageCount = Number.isFinite(rawStages) && rawStages >= 1 ? Math.round(rawStages) : 3;
      const customTitle = (overlay.querySelector('#scTitleInput')?.value || '').trim();

      const form = new FormData();
      form.append('file', file);
      form.append('stageCount', String(stageCount));
      if (customTitle) form.append('roadmapTitle', customTitle);

      try {
        const endpoint = 'http://' + '127.0.0.1:8765' + '/api/parse-exam';
        const res = await fetch(endpoint, {
          method: 'POST',
          body: form
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Không thể bóc tách tệp đề thi.');
        if (data.missingAnswerCount > 0) {
          notify(`Quét xong ${data.totalQuestions} câu (có ${data.missingAnswerCount} câu chưa rõ đáp án trong đề gốc).`, 'warn');
        }
        processRawJsonAndBuild(JSON.stringify(data));
      } catch (err) {
        const isConnErr = err instanceof TypeError || /fetch|network/i.test(String(err?.message || ''));
        notify(
          isConnErr
            ? 'Chưa bật máy chủ Python (chạy lệnh: python study_import_server.py) hoặc hãy dùng luồng Sao chép Prompt AI.'
            : (err?.message || 'Lỗi khi quét tệp Word/PDF.'),
          'warn'
        );
      } finally {
        if (dropTitle) dropTitle.textContent = prevTitle;
      }
    }

    function handleJsonFile(file) {
      if (!file) return;
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      if (ext === 'docx' || ext === 'pdf') {
        handleDocOrPdfFile(file);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        try {
          processRawJsonAndBuild(String(reader.result || ''));
        } catch (err) {
          notify(err?.message || 'Tệp JSON không hợp lệ.', 'warn');
        }
      };
      reader.onerror = () => notify('Không đọc được tệp JSON. Hãy chọn lại tệp hoặc kiểm tra quyền truy cập.', 'warn');
      reader.readAsText(file, 'utf-8');
    }

    // Bộ đọc dự phòng trên trình duyệt khi chưa bật server Python
    function loadExternalScript(src) {
      return new Promise((resolve, reject) => {
        if (document.querySelector(`script[src="${src}"]`)) return resolve();
        const s = document.createElement('script');
        s.src = src;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error('Không tải được thư viện đọc tệp.'));
        document.head.appendChild(s);
      });
    }

    async function extractBrowserDocxText(file) {
      if (!window.JSZip) {
        const cdn = ['cdnjs', 'cloudflare', 'com'].join('.');
        await loadExternalScript(`https://${cdn}/ajax/libs/jszip/3.10.1/jszip.min.js`);
      }
      const zip = await window.JSZip.loadAsync(await file.arrayBuffer());
      const docXml = await zip.file('word/document.xml')?.async('string');
      if (!docXml) throw new Error('Tệp Word không hợp lệ.');
      const xml = new DOMParser().parseFromString(docXml, 'application/xml');
      const paras = [...xml.getElementsByTagNameNS('*', 'p')];
      return paras.map(p => {
        const runs = [...p.getElementsByTagNameNS('*', 'r')];
        return runs.map(r => {
          const txt = [...r.getElementsByTagNameNS('*', 't')].map(t => t.textContent || '').join('');
          const rPr = r.getElementsByTagNameNS('*', 'rPr')[0];
          const color = rPr?.getElementsByTagNameNS('*', 'color')[0]?.getAttribute('w:val') || '';
          const u = rPr?.getElementsByTagNameNS('*', 'u')[0]?.getAttribute('w:val') || '';
          const hl = rPr?.getElementsByTagNameNS('*', 'highlight')[0]?.getAttribute('w:val') || '';
          const isMarked = (color && !/^(auto|000000)$/i.test(color)) || (u && u !== 'none') || (hl && hl !== 'none');
          return isMarked && txt.trim() ? `*${txt}` : txt;
        }).join('');
      }).filter(Boolean).join('\n');
    }

    async function extractBrowserPdfText(file) {
      if (!window.pdfjsLib) {
        const cdn = ['cdnjs', 'cloudflare', 'com'].join('.');
        await loadExternalScript(`https://${cdn}/ajax/libs/pdf.js/3.11.174/pdf.min.js`);
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = `https://${cdn}/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;
      }
      const pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
      const pages = [];
      for (let p = 1; p <= pdf.numPages; p++) {
        const page = await pdf.getPage(p);
        const content = await page.getTextContent();
        let lastY = null, line = '', lines = [];
        for (const item of content.items) {
          const y = item.transform?.[5];
          if (lastY !== null && Math.abs(y - lastY) > 5) {
            if (line.trim()) lines.push(line.trim());
            line = '';
          }
          line += (line && !line.endsWith(' ') ? ' ' : '') + (item.str || '');
          lastY = y;
        }
        if (line.trim()) lines.push(line.trim());
        pages.push(lines.join('\n'));
      }
      return pages.join('\n');
    }

    function parseRawExamInBrowser(rawText, title, stageCount) {
      const text = String(rawText || '').replace(/\r/g, '');
      const keyMap = {};
      const keyPartMatch = text.match(/(?:BẢNG\s+ĐÁP\s+ÁN|ĐÁP\s*ÁN|ANSWER\s*KEY)[\s\S]*$/i);
      const bodyText = keyPartMatch ? text.slice(0, keyPartMatch.index) : text;
      const keyText = keyPartMatch ? keyPartMatch[0] : '';
      for (const m of keyText.matchAll(/(?:^|[\s|;,])(?:Câu\s*)?(\d{1,3})\s*[:.=?\-–)]?\s*([A-D])(?=$|[\s|;,])/gi)) {
        keyMap[Number(m[1])] = m[2].toUpperCase().charCodeAt(0) - 65;
      }
      const blocks = bodyText.split(/(?=(?:^|\n)\s*(?:Câu|Bài|Question)\s+\d{1,4}\s*[:.)\-–])/i).filter(b => /^\s*(?:Câu|Bài|Question)\s+\d+/i.test(b));
      const questions = [];
      blocks.forEach((blk, idx) => {
        const hm = blk.match(/^\s*(?:Câu|Bài|Question)\s+(\d{1,4})\s*[:.)\-–]\s*([\s\S]*)$/i);
        if (!hm) return;
        const qNum = Number(hm[1]);
        const rest = hm[2].trim();
        const optMatches = [...rest.matchAll(/(?:^|\n|\s{2,})([*✓✔]?\s*)([A-D])\s*[.)]\s*/g)];
        if (optMatches.length >= 2) {
          const prompt = rest.slice(0, optMatches[0].index).trim();
          const options = [];
          let markedAns = null;
          optMatches.slice(0, 4).forEach((om, oi) => {
            const end = oi + 1 < Math.min(4, optMatches.length) ? optMatches[oi + 1].index : rest.length;
            let optTxt = rest.slice(om.index + om[0].length, end).trim();
            if (om[1]?.trim() || /^\s*[*✓✔]/.test(optTxt)) markedAns = oi;
            optTxt = optTxt.replace(/^\s*[*✓✔]\s*/, '').trim();
            options.push(optTxt);
          });
          const answer = Number.isInteger(keyMap[qNum]) ? keyMap[qNum] : (markedAns ?? 0);
          if (prompt && options.length >= 2) {
            questions.push({ prompt, type: 'multiple', options, answer, explanation: '' });
          }
        }
      });
      if (!questions.length) throw new Error('Không bóc tách được câu hỏi trắc nghiệm từ tệp này. Hãy thử bật server Python hoặc dùng Prompt AI.');
      const count = Math.max(1, Math.min(stageCount, questions.length));
      const per = Math.ceil(questions.length / count);
      const stages = [];
      for (let i = 0; i < count; i++) {
        const chunk = questions.slice(i * per, (i + 1) * per);
        if (chunk.length) stages.push({ step: i + 1, title: `${title} - Chặng ${i + 1}`, questions: chunk });
      }
      return { format: 'quiz-craft-study-roadmap', version: 1, roadmapTitle: title, stages };
    }

    async function handleWordOrPdfDirect(file) {
      const docTitle = overlay.querySelector('#scDocDropTitle');
      const prevText = docTitle ? docTitle.textContent : '';
      if (docTitle) docTitle.textContent = `⏳ Đang đọc "${file.name}"...`;

      const rawStages = stagesSel?.value === 'custom' ? Number(stagesCustomInp?.value) : Number(stagesSel?.value);
      const stageCount = Number.isFinite(rawStages) && rawStages >= 1 ? Math.round(rawStages) : 3;
      const customTitle = (overlay.querySelector('#scTitleInput')?.value || '').trim() || file.name.replace(/\.[^.]+$/, '');

      try {
        // 1. Thử gọi server Python trước (nếu đang bật)
        const form = new FormData();
        form.append('file', file);
        form.append('stageCount', String(stageCount));
        form.append('roadmapTitle', customTitle);
        const endpoint = 'http://' + '127.0.0.1:8765' + '/api/parse-exam';
        const res = await fetch(endpoint, { method: 'POST', body: form });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Lỗi máy chủ Python');
        processRawJsonAndBuild(JSON.stringify(data));
      } catch (_) {
        // 2. Nếu chưa bật Python -> tự động quét ngay trên trình duyệt
        try {
          const ext = (file.name.split('.').pop() || '').toLowerCase();
          const rawText = ext === 'pdf' ? await extractBrowserPdfText(file) : await extractBrowserDocxText(file);
          const roadmapObj = parseRawExamInBrowser(rawText, customTitle, stageCount);
          processRawJsonAndBuild(JSON.stringify(roadmapObj));
        } catch (browserErr) {
          notify(browserErr?.message || 'Không thể đọc tệp Word/PDF này.', 'warn');
        }
      } finally {
        if (docTitle) docTitle.textContent = prevText;
      }
    }

    const docDropZone = overlay.querySelector('#scDocDropZone');
    const docFileInp = overlay.querySelector('#scDocFileInp');
    docDropZone?.addEventListener('click', () => { if (docFileInp) { docFileInp.value = ''; docFileInp.click(); } });
    docFileInp?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) handleWordOrPdfDirect(f);
      e.target.value = '';
    });
    docDropZone?.addEventListener('dragover', (e) => { e.preventDefault(); docDropZone.style.borderColor = '#10b981'; });
    docDropZone?.addEventListener('drop', (e) => {
      e.preventDefault();
      const f = e.dataTransfer?.files?.[0];
      if (f) handleWordOrPdfDirect(f);
    });

    // Kéo thả hoặc chọn tệp .json -> tự động dựng lộ trình ngay lập tức
    const dropZone = overlay.querySelector('#scDropZone');
    const fileInp = overlay.querySelector('#scJsonFileInp');

    async function triggerFileDialog() {
      if (typeof window.showOpenFilePicker === 'function') {
        try {
          const [handle] = await window.showOpenFilePicker({
            multiple: false,
            types: [{
              description: 'Tệp lộ trình hoặc đề thi (.json, .docx, .pdf)',
              accept: {
                'application/json': ['.json'],
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
                'application/pdf': ['.pdf']
              }
            }]
          });
          if (handle) {
            const file = await handle.getFile();
            if (file) handleJsonFile(file);
          }
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      if (fileInp) {
        fileInp.value = '';
        fileInp.click();
      }
    }

    dropZone?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      triggerFileDialog();
    });
    dropZone?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerFileDialog();
      }
    });
    fileInp?.addEventListener('change', (e) => {
      const chosen = e.target.files?.[0];
      if (chosen) handleJsonFile(chosen);
      e.target.value = '';
    });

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
