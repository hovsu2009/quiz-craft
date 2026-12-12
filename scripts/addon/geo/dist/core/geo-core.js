/* Quiz Craft – priority-based plugin registry and subject-aware recognition router. */
(function (global) {
    'use strict';
    const registry = new Map();
    function register(plugin) {
        if (!plugin || typeof plugin !== 'object')
            throw new TypeError('Plugin không hợp lệ');
        const id = String(plugin.id || '').trim();
        const subject = String(plugin.subject || '').trim().toLowerCase();
        if (!id)
            throw new TypeError('Plugin cần có id');
        if (!subject)
            throw new TypeError('Plugin cần có subject');
        if (typeof plugin.detect !== 'function' || typeof plugin.render !== 'function') {
            throw new TypeError('Plugin cần có detect() và render()');
        }
        const normalized = Object.freeze({
            id,
            subject,
            priority: Number.isFinite(Number(plugin.priority)) ? Number(plugin.priority) : 100,
            detect: plugin.detect,
            render: plugin.render
        });
        registry.set(id, normalized);
        return () => registry.delete(id);
    }
    function list() {
        return Array.from(registry.values()).sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));
    }
    function scan(rawText, selectedSubject) {
        const text = String(rawText || '').trim();
        if (!text)
            return [];
        const subject = String(selectedSubject || 'auto').trim().toLowerCase();
        const candidates = list().filter(plugin => subject === 'auto' || plugin.subject === subject);
        const matches = [];
        candidates.forEach(plugin => {
            try {
                const result = plugin.detect(text);
                if (result)
                    matches.push({ plugin, matchData: result === true ? {} : result });
            }
            catch (error) {
                console.error('[QCGeo] Plugin detect() thất bại:', plugin.id, error);
            }
        });
        return matches;
    }
    function render(match, rawText, ctx) {
        if (!match || !match.plugin)
            return false;
        let renderContext = ctx || null;
        if (!renderContext && global.document && typeof global.document.createElement === 'function') {
            try {
                const canvas = global.document.createElement('canvas');
                canvas.width = 340;
                canvas.height = 210;
                renderContext = canvas.getContext && canvas.getContext('2d');
            }
            catch (_) {
                renderContext = null;
            }
        }
        const tools = {
            math: global.QCGeo && global.QCGeo.Math,
            animator: global.QCGeo && global.QCGeo.Animator,
            media: global.QCGeo && global.QCGeo.Media,
            detection: global.QCGeo && global.QCGeo.Detection
        };
        try {
            match.plugin.render(renderContext, match.matchData || {}, String(rawText || ''), tools);
            return true;
        }
        catch (error) {
            console.error('[QCGeo] Plugin render() thất bại:', match.plugin.id, error);
            return false;
        }
    }
    function run(rawText, selectedSubject, ctx) {
        const matches = scan(rawText, selectedSubject);
        if (!matches.length)
            return { matches, rendered: false };
        // The lowest numeric priority wins. Other matches remain available for extensions/UI.
        return { matches, rendered: render(matches[0], rawText, ctx), selected: matches[0] };
    }
    global.QCGeoCore = Object.freeze({ register, list, scan, render, run });
})(window);
//# sourceMappingURL=geo-core.js.map