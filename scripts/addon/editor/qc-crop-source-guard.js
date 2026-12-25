(function () {
  if (window.__qcCropSourceGuardReady) return;
  window.__qcCropSourceGuardReady = true;

  // Lót nền trắng cho toàn bộ ảnh PNG trong suốt để không bao giờ bị chìm chữ đen trên giao diện tối
  if (!document.getElementById('qcTransparentImgBgStyle')) {
    const imgBgStyle = document.createElement('style');
    imgBgStyle.id = 'qcTransparentImgBgStyle';
    imgBgStyle.textContent = `
      .media-preview img,
      .question-media-item img,
      .choice-media img,
      .quiz-media img,
      .option-media img {
        background-color: #ffffff !important;
        padding: 6px !important;
        border-radius: 10px !important;
        box-sizing: border-box !important;
      }
    `;
    document.head.appendChild(imgBgStyle);
  }

  // 1. Dọn sạch media rỗng/blob chết & gỡ cờ "Thiếu ảnh" bị gắn nhầm ở các câu thuần chữ ("nào sau đây")
  const VISUAL_CUE_RE = /(hình\s*(vẽ|bên|sau|dưới|trên|nào|\d|[a-z]\b)|sơ\s*đồ|đồ\s*thị|biểu\s*đồ|bảng\s*(số\s*liệu|sau|dưới|bên|\d)|quan\s*sát|minh\s*họa|kí\s*hiệu|ký\s*hiệu|phả\s*hệ)/i;

  function sanitizeDeadMediaInQuestions() {
    if (typeof questions === 'undefined' || !Array.isArray(questions)) return false;
    let changed = false;
    const isValidUrl = (u) => typeof u === 'string' && (u.startsWith('data:image/') || u.startsWith('http://') || u.startsWith('https://'));

    questions.forEach((q) => {
      if (!q) return;
      if (q.media && !isValidUrl(q.media.url)) {
        q.media = null;
        q.needImage = true;
        changed = true;
      }
      if (Array.isArray(q.mediaItems)) {
        const validList = q.mediaItems.filter((m) => m && isValidUrl(m.url));
        if (validList.length !== q.mediaItems.length) {
          q.mediaItems = validList;
          if (!validList.length) {
            q.media = null;
            q.needImage = true;
          }
          changed = true;
        }
      }
      // Nếu câu hỏi không có từ khóa nhắc tới hình vẽ/bảng biểu mà vẫn bị gắn needImage -> gỡ cờ nhầm
      const hasMedia = Boolean(q.media?.url) || (Array.isArray(q.mediaItems) && q.mediaItems.length > 0);
      if (!hasMedia && q.needImage && !VISUAL_CUE_RE.test(String(q.prompt || ''))) {
        q.needImage = false;
        changed = true;
      }
    });
    if (changed && typeof save === 'function') void save();
    return changed;
  }

  function cleanBrokenPlaceholders() {
    sanitizeDeadMediaInQuestions();
    document.querySelectorAll('#questionList .question-item img, #questionMediaListPreview img').forEach((img) => {
      if (img.dataset.qcGuardChecked === '1') return;
      img.dataset.qcGuardChecked = '1';

      const replaceWithBadge = () => {
        const wrap = img.closest('.media-preview, .question-media-item') || img.parentElement;
        if (wrap) {
          wrap.innerHTML = '<div style="padding:7px 11px;border-radius:9px;border:1px dashed rgba(251,191,36,.5);background:rgba(251,191,36,.08);color:#fde047;font-size:12px;font-weight:700">🖼️ Câu hỏi này cần bổ sung ảnh — hãy bấm <b>✂️ Cắt / Sửa ảnh</b> bên dưới.</div>';
        }
      };

      const src = (img.getAttribute('src') || '').trim();
      if (!src || src === 'undefined' || src === 'null' || src.startsWith('blob:')) {
        replaceWithBadge();
        return;
      }
      img.addEventListener('error', replaceWithBadge, { once: true });
      if (img.complete && img.naturalWidth === 0) replaceWithBadge();
    });
  }

  // 2. Theo dõi modal cắt ảnh: nếu ảnh trang tài liệu bị trống/lỗi -> hiện nút Nạp lại file PDF/Word ngay trong modal
  function watchCropModal() {
    const modal = document.getElementById('qcManualCropModal');
    if (!modal || modal.dataset.qcSourceGuarded === '1') return;
    modal.dataset.qcSourceGuarded = '1';

    const checkPageImage = () => {
      const stageImg = modal.querySelector('img');
      if (!stageImg) return;

      const showReuploadBanner = () => {
        if (modal.querySelector('#qcReuploadSourceBox')) return;
        const box = document.createElement('div');
        box.id = 'qcReuploadSourceBox';
        box.style.cssText = 'position:absolute;inset:64px 16px 16px;z-index:50;display:grid;place-items:center;background:rgba(11,16,28,.94);border:1.5px dashed #38bdf8;border-radius:16px;padding:24px;text-align:center;color:#f8fafc';
        box.innerHTML = `
          <div style="max-width:420px">
            <div style="font-size:40px;margin-bottom:8px">📂</div>
            <h3 style="margin:0 0 8px;color:#7dd3fc;font-size:18px">Trình duyệt đã dọn bộ nhớ tạm của tài liệu</h3>
            <p style="margin:0 0 16px;color:#cbd5e1;font-size:13px;line-height:1.55">
              Do trình duyệt tự giải phóng bộ nhớ đệm khi bạn đóng/mở lại trang, trang giấy gốc của đề này chưa được nạp lại.<br>
              Hãy chọn lại tệp <b>.PDF</b> hoặc <b>.DOCX</b> gốc để tiếp tục cắt ảnh ngay!
            </p>
            <label style="display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 20px;border-radius:12px;background:linear-gradient(135deg,#0ea5e9,#2563eb);color:#fff;font-weight:800;font-size:13.5px;cursor:pointer;box-shadow:0 8px 22px rgba(14,165,233,.35)">
              📄 Chọn lại tệp PDF / Word
              <input type="file" id="qcReuploadSourceInput" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden>
            </label>
          </div>
        `;
        modal.appendChild(box);

        const inp = box.querySelector('#qcReuploadSourceInput');
        inp?.addEventListener('change', async () => {
          const file = inp.files?.[0];
          if (!file) return;
          box.querySelector('h3').textContent = '⏳ Đang dựng lại các trang giấy...';
          box.querySelector('p').textContent = 'Vui lòng chờ vài giây trong khi hệ thống chuyển đổi tệp thành trang ảnh.';

          // Đóng modal cắt hiện tại và kích hoạt bộ dựng trang từ file vừa chọn
          modal.querySelector('button')?.click();
          const closeBtn = [...modal.querySelectorAll('button')].find((b) => b.textContent.trim() === '×' || b.textContent.trim() === '✕');
          closeBtn?.click();

          // Đẩy file vào bộ xử lý file toàn cục hoặc bộ dựng trang Word/PDF
          const dt = new DataTransfer();
          dt.items.add(file);
          const offInp = document.getElementById('qcOfflineFileInput');
          if (offInp) {
            offInp.files = dt.files;
            offInp.dispatchEvent(new Event('change', { bubbles: true }));
          }
          if (typeof toast === 'function') {
            toast('📄 Đang dựng lại trang tài liệu. Sau khi chạy xong, bấm lại ✂️ Cắt / Sửa ảnh nhé!');
          }
        });
      };

      const src = stageImg.getAttribute('src') || '';
      if (!src || src === 'undefined' || src === 'null') {
        showReuploadBanner();
      } else {
        stageImg.addEventListener('error', showReuploadBanner, { once: true });
        if (stageImg.complete && stageImg.naturalWidth === 0) {
          showReuploadBanner();
        }
      }
    };

    setTimeout(checkPageImage, 80);
  }

  const boot = () => {
    cleanBrokenPlaceholders();
    watchCropModal();
    new MutationObserver(() => {
      cleanBrokenPlaceholders();
      watchCropModal();
    }).observe(document.body, { childList: true, subtree: true });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
