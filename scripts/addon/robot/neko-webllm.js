/* Neko-Orb 2.0 — suy luận cục bộ bằng WebLLM/WebGPU, không gửi prompt tới API AI. */
(function (global) {
  'use strict';

  const MODEL_ID = 'Qwen3-1.7B-q4f16_1-MLC';
  const WEBLLM_CDN = 'https://esm.run/@mlc-ai/web-llm@0.2.89';
  let engine = null;
  let loading = null;
  let state = 'idle';
  let lastError = '';

  function getStatus() {
    return { state, model: MODEL_ID, error: lastError, supported: Boolean(global.isSecureContext && navigator.gpu) };
  }

  async function load(onProgress) {
    if (engine) return engine;
    if (loading) return loading;
    if (!global.isSecureContext) throw new Error('AI cục bộ cần HTTPS hoặc localhost để dùng WebGPU.');
    if (!navigator.gpu) throw new Error('Trình duyệt hoặc thiết bị chưa hỗ trợ WebGPU. Neko vẫn có thể dùng chế độ dự phòng.');

    state = 'loading';
    lastError = '';
    loading = (async () => {
      try {
        const adapter = await navigator.gpu.requestAdapter();
        if (!adapter) throw new Error('Không tìm thấy GPU adapter tương thích WebGPU.');
        if (typeof onProgress === 'function') onProgress({ progress: 0, text: 'Đang tải thư viện AI cục bộ…' });
        const webllm = await import(WEBLLM_CDN);
        if (!webllm?.CreateMLCEngine) throw new Error('Không tải được thư viện WebLLM.');
        engine = await webllm.CreateMLCEngine(MODEL_ID, {
          appConfig: { ...webllm.prebuiltAppConfig, cacheBackend: 'cache' },
          initProgressCallback: (report) => {
            if (typeof onProgress === 'function') onProgress({
              progress: Number(report?.progress || 0),
              text: String(report?.text || report?.progress || 'Đang chuẩn bị mô hình AI…')
            });
          }
        });
        state = 'ready';
        if (typeof onProgress === 'function') onProgress({ progress: 1, text: 'AI cục bộ đã sẵn sàng.' });
        return engine;
      } catch (error) {
        state = 'error';
        lastError = error?.message || String(error);
        engine = null;
        throw error;
      } finally {
        loading = null;
      }
    })();
    return loading;
  }

  async function complete(messages, options) {
    if (!engine) throw new Error('AI cục bộ chưa được tải.');
    const opts = options || {};
    const response = await engine.chat.completions.create({
      messages: Array.isArray(messages) ? messages : [],
      temperature: 0.7,
      top_p: 0.9,
      max_tokens: 700,
      enable_thinking: false,
      stream: true
    });
    let result = '';
    for await (const chunk of response) {
      const delta = chunk?.choices?.[0]?.delta?.content;
      if (typeof delta === 'string' && delta) {
        result += delta;
        if (typeof opts.onToken === 'function') opts.onToken(result, delta);
      }
    }
    return result.trim();
  }

  global.QCRobotAI = {
    modelId: MODEL_ID,
    getStatus,
    load,
    complete,
    isReady: () => Boolean(engine),
    unload: async () => {
      if (engine && typeof engine.unload === 'function') await engine.unload();
      engine = null;
      state = 'idle';
    }
  };
})(window);
