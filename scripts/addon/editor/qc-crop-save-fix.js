(function () {
  if (window.__qcCropSaveAndCollapseFixReady) return;
  window.__qcCropSaveAndCollapseFixReady = true;

  // =========================================================================
  // 1. SỬA DỨT ĐIỂM NÚT THU GỌN / MỞ RỘNG (KỂ CẢ SAU KHI CẮT ẢNH / LỌC ĐỀ)
  // =========================================================================
  const style = document.createElement('style');
  style.id = 'qc-collapse-guard-style';
  style.textContent = `
    .bank-panel.is-collapsed #questionList .question-item:not(.is-recent-visible) {
      display: none !important;
    }
    .bank-panel.is-collapsed #questionList .question-item.is-recent-visible {
      padding: 10px 12px !important;
    }
    .bank-panel.is-collapsed #questionList .question-item.is-recent-visible .media-preview,
    .bank-panel.is-collapsed #questionList .question-item.is-recent-visible .qc-pro-crop-btn,
    .bank-panel.is-collapsed #questionList .question-item.is-recent-visible .qc-manual-crop-btn,
    .bank-panel.is-collapsed #questionList .question-item.is-recent-visible .explanation-preview {
      display: none !important;
    }
    .bank-panel:not(.is-collapsed) .bank-collapsed-video,
    .bank-panel:not(.is-collapsed) .bank-collapsed-note {
      display: none !important;
    }
  `;
  document.head.appendChild(style);

  function syncBankAfterToggle() {
    const bank = document.querySelector('.bank-panel');
    const qList = document.getElementById('questionList');
    const btn = document.getElementById('bankCollapseBtn');
    if (!bank || !qList || !btn) return;

    const isCollapsed = bank.classList.contains('is-collapsed');
    btn.textContent = isCollapsed ? 'Mở rộng' : 'Thu gọn';
    btn.setAttribute('aria-expanded', String(!isCollapsed));

    if (!isCollapsed) {
      // Lõi 04-question-editor.js quên gọi renderBank() khi Mở rộng (lúc thu gọn chỉ render 2 câu),
      // nên ta phải gọi renderBank() để vẽ lại đủ toàn bộ danh sách câu hỏi!
      if (typeof renderBank === 'function') {
        renderBank();
      }
      qList.querySelectorAll('.question-item').forEach((card) => {
        card.classList.remove('is-recent-visible');
        if (card.dataset.qcFilteredOut !== '1') {
          card.style.removeProperty('display');
        }
      });
    } else {
      // Khi Thu gọn: xóa inline display:none do filterCards gắn để hiện đúng 2 câu gần nhất + video
      qList.querySelectorAll('.question-item').forEach((card) => {
        card.style.removeProperty('display');
      });
    }
  }

  function bindCollapseGuard() {
    const btn = document.getElementById('bankCollapseBtn');
    if (!btn || btn.dataset.qcGuardBound === '1') return;
    btn.dataset.qcGuardBound = '1';

    // Chạy sau listener gốc của #bankCollapseBtn để bắt đúng trạng thái vừa toggle
    btn.addEventListener('click', () => {
      setTimeout(syncBankAfterToggle, 0);
    });
  }

  // =========================================================================
  // 2. LƯU VĨNH VIỄN ẢNH CẮT VÀO DỮ LIỆU LÕI (questions + save() + form trái)
  // =========================================================================
  let activeCropQuestionId = '';

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('.qc-pro-crop-btn, .qc-manual-crop-btn');
    if (!trigger) return;
    const card = trigger.closest('.question-item');
    if (card?.dataset?.questionId) {
      activeCropQuestionId = String(card.dataset.questionId);
    }
  }, true);

  async function saveCroppedImageDirectly(qId, dataUrl) {
    if (!qId || !dataUrl || !dataUrl.startsWith('data:image')) return;
    if (typeof questions === 'undefined' || !Array.isArray(questions)) return;

    const targetQ = questions.find((item) => String(item.id) === String(qId));
    if (!targetQ) return;

    const newMedia = { type: 'image', url: dataUrl };
    targetQ.media = newMedia;
    targetQ.mediaItems = [newMedia];
    targetQ.needImage = false;

    // Đồng bộ khung Chỉnh sửa bên trái nếu đang mở đúng câu hỏi này
    if (typeof editingId !== 'undefined' && String(editingId) === String(qId)) {
      if (typeof editorDirty !== 'undefined') editorDirty = false;
      const mediaInp = document.getElementById('questionMediaFile');
      if (mediaInp) {
        mediaInp.value = '';
        mediaInp.dataset.mediaUrl = dataUrl;
        if (typeof writeMediaList === 'function') writeMediaList(mediaInp, [newMedia]);
      }
      if (typeof renderQuestionMediaPreview === 'function') renderQuestionMediaPreview();
    }

    if (typeof save === 'function') await save();
    if (typeof renderBank === 'function') renderBank();
    if (typeof syncNavigator === 'function') syncNavigator();
    syncBankAfterToggle();

    if (typeof toast === 'function') toast('✅ Đã lưu ảnh cắt vào câu hỏi!');
  }

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#qcCropAcceptBtn')) return;
    const dataUrl = document.getElementById('qcCropPreviewThumb')?.src || '';
    const qId = activeCropQuestionId || (typeof editingId !== 'undefined' ? String(editingId || '') : '');
    if (!dataUrl.startsWith('data:image')) return;
    setTimeout(() => void saveCroppedImageDirectly(qId, dataUrl), 30);
  }, true);

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !document.getElementById('qcManualCropModal')) return;
    const dataUrl = document.getElementById('qcCropPreviewThumb')?.src || '';
    const qId = activeCropQuestionId || (typeof editingId !== 'undefined' ? String(editingId || '') : '');
    if (!dataUrl.startsWith('data:image')) return;
    setTimeout(() => void saveCroppedImageDirectly(qId, dataUrl), 30);
  }, true);

  const boot = () => {
    bindCollapseGuard();
    if (document.getElementById('bankCollapseBtn')?.dataset.qcGuardBound === '1') return;
    const obs = new MutationObserver(() => {
      bindCollapseGuard();
      if (document.getElementById('bankCollapseBtn')?.dataset.qcGuardBound === '1') obs.disconnect();
    });
    obs.observe(document.body, { childList: true });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
