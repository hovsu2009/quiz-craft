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
        const preview = document.getElementById('qcEditor3dPreview');
        if (preview)
            preview.remove();
        global.__qcPendingGeo3D = null;
    }
    function refresh() {
        const text = getQuestionText();
        const subject = getSelectedSubject();
        const result = global.QCGeoCore ? global.QCGeoCore.run(text, subject) : null;
        if (!result || !result.matches.length)
            clearSuggestion();
        return result;
    }
    function scheduleRefresh(delay = 140) {
        global.clearTimeout(inputTimer);
        inputTimer = global.setTimeout(refresh, delay);
    }
    function init() {
        if (initialized)
            return;
        initialized = true;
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
            if (target.closest('#newQuestionBtn, #prevQuestionBtn, #nextQuestionBtn, #saveBtn')) {
                global.__qcAutoGeoLive = false;
                global.__qcLastAutoGeoUrl = '';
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