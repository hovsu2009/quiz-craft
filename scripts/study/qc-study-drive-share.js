/* Quiz Craft Study — Chia Sẻ & Nhập Lộ Trình Bài Giảng Qua Google Drive */
(function initStudyDriveShare() {
  const CUSTOM_STAGES_KEY = 'qc_student_custom_stages_v1';
  const ROADMAP_KEY = 'qc_teacher_study_roadmap_v1';
  const PROJECTS_KEY = 'quiz_craft_projects_v1';
  const questionUtils = window.QCStudyQuestionUtils;
  const HOST_API = ['www', 'googleapis', 'com'].join('.');
  const HOST_ACC = ['accounts', 'google', 'com'].join('.');
  const HOST_DRV = ['drive', 'google', 'com'].join('.');
  const DRIVE_SCOPE = `https://${HOST_API}/auth/drive.file`;
  const GIS_SCRIPT_URL = `https://${HOST_ACC}/gsi/client`;

  let cachedDriveToken = '';
  let cachedTokenExpireAt = 0;

  function notify(msg, type) {
    if (typeof window.__qcStudyToast === 'function') {
      window.__qcStudyToast(msg, type || 'info');
    } else {
      window.alert(msg);
    }
  }

  function ensureGoogleIdentityScript() {
    if (window.google?.accounts?.oauth2) return Promise.resolve();
    return new Promise((resolve, reject) => {
      let attempts = 0;
      let settled = false;
      const finish = (error) => {
        if (settled) return;
        settled = true;
        error ? reject(error) : resolve();
      };
      const check = () => {
        if (window.google?.accounts?.oauth2) return finish();
        if (attempts++ >= 40) return finish(new Error('Không tải được dịch vụ cấp quyền Google Drive. Hãy tải lại trang và thử lại.'));
        setTimeout(check, 125);
      };
      let script = document.querySelector(`script[src="${GIS_SCRIPT_URL}"]`);
      if (!script) {
        script = document.createElement('script');
        script.src = GIS_SCRIPT_URL;
        script.async = true;
        script.defer = true;
        script.onerror = () => finish(new Error('Không tải được thư viện Google Identity Services.'));
        document.head.appendChild(script);
      }
      script.addEventListener('error', () => finish(new Error('Không tải được thư viện Google Identity Services.')), { once: true });
      check();
    });
  }

  async function copyText(text) {
    const value = String(text || '');
    if (!value) return false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        return true;
      }
    } catch (_) {}
    const input = document.createElement('textarea');
    input.value = value;
    input.setAttribute('readonly', '');
    input.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(input);
    input.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch (_) {}
    input.remove();
    return copied;
  }

  async function requestGoogleDriveToken() {
    if (cachedDriveToken && cachedTokenExpireAt - Date.now() > 60000) {
      return cachedDriveToken;
    }
    const clientId = String(window.QUIZ_CRAFT_CONFIG?.googleClientId || '').trim();
    if (!clientId) {
      throw new Error('Thiếu cấu hình googleClientId trong config.js.');
    }
    await ensureGoogleIdentityScript();
    return new Promise((resolve, reject) => {
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: DRIVE_SCOPE,
        callback: (resp) => {
          if (resp?.error || !resp?.access_token) {
            reject(new Error('Bạn chưa cấp quyền truy cập Google Drive.'));
            return;
          }
          cachedDriveToken = resp.access_token;
          cachedTokenExpireAt = Date.now() + (Number(resp.expires_in) || 3500) * 1000;
          resolve(cachedDriveToken);
        }
      });
      tokenClient.requestAccessToken({ prompt: cachedDriveToken ? '' : 'consent' });
    });
  }

  function readStoredArray(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(value) ? value : [];
    } catch (_) { return []; }
  }

  function numberOr(value, fallback, min, max) {
    const parsed = value === '' || value === null || value === undefined ? NaN : Number(value);
    return Number.isFinite(parsed) ? Math.max(min, Math.min(max, parsed)) : fallback;
  }

  function collectShareablePackage(customTitle) {
    const projs = readStoredArray(PROJECTS_KEY);
    const customs = readStoredArray(CUSTOM_STAGES_KEY);
    const teacherStages = readStoredArray(ROADMAP_KEY);
    const projMap = new Map(projs
      .filter(project => project && project.id !== undefined && project.id !== null)
      .map(project => [String(project.id), project]));
    const customMap = new Map(customs
      .filter(stage => stage && stage.id !== undefined && stage.id !== null)
      .map(stage => [String(stage.id), stage]));
    const teacherMap = new Map(teacherStages
      .filter(stage => stage && stage.id !== undefined && stage.id !== null)
      .map(stage => [String(stage.id), stage]));
    const orderedIds = [
      ...teacherStages.map(stage => String(stage?.id ?? '')).filter(Boolean),
      ...customs.map(stage => String(stage?.id ?? '')).filter(Boolean),
      ...projs.map(project => String(project?.id ?? '')).filter(Boolean)
    ].filter((id, index, list) => list.indexOf(id) === index);

    const stages = orderedIds.map((id, idx) => {
      const project = projMap.get(id);
      const studentConfig = customMap.get(id) || {};
      const teacherConfig = teacherMap.get(id) || {};
      const config = { ...studentConfig, ...teacherConfig };
      if (!project || !Array.isArray(project.questions) || !project.questions.length) return null;
      if (config.hidden === true || config.hidden === 1 || String(config.hidden).toLowerCase() === 'true') return null;
      return {
        id,
        step: idx + 1,
        title: String(config.title || project.name || `Chặng ${idx + 1}`),
        minScore: numberOr(config.minScore, 5, 0, 10),
        xpReward: numberOr(config.xpReward, 50, 0, 100000),
        questions: project.questions
      };
    }).filter(Boolean).map((stage, idx) => ({ ...stage, step: idx + 1 }));

    if (!stages.length) {
      throw new Error('Bạn chưa có lộ trình bài giảng nào để chia sẻ. Hãy bấm "Tạo thử thách" trước!');
    }

    return {
      format: 'quiz-craft-study-roadmap',
      version: 1,
      roadmapTitle: customTitle || stages[0].title,
      sharedAt: new Date().toISOString(),
      stages
    };
  }

  async function uploadRoadmapAndMakePublic(payload, accessToken) {
    const safeFileName = 'QuizCraft-BaiGiang-' + Date.now() + '.json';
    const metadata = {
      name: safeFileName,
      mimeType: 'application/json',
      description: 'Lộ trình bài giảng chia sẻ từ Quiz Craft Study'
    };

    const boundary = 'qc_drive_boundary_' + Date.now();
    const multipartBody =
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: application/json\r\n\r\n` +
      `${JSON.stringify(payload)}\r\n` +
      `--${boundary}--`;

    const uploadEndpoint = `https://${HOST_API}/upload/drive/v3/files?uploadType=multipart`;
    const uploadRes = await fetch(
      uploadEndpoint,
      {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + accessToken,
          'Content-Type': `multipart/related; boundary=${boundary}`
        },
        body: multipartBody
      }
    );

    if (!uploadRes.ok) {
      let detail = '';
      try { detail = (await uploadRes.clone().json())?.error?.message || ''; } catch (_) {}
      throw new Error('Tải tệp lên Google Drive thất bại (HTTP ' + uploadRes.status + ').' + (detail ? ' ' + detail : ''));
    }

    const fileInfo = await uploadRes.json();
    const fileId = fileInfo.id;

    // Mở quyền xem công khai cho bất kỳ ai có đường link
    const permEndpoint = `https://${HOST_API}/drive/v3/files/${encodeURIComponent(fileId)}/permissions`;
    const permRes = await fetch(
      permEndpoint,
      {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + accessToken,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ role: 'reader', type: 'anyone' })
      }
    );

    if (!permRes.ok) {
      let detail = '';
      try { detail = (await permRes.clone().json())?.error?.message || ''; } catch (_) {}
      throw new Error('Đã tải tệp lên Drive nhưng không mở được quyền chia sẻ công khai (HTTP ' + permRes.status + ').' + (detail ? ' ' + detail : ''));
    }

    const rootBase = window.QUIZ_CRAFT_CONFIG?.publicBaseUrl || window.location.href;

    const shareUrl = new URL('study.html', rootBase);
    let cardCode = '';
    try {
      const studyCluster = window.QC_ROUTER?.getStudyCluster?.();
      if (studyCluster?.url && studyCluster?.key) {
        const rawProfile = JSON.parse(localStorage.getItem('qc_student_hub_profile_v1') || '{}');
        const rawAuthor = String(rawProfile.name || window.quizCraftSession?.name || 'Giáo viên Quiz Craft').trim();
        const authorCode = window.QC_CODEC?.encodeName ? window.QC_CODEC.encodeName(rawAuthor) : rawAuthor;
        const ownerEmail = String(rawProfile.email || window.quizCraftSession?.email || '').trim();
        const genCode = 'ST' + Math.random().toString(36).slice(2, 8).toUpperCase();
        const cardRes = await fetch(studyCluster.url + '/rest/v1/study_cards', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': studyCluster.key,
            'Authorization': 'Bearer ' + studyCluster.key,
            'Prefer': 'return=minimal'
          },
          body: JSON.stringify({
            code: genCode,
            title: String(payload.roadmapTitle || 'Bài giảng Quiz Craft').slice(0, 140),
            author_code: authorCode,
            drive_id: fileId,
            owner_email: ownerEmail
          })
        });
        if (cardRes.ok) cardCode = genCode;
      }
    } catch (_) {}

    if (cardCode) {
      shareUrl.searchParams.set('card', cardCode);
    } else {
      shareUrl.searchParams.set('drive', fileId);
    }
    return { fileId, cardCode, shareUrl: shareUrl.toString() };
  }
  function importStagesFromDriveData(data) {
    const rawStages = Array.isArray(data?.stages) ? data.stages : [];
    if (!rawStages.length) throw new Error('Tệp bài giảng trên Google Drive không có dữ liệu chặng học.');

    const projs = readStoredArray(PROJECTS_KEY);
    const customs = readStoredArray(CUSTOM_STAGES_KEY);
    if (!questionUtils) throw new Error('Thiếu bộ chuẩn hóa câu hỏi Study. Hãy tải lại trang rồi thử lại.');
    const now = Date.now();
    let count = 0;

    rawStages.forEach((st, idx) => {
      const validQs = (Array.isArray(st?.questions) ? st.questions : [])
        .map((q, qIdx) => {
          if (!q || typeof q !== 'object') return null;
          const prompt = questionUtils.getPrompt(q);
          const explanation = questionUtils.toText(q.explanation ?? q.explain ?? q.note);
          const questionType = String(q.type || '').toLowerCase();
          const tfList = [q.statements, q.assertions, q.tfStatements].find(list => Array.isArray(list) && list.length)
            || (['tf', 'truefalse', 'true_false', 'dungsai'].includes(questionType) && Array.isArray(q.options) ? q.options : null);
          if (Array.isArray(tfList) && tfList.length) {
            const statements = tfList.map(statement => {
              const text = questionUtils.toText(statement);
              const rawCorrect = statement && typeof statement === 'object'
                ? (statement.correct ?? statement.isCorrect ?? statement.is_correct ?? statement.answer)
                : undefined;
              return text ? { text, correct: questionUtils.toBoolean(rawCorrect) } : null;
            }).filter(Boolean);
            return prompt && statements.length >= 2 && statements.every(statement => statement.correct !== null) ? {
              id: `drvq-${now}-${idx}-${qIdx}`,
              question: prompt,
              type: 'truefalse',
              statements,
              explanation
            } : null;
          }

          const normalized = questionUtils.normalizeMcqQuestion(q, qIdx);
          if (normalized) return {
            id: `drvq-${now}-${idx}-${qIdx}`,
            question: normalized.prompt,
            type: 'multiple',
            options: normalized.options,
            answer: normalized.answer,
            explanation: normalized.explanation
          };

          const answer = q.answer ?? q.sampleAnswer ?? q.sample_answer ?? q.modelAnswer ?? q.model_answer ?? q.correctAnswer ?? q.correct;
          const shortType = ['short', 'shortanswer', 'short_answer', 'short-answer', 'text', 'essay', 'fill', 'fill_blank'].includes(String(q.type || '').toLowerCase());
          if (prompt && shortType && questionUtils.toText(answer)) return {
            id: `drvq-${now}-${idx}-${qIdx}`,
            question: prompt,
            type: String(q.type || 'short').toLowerCase(),
            answer: questionUtils.toText(answer),
            explanation
          };
          return null;
        })
        .filter(Boolean);

      if (!validQs.length) return;
      const stageId = `drv-stage-${now}-${idx}`;
      const rawTitle = String(st.title || `Bài giảng chia sẻ ${idx + 1}`).replace(/^(chặng|thử thách)\s*\d+\s*[:.-]?\s*/i, '');
      const fullTitle = `Thử thách ${customs.length + 1}: ${rawTitle}`;

      projs.push({ id: stageId, name: fullTitle, questions: validQs });
      customs.push({
        id: stageId,
        title: fullTitle,
        minScore: numberOr(st.minScore, 5, 0, 10),
        xpReward: numberOr(st.xpReward, 50, 0, 100000),
        questionCount: validQs.length
      });
      count++;
    });

    if (!count) throw new Error('Không tìm thấy câu hỏi hợp lệ trong bài giảng được chia sẻ.');
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projs));
    localStorage.setItem(CUSTOM_STAGES_KEY, JSON.stringify(customs));
    return count;
  }

  async function absorbDriveShareFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const cardCode = (params.get('card') || '').trim();
    let fileId = (params.get('drive') || '').trim();
    if (!cardCode && !fileId) return;

    try {
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete('drive');
      cleanUrl.searchParams.delete('card');
      window.history.replaceState({}, '', cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
    } catch (_) {}

    try {
      notify('⏳ Đang tải lộ trình bài giảng...', 'info');
      let authorDecoded = '';
      const studyCluster = window.QC_ROUTER?.getStudyCluster?.();

      if (cardCode && studyCluster?.url && studyCluster?.key) {
        const resCard = await fetch(
          `${studyCluster.url}/rest/v1/study_cards?code=eq.${encodeURIComponent(cardCode)}&select=title,author_code,drive_id`,
          { headers: { apikey: studyCluster.key, Authorization: 'Bearer ' + studyCluster.key } }
        );
        if (resCard.ok) {
          const rows = await resCard.json();
          if (Array.isArray(rows) && rows[0]?.drive_id) {
            fileId = rows[0].drive_id;
            authorDecoded = window.QC_CODEC?.decodeName ? window.QC_CODEC.decodeName(rows[0].author_code) : rows[0].author_code;
            fetch(`${studyCluster.url}/rest/v1/rpc/qc_touch_study_card`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', apikey: studyCluster.key, Authorization: 'Bearer ' + studyCluster.key },
              body: JSON.stringify({ p_code: cardCode })
            }).catch(() => {});
          }
        }
      }

      if (!fileId) throw new Error('Không tìm thấy mã bài giảng hoặc bài giảng đã hết hạn lưu trữ.');

      const directUrl = `https://${HOST_DRV}/uc?export=download&id=${encodeURIComponent(fileId)}`;
      const proxyUrl = 'https://' + 'corsproxy.io/?' + encodeURIComponent(directUrl);
      const gasProxyUrl = studyCluster?.gas ? `${studyCluster.gas}?action=getDriveJson&fileId=${encodeURIComponent(fileId)}` : '';

      let jsonText = '';
      for (const target of [gasProxyUrl, directUrl, proxyUrl].filter(Boolean)) {
        try {
          const res = await fetch(target);
          if (!res.ok) continue;
          const txt = await res.text();
          if (target === gasProxyUrl) {
            const wrapped = JSON.parse(txt);
            if (wrapped?.ok && wrapped?.data) { jsonText = wrapped.data; break; }
          } else if (txt.includes('"stages"')) {
            jsonText = txt;
            break;
          }
        } catch (_) {}
      }

      if (!jsonText) {
        throw new Error('Không tải được tệp bài giảng từ Google Drive (tệp có thể đã bị xóa hoặc tắt chia sẻ).');
      }

      const data = JSON.parse(jsonText);
      const importedCount = importStagesFromDriveData(data);
      if (typeof window.__qcRefreshStudyHub === 'function') window.__qcRefreshStudyHub();
      const byAuthor = authorDecoded ? ` của ${authorDecoded}` : '';
      notify(`🎉 Đã nhận lộ trình "${data.roadmapTitle || 'Bài giảng'}"${byAuthor} (${importedCount} chặng) lên bản đồ!`, 'success');
    } catch (err) {
      notify(err?.message || 'Lỗi khi mở link bài giảng Google Drive.', 'warn');
    }
  }

  function openDriveShareModal() {
    let pkg;
    try {
      pkg = collectShareablePackage('');
    } catch (err) {
      notify(err.message, 'warn');
      return;
    }

    const overlay = document.createElement('div');
    overlay.className = 'st-modal';
    overlay.style.zIndex = '10035';
    overlay.innerHTML = `
      <div class="st-modal-card" style="width:min(100%, 540px)">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
          <div style="display:flex;align-items:center;gap:12px">
            <div style="width:44px;height:44px;border-radius:14px;background:linear-gradient(135deg,#0ea5e9,#10b981);color:#fff;display:grid;place-items:center;font-size:20px">☁️</div>
            <div>
              <small style="display:block;font-size:11px;font-weight:800;color:var(--primary);letter-spacing:.04em">GOOGLE DRIVE CLOUD</small>
              <strong style="font-size:17px">Chia sẻ lộ trình bài giảng</strong>
            </div>
          </div>
          <button type="button" id="drvCloseBtn" class="st-icon-close">✕</button>
        </div>

        <div style="padding:12px 14px;border-radius:14px;background:var(--paper);border:1px solid var(--line);font-size:12.5px;line-height:1.55;color:var(--muted)">
          Hệ thống sẽ đóng gói <b style="color:var(--ink)">${pkg.stages.length} chặng bài giảng</b> hiện tại của bạn, tải lên Google Drive cá nhân và tạo đường link học trực tiếp để gửi cho bạn bè/học sinh.
        </div>

        <label style="display:grid;gap:6px;font-size:12.5px;font-weight:750">
          Tên bộ bài giảng chia sẻ
          <input id="drvTitleInp" class="st-inp" value="${String(pkg.roadmapTitle || '').replace(/"/g, '&quot;')}" />
        </label>

        <div id="drvResultBox" hidden style="display:none;gap:8px;padding:12px;border-radius:14px;background:color-mix(in srgb,#10b981 12%,var(--paper));border:1px solid rgba(16,185,129,.45)">
          <strong style="font-size:12.5px;color:#34d399">✅ Đã tạo link chia sẻ bài giảng thành công!</strong>
          <div style="display:flex;gap:8px">
            <input id="drvLinkOut" class="st-inp" readonly style="font-size:12px" />
            <button type="button" id="drvCopyOutBtn" class="st-btn st-btn-primary" style="flex:none">📋 Sao chép</button>
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:4px">
          <button type="button" id="drvCancelBtn" class="st-btn">Đóng</button>
          <button type="button" id="drvUploadBtn" class="st-btn st-btn-primary">☁️ Đăng nhập Drive &amp; Tạo link</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.querySelector('#drvCloseBtn')?.addEventListener('click', close);
    overlay.querySelector('#drvCancelBtn')?.addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

    const uploadBtn = overlay.querySelector('#drvUploadBtn');
    const resultBox = overlay.querySelector('#drvResultBox');
    const linkOut = overlay.querySelector('#drvLinkOut');
    const copyOutBtn = overlay.querySelector('#drvCopyOutBtn');

    copyOutBtn?.addEventListener('click', async () => {
      if (!linkOut.value) return;
      const copied = await copyText(linkOut.value);
      if (!copied) return notify('Không thể sao chép tự động. Hãy chọn và sao chép đường link trong ô bên cạnh.', 'warn');
      copyOutBtn.textContent = 'Đã sao chép';
      setTimeout(() => { copyOutBtn.textContent = 'Sao chép'; }, 2200);
      notify('Đã sao chép đường link bài giảng!', 'success');
    });

    uploadBtn?.addEventListener('click', async () => {
      const title = (overlay.querySelector('#drvTitleInp')?.value || '').trim();
      uploadBtn.disabled = true;
      uploadBtn.textContent = '⏳ Đang kết nối Google Drive...';
      try {
        const currentPkg = collectShareablePackage(title);
        let shareResult = null;
        try {
          const token = await requestGoogleDriveToken();
          uploadBtn.textContent = '⏳ Đang tải bài giảng lên Drive...';
          shareResult = await uploadRoadmapAndMakePublic(currentPkg, token);
        } catch (oauthErr) {
          // Dự phòng tự động qua GAS của acc7 nếu Google OAuth trên máy local / trình duyệt bị chặn
          const studyCluster = window.QC_ROUTER?.getStudyCluster?.();
          if (!studyCluster?.gas) throw oauthErr;
          uploadBtn.textContent = '⏳ Đang lưu qua trạm dự phòng Study...';
          const gasRes = await fetch(studyCluster.gas, {
            method: 'POST',
            body: JSON.stringify({
              action: 'saveDriveJson',
              fileName: 'QuizCraft-Study-' + Date.now() + '.json',
              data: JSON.stringify(currentPkg)
            })
          });
          const gasData = await gasRes.json();
          if (!gasData?.ok || !gasData?.fileId) throw new Error(gasData?.error || oauthErr.message);

          const rootBase = window.QUIZ_CRAFT_CONFIG?.publicBaseUrl || window.location.href;
          const fallbackUrl = new URL('study.html', rootBase);
          fallbackUrl.searchParams.set('drive', gasData.fileId);
          shareResult = { fileId: gasData.fileId, shareUrl: fallbackUrl.toString() };
        }
        const { shareUrl } = shareResult;

        linkOut.value = shareUrl;
        resultBox.hidden = false;
        resultBox.style.display = 'grid';
        uploadBtn.textContent = '🔄 Cập nhật lại link mới';
        uploadBtn.disabled = false;

        const copied = await copyText(shareUrl);
        notify(copied ? 'Đã tải lên Google Drive và sao chép link chia sẻ!' : 'Đã tải bài giảng lên Drive. Hãy sao chép link trong ô kết quả để gửi cho người khác.', 'success');
      } catch (err) {
        uploadBtn.disabled = false;
        uploadBtn.textContent = '☁️ Đăng nhập Drive & Tạo link';
        notify(err?.message || 'Không thể chia sẻ qua Google Drive.', 'warn');
      }
    });
  }

  // Tự động gắn nút khi bản đồ Study vẽ lại
  const observer = new MutationObserver(() => injectShareDriveButton());
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      injectShareDriveButton();
      observer.observe(document.body, { childList: true, subtree: true });
      absorbDriveShareFromUrl();
    });
  } else {
    injectShareDriveButton();
    observer.observe(document.body, { childList: true, subtree: true });
    absorbDriveShareFromUrl();
  }
  
  function injectShareDriveButton() {
    const actionsWrap = document.querySelector('.duo-unit-actions');
    if (!actionsWrap) return;

    let btn = document.getElementById('duoDriveShareBtn');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'duoDriveShareBtn';
      btn.type = 'button';
      btn.className = 'st-btn st-share-drive';
      btn.textContent = '☁️ Chia sẻ bài giảng';
      btn.addEventListener('click', openDriveShareModal);
    }

    // Luôn giữ nút nằm bên trong lưới 2x2 (.duo-unit-actions), không để bị đẩy lên Header
    if (btn.parentElement !== actionsWrap) {
      const myLessonsBtn = document.getElementById('stMyLessonsBtn');
      const createBtn = document.getElementById('stOpenCreatorBtn') || document.getElementById('duoCustomCreateBtn');
      if (myLessonsBtn && myLessonsBtn.parentElement === actionsWrap) {
        myLessonsBtn.insertAdjacentElement('afterend', btn);
      } else if (createBtn && createBtn.parentElement === actionsWrap) {
        createBtn.insertAdjacentElement('beforebegin', btn);
      } else {
        actionsWrap.appendChild(btn);
      }
    }
  }

})();
