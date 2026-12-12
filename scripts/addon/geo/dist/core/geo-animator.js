/* Quiz Craft – canvas operation recorder and stroke animation. */
(function (global) {
    'use strict';
    const QCGeo = global.QCGeo = global.QCGeo || {};
    function __qcCreateAnimatedRecorder(ctx, width, height) {
        const ops = [];
        const styleStack = [];
        let curPath = [];
        let curStyle = { stroke: '#0f172a', fill: '#0f172a', lw: 2.0, dash: [] };
        const flushPath = (mode) => {
            if (curPath.length) {
                ops.push({ type: 'path', cmds: [...curPath], style: { ...curStyle }, mode });
                curPath = [];
            }
        };
        const proxy = new Proxy(ctx, {
            get(target, prop) {
                if (prop === '__ops')
                    return ops;
                if (prop === 'strokeStyle')
                    return target.strokeStyle;
                if (prop === 'fillStyle')
                    return target.fillStyle;
                if (prop === 'lineWidth')
                    return target.lineWidth;
                const orig = target[prop];
                if (typeof orig !== 'function')
                    return orig;
                return function (...args) {
                    if (prop === 'save') {
                        styleStack.push({ ...curStyle, dash: [...curStyle.dash] });
                        ops.push({ type: 'save' });
                    }
                    else if (prop === 'restore') {
                        if (styleStack.length)
                            curStyle = styleStack.pop();
                        ops.push({ type: 'restore' });
                    }
                    else if (prop === 'setLineDash') {
                        curStyle.dash = [...(args[0] || [])];
                    }
                    else if (prop === 'beginPath') {
                        curPath = [];
                    }
                    else if (prop === 'moveTo' || prop === 'lineTo' || prop === 'arc' || prop === 'ellipse' || prop === 'closePath') {
                        curPath.push({ fn: prop, args });
                    }
                    else if (prop === 'strokeRect') {
                        ops.push({ type: 'rect', args, style: { stroke: target.strokeStyle, lw: target.lineWidth } });
                    }
                    else if (prop === 'stroke') {
                        curStyle.stroke = target.strokeStyle;
                        curStyle.lw = target.lineWidth;
                        flushPath('stroke');
                    }
                    else if (prop === 'fill') {
                        curStyle.fill = target.fillStyle;
                        flushPath('fill');
                    }
                    else if (prop === 'fillText') {
                        ops.push({ type: 'text', args, fill: target.fillStyle, font: target.font });
                    }
                    return orig.apply(target, args);
                };
            },
            set(target, prop, val) {
                target[prop] = val;
                return true;
            }
        });
        return proxy;
    }
    // Chuẩn hóa chữ ký từng nét vẽ (bỏ qua save/restore) để so sánh nét cũ vs nét mới
    function __qcNormalizeOps(ops) {
        return (ops || []).filter(op => op.type === 'path' || op.type === 'rect' || op.type === 'text').map(op => {
            if (op.type === 'path') {
                const key = op.mode + ':' + op.cmds.map(c => c.fn + '(' + c.args.map(v => typeof v === 'number' ? Math.round(v * 10) / 10 : v).join(',') + ')').join(';');
                return { ...op, _key: key };
            }
            if (op.type === 'rect') {
                return { ...op, _key: 'rect:' + op.args.map(v => Math.round(v * 10) / 10).join(',') };
            }
            return { ...op, _key: 'text:' + op.args[0] + '@' + Math.round(op.args[1]) + ',' + Math.round(op.args[2]) };
        });
    }
    function __qcDrawSingleOp(actx, op, partial = 1, drawCompass = false) {
        actx.save();
        if (op.type === 'path') {
            actx.strokeStyle = op.style.stroke;
            actx.fillStyle = op.style.fill;
            actx.lineWidth = op.style.lw;
            // Đường tròn lớn luôn dùng nét liền như compa
            const isBigCircle = op.mode === 'stroke' && op.cmds.length === 1 && op.cmds[0].fn === 'arc' && op.cmds[0].args[2] > 10;
            actx.setLineDash(isBigCircle ? [] : (op.style.dash || []));
            actx.beginPath();
            if (partial < 1 && op.mode === 'stroke' && op.cmds.length === 2 && op.cmds[0].fn === 'moveTo' && op.cmds[1].fn === 'lineTo') {
                const [x0, y0] = op.cmds[0].args;
                const [x1, y1] = op.cmds[1].args;
                const curX = x0 + (x1 - x0) * partial, curY = y0 + (y1 - y0) * partial;
                actx.moveTo(x0, y0);
                actx.lineTo(curX, curY);
                actx.stroke();
                // Đầu ngòi bút xanh nhỏ chạy theo nét kẻ
                actx.fillStyle = '#0284c7';
                actx.beginPath();
                actx.arc(curX, curY, 3, 0, Math.PI * 2);
                actx.fill();
            }
            else if (partial < 1 && isBigCircle) {
                const [cx, cy, r, a0, a1, ccw] = op.cmds[0].args;
                const curAng = a0 + (a1 - a0) * partial;
                actx.arc(cx, cy, r, a0, curAng, ccw);
                actx.stroke();
                if (drawCompass) {
                    // Vẽ hiệu ứng thanh compa xoay từ tâm O tới đầu bút
                    const tipX = cx + r * Math.cos(curAng), tipY = cy + r * Math.sin(curAng);
                    actx.save();
                    actx.strokeStyle = 'rgba(2, 132, 199, 0.55)';
                    actx.lineWidth = 1.4;
                    actx.setLineDash([3, 3]);
                    actx.beginPath();
                    actx.moveTo(cx, cy);
                    actx.lineTo(tipX, tipY);
                    actx.stroke();
                    actx.setLineDash([]);
                    actx.fillStyle = '#0284c7';
                    actx.beginPath();
                    actx.arc(cx, cy, 3, 0, Math.PI * 2);
                    actx.fill();
                    actx.beginPath();
                    actx.arc(tipX, tipY, 3.8, 0, Math.PI * 2);
                    actx.fill();
                    actx.restore();
                }
            }
            else {
                op.cmds.forEach(c => actx[c.fn](...c.args));
                if (op.mode === 'stroke')
                    actx.stroke();
                else
                    actx.fill();
            }
        }
        else if (op.type === 'rect') {
            actx.strokeStyle = op.style.stroke;
            actx.lineWidth = op.style.lw;
            actx.globalAlpha = partial;
            actx.strokeRect(...op.args);
        }
        else if (op.type === 'text') {
            actx.fillStyle = op.fill;
            actx.font = op.font;
            actx.globalAlpha = partial;
            actx.fillText(...op.args);
        }
        actx.restore();
    }
    function __qcGetOpBounds(op) {
        if (op.type === 'text') {
            const [, x, y] = op.args;
            return { x: x - 6, y: y - 14, w: 26, h: 20 };
        }
        if (op.type === 'rect') {
            const [x, y, w, h] = op.args;
            return { x: x - 4, y: y - 4, w: w + 8, h: h + 8 };
        }
        if (op.type === 'path') {
            const xs = [], ys = [];
            op.cmds.forEach(c => {
                if (c.fn === 'arc') {
                    xs.push(c.args[0] - c.args[2], c.args[0] + c.args[2]);
                    ys.push(c.args[1] - c.args[2], c.args[1] + c.args[2]);
                }
                else if (c.args.length >= 2) {
                    xs.push(c.args[0]);
                    ys.push(c.args[1]);
                }
            });
            if (xs.length) {
                const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
                return { x: minX - 6, y: minY - 6, w: Math.max(14, maxX - minX + 12), h: Math.max(14, maxY - minY + 12) };
            }
        }
        return { x: 150, y: 90, w: 40, h: 30 };
    }
    function __qcPlayStrokeAnimation(cardEl, ops, finalDataUrl, onDone) {
        if (!cardEl || !ops || !ops.length) {
            if (onDone)
                onDone();
            return;
        }
        const imgEl = cardEl.querySelector('img');
        if (!imgEl) {
            if (onDone)
                onDone();
            return;
        }
        const prevNorm = window.__qcPrevGeoOps || [];
        const nextNorm = __qcNormalizeOps(ops);
        window.__qcPrevGeoOps = nextNorm;
        const nextKeys = new Set(nextNorm.map(o => o._key));
        const prevKeys = new Set(prevNorm.map(o => o._key));
        // Phân loại 3 nhóm: Nét giữ nguyên (không vẽ lại), Nét bị xóa (cần tẩy), Nét mới thêm (vẽ tiếp)
        const keptOps = nextNorm.filter(o => prevKeys.has(o._key));
        const removedOps = prevNorm.filter(o => !nextKeys.has(o._key));
        const addedOps = nextNorm.filter(o => !prevKeys.has(o._key));
        if (!removedOps.length && !addedOps.length) {
            imgEl.src = finalDataUrl;
            if (onDone)
                onDone();
            return;
        }
        cardEl.style.position = 'relative';
        let animCvs = cardEl.querySelector('.qc-anim-overlay');
        if (!animCvs) {
            animCvs = document.createElement('canvas');
            animCvs.className = 'qc-anim-overlay';
            animCvs.width = 340;
            animCvs.height = 210;
            animCvs.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;border-radius:inherit;background:#ffffff;pointer-events:none;z-index:2';
            imgEl.insertAdjacentElement('afterend', animCvs);
        }
        const actx = animCvs.getContext('2d');
        const eraseDur = removedOps.length ? Math.min(280, 120 + removedOps.length * 25) : 0;
        const drawDur = addedOps.length ? Math.min(520, Math.max(240, addedOps.length * 55)) : 0;
        const totalDur = eraseDur + drawDur;
        const startTime = performance.now();
        const renderFrame = (now) => {
            const elapsed = now - startTime;
            actx.fillStyle = '#ffffff';
            actx.fillRect(0, 0, 340, 210);
            // 1. Luôn giữ nguyên các nét cũ không thay đổi (VD: đường tròn tâm O đứng yên)
            keptOps.forEach(op => __qcDrawSingleOp(actx, op, 1, false));
            if (elapsed < eraseDur) {
                // GIAI ĐOẠN 1: Hiệu ứng cục tẩy lướt xóa nét/chữ cũ
                const pErase = elapsed / eraseDur;
                removedOps.forEach((op, idx) => {
                    const itemP = Math.max(0, Math.min(1, pErase * removedOps.length - idx * 0.5));
                    if (itemP < 1) {
                        actx.save();
                        actx.globalAlpha = 1 - itemP;
                        __qcDrawSingleOp(actx, op, 1, false);
                        actx.restore();
                    }
                    // Vẽ viên tẩy hồng nhỏ lướt ngang vị trí đang xóa
                    if (itemP > 0 && itemP < 0.95) {
                        const b = __qcGetOpBounds(op);
                        const ex = b.x + b.w * itemP, ey = b.y + b.h / 2;
                        actx.save();
                        actx.fillStyle = '#fda4af';
                        actx.strokeStyle = '#e11d48';
                        actx.lineWidth = 1.2;
                        actx.beginPath();
                        if (typeof actx.roundRect === 'function')
                            actx.roundRect(ex - 7, ey - 5, 14, 10, 3);
                        else
                            actx.rect(ex - 7, ey - 5, 14, 10);
                        actx.fill();
                        actx.stroke();
                        actx.restore();
                    }
                });
            }
            else {
                // GIAI ĐOẠN 2: Vẽ tiếp các nét mới (compa xoay hoặc kẻ tiếp tuyến mới)
                const pDraw = drawDur > 0 ? Math.min(1, (elapsed - eraseDur) / drawDur) : 1;
                const eased = 1 - Math.pow(1 - pDraw, 2.5);
                const exactStep = eased * addedOps.length;
                const fullIdx = Math.floor(exactStep);
                const partial = exactStep - fullIdx;
                for (let i = 0; i <= Math.min(fullIdx, addedOps.length - 1); i++) {
                    const isCur = i === fullIdx && pDraw < 1;
                    __qcDrawSingleOp(actx, addedOps[i], isCur ? partial : 1, true);
                }
            }
            if (elapsed < totalDur) {
                requestAnimationFrame(renderFrame);
            }
            else {
                imgEl.src = finalDataUrl;
                if (animCvs.parentNode)
                    animCvs.remove();
                if (onDone)
                    onDone();
            }
        };
        requestAnimationFrame(renderFrame);
    }
    QCGeo.Animator = Object.freeze({
        createRecorder: __qcCreateAnimatedRecorder,
        normalizeOps: __qcNormalizeOps,
        drawSingleOp: __qcDrawSingleOp,
        playStrokeAnimation: __qcPlayStrokeAnimation
    });
})(window);
//# sourceMappingURL=geo-animator.js.map