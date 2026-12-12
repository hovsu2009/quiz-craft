/* Quiz Craft – save/restore 3D model metadata and mount 3D previews in question lists. */
(function (global) {
    'use strict';
    const QCGeo = global.QCGeo = global.QCGeo || {};
    const STORAGE_KEY = 'qc_saved_geo3d_v1';
    let debounceTimer = 0;
    let mountTimer = 0;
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
            const value = JSON.parse(global.localStorage.getItem(STORAGE_KEY) || '{}');
            return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
        }
        catch (_) {
            return {};
        }
    }
    function saveMap(map) {
        try {
            global.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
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
    function saveGeo3DItem(question, config) {
        if (!question || !config)
            return;
        question.geo3d = config;
        const map = loadMap();
        if (question.id)
            map[question.id] = config;
        if (question.prompt)
            map[promptKey(question.prompt)] = config;
        saveMap(map);
    }
    function removeGeo3DItem(question, fallbackPrompt) {
        const map = loadMap();
        if (question) {
            delete question.geo3d;
            delete question.geo3D;
            if (question.id)
                delete map[question.id];
            if (question.prompt)
                delete map[promptKey(question.prompt)];
        }
        const pTxt = String(fallbackPrompt || '').trim();
        if (pTxt)
            delete map[promptKey(pTxt)];
        saveMap(map);
    }
    function persistCurrent3D() {
        const questionBox = document.getElementById('questionText');
        const currentText = questionBox && questionBox.value ? questionBox.value.trim() : '';
        const pending = global.__qcPendingGeo3D;
        const previewExists = !!document.getElementById('qcEditor3dPreview');
        const config = pending || (currentText && previewExists && QCGeo.Detection
            ? QCGeo.Detection.detect3DFromText(currentText)
            : null);
        if (!config)
            return false;
        const safeConfig = Object.assign({}, config);
        if (currentText)
            safeConfig.rawText = currentText;
        const map = loadMap();
        if (currentText)
            map[promptKey(currentText)] = safeConfig;
        const id = getEditingId();
        if (id)
            map[id] = safeConfig;
        saveMap(map);
        const list = getQuestionArray();
        if (list.length) {
            const target = (id && list.find(item => item && item.id === id))
                || list.find(item => item && item.prompt && item.prompt.trim() === currentText)
                || list[list.length - 1];
            if (target)
                saveGeo3DItem(target, safeConfig);
        }
        return true;
    }
    function resolveGeo(question, savedMap) {
        if (!question)
            return null;
        if (question.geo3d)
            return question.geo3d;
        const restored = (question.id && savedMap[question.id])
            || (question.prompt && savedMap[promptKey(question.prompt)]);
        if (restored) {
            question.geo3d = restored;
            return restored;
        }
        return null;
    }
    function mountList(selector, questionList, map, kind) {
        if (typeof global.__qcMount3DViewer !== 'function')
            return;
        document.querySelectorAll(selector).forEach((card, index) => {
            const geo = resolveGeo(questionList[index], map);
            if (!geo || card.querySelector('.qc-3d-mounted'))
                return;
            const slot = document.createElement('div');
            slot.className = 'qc-3d-mounted';
            if (kind === 'list')
                slot.style.marginTop = '6px';
            const anchor = kind === 'quiz'
                ? card.querySelector('.quiz-prompt')
                : (card.querySelector('.question-item-prompt, .saved-question-prompt, p, strong') || card.firstElementChild);
            if (!anchor)
                return;
            anchor.insertAdjacentElement('afterend', slot);
            global.__qcMount3DViewer(slot, geo);
        });
    }
    function mountSavedModels() {
        const list = getQuestionArray();
        if (!list.length || !document.body)
            return;
        const map = loadMap();
        mountList('#quizCards .quiz-card', list, map, 'quiz');
        mountList('#questionList .question-item, #questionList .saved-question-card, #questionList > div', list, map, 'list');
    }
    function init() {
        if (global.__qcGeoPersistenceInitialized)
            return;
        global.__qcGeoPersistenceInitialized = true;
        document.addEventListener('click', event => {
            const target = event.target instanceof Element ? event.target : null;
            if (!target)
                return;
            if (target.closest('#qcAdd3dBtn'))
                global.setTimeout(persistCurrent3D, 30);
            if (target.closest('#saveBtn, form#questionForm button[type="submit"]')) {
                persistCurrent3D();
                global.setTimeout(persistCurrent3D, 150);
            }
            if (target.closest('#newQuestionBtn, #prevQuestionBtn, #nextQuestionBtn')) {
                global.setTimeout(mountSavedModels, 220);
            }
            if (target.closest('[data-action="edit"], .edit-question-btn, #questionList button')) {
                global.setTimeout(() => {
                    if (QCGeo.UI)
                        QCGeo.UI.refresh();
                    mountSavedModels();
                }, 140);
            }
        }, true);
        if (!mountTimer)
            mountTimer = global.setInterval(mountSavedModels, 650);
        global.setTimeout(mountSavedModels, 350);
    }
    QCGeo.Persistence = Object.freeze({ init, loadMap, saveMap, persistCurrent3D, mountSavedModels, removeGeo3DItem });
})(window);
//# sourceMappingURL=geo-persistence.js.map