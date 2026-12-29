/* Neko-Orb 2.0 — Đa mô hình AI cục bộ + Đa nguồn CDN dự phòng + Đo tốc độ KB/s, MB/s */
(function (global) {
  'use strict';

  const CDN_MIRRORS = [
    'https://' + 'cdn.jsdelivr.net' + '/npm/@huggingface/transformers@3.4.0/dist/transformers.min.js',
    'https://' + 'unpkg.com' + '/@huggingface/transformers@3.4.0/dist/transformers.min.js',
    'https://' + 'esm.sh' + '/@huggingface/transformers@3.4.0'
  ];

  const MODELS = {
    lite: { id: 'onnx-community/Qwen2.5-0.5B-Instruct', label: 'Bản Nhẹ', size: '380 MB', totalBytes: 380 * 1024 * 1024 },
    standard: { id: 'onnx-community/Qwen2.5-1.5B-Instruct', label: 'Bản Tiêu Chuẩn', size: '1.1 GB', totalBytes: 1126 * 1024 * 1024 },
    pro: { id: 'onnx-community/Llama-3.2-3B-Instruct', label: 'Bản Chuyên Sâu', size: '2.2 GB', totalBytes: 2250 * 1024 * 1024 }
  };

  let currentTier = 'standard';
  let generator = null;
  let loading = null;
  let state = 'idle';
  let lastError = '';
  let aborted = false;

  function formatSpeed(bytesPerSec) {
    if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return '0 KB/s';
    if (bytesPerSec >= 1024 * 1024) return (bytesPerSec / (1024 * 1024)).toFixed(2) + ' MB/s';
    return Math.round(bytesPerSec / 1024) + ' KB/s';
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
    if (bytes >= 1024 * 1024 * 1024) return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  async function importTransformersWithFallback() {
    let errLast = null;
    for (const url of CDN_MIRRORS) {
      try {
        const mod = await import(url);
        if (mod && typeof mod.pipeline === 'function') return mod;
      } catch (e) {
        errLast = e;
      }
    }
    throw new Error('Không thể kết nối máy chủ thư viện AI (' + (errLast?.message || 'Kiểm tra kết nối mạng') + ')');
  }

  function getStatus() {
    const m = MODELS[currentTier] || MODELS.standard;
    return { state, tier: currentTier, model: m.id, size: m.size, label: m.label, error: lastError, supported: Boolean(global.isSecureContext) };
  }

  async function clearCache() {
    aborted = true;
    loading = null;
    generator = null;
    state = 'idle';
    if ('caches' in global) {
      try {
        const keys = await global.caches.keys();
        for (const k of keys) {
          if (/transformers|huggingface|onnx/i.test(k)) await global.caches.delete(k);
        }
      } catch (_) {}
    }
  }

  async function load(onProgress, tierKey) {
    if (tierKey && MODELS[tierKey] && tierKey !== currentTier) {
      generator = null;
      currentTier = tierKey;
    }
    const targetModel = MODELS[currentTier] || MODELS.standard;
    if (generator) return generator;
    if (loading) return loading;
    if (!global.isSecureContext) throw new Error('AI cục bộ cần mở qua HTTPS hoặc localhost.');

    aborted = false;
    state = 'loading';
    lastError = '';

    loading = (async () => {
      try {
        if (typeof onProgress === 'function') {
          onProgress({ progress: 0.02, speedText: 'Đang kết nối...', loadedText: '0 MB / ' + targetModel.size });
        }
        const { pipeline, env } = await importTransformersWithFallback();
        if (aborted) throw new Error('ABORTED');

        env.allowLocalModels = false;
        env.useBrowserCache = true;

        let device = 'wasm';
        if (navigator.gpu) {
          try {
            const adapter = await navigator.gpu.requestAdapter();
            if (adapter) device = 'webgpu';
          } catch (_) {}
        }

        const fileLoaded = {};
        const fileTotal = {};
        let lastTickTime = performance.now();
        let lastTickBytes = 0;
        let smoothSpeedBps = 0;
        let currentSpeedStr = 'Đang ổn định...';
        let maxReportedPct = 0.03;

        const runPipelineWithAutoResume = async () => {
          let attempt = 0;
          const maxRetries = 5;
          while (attempt <= maxRetries) {
            if (aborted) throw new Error('ABORTED');
            try {
              return await pipeline('text-generation', targetModel.id, {
                dtype: 'q4',
                device,
                progress_callback: (info) => {
                  if (aborted) return;
                  if (info?.status === 'done' && info?.file && fileTotal[info.file]) {
                    fileLoaded[info.file] = fileTotal[info.file];
                  }
                  if (info?.status === 'progress' && info?.file && info?.total > 0) {
                    const prevVal = fileLoaded[info.file] || 0;
                    fileLoaded[info.file] = Math.max(prevVal, Number(info.loaded || 0));
                    fileTotal[info.file] = Math.max(fileTotal[info.file] || 0, Number(info.total || 0));

                    const sumLoaded = Object.values(fileLoaded).reduce((a, b) => a + b, 0);
                    const sumKnownTotal = Object.values(fileTotal).reduce((a, b) => a + b, 0);
                    // Dùng tổng dung lượng thực tế nếu đã nhận diện tệp lớn (>50MB), nếu chưa thì dùng tổng dự kiến của gói
                    const displayTotal = sumKnownTotal > 50 * 1024 * 1024 ? sumKnownTotal : Math.max(sumKnownTotal, targetModel.totalBytes);
                    const rawRatio = sumLoaded / Math.max(displayTotal, sumLoaded + 1);
                    maxReportedPct = Math.min(0.99, Math.max(0.01, rawRatio));

                    const now = performance.now();
                    const dt = (now - lastTickTime) / 1000;
                    if (dt >= 0.85) {
                      const deltaBytes = Math.max(0, sumLoaded - lastTickBytes);
                      const instantBps = deltaBytes / dt;
                      // Làm mượt tốc độ bằng trung bình trượt EMA để số KB/s - MB/s không nhảy giật cục
                      smoothSpeedBps = smoothSpeedBps > 0 ? (smoothSpeedBps * 0.65 + instantBps * 0.35) : instantBps;
                      currentSpeedStr = formatSpeed(smoothSpeedBps);
                      lastTickTime = now;
                      lastTickBytes = sumLoaded;
                    }

                    if (typeof onProgress === 'function') {
                      onProgress({
                        progress: maxReportedPct,
                        speedText: currentSpeedStr,
                        loadedText: formatBytes(sumLoaded) + ' / ' + formatBytes(displayTotal),
                        device: device.toUpperCase()
                      });
                    }
                  }
                }
              });
            } catch (err) {
              if (aborted || err?.message === 'ABORTED') throw new Error('ABORTED');
              attempt++;
              if (attempt > maxRetries) throw err;
              if (typeof onProgress === 'function') {
                onProgress({
                  progress: maxReportedPct,
                  speedText: `Mạng chập chờn, tự nối lại (${attempt}/${maxRetries})...`,
                  loadedText: formatBytes(Object.values(fileLoaded).reduce((a, b) => a + b, 0))
                });
              }
              await new Promise((r) => setTimeout(r, 3000));
            }
          }
        };

        const created = await runPipelineWithAutoResume();

        if (aborted) throw new Error('ABORTED');
        generator = created;
        state = 'ready';
        if (typeof onProgress === 'function') {
          onProgress({ progress: 1, speedText: 'Hoàn tất', loadedText: targetModel.size + ' / ' + targetModel.size, device: device.toUpperCase() });
        }
        return generator;
      } catch (error) {
        generator = null;
        if (aborted || error?.message === 'ABORTED') {
          state = 'paused';
          throw new Error('ABORTED');
        }
        state = 'error';
        lastError = error?.message || String(error);
        throw error;
      } finally {
        loading = null;
      }
    })();
    return loading;
  }

  function pause() {
    aborted = true;
    loading = null;
    state = 'paused';
  }

  async function complete(messages, options) {
    if (!generator) throw new Error('AI cục bộ chưa được tải.');
    const opts = options || {};
    const out = await generator(messages, {
      max_new_tokens: currentTier === 'pro' ? 600 : currentTier === 'standard' ? 450 : 320,
      temperature: 0.65,
      do_sample: true
    });
    const generated = out?.[0]?.generated_text;
    const reply = Array.isArray(generated)
      ? String(generated[generated.length - 1]?.content || '').trim()
      : String(generated || '').trim();
    if (typeof opts.onToken === 'function') opts.onToken(reply, reply);
    return reply;
  }

  global.QCRobotAI = {
    models: MODELS,
    getStatus,
    load,
    pause,
    clearCache,
    complete,
    isReady: () => Boolean(generator),
    unload: async () => { generator = null; state = 'idle'; }
  };
})(window);
