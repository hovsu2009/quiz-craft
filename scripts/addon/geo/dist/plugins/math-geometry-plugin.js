/* Quiz Craft – default mathematics/geometry plugin for the Auto Geometry core. */
(function (global) {
    'use strict';
    if (!global.QCGeoCore || !global.QCGeo || !global.QCGeo.Recognition) {
        throw new Error('Math geometry plugin cần được nạp sau QCGeoCore và geo-recognition-engine.js');
    }
    if (global.__qcGeoBuiltinRegistered)
        return;
    global.QCGeoCore.register({
        id: 'qc-math-geometry',
        subject: 'math',
        priority: 50,
        detect(text) {
            return /(?:\by\s*=|f\s*\(\s*x\s*\)\s*=|trục\s*số|tập\s*hợp|khoảng\s*\(|nửa\s*khoảng|tọa\s*độ|vectơ|vector|tam\s*giác|tứ\s*giác|tứ\s*diện|hình\s*(?:vuông|chữ\s*nhật|thoi|thang|tròn|trụ|nón|cầu|chóp|lập\s*phương|hộp|quạt)|đường\s*(?:tròn|cao|kính|phân\s*giác|trung\s*trực|tiếp\s*tuyến|chéo)|vuông\s*góc|trung\s*điểm|lăng\s*trụ|elip|ellipse|parabol|bán\s*kính|dây\s*chung|hình\s*học)/i.test(text);
        },
        render(ctx, matchData, rawText) {
            global.QCGeo.Recognition.update();
        }
    });
    global.__qcGeoBuiltinRegistered = true;
})(window);
//# sourceMappingURL=math-geometry-plugin.js.map