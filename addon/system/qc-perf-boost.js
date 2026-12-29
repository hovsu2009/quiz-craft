/* Quiz Craft — adaptive graphics + main-thread anti-freeze watchdog. */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'qc-graphics-mode';
  const LEGACY_KEYS = ['qc-graphics-quality-v1'];
  const MODES = ['low', 'medium', 'high', 'ultra'];
  const LABELS = { low: 'Thấp', medium: 'Trung bình', high: 'Cao', ultra: 'Siêu cao ✨' };
  let initialized = false;
  let lastTick = 0;
  let recentStalls = [];
  let lastDowngradeAt = 0;
  let nightTimer = 0;

  function isNight() {
    const t = document.body.dataset.theme || '';
    if (['dark', 'cyber', 'matrix', 'nebula', 'graphite'].includes(t)) return true;
    const hour = new Date().getHours();
    return hour >= 19 || hour < 6;
  }

  function detectBestMode() {
    const cores = Number(global.navigator.hardwareConcurrency) || 4;
    const reportedMemory = Number(global.navigator.deviceMemory);
    const hasMemory = Number.isFinite(reportedMemory) && reportedMemory > 0;
    const memory = hasMemory ? reportedMemory : 0;
    const reducedMotion = !!global.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    // Respect accessibility preferences and reserve reduced modes for genuinely weak devices.
    if (reducedMotion || cores <= 1 || (hasMemory && memory <= 1)) return 'low';
    if (cores <= 2 || (hasMemory && memory <= 2)) return 'medium';
    // High is the normal default. Ultra remains an explicit user choice to avoid
    // enabling the heaviest background effects automatically on every machine.
    return 'high';
  }

  function readSavedMode() {
    try {
      const current = localStorage.getItem(STORAGE_KEY);
      if (MODES.includes(current)) return current;
      for (const key of LEGACY_KEYS) {
        const old = localStorage.getItem(key);
        if (MODES.includes(old)) {
          localStorage.setItem(STORAGE_KEY, old);
          return old;
        }
      }
    } catch (_) {}
    return '';
  }

  function saveMode(mode) {
    try { localStorage.setItem(STORAGE_KEY, mode); } catch (_) {}
  }

  let cosmosRemoveTimer = 0;
  function syncCosmos(mode) {
    const eco = document.body.classList.contains('qc-export-eco-mode');
    const ultra = mode === 'ultra' && !eco;
    const night = ultra && isNight();
    document.body.classList.toggle('qc-ultra-mode', ultra);
    document.body.classList.toggle('qc-ultra-night', night);
    let layer = document.getElementById('qcUltraCosmos');
    if (ultra) {
      if (cosmosRemoveTimer) { global.clearTimeout(cosmosRemoveTimer); cosmosRemoveTimer = 0; }
      if (!layer) {
        layer = document.createElement('div');
        layer.id = 'qcUltraCosmos';
        layer.className = 'qc-ultra-cosmos';
        layer.setAttribute('aria-hidden', 'true');
        layer.style.opacity = '0';
        layer.style.transition = 'opacity .85s cubic-bezier(.22,1,.36,1)';
        const tw = Array.from({ length: 18 }, (_, idx) => `<i style="left:${(idx * 43 + 9) % 96}%;top:${(idx * 31 + 8) % 58}%;animation-delay:${(idx * 1.15) % 9}s;animation-duration:${6.2 + (idx % 4) * 1.4}s"></i>`).join('');
        layer.innerHTML = `<div class="qc-ultra-starfield"></div><div class="qc-ultra-twinkle">${tw}</div><div class="qc-ultra-milkyway"></div><div class="qc-ultra-nebula"></div><div class="qc-ultra-aurora"></div><div class="qc-ultra-night-shader"></div><div class="qc-gargantua"><svg viewBox="-175 -95 350 190" width="100%" height="100%"><defs><radialGradient id="qcBhAura"><stop offset="24%" stop-color="#000" stop-opacity=".92"/><stop offset="56%" stop-color="#000" stop-opacity=".38"/><stop offset="100%" stop-color="#000" stop-opacity="0"/></radialGradient><linearGradient id="qcBhWing" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#fb923c" stop-opacity="0"/><stop offset="14%" stop-color="#f97316" stop-opacity=".55"/><stop offset="32%" stop-color="#fdba74" stop-opacity=".92"/><stop offset="50%" stop-color="#fffbeb" stop-opacity="1"/><stop offset="68%" stop-color="#fdba74" stop-opacity=".92"/><stop offset="86%" stop-color="#f97316" stop-opacity=".55"/><stop offset="100%" stop-color="#fb923c" stop-opacity="0"/></linearGradient><linearGradient id="qcBhCoreBeam" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#fff" stop-opacity="0"/><stop offset="22%" stop-color="#fef3c7" stop-opacity=".85"/><stop offset="50%" stop-color="#ffffff" stop-opacity="1"/><stop offset="78%" stop-color="#fef3c7" stop-opacity=".85"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></linearGradient><filter id="qcBhBlur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4.5"/></filter><filter id="qcBhGlow" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="1.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><circle r="94" fill="url(#qcBhAura)"/><g transform="rotate(-17)"><circle r="36" fill="none" stroke="#fb923c" stroke-width="13" filter="url(#qcBhBlur)" opacity=".85"/><circle r="33.5" fill="none" stroke="#fed7aa" stroke-width="7.5" filter="url(#qcBhGlow)" opacity=".98"/><circle r="30.5" fill="none" stroke="#fffbeb" stroke-width="2.5" opacity=".95"/><circle r="29" fill="#000"/><path d="M -164 0 Q 0 -15 164 0 Q 0 18 -164 0 Z" fill="url(#qcBhWing)" filter="url(#qcBhBlur)" opacity=".92"/><path d="M -146 0 Q 0 -9.5 146 0 Q 0 12 -146 0 Z" fill="url(#qcBhWing)" filter="url(#qcBhGlow)"/><path d="M -118 0 Q 0 -4.5 118 0 Q 0 6.5 -118 0 Z" fill="url(#qcBhCoreBeam)"/><path d="M -105 0.5 Q 0 4 105 0.5" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="46 16 28 14" opacity=".9"><animate attributeName="stroke-dashoffset" from="0" to="-208" dur="3.4s" repeatCount="indefinite"/></path></g></svg></div>`;
        document.body.prepend(layer);
        global.setTimeout(() => { if (layer.isConnected) layer.style.opacity = '1'; }, 25);
      } else {
        layer.style.opacity = '1';
      }
    } else if (layer && !cosmosRemoveTimer) {
      layer.style.opacity = '0';
      cosmosRemoveTimer = global.setTimeout(() => {
        cosmosRemoveTimer = 0;
        document.getElementById('qcUltraCosmos')?.remove();
      }, 860);
    }
  }

  function applyMode(mode, options = {}) {
    const normalized = MODES.includes(mode) ? mode : 'high';
    document.body.dataset.graphics = normalized;
    [document.getElementById('graphicsSelect'), document.getElementById('graphicsSelectMobile')]
      .filter(Boolean).forEach(select => { if (select.value !== normalized) select.value = normalized; });
    syncCosmos(normalized);
    if (options.persist !== false) saveMode(normalized);
    return normalized;
  }

  function isManualGraphics() {
    try { return localStorage.getItem('qc-graphics-manual') === '1'; } catch (_) { return false; }
  }

  function lowerOneLevel(reason) {
    if (isManualGraphics()) return;
    const now = Date.now();
    if (now - lastDowngradeAt < 30000 || global.__qcSuspendHeavyWatchers) return;
    const current = MODES.includes(document.body.dataset.graphics) ? document.body.dataset.graphics : 'high';
    const index = MODES.indexOf(current);
    const isPotato = (Number(global.navigator.hardwareConcurrency) || 4) <= 1 || (Number.isFinite(Number(global.navigator.deviceMemory)) && Number(global.navigator.deviceMemory) > 0 && Number(global.navigator.deviceMemory) <= 1);
    if (index <= (isPotato ? 0 : 1)) return;
    const next = MODES[index - 1];
    lastDowngradeAt = now;
    applyMode(next);
    const message = `Quiz Craft phát hiện khựng giao diện, đã tự giảm đồ họa xuống ${LABELS[next]}.`;
    if (typeof global.toast === 'function') global.toast(message);
    else if (typeof global.showToast === 'function') global.showToast(message);
    console.warn('[QCPerfBoost] Auto downgrade:', reason || 'main-thread stall', current, '→', next);
  }

  function startWatchdog() {
    if (global.__qcPerfWatchdogStarted) return;
    global.__qcPerfWatchdogStarted = true;
    lastTick = performance.now();
    global.setInterval(() => {
      const now = performance.now();
      const gap = now - lastTick;
      lastTick = now;
      if (document.visibilityState !== 'visible' || global.__qcSuspendHeavyWatchers) {
        recentStalls = [];
        return;
      }
      if (gap > 850) {
        recentStalls.push(now);
        recentStalls = recentStalls.filter(t => now - t < 20000);
        if (recentStalls.length >= 2) {
          recentStalls = [];
          lowerOneLevel(`main thread stalled ${Math.round(gap)}ms`);
        }
      }
    }, 500);
  }

  function init() {
    if (initialized) return;
    initialized = true;
    const selects = [document.getElementById('graphicsSelect'), document.getElementById('graphicsSelectMobile')].filter(Boolean);
    const manual = isManualGraphics();
    // Re-evaluate old auto-selected values after this update; preserve only choices
    // the user explicitly made in the graphics selector.
    let saved = manual ? readSavedMode() : detectBestMode();
    const automatic = !manual;
    if (!saved) saved = 'high';
    applyMode(saved, { persist: true });
    if (automatic) {
      global.setTimeout(() => {
        if (typeof global.toast === 'function') global.toast(`Đã tự chọn đồ họa: ${LABELS[saved]}. Máy yếu sẽ tự dùng mức nhẹ hơn; ông có thể đổi ở thanh công cụ.`);
      }, 900);
    }
    selects.forEach(select => select.addEventListener('change', () => {
      if (!MODES.includes(select.value)) return;
      try { localStorage.setItem('qc-graphics-manual', '1'); } catch (_) {}
      applyMode(select.value);
      if (typeof global.toast === 'function') global.toast('Đã chuyển chất lượng đồ họa: ' + LABELS[select.value]);
    }));
    startWatchdog();
    if (nightTimer) global.clearInterval(nightTimer);
    nightTimer = global.setInterval(() => syncCosmos(document.body.dataset.graphics), 60000);
    document.addEventListener('visibilitychange', () => syncCosmos(document.body.dataset.graphics));
    document.addEventListener('qc-export-eco-mode-change', () => syncCosmos(document.body.dataset.graphics));
  }

  global.QCPerfBoost = Object.freeze({ init, applyMode, detectBestMode, lowerOneLevel });
})(window);
