/* Quiz Craft – save/restore 3D model metadata and mount 3D previews in question lists. */
(function (global) {
    'use strict';
    const QCGeo = global.QCGeo = global.QCGeo || {};
    const STORAGE_KEY = 'qc_saved_geo3d_v1';
    let debounceTimer = 0;
    let mountDebounceTimer = 0;
    let modelObserver = null;
    let observedModelCards = new Set();
    let cachedMapRaw = null;
    let cachedMap = null;
    const modelCardMeta = new WeakMap();
    function getQuestionArray() {
        try {
            // The host Quiz Craft page currently keeps these as classic-script globals.
            if (typeof questions !== 'undefined' && Array.isArray(questions))
                return questions;
        }
        catch (_) { }
        return Array.isArray(global.questions) ? global.questions : [];
    }
    function getEditingId() {
        try {
            if (typeof editingId !== 'undefined')
                return editingId;
        }
        catch (_) { }
        return global.editingId || null;
    }
    function loadMap() {
        try {
            const raw = global.localStorage.getItem(STORAGE_KEY) || '{}';
            if (raw === cachedMapRaw && cachedMap) return cachedMap;
            const value = JSON.parse(raw);
            cachedMapRaw = raw;
            cachedMap = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
            return cachedMap;
        }
        catch (_) {
            cachedMapRaw = null;
            cachedMap = {};
            return cachedMap;
        }
    }
    function saveMap(map) {
        try {
            const raw = JSON.stringify(map);
            global.localStorage.setItem(STORAGE_KEY, raw);
            cachedMapRaw = raw;
            cachedMap = map;
            return true;
        }
        catch (error) {
            console.warn('[QCGeo] Không thể lưu cấu hình hình học 3D:', error);
            return false;
        }
    }
    function promptKey(prompt) {
        return 'p:' + String(prompt || '').trim().slice(0, 80);
    }
    // Các addon 3D đời trước dùng `kind` hoặc `type: 'pyramid'`, trong khi viewer mới
    // chỉ hiểu khóa `type` trong catalog. Chuẩn hóa ngay tại biên lưu/đọc để không mất
    // mô hình khi câu hỏi được lưu, tải lại hoặc mở từ dữ liệu cũ.
    function normalizeGeoConfig(config) {
        if (!config || typeof config !== 'object')
            return null;
        const declaredType = String(config.type || '').trim().toLowerCase();
        const legacyKind = String(config.kind || '').trim().toLowerCase();
        const rawType = declaredType || legacyKind;
        const base = String(config.base || '').replace(/[^a-z]/gi, '');
        const labels = Array.isArray(config.labels) ? config.labels : [];
        const sourceText = String(config.rawText || config.title || '');
        const text = sourceText.toLocaleLowerCase('vi');
        const labelBase = sourceText.match(/(?:hình\s*)?chóp\s+[A-Z]\s*\.\s*([A-Z]{3,4})\b/i);
        const baseCount = base.length || (labelBase ? labelBase[1].length : Math.max(0, labels.filter(Boolean).length - 1));
        let type = rawType;
        const catalog = QCGeo.models3D || {};
        // Resolve legacy aliases before the catalogue lookup. Old addons emitted both
        // {kind:'pyramid'} and {type:'pyramid'}, neither is a viewer catalogue key.
        if (type === 'pyramid' || type === 'tetra' || type === 'tetrahedron') {
            type = baseCount === 4 || /chóp\s*tứ\s*giác/.test(text) ? 'pyramid_quad' : 'pyramid_tri';
        }
        if (type === 'prism' || type === 'triangular_prism')
            type = 'prism_tri';
        if (type === 'frustum' || type === 'truncated_pyramid') {
            type = /tam\s*giác/.test(text) ? 'frustum_tri' : 'frustum_quad';
        }
        if (!catalog[type] && legacyKind && catalog[legacyKind])
            type = legacyKind;
        if (!catalog[type]) {
            if (/nón\s*cụt/.test(text))
                type = 'frustum_cone';
            else if (/trụ\s*cụt/.test(text))
                type = 'trunc_cyl';
            else if (/chóp\s*cụt/.test(text))
                type = /tam\s*giác/.test(text) ? 'frustum_tri' : 'frustum_quad';
            else if (/bát\s*diện/.test(text))
                type = 'octahedron';
            else if (/tứ\s*diện/.test(text))
                type = 'pyramid_tri';
            else if (/hình\s*chóp|chóp/.test(text))
                type = baseCount === 4 ? 'pyramid_quad' : 'pyramid_tri';
            else if (/lăng\s*trụ/.test(text))
                type = 'prism_tri';
        }
        if (!catalog[type]) {
            console.warn('[QCGeo] Bỏ qua cấu hình 3D không thuộc catalog:', rawType || '(trống)');
            return null;
        }
        return Object.assign({}, config, {
            type,
            kind: config.kind || type,
            title: String(config.title || catalog[type].name || type),
            labels: Array.isArray(config.labels) ? config.labels.slice() : (catalog[type].defaultLabels || []).slice()
        });
    }
    function saveGeo3DItem(question, config) {
        if (!question || !config)
            return false;
        const safeConfig = normalizeGeoConfig(config);
        if (!safeConfig)
            return false;
        question.geo3d = safeConfig;
        const map = loadMap();
        if (question.id)
            map[question.id] = safeConfig;
        if (question.prompt)
            map[promptKey(question.prompt)] = safeConfig;
        return saveMap(map);
    }
    function getGeo3DForQuestion(question) {
        return resolveGeo(question, loadMap());
    }
    function removeGeo3DItem(question, prompt = '') {
        const map = loadMap();
        const id = question?.id ? String(question.id) : '';
        const text = String(prompt || question?.prompt || '').trim();
        if (id)
            delete map[id];
        if (text)
            delete map[promptKey(text)];
        if (question) {
            delete question.geo3d;
            delete question.geo3D;
        }
        return saveMap(map);
    }
    function persistCurrent3D() {
        const questionBox = document.getElementById('questionText');
        const currentText = questionBox && questionBox.value ? questionBox.value.trim() : '';
        const pending = global.__qcPendingGeo3D;
        const id = getEditingId();
        const target = id ? getQuestionArray().find(item => item && String(item.id) === String(id)) : null;
        // Never attach a newly drawn model to the last item as a fallback.
        if (!pending || !target)
            return false;
        const safeConfig = normalizeGeoConfig(Object.assign({}, pending, currentText ? { rawText: currentText } : {}));
        if (!safeConfig)
            return false;
        saveGeo3DItem(target, safeConfig);
        const preview = document.getElementById('qcEditor3dPreview');
        if (preview && target.id)
            preview.dataset.questionId = String(target.id);
        return true;
    }
    function resolveGeo(question, savedMap) {
        if (!question)
            return null;
        // A corrupt legacy property must not shadow a valid copy stored under the
        // question ID or prompt key. Try each source until a supported model is found.
        const candidates = [
            question.geo3d,
            question.geo3D,
            question.id && savedMap[question.id],
            question.prompt && savedMap[promptKey(question.prompt)]
        ];
        for (const candidate of candidates) {
            const restored = normalizeGeoConfig(candidate);
            if (restored) {
                question.geo3d = restored;
                return restored;
            }
        }
        return null;
    }
    function geoSignature(geo) {
        try {
            return JSON.stringify(geo || null);
        }
        catch (_) {
            return String(geo?.type || geo?.kind || '3d');
        }
    }
    function mountOneListCard(card, meta) {
        if (!card || !card.isConnected || !meta || typeof global.__qcMount3DViewer !== 'function')
            return;
        const { question, geo, kind } = meta;
        const existing = card.querySelector('.qc-3d-mounted');
        if (!question || !geo) {
            existing?.remove();
            return;
        }
        const signature = `${geo.type || ''}|${geo.title || ''}|${(geo.labels || []).join(',')}`;
        if (existing && existing.dataset.questionId === String(question.id || '')
            && existing.dataset.geoSignature === signature && existing.querySelector('canvas'))
            return;
        existing?.remove();
        const slot = document.createElement('div');
        slot.className = 'qc-3d-mounted';
        slot.dataset.questionId = String(question.id || '');
        slot.dataset.geoSignature = signature;
        if (kind === 'list') slot.style.marginTop = '6px';
        const anchor = kind === 'quiz'
            ? card.querySelector('.quiz-prompt')
            : (card.querySelector('.question-item-prompt, .saved-question-prompt, .question-prompt, p, strong') || card.firstElementChild);
        if (!anchor) return;
        anchor.insertAdjacentElement('afterend', slot);
        // Mount only when the card is actually visible/nearby to avoid dozens of idle canvases.
        global.__qcMount3DViewer(slot, geo);
    }
    function ensureModelObserver() {
        if (modelObserver || !('IntersectionObserver' in global)) return modelObserver;
        modelObserver = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                const card = entry.target;
                modelObserver.unobserve(card);
                observedModelCards.delete(card);
                mountOneListCard(card, modelCardMeta.get(card));
            }
        }, { root: null, rootMargin: '140px 0px', threshold: 0.05 });
        return modelObserver;
    }
    function mountList(selector, questionList, questionById, map, kind) {
        if (typeof global.__qcMount3DViewer !== 'function') return;
        const observer = ensureModelObserver();
        document.querySelectorAll(selector).forEach((card, index) => {
            const questionId = card.getAttribute('data-question-id') || card.getAttribute('data-id') || '';
            const qIndex = Number(card.getAttribute('data-q-index'));
            const question = questionId
                ? questionById.get(String(questionId))
                : questionList[(Number.isFinite(qIndex) && qIndex >= 0) ? qIndex : index];
            const geo = resolveGeo(question, map);
            const existing = card.querySelector('.qc-3d-mounted');
            if (!question || !geo) {
                existing?.remove();
                return;
            }
            const signature = `${geo.type || ''}|${geo.title || ''}|${(geo.labels || []).join(',')}`;
            if (existing && existing.dataset.questionId === String(question.id || '')
                && existing.dataset.geoSignature === signature && existing.querySelector('canvas')) return;
            const meta = { question, geo, kind };
            modelCardMeta.set(card, meta);
            if (observer) {
                observedModelCards.add(card);
                observer.observe(card);
            } else {
                const rect = card.getBoundingClientRect();
                if (rect.bottom >= -260 && rect.top <= (global.innerHeight || 800) + 260)
                    mountOneListCard(card, meta);
            }
        });
    }
    function resetObservedModelCards() {
        if (!modelObserver) return;
        observedModelCards.forEach(card => modelObserver.unobserve(card));
        observedModelCards.clear();
    }
    function mountEditorPreview(list = getQuestionArray(), map = loadMap()) {
        const editing = getEditingId();
        const question = editing ? list.find(item => item && String(item.id) === String(editing)) : null;
        const qBox = document.getElementById('questionText');
        const current = document.getElementById('qcEditor3dPreview');
        const pending = global.__qcPendingGeo3D;
        const currentText = String(qBox?.value || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
        const pendingText = String(pending?.rawText || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
        const pendingMatches = !!pending && (!pendingText || pendingText === currentText);
        if (!qBox) {
            current?.remove();
            return;
        }
        if (!question) {
            if (!pendingMatches)
                current?.remove();
            return;
        }
        const geo = pendingMatches ? pending : resolveGeo(question, map);
        if (!geo) {
            current?.remove();
            return;
        }
        let preview = current;
        if (!preview) {
            preview = document.createElement('div');
            preview.id = 'qcEditor3dPreview';
            qBox.insertAdjacentElement('afterend', preview);
        }
        const signature = geoSignature(geo);
        const sameQuestion = preview.dataset.questionId === String(question.id);
        if (sameQuestion && preview.dataset.geoSignature === signature && preview.querySelector('canvas'))
            return;
        preview.replaceChildren();
        preview.dataset.questionId = String(question.id);
        preview.dataset.geoSignature = signature;
        if (typeof global.__qcMount3DViewer === 'function')
            global.__qcMount3DViewer(preview, geo);
    }
    function mountSavedModels() {
        if (!document.body) return;
        resetObservedModelCards();
        const list = getQuestionArray();
        const questionById = new Map(list.filter(Boolean).map(item => [String(item.id), item]));
        const map = loadMap();
        mountList('#quizCards .quiz-card', list, questionById, map, 'quiz');
        mountList('#questionList > .question-item, #questionList > .saved-question-card, #questionList > div', list, questionById, map, 'list');
        mountEditorPreview(list, map);
    }
    function scheduleMountSavedModels(delay = 100) {
        global.clearTimeout(mountDebounceTimer);
        mountDebounceTimer = global.setTimeout(() => {
            mountDebounceTimer = 0;
            if (document.visibilityState !== 'hidden') mountSavedModels();
        }, delay);
    }
    function mountCurrentEditorPreview() {
        const list = getQuestionArray();
        mountEditorPreview(list, loadMap());
    }
    function scheduleMountEditorPreview(delay = 60) {
        global.clearTimeout(editorPreviewTimer);
        editorPreviewTimer = global.setTimeout(() => {
            editorPreviewTimer = 0;
            if (document.visibilityState !== 'hidden') mountCurrentEditorPreview();
        }, delay);
    }
    let editorPreviewTimer = 0;
    function init() {
        if (global.__qcGeoPersistenceInitialized)
            return;
        global.__qcGeoPersistenceInitialized = true;
        if (typeof global.renderBank === 'function' && !global.renderBank.__qcGeo3dHooked) {
            const origRenderBank = global.renderBank;
            const hookedRenderBank = function () {
                const res = origRenderBank.apply(this, arguments);
                scheduleMountSavedModels(40);
                return res;
            };
            hookedRenderBank.__qcGeo3dHooked = true;
            global.renderBank = hookedRenderBank;
        }
        // Changing the selected editor item only needs its own preview. Do not
        // rescan and re-observe the whole question bank on every click.
        global.addEventListener('qc:editor-question-changed', () => {
            scheduleMountEditorPreview(60);
        });
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') scheduleMountSavedModels(80);
        });
        scheduleMountSavedModels(300);
    }
    QCGeo.Persistence = Object.freeze({
        init, loadMap, saveMap, persistCurrent3D, mountSavedModels, scheduleMountSavedModels, scheduleMountEditorPreview,
        saveQuestionGeo3D: saveGeo3DItem, getGeo3DForQuestion, removeGeo3DItem
    });
})(window);
//# sourceMappingURL=geo-persistence.js.map