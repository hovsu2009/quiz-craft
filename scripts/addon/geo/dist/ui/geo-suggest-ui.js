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
        if (bar)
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
        panel.innerHTML = '<summary>🧊 Chọn / chèn mô hình 3D thủ công</summary>';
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
            if (!s)
                return [];
            if (/[,\s;]/.test(s)) {
                return s.split(/[,\s;.]+/).map(v => v.trim()).filter(Boolean);
            }
            const cleaned = s.replace(/\./g, '');
            return cleaned.match(/[A-Za-z0-9]['′]?/g) || [];
        };
        const getRequiredCount = (type, model) => {
            const map = {
                cube: 8, box_rect: 8, frustum_quad: 8,
                prism_tri: 6, frustum_tri: 6, octahedron: 6,
                pyramid_quad: 5, pyramid_tri: 4,
                frustum_cone: 4, trunc_cyl: 4,
                cone: 2, cylinder: 2, sphere: 2
            };
            return map[type] || (Array.isArray(model?.defaultLabels) ? model.defaultLabels.filter(Boolean).length : 0);
        };
        const showManualErr = (msg) => {
            errTip.textContent = msg ? '⚠️ ' + msg : '';
            errTip.style.display = msg ? 'block' : 'none';
            labels.style.borderColor = msg ? '#ef4444' : '';
            if (msg && typeof global.toast === 'function')
                global.toast('⚠️ ' + msg);
        };
        labels.addEventListener('input', () => showManualErr(''));
        select.addEventListener('change', () => showManualErr(''));
        add.addEventListener('click', () => {
            const type = select.value;
            const model = catalog[type];
            if (!model || typeof global.__qcMount3DViewer !== 'function') {
                showManualErr('Không tải được bộ dựng mô hình 3D. Hãy tải lại trang.');
                return;
            }
            const tokens = parseVertexTokens(labels.value);
            const reqCount = getRequiredCount(type, model);
            if (tokens.length > 0 && reqCount > 0 && tokens.length !== reqCount) {
                const sample = (model.defaultLabels || []).filter(Boolean).join('');
                showManualErr(`${model.name || type} cần đúng ${reqCount} đỉnh/nhãn (bạn đang nhập ${tokens.length}: ${tokens.join(', ')}). Ví dụ: ${sample}`);
                labels.focus();
                return;
            }
            if (tokens.length > 1 && new Set(tokens.map(t => t.toUpperCase())).size !== tokens.length) {
                showManualErr('Tên các đỉnh không được trùng nhau (ví dụ có 2 đỉnh cùng tên).');
                labels.focus();
                return;
            }
            showManualErr('');
            let finalLabels = model.defaultLabels || [];
            if (tokens.length > 0) {
                if (type === 'frustum_cone' || type === 'trunc_cyl') {
                    finalLabels = [...(model.defaultLabels || [])];
                    finalLabels[0] = tokens[0];
                    finalLabels[1] = tokens[1];
                    finalLabels[2] = tokens[2];
                    finalLabels[10] = tokens[3];
                }
                else if (type === 'cone') {
                    finalLabels = [...(model.defaultLabels || [])];
                    finalLabels[0] = tokens[0];
                    finalLabels[9] = tokens[1];
                }
                else if (type === 'cylinder') {
                    finalLabels = [...(model.defaultLabels || [])];
                    finalLabels[16] = tokens[0];
                    finalLabels[17] = tokens[1];
                }
                else if (type === 'sphere') {
                    finalLabels = [...(model.defaultLabels || [])];
                    finalLabels[0] = tokens[0];
                    finalLabels[1] = tokens[1];
                }
                else {
                    finalLabels = tokens;
                }
            }
            const config = {
                type,
                title: model.name || type,
                labels: finalLabels,
                rawText: getQuestionText().trim(),
                _manual: true
            };
            global.__qcPendingGeo3D = config;
            global.__qcAutoGeoLive = true;
            let preview = document.getElementById('qcEditor3dPreview');
            if (!preview) {
                preview = document.createElement('div');
                preview.id = 'qcEditor3dPreview';
                panel.insertAdjacentElement('afterend', preview);
            }
            preview.dataset.geoSignature = '';
            global.__qcMount3DViewer(preview, config);
            const canvas = preview.querySelector('canvas');
            if (canvas && typeof canvas.toDataURL === 'function') {
                try {
                    QCGeo.Media?.attachGeneratedImageToQuestion?.(canvas.toDataURL('image/png'), 'Mô hình 3D: ' + (model.name || type));
                }
                catch (error) {
                    console.warn('[QCGeo] Không thể tạo ảnh xem trước 3D:', error);
                }
            }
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
            if (target.closest('[data-action="edit"], .edit-question-btn, #questionList button')) {
                scheduleRefresh(140);
            }
        });
        // Restore recognition after initial form hydration and after the app opens an edited draft.
        [300, 900].forEach(delay => global.setTimeout(refresh, delay));
    }
    QCGeo.UI = Object.freeze({ init, refresh, scheduleRefresh, clearSuggestion });
})(window);
//# sourceMappingURL=geo-suggest-ui.js.map