/**
 * Quiz Craft Addon: Tự động tối ưu dung lượng ảnh khi đẩy đề lên Supabase (chống timeout >15s)
 * File: scripts/addon/system/qc-payload-compressor.js
 */
(function () {
  if (window.__qcPayloadCompressorReady) return;
  window.__qcPayloadCompressorReady = true;

  function compressDataImageForCloud(dataUrl, maxWidth, quality) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const nw = img.naturalWidth || 600;
          const nh = img.naturalHeight || 300;
          const ratio = Math.min(1, maxWidth / nw);
          const w = Math.max(1, Math.round(nw * ratio));
          const h = Math.max(1, Math.round(nh * ratio));

          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          // Lót nền trắng trước khi vẽ để ảnh PNG trong suốt không bị biến thành nền đen
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);

          const out = canvas.toDataURL('image/jpeg', quality);
          resolve(out.length < dataUrl.length ? out : dataUrl);
        } catch (e) {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  async function shrinkPayloadImagesDeep(node, maxWidth, quality) {
    if (!node) return node;
    if (typeof node === 'string') {
      if (node.startsWith('data:image/') && node.length > 42000) {
        return await compressDataImageForCloud(node, maxWidth, quality);
      }
      return node;
    }
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        node[i] = await shrinkPayloadImagesDeep(node[i], maxWidth, quality);
      }
      return node;
    }
    if (typeof node === 'object') {
      for (const k of Object.keys(node)) {
        node[k] = await shrinkPayloadImagesDeep(node[k], maxWidth, quality);
      }
    }
    return node;
  }

  const origFetch = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (
      url.includes('/rpc/qc_upsert_stored_exam') &&
      init &&
      typeof init.body === 'string' &&
      init.body.includes('data:image/')
    ) {
      try {
        const parsed = JSON.parse(init.body);
        const rawLen = init.body.length;
        // Nếu gói tin > 1.5MB thì nén mạnh hơn (560px, quality 0.62) để gửi dưới 2 giây
        const maxW = rawLen > 1500000 ? 560 : 680;
        const qual = rawLen > 1500000 ? 0.62 : 0.72;
        if (parsed && parsed.p_payload) {
          await shrinkPayloadImagesDeep(parsed.p_payload, maxW, qual);
          init = { ...init, body: JSON.stringify(parsed) };
        }
      } catch (e) {
        console.warn('[QC Compressor] Bỏ qua nén payload:', e);
      }
    }
    return origFetch(input, init);
  };
})();
