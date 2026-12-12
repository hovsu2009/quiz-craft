/* Quiz Craft – text detectors and graph image renderer. */
(function (global) {
    'use strict';
    const QCGeo = global.QCGeo = global.QCGeo || {};
    function compileMathExpr(raw) {
        return QCGeo.Math ? QCGeo.Math.compileMathExpr(raw) : null;
    }
    function renderGraphUrl(expr, fn) {
        if (typeof document === 'undefined' || typeof fn !== 'function')
            return '';
        const canvas = document.createElement('canvas');
        canvas.width = 400;
        canvas.height = 250;
        const ctx = canvas.getContext('2d');
        if (!ctx)
            return '';
        const cx = 200, cy = 135, scale = 32;
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, 400, 250);
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        for (let x = cx % scale; x < 400; x += scale) {
            ctx.beginPath();
            ctx.moveTo(x, 10);
            ctx.lineTo(x, 240);
            ctx.stroke();
        }
        for (let y = cy % scale; y < 250; y += scale) {
            ctx.beginPath();
            ctx.moveTo(14, y);
            ctx.lineTo(386, y);
            ctx.stroke();
        }
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(14, cy);
        ctx.lineTo(386, cy);
        ctx.moveTo(cx, 240);
        ctx.lineTo(cx, 14);
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 12px Arial';
        ctx.fillText('y = ' + expr, 18, 22);
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        let drawing = false;
        for (let px = 16; px <= 384; px++) {
            const yValue = fn((px - cx) / scale);
            const py = cy - yValue * scale;
            if (!Number.isFinite(yValue) || py < 8 || py > 242) {
                drawing = false;
                continue;
            }
            if (!drawing) {
                ctx.moveTo(px, py);
                drawing = true;
            }
            else
                ctx.lineTo(px, py);
        }
        ctx.stroke();
        return canvas.toDataURL('image/png');
    }
    function detect3DFromText(input) {
        const txt = String(input || '');
        const parseVerts8 = re => {
            const match = txt.match(re);
            if (!match)
                return null;
            const raw = (match[1] || '').replace(/\./g, '').toUpperCase();
            return raw.length === 8 ? [...raw] : null;
        };
        if (/hình\s*lập\s*phương/i.test(txt)) {
            const labels = parseVerts8(/hình\s*lập\s*phương\s*([A-Z]{4}\.?[A-Z]{4})\b/i);
            return { type: 'cube', title: 'Hình lập phương ' + (labels ? labels.join('') : '3D'), labels: labels || undefined };
        }
        if (/hình\s*hộp\s*(?:chữ\s*nhật|đứng)?/i.test(txt)) {
            const labels = parseVerts8(/hình\s*hộp(?:\s*(?:chữ\s*nhật|đứng))?\s*([A-Z]{4}\.?[A-Z]{4})\b/i);
            return { type: 'box_rect', title: 'Hình hộp ' + (labels ? labels.join('') : 'chữ nhật 3D'), labels: labels || undefined };
        }
        if (/hình\s*nón|khối\s*nón/i.test(txt))
            return { type: 'cone', title: 'Hình nón tròn xoay 3D' };
        if (/hình\s*trụ|khối\s*trụ/i.test(txt))
            return { type: 'cylinder', title: 'Hình trụ tròn xoay 3D' };
        if (/hình\s*cầu|mặt\s*cầu|khối\s*cầu/i.test(txt))
            return { type: 'sphere', title: 'Mặt cầu 3D' };
        const quad = txt.match(/(?:hình\s*chóp(?:\s*tứ\s*giác)?|chóp)\s*([A-Z])\s*\.?\s*([A-Z]{4})\b/i);
        if (quad) {
            const top = quad[1].toUpperCase(), base = quad[2].toUpperCase();
            return { type: 'pyramid_quad', title: 'Hình chóp ' + top + '.' + base, labels: [top, ...base] };
        }
        if (/hình\s*chóp\s*tứ\s*giác/i.test(txt))
            return { type: 'pyramid_quad', title: 'Hình chóp S.ABCD' };
        const tri = txt.match(/(?:hình\s*chóp(?:\s*tam\s*giác)?|chóp|tứ\s*diện)\s*([A-Z])\s*\.?\s*([A-Z]{3})\b/i);
        if (tri) {
            const top = tri[1].toUpperCase(), base = tri[2].toUpperCase();
            return { type: 'pyramid_tri', title: 'Hình chóp ' + top + '.' + base, labels: [top, ...base] };
        }
        if (/hình\s*chóp\s*tam\s*giác|tứ\s*diện/i.test(txt))
            return { type: 'pyramid_tri', title: 'Hình chóp S.ABC' };
        const prism = txt.match(/lăng\s*trụ(?:\s*(?:đứng|đều))?(?:\s*tam\s*giác)?\s*([A-Z]{3})\.?([A-Z]{3})\b/i);
        if (prism) {
            const first = prism[1].toUpperCase(), second = prism[2].toUpperCase();
            return { type: 'prism_tri', title: 'Lăng trụ ' + first + '.' + second, labels: [...first, ...second] };
        }
        if (/lăng\s*trụ/i.test(txt))
            return { type: 'prism_tri', title: 'Hình lăng trụ tam giác 3D' };
        return null;
    }
    QCGeo.Detection = Object.freeze({ compileMathExpr, renderGraphUrl, detect3DFromText });
})(window);
//# sourceMappingURL=geo-detection.js.map