/* Quiz Craft – subject-aware UI wiring for the geometry recognizer. */
(function (global) {
    'use strict';
    const QCGeo = global.QCGeo = global.QCGeo || {};
    let inputTimer = 0;
    let initialized = false;
    function getQuestionText() {
        const field = document.getElementById('questionText');
        return field ? String(field.value || '') : '';
    }
    function getSelectedSubject() {
        const select = document.getElementById('qcSubjectSelect');
        return select && select.value ? String(select.value).toLowerCase() : 'auto';
    }
    function clearSuggestion() {
        const bar = document.getElementById('qcAutoGeoBar');
        const hasProModal = Boolean(document.getElementById('qcGraphProModal') || document.getElementById('qcGeoZoomModal'));
        const hasGraphBtn = Boolean(bar && bar.querySelector('#qcGraphProBtn') && getQuestionText().trim());
        if (bar && !hasProModal && !hasGraphBtn)
            bar.style.display = 'none';
        if (global.__qcPendingGeo3D?._manual) {
            global.__qcPendingGeo3D.rawText = getQuestionText().trim();
            return;
        }
        const editing = (() => { try {
            return typeof editingId !== 'undefined' ? editingId : null;
        }
        catch (_) {
            return null;
        } })();
        const list = (() => { try {
            return typeof questions !== 'undefined' && Array.isArray(questions) ? questions : [];
        }
        catch (_) {
            return [];
        } })();
        const question = editing ? list.find(item => item && String(item.id) === String(editing)) : null;
        const savedGeo = question && global.QCGeo?.Persistence?.getGeo3DForQuestion?.(question);
        if (savedGeo) {
            // Keep an already-saved 3D model visible even when this recognizer has no new hint.
            global.__qcPendingGeo3D = savedGeo;
            return;
        }
        const preview = document.getElementById('qcEditor3dPreview');
        if (preview)
            preview.remove();
        global.__qcPendingGeo3D = null;
    }
    function refresh() {
        const text = getQuestionText();
        if (global.__qcPendingGeo3D?._manual) {
            global.__qcPendingGeo3D.rawText = text.trim();
            return null;
        }
        const selected = getSelectedSubject();
        const hasExplicitSolid = /(?:hình\s*lập\s*phương|hình\s*hộp|hình\s*chóp|tứ\s*diện|lăng\s*trụ|hình\s*nón|hình\s*trụ|mặt\s*cầu|hình\s*cầu)/i.test(text);
        // Solid geometry has its own detector. A previously pinned subject (for example
        // Chemistry) must not suppress an explicitly described 3D shape.
        const subject = hasExplicitSolid ? 'math' : selected;
        const result = global.QCGeoCore ? global.QCGeoCore.run(text, subject) : null;
        if (!result || !result.matches.length)
            clearSuggestion();
        return result;
    }
    function ensureManualModelTools() {
        const qBox = document.getElementById('questionText');
        if (!qBox || document.getElementById('qcManualGeo3dTools'))
            return;
        const catalog = QCGeo.models3D || {};
        const entries = Object.entries(catalog);
        if (!entries.length)
            return;
        const panel = document.createElement('details');
        panel.id = 'qcManualGeo3dTools';
        panel.className = 'qc-manual-geo3d-tools';
        panel.open = false;
        const summary = document.createElement('summary');
        summary.style.cssText = 'display:flex;align-items:center;justify-content:space-between;cursor:pointer;user-select:none;list-style:none';
        const sumTitle = document.createElement('span');
        sumTitle.textContent = '🧊 Chọn / chèn mô hình 3D thủ công';
        const sumToggle = document.createElement('span');
        sumToggle.style.cssText = 'font-size:11px;font-weight:750;color:#7dd3fc;padding:2px 8px;border-radius:6px;border:1px solid rgba(56,189,248,.35);background:rgba(14,165,233,.12)';
        const syncToggle = () => { sumToggle.textContent = panel.open ? '▲ Ẩn' : '▼ Mở'; };
        syncToggle();
        panel.addEventListener('toggle', syncToggle);
        summary.append(sumTitle, sumToggle);
        panel.appendChild(summary);
        const controls = document.createElement('div');
        controls.className = 'qc-manual-geo3d-controls';
        const select = document.createElement('select');
        select.id = 'qcManualGeo3dSelect';
        select.setAttribute('aria-label', 'Chọn hình khối 3D');
        entries.forEach(([key, model]) => {
            const option = document.createElement('option');
            option.value = key;
            option.textContent = model?.name || key;
            select.appendChild(option);
        });
        const labels = document.createElement('input');
        labels.id = 'qcManualGeo3dLabels';
        labels.type = 'text';
        labels.placeholder = "Nhãn đỉnh (tùy chọn), VD: ABCD.A'B'C'D' hoặc S,A,B,C";
        labels.setAttribute('aria-label', 'Nhãn các đỉnh của mô hình 3D');
        const errTip = document.createElement('div');
        errTip.id = 'qcManualGeo3dError';
        errTip.style.cssText = 'display:none;color:#fca5a5;font-size:11.5px;font-weight:700;margin-top:4px';
        const add = document.createElement('button');
        add.id = 'qcManualGeo3dAddBtn';
        add.type = 'button';
        add.className = 'button button-primary';
        add.textContent = '＋ Chèn mô hình vào câu hỏi';
        controls.append(select, labels, add);
        panel.append(controls, errTip);
        qBox.insertAdjacentElement('afterend', panel);
        const parseVertexTokens = (raw) => {
            const s = String(raw || '').trim();
            if (!s) return [];
            if (/[,\s;]/.test(s)) return s.split(/[,\s;.]+/).map(v => v.trim()).filter(Boolean);
            return s.replace(/\./g, '').match(/[A-Za-z0-9]['′]?/g) || [];
        };
        const reqMap = { cube: 8, box_rect: 8, frustum_quad: 8, prism_tri: 6, frustum_tri: 6, octahedron: 6, pyramid_quad: 5, pyramid_tri: 4, frustum_cone: 4, trunc_cyl: 4, cone: 2, cylinder: 2, sphere: 2 };
        const showErr = (msg) => {
            errTip.textContent = msg ? '⚠️ ' + msg : '';
            errTip.style.display = msg ? 'block' : 'none';
            labels.style.borderColor = msg ? '#ef4444' : '';
            if (msg && typeof global.toast === 'function') global.toast('⚠️ ' + msg);
        };
        labels.addEventListener('input', () => showErr(''));
        select.addEventListener('change', () => showErr(''));
        const normalizeVertexList = (rawTokens, reqCount, fallbackList) => {
            const used = new Set();
            const out = [];
            const pushUnique = (cand) => {
                let name = String(cand || '').trim();
                if (!name) return;
                while (used.has(name.toUpperCase())) name += "'";
                used.add(name.toUpperCase());
                out.push(name);
            };
            rawTokens.slice(0, reqCount).forEach(pushUnique);
            const alphaPool = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
            const pool = [...fallbackList, ...alphaPool];
            let pIdx = 0;
            while (out.length < reqCount) {
                if (out.length >= 4 && reqCount === 8 && !out[out.length - 4].includes("'")) {
                    pushUnique(out[out.length - 4] + "'");
                } else if (out.length >= 3 && reqCount === 6 && !out[out.length - 3].includes("'")) {
                    pushUnique(out[out.length - 3] + "'");
                } else {
                    while (pIdx < pool.length && used.has(pool[pIdx].toUpperCase())) pIdx++;
                    pushUnique(pool[pIdx++] || 'P' + (out.length + 1));
                }
            }
            return out;
        };
        add.addEventListener('click', () => {
            const type = select.value;
            const model = catalog[type];
            if (!model || typeof global.__qcMount3DViewer !== 'function') { showErr('Không tải được bộ dựng mô hình 3D.'); return; }
            showErr('');
            const rawTokens = parseVertexTokens(labels.value);
            const reqCount = reqMap[type] || (model.defaultLabels || []).filter(Boolean).length;
            const fallbackList = (model.defaultLabels || []).filter(Boolean);
            const tokens = rawTokens.length > 0 ? normalizeVertexList(rawTokens, reqCount, fallbackList) : [];
            if (tokens.length > 0 && tokens.join(',') !== rawTokens.join(',')) {
                labels.value = tokens.join(', ');
                if (typeof global.toast === 'function') global.toast(`✨ Đã tự chuẩn hóa đủ ${reqCount} đỉnh: ${tokens.join(', ')}`);
            }
            let finalLabels = model.defaultLabels || [];
            if (tokens.length > 0) {
                finalLabels = [...(model.defaultLabels || [])];
                if (type === 'frustum_cone' || type === 'trunc_cyl') { finalLabels[0] = tokens[0]; finalLabels[1] = tokens[1]; finalLabels[2] = tokens[2]; finalLabels[10] = tokens[3]; }
                else if (type === 'cone') { finalLabels[0] = tokens[0]; finalLabels[9] = tokens[1]; }
                else if (type === 'cylinder') { finalLabels[16] = tokens[0]; finalLabels[17] = tokens[1]; }
                else if (type === 'sphere') { finalLabels[0] = tokens[0]; finalLabels[1] = tokens[1]; }
                else finalLabels = tokens;
            }
            const config = { type, title: model.name || type, labels: finalLabels, rawText: getQuestionText().trim(), _manual: true };
            global.__qcPendingGeo3D = config;
            global.__qcAutoGeoLive = true;
            document.getElementById('qcStandaloneGeoCard')?.remove();
            let preview = document.getElementById('qcEditor3dPreview');
            if (!preview) {
                preview = document.createElement('div');
                preview.id = 'qcEditor3dPreview';
                panel.insertAdjacentElement('afterend', preview);
            }
            preview.dataset.geoSignature = '';
            global.__qcMount3DViewer(preview, config);
            if (typeof global.syncPromptRequiredByMedia === 'function') global.syncPromptRequiredByMedia();
            if (typeof global.scheduleDraftSave === 'function') global.scheduleDraftSave();
            if (typeof global.toast === 'function')
                global.toast('Đã chèn mô hình ' + (model.name || type) + '. Nhấn Lưu để thêm vào câu hỏi.');
        });
    }
    function scheduleRefresh(delay = 140) {
        global.clearTimeout(inputTimer);
        inputTimer = global.setTimeout(refresh, delay);
    }
    function init() {
        if (initialized)
            return;
        initialized = true;
        ensureManualModelTools();
        document.addEventListener('input', event => {
            const target = event.target instanceof Element ? event.target : null;
            const isQuestion = target && (target.id === 'questionText'
                || (target.closest && target.closest('.qc-rich-input-overlay[data-for="questionText"]')));
            if (isQuestion)
                scheduleRefresh(150);
        });
        document.addEventListener('change', event => {
            if (event.target instanceof Element && event.target.id === 'qcSubjectSelect')
                scheduleRefresh(0);
        });
        document.addEventListener('click', event => {
            const target = event.target instanceof Element ? event.target : null;
            if (!target)
                return;
            if (target.closest('#qcAdd2dBtn, #qcAddGraphBtn, #qcAddIntervalBtn, #qcAdd3dBtn')) {
                global.__qcAutoGeoLive = true;
            }
            if (target.closest('#resetFormBtn, #cancelEditBtn, #prevQuestionBtn, #nextQuestionBtn')) {
                global.__qcAutoGeoLive = false;
                global.__qcLastAutoGeoUrl = '';
                global.__qcPendingGeo3D = null;
                document.getElementById('qcEditor3dPreview')?.remove();
            }
            if (target.closest('#saveBtn, form#questionForm button[type="submit"]')) {
                // Keep the generated data URL available until submitQuestion has built the q object.
                global.__qcAutoGeoLive = false;
            }
        });
        // The editor dispatches one signal after a question is hydrated; avoid duplicate
        // recognition passes from both the row click and the form-fill routine.
        global.addEventListener('qc:editor-question-changed', () => scheduleRefresh(60));
        [300, 900].forEach(delay => global.setTimeout(refresh, delay));
    }
    QCGeo.UI = Object.freeze({ init, refresh, scheduleRefresh, clearSuggestion });
})(window);
//# sourceMappingURL=geo-suggest-ui.js.map