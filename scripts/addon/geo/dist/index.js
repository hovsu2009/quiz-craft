/* Quiz Craft – one-time add-on bootstrap. Load this file after all component scripts. */
(function (global) {
    'use strict';
    const QCGeo = global.QCGeo = global.QCGeo || {};
    const REQUIRED = ['Math', 'Animator', 'Media', 'Detection', 'Recognition', 'Persistence', 'UI'];
    const missing = REQUIRED.filter(name => !QCGeo[name]);
    if (missing.length) {
        console.error('[QCGeo] Thiếu module:', missing.join(', '));
        return;
    }
    if (!global.QCGeoCore) {
        console.error('[QCGeo] Chưa nạp core/geo-core.js');
        return;
    }
    if (!global.__qcGeoBuiltinRegistered && global.QCGeoCore.list().length === 0) {
        console.warn('[QCGeo] Chưa có plugin nhận diện nào được đăng ký.');
    }
    function boot() {
        if (global.__qcGeoBooted)
            return;
        global.__qcGeoBooted = true;
        QCGeo.Media.init();
        QCGeo.Persistence.init();
        QCGeo.UI.init();
        global.QCGeo = QCGeo;
        global.QCGeo.version = '1.0.0';
    }
    if (document.readyState === 'loading')
        document.addEventListener('DOMContentLoaded', boot, { once: true });
    else
        boot();
})(window);
//# sourceMappingURL=index.js.map