/**
 * Quiz Craft Addon: Đối chiếu Link sống âm thầm + Khóa tương tác chống xung đột + Tiến độ % thực tế
 * File: scripts/addon/system/qc-background-link-sync.js
 */
(function () {
  if (window.__qcRemoteDiffStagingReady) return;
  window.__qcRemoteDiffStagingReady = true;

  const LINK_MAP_KEY = 'qc-known-short-links-v1';
  let sessionGen = 0;
  let staged95 = null;

  // CSS giữ 3 Tab tương tác bình thường (chỉ khóa nội dung bên trong) + Thanh tiến trình đỏ kết hợp luồng sáng vuốt ngang
  if (!document.getElementById('qcExportLockUiStyle')) {
    const st = document.createElement('style');
    st.id = 'qcExportLockUiStyle';
    st.textContent = `
      #exportModal.qc-is-export-locking .export-nav-tabs,
      #exportModal.qc-is-export-locking .export-nav-tab {
        pointer-events: auto !important;
        opacity: 1 !important;
      }
      #exportModal.qc-is-export-locking [data-export-pane],
      #exportModal.qc-is-export-locking #qcExportSideDrawerHost .qc-drawer-body,
      #exportModal.qc-is-export-locking #closeExportBtn,
      #exportModal.qc-is-export-locking button:disabled {
        cursor: not-allowed !important;
        user-select: none !important;
        opacity: 0.68 !important;
        transition: opacity 0.2s ease !important;
      }
      #exportModal.qc-is-export-locking [data-export-pane] *,
      #exportModal.qc-is-export-locking #qcExportSideDrawerHost .qc-drawer-body * {
        pointer-events: none !important;
      }
      @keyframes qcRedSweepOverlay {
        0% { transform: translateX(-120%) skewX(-18deg); }
        100% { transform: translateX(260%) skewX(-18deg); }
      }
      body .qc-btn-working,
      body[data-graphics="low"] .qc-btn-working,
      body.qc-export-eco-mode .qc-btn-working {
        position: relative !important;
        overflow: hidden !important;
        animation: none !important;
        background-color: #181c26 !important;
        background-image: linear-gradient(
          90deg,
          #b91c1c 0%,
          #ef4444 var(--qc-btn-pct, 8%),
          rgba(24, 28, 38, 0.94) var(--qc-btn-pct, 8%),
          rgba(24, 28, 38, 0.94) 100%
        ) !important;
        background-size: 100% 100% !important;
        border-color: #ef4444 !important;
        color: #ffffff !important;
        box-shadow: 0 0 18px rgba(239, 68, 68, 0.42) !important;
        white-space: nowrap !important;
        font-variant-numeric: tabular-nums !important;
        min-height: 40px !important;
        height: 40px !important;
        padding: 0 10px !important;
        font-size: 12px !important;
      }
      body .qc-btn-working::after,
      body[data-graphics="low"] .qc-btn-working::after,
      body.qc-export-eco-mode .qc-btn-working::after {
        content: "";
        position: absolute;
        top: 0;
        bottom: 0;
        left: 0;
        width: 45%;
        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.36), transparent);
        animation: qcRedSweepOverlay 1.25s linear infinite !important;
        pointer-events: none;
      }
      body .qc-btn-working span:last-child {
        position: relative;
        z-index: 1;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
      }
    `;
    document.head.appendChild(st);
  }

  function setExportModalInteractionLock(locked) {
    const modal = document.getElementById('exportModal');
    if (!modal) return;
    modal.classList.toggle('qc-is-export-locking', !!locked);
  }

  function getKnownSid(projectKey) {
    if (!projectKey) return '';
    try {
      const map = JSON.parse(localStorage.getItem(LINK_MAP_KEY) || '{}') || {};
      return String(map[String(projectKey)] || '');
    } catch (_) {
      return '';
    }
  }

  function setKnownSid(projectKey, shortId) {
    if (!projectKey || !shortId) return;
    try {
      const map = JSON.parse(localStorage.getItem(LINK_MAP_KEY) || '{}') || {};
      map[String(projectKey)] = String(shortId);
      localStorage.setItem(LINK_MAP_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function yieldToUi() {
    return new Promise((resolve) => {
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(() => resolve(), { timeout: 100 });
      } else {
        setTimeout(resolve, 16);
      }
    });
  }

  function buildTextSignature(q) {
    if (!q) return '';
    return JSON.stringify({
      t: q.type || 'multiple',
      l: q.level || '',
      p: String(q.prompt || '').trim(),
      a: q.answer,
      o: Array.isArray(q.options) ? q.options : [],
      e: String(q.explanation || '').trim(),
      ex: Array.isArray(q.explanations) ? q.explanations : [],
      s: Array.isArray(q.statements)
        ? q.statements.map((st) => [String(st?.text || '').trim(), !!st?.correct])
        : []
    });
  }

  function hasAnyImage(q) {
    if (!q) return false;
    return Boolean(q.media?.url) || (Array.isArray(q.mediaItems) && q.mediaItems.length > 0);
  }

  function compressImageWebp(dataUrl, maxW = 360, quality = 0.48) {
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/') || dataUrl.length <= 14000) {
      return Promise.resolve(dataUrl);
    }
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const nw = img.naturalWidth || maxW;
          const nh = img.naturalHeight || maxW;
          const scale = Math.min(1, maxW / nw);
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(nw * scale));
          c.height = Math.max(1, Math.round(nh * scale));
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0, c.width, c.height);
          let out = c.toDataURL('image/webp', quality);
          if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', quality);
          resolve(out.length < dataUrl.length ? out : dataUrl);
        } catch (_) {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  async function compressOneQuestion(q, maxW, quality, gen) {
    if (gen !== sessionGen) return null;
    const copy = JSON.parse(JSON.stringify(q));
    const shrink = async (m) => {
      if (gen !== sessionGen) return m;
      if (m && typeof m.url === 'string' && m.url.startsWith('data:image/')) {
        return { ...m, url: await compressImageWebp(m.url, maxW, quality) };
      }
      return m;
    };
    if (copy.media) copy.media = await shrink(copy.media);
    if (Array.isArray(copy.mediaItems)) copy.mediaItems = await Promise.all(copy.mediaItems.map(shrink));
    if (Array.isArray(copy.optionMedia)) copy.optionMedia = await Promise.all(copy.optionMedia.map(shrink));
    if (Array.isArray(copy.statements)) {
      copy.statements = await Promise.all(
        copy.statements.map(async (st) =>
          st && Array.isArray(st.media) ? { ...st, media: await Promise.all(st.media.map(shrink)) } : st
        )
      );
    }
    return copy;
  }

  async function fetchLiveLinkBackup(projectKey, teacherId) {
    const sb2 = window.__QC_SB2;
    if (!sb2?.url || !sb2?.key || !projectKey) return { shortId: '', payload: null };

    let sid = getKnownSid(projectKey);
    if (!sid && teacherId) {
      try {
        const listRes = await fetch(sb2.url + '/rest/v1/rpc/qc_list_teacher_stored_exams', {
          method: 'POST',
          headers: { apikey: sb2.key, Authorization: 'Bearer ' + sb2.key, 'Content-Type': 'application/json' },
          body: JSON.stringify({ p_teacher_id: String(teacherId) })
        });
        if (listRes.ok) {
          const listData = await listRes.json();
          const items = Array.isArray(listData?.items) ? listData.items : [];
          const found = items.find((it) => String(it?.payload?.pk || '') === String(projectKey));
          if (found?.short_id) {
            sid = String(found.short_id);
            setKnownSid(projectKey, sid);
            if (found.payload && Array.isArray(found.payload.q)) {
              return { shortId: sid, payload: found.payload };
            }
          }
        }
      } catch (_) {}
    }

    if (!sid) return { shortId: '', payload: null };

    try {
      const getRes = await fetch(sb2.url + '/rest/v1/rpc/qc_get_stored_exam', {
        method: 'POST',
        headers: { apikey: sb2.key, Authorization: 'Bearer ' + sb2.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_short_id: sid })
      });
      if (getRes.ok) {
        const data = await getRes.json();
        const remotePayload = data?.payload || data;
        if (remotePayload && Array.isArray(remotePayload.q)) {
          return { shortId: sid, payload: remotePayload };
        }
      }
    } catch (_) {}

    return { shortId: sid, payload: null };
  }

  // Đối chiếu âm thầm 95% khi mở Xuất bài tập (không hiện dòng chữ rườm rà)
  async function runSilent95Staging() {
    const gen = ++sessionGen;
    staged95 = null;

    const pKey = typeof activeProjectId !== 'undefined' ? String(activeProjectId || '') : '';
    const rawQ = typeof questions !== 'undefined' && Array.isArray(questions) ? questions : [];
    const qList = typeof exportableQuestionList === 'function' ? exportableQuestionList(rawQ) : rawQ;
    if (!pKey || !qList.length) return;

    const teacherId = window.quizCraftSession?.teacherId || '';
    const { shortId, payload: remotePayload } = await fetchLiveLinkBackup(pKey, teacherId);
    if (gen !== sessionGen) return;

    const remoteById = new Map();
    const remoteByPrompt = new Map();
    if (remotePayload && Array.isArray(remotePayload.q)) {
      remotePayload.q.forEach((rq) => {
        if (!rq) return;
        if (rq.id) remoteById.set(String(rq.id), rq);
        const pNorm = String(rq.prompt || '').trim();
        if (pNorm) remoteByPrompt.set(pNorm, rq);
      });
    }

    const targetW = qList.length > 25 ? 360 : 460;
    const targetQ = qList.length > 25 ? 0.46 : 0.56;
    const resultQuestions = [];
    let changed = 0;

    for (let i = 0; i < qList.length; i++) {
      if (gen !== sessionGen) return;
      const curQ = qList[i];
      const matchRemote =
        (curQ.id && remoteById.get(String(curQ.id))) ||
        remoteByPrompt.get(String(curQ.prompt || '').trim()) ||
        null;

      if (matchRemote && buildTextSignature(curQ) === buildTextSignature(matchRemote) && hasAnyImage(curQ) === hasAnyImage(matchRemote)) {
        resultQuestions.push(matchRemote);
      } else {
        changed++;
        if (changed % 2 === 1) {
          await yieldToUi();
          if (gen !== sessionGen) return;
        }
        const slim = await compressOneQuestion(curQ, targetW, targetQ, gen);
        if (gen !== sessionGen) return;
        resultQuestions.push(slim || curQ);
      }
    }

    if (gen === sessionGen) {
      staged95 = {
        projectKey: pKey,
        shortId,
        slimQuestions: resultQuestions
      };
    }
  }

  // Khóa tương tác khi bấm các nút xuất & chặn bấm nhầm nút đóng/mục bên trong lúc đang xử lý
  document.addEventListener('click', (e) => {
    const modal = document.getElementById('exportModal');
    if (modal && modal.classList.contains('qc-is-export-locking')) {
      if (e.target.closest('#closeExportBtn, [data-export-pane], #qcExportSideDrawerHost .qc-drawer-body')) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        return;
      }
    }
    const btn = e.target.closest('#copyDirectPlayLinkBtn, #createQuickQrBtn, #saveSettingsBtnExport');
    if (btn) setExportModalInteractionLock(true);
  }, true);

  const exportModal = document.getElementById('exportModal');
  if (exportModal) {
    new MutationObserver(() => {
      if (!exportModal.hidden) {
        setExportModalInteractionLock(false);
        void runSilent95Staging();
      } else {
        sessionGen++;
        setExportModalInteractionLock(false);
      }
    }).observe(exportModal, { attributes: true, attributeFilter: ['hidden'] });
  }

  // Cập nhật % tiến độ lên nút đang xoay (giữ nguyên đồng hồ cát SVG)
  function updateWorkingButtonPercent(pct) {
    const workingBtn = document.querySelector('.qc-btn-working');
    if (!workingBtn) return;
    const safePct = Math.max(5, Math.min(100, Math.round(Number(pct) || 0)));
    workingBtn.style.setProperty('--qc-btn-pct', safePct + '%');
    const span = workingBtn.querySelector('span:last-child');
    const baseLabel = workingBtn.id === 'createQuickQrBtn' ? 'Đang tạo QR' : 'Cập nhật link';
    const text = baseLabel + ' (' + safePct + '%)';
    if (span) span.textContent = text;
else workingBtn.textContent = text;
}
// Dùng XMLHttpRequest để đo chính xác % upload lên Supabase
function postWithUploadProgress(url, headers, bodyStr, timeoutMs = 30000) {
return new Promise((resolve, reject) => {
const xhr = new XMLHttpRequest();
xhr.open('POST', url, true);
Object.entries(headers || {}).forEach(([k, v]) => xhr.setRequestHeader(k, v));
xhr.timeout = timeoutMs;
updateWorkingButtonPercent(12);
xhr.upload.onprogress = (ev) => {
if (ev.lengthComputable && ev.total > 0) {
// Upload chiếm 15% -> 92%, 93% -> 99% là chờ máy chủ ghi DB
const pct = Math.min(92, Math.max(15, Math.round(15 + (ev.loaded / ev.total) * 77)));
updateWorkingButtonPercent(pct);
}
};
xhr.upload.onload = () => {
updateWorkingButtonPercent(95);
};
xhr.onload = () => {
updateWorkingButtonPercent(100);
resolve(
new Response(xhr.responseText, {
status: xhr.status,
statusText: xhr.statusText,
headers: { 'Content-Type': 'application/json' }
})
);
};
xhr.onerror = () => reject(new Error('Lỗi kết nối mạng khi cập nhật đề.'));
xhr.ontimeout = () => reject(new Error('Máy chủ phản hồi quá lâu (>30s). Hãy kiểm tra mạng.'));
xhr.send(bodyStr);
});
}
const origFetch = window.fetch.bind(window);
window.fetch = async function (input, init) {
const url = typeof input === 'string' ? input : (input && input.url) || '';
if (!url.includes('/rpc/qc_upsert_stored_exam') || !init || typeof init.body !== 'string') {
return origFetch(input, init);
}
let parsed;
try {
parsed = JSON.parse(init.body);
} catch (_) {
return origFetch(input, init);
}
const pKey = String(parsed?.p_project_key || '');
const payload = parsed?.p_payload;
if (
payload &&
!payload.multi &&
Array.isArray(payload.q) &&
staged95 &&
staged95.projectKey === pKey &&
staged95.slimQuestions.length === payload.q.length
) {
payload.q = staged95.slimQuestions;
init = { ...init, body: JSON.stringify(parsed) };
}
    try {
      let bodyToSend = init.body;
      // This interceptor handles legacy exam-storage RPC calls only. The new community-share catalog never sends question payloads to this RPC; assignment/QR payload behavior stays unchanged.
      const isCommunityShare = pKey.startsWith('SAMPLE') || pKey.startsWith('SHARE') || Boolean(payload?.isPublicSample || payload?.sharedBy);
      const isBanRecord = pKey.startsWith('BAN:') || String(parsed?.p_exam_id || '').startsWith('BAN|');
      const isDriveReference = Boolean(payload?.gd && !Array.isArray(payload?.q));
      if (!isCommunityShare && !isBanRecord && !isDriveReference && pKey && payload && typeof window.__qcUploadExamToDrive !== 'function') {
        throw new Error('Không tìm thấy dịch vụ Google Drive. Đề chưa được lưu; vui lòng tải lại trang và kết nối Drive.');
      }
      if (!isCommunityShare && !isBanRecord && !isDriveReference && pKey && payload && typeof window.__qcUploadExamToDrive === 'function') {
        updateWorkingButtonPercent(25);
        let driveFileId = '';
        try {
          driveFileId = await window.__qcUploadExamToDrive(pKey, payload);
        } catch (driveError) {
          throw new Error('Không thể lưu đề lên Google Drive. Dữ liệu đề chưa được ghi lên Supabase. ' + (driveError?.message || 'Vui lòng kết nối lại Drive rồi thử lại.'));
        }
        if (!driveFileId) {
          throw new Error('Google Drive chưa sẵn sàng hoặc chưa được kết nối. Đề chưa được lưu; vui lòng kết nối Drive và thử lại.');
        }
        if (driveFileId) {
          let publicOk = false;
          try {
            const drvState = JSON.parse(localStorage.getItem('qc-gdrive-state-v1') || '{}') || {};
            if (drvState.token) {
              const permUrl = 'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(driveFileId) + '/permissions';
              const authHeaders = { Authorization: 'Bearer ' + drvState.token };
              const existingPermsRes = await origFetch(permUrl + '?fields=permissions(id,type,role)', { headers: authHeaders });
              if (existingPermsRes && existingPermsRes.ok) {
                const existingPerms = await existingPermsRes.json();
                publicOk = Array.isArray(existingPerms.permissions) && existingPerms.permissions.some(item => item.type === 'anyone' && item.role === 'reader');
              }
              if (!publicOk) {
                const permRes = await origFetch(permUrl, {
                  method: 'POST',
                  headers: { ...authHeaders, 'Content-Type': 'application/json' },
                  body: JSON.stringify({ role: 'reader', type: 'anyone' })
                });
                publicOk = Boolean(permRes && permRes.ok);
                if (!publicOk && permRes?.status === 409) {
                  const verifyRes = await origFetch(permUrl + '?fields=permissions(id,type,role)', { headers: authHeaders });
                  if (verifyRes.ok) {
                    const verifyData = await verifyRes.json();
                    publicOk = Array.isArray(verifyData.permissions) && verifyData.permissions.some(item => item.type === 'anyone' && item.role === 'reader');
                  }
                }
              }
            }
          } catch (permissionError) {
            throw new Error('Đã tải đề lên Drive nhưng không thể xác nhận quyền truy cập cho học sinh. Đề chưa được đăng ký trên Supabase. ' + (permissionError?.message || ''));
          }
          // Chỉ lưu tem tham chiếu trên Supabase sau khi Drive đã xác nhận quyền đọc.
          if (!publicOk) {
            throw new Error('Drive đã nhận tệp nhưng không cấp được quyền đọc cho học sinh. Dữ liệu đề chưa được lưu lên Supabase.');
          }
          if (publicOk) {
            parsed.p_payload = {
              gd: driveFileId,
              pk: pKey,
              id: payload.id || '',
              tid: payload.tid || '',
              n: payload.n || '',
              c: payload.c || '',
              m: payload.m || 10,
              d: payload.d || 0,
              fl: payload.fl || 0
            };
            bodyToSend = JSON.stringify(parsed);
            updateWorkingButtonPercent(75);
          }
        }
      }

      // Không fallback lưu payload đề lên Supabase: chỉ gửi metadata/tham chiếu Drive.


      let res = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          res = await postWithUploadProgress(url, init.headers, bodyToSend, attempt === 0 ? 18000 : 25000);
          if (res && res.ok) break;
        } catch (err) {
          if (attempt === 1) throw err;
          updateWorkingButtonPercent(20);
        }
      }

      if (res && res.ok && pKey && !pKey.startsWith('BAN:')) {
        res
          .clone()
          .json()
          .then((d) => {
            if (d?.ok && d?.short_id) setKnownSid(pKey, d.short_id);
          })
          .catch(() => {});
      }
      return res;
    } finally {
      setTimeout(() => setExportModalInteractionLock(false), 300);
    }
  };
})();
