/* Quiz Craft – 2D/3D text recognition and drawing rules.
 * The recognition body is retained from the supplied draft; shared services are injected below.
 */
(function (global) {
    'use strict';
    const QCGeo = global.QCGeo = global.QCGeo || {};
    if (!QCGeo.Animator || !QCGeo.Media || !QCGeo.Detection) {
        throw new Error('QCGeo dependencies are not loaded before geo-recognition-engine.js');
    }
    const __qcCreateAnimatedRecorder = QCGeo.Animator.createRecorder;
    const __qcGetAutoCards = QCGeo.Media.getAutoCards;
    const attachGeneratedImageToQuestion = QCGeo.Media.attachGeneratedImageToQuestion;
    const compileMathExpr = QCGeo.Detection.compileMathExpr;
    const renderGraphUrl = QCGeo.Detection.renderGraphUrl;
    const detect3DFromText = QCGeo.Detection.detect3DFromText;
    function getSavedEditingGeo() {
        let editing = null;
        let list = [];
        try {
            if (typeof editingId !== 'undefined')
                editing = editingId;
        }
        catch (_) { }
        try {
            if (typeof questions !== 'undefined' && Array.isArray(questions))
                list = questions;
        }
        catch (_) { }
        const question = editing ? list.find(item => item && String(item.id) === String(editing)) : null;
        return question ? QCGeo.Persistence?.getGeo3DForQuestion?.(question) || null : null;
    }
    function updateGeoSuggestBar() {
        const qBox = document.getElementById('questionText');
        if (!qBox)
            return;
        const txt = String(qBox.value || '').trim();
        // A manually selected model is an explicit user choice. Automatic recognition
        // must not replace it while the user edits the question text.
        if (global.__qcPendingGeo3D?._manual) {
            global.__qcPendingGeo3D.rawText = txt;
            const manualBar = document.getElementById('qcAutoGeoBar');
            if (manualBar)
                manualBar.style.display = 'none';
            return;
        }
        if (txt.length < 4) {
            const oldBar = document.getElementById('qcAutoGeoBar');
            if (oldBar)
                oldBar.style.display = 'none';
            const savedGeo = getSavedEditingGeo();
            if (savedGeo) {
                // An empty/short prompt is valid for image-led questions; keep its saved model.
                global.__qcPendingGeo3D = savedGeo;
                QCGeo.Persistence?.mountSavedModels?.();
                return;
            }
            document.getElementById('qcEditor3dPreview')?.remove();
            global.__qcPendingGeo3D = null;
            try {
                global.localStorage.removeItem('qc_pending_geo3d');
            }
            catch (_) { }
            return;
        }
        let bar = document.getElementById('qcAutoGeoBar');
        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'qcAutoGeoBar';
            bar.style.cssText = 'display:none;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:6px 0;padding:7px 11px;border-radius:10px;border:1px dashed #38bdf8;background:rgba(56,189,248,.1);font-size:12px';
            qBox.insertAdjacentElement('afterend', bar);
        }
        const geo3d = detect3DFromText(txt);
        if (!geo3d) {
            const savedGeo = getSavedEditingGeo();
            if (savedGeo) {
                // Do not detach a persisted model just because an edited prompt no longer matches rules.
                global.__qcPendingGeo3D = savedGeo;
                QCGeo.Persistence?.mountSavedModels?.();
            }
            else {
                const oldPv = document.getElementById('qcEditor3dPreview');
                if (oldPv)
                    oldPv.remove();
                window.__qcPendingGeo3D = null;
            }
        }
        if (geo3d) {
            geo3d.rawText = txt;
            bar.style.display = 'flex';
            bar.innerHTML = '<span style="color:#7dd3fc">🧊 Phát hiện hình không gian: <b>' + geo3d.title + '</b></span><button type="button" id="qcAdd3dBtn" class="button button-primary" style="min-height:28px;padding:0 11px;font-size:11.5px">🧊 Gắn mô hình 3D xoay 360°</button>';
            bar.querySelector('#qcAdd3dBtn').onclick = () => {
                window.__qcPendingGeo3D = geo3d;
                let pv = document.getElementById('qcEditor3dPreview');
                if (!pv) {
                    pv = document.createElement('div');
                    pv.id = 'qcEditor3dPreview';
                    bar.insertAdjacentElement('afterend', pv);
                }
                window.__qcMount3DViewer(pv, geo3d);
            };
            if (document.getElementById('qcEditor3dPreview')) {
                window.__qcPendingGeo3D = geo3d;
                window.__qcMount3DViewer(document.getElementById('qcEditor3dPreview'), geo3d);
            }
            return;
        }
        const fm = txt.match(/(?:y|f\s*\(\s*x\s*\))\s*=\s*([0-9xX+\-*/^().\s,−×·÷sincostanabsqrtlogexpi]+)/i);
        const expr = fm ? fm[1].replace(/[.,;:?!]+$/, '').trim() : '';
        const fn = expr.length >= 2 && /x/i.test(expr) ? compileMathExpr(expr) : null;
        if (fn) {
            bar.style.display = 'flex';
            bar.innerHTML = '<span style="color:#7dd3fc">📈 Phát hiện hàm số: <b>y = ' + expr + '</b></span><button type="button" id="qcAddGraphBtn" class="button button-primary" style="min-height:28px;padding:0 11px;font-size:11.5px">📈 Vẽ & đính kèm đồ thị</button>';
            bar.querySelector('#qcAddGraphBtn').onclick = () => {
                attachGeneratedImageToQuestion(renderGraphUrl(expr, fn), 'Đồ thị y = ' + expr);
                if (typeof toast === 'function')
                    toast('📈 Đã đính kèm đồ thị y = ' + expr + '!');
            };
            return;
        }
        // 0A. NHẬN DIỆN TRỤC SỐ & TẬP HỢP
        const intervalMatches = [...txt.matchAll(/([\(\[])\s*(-?\d+(?:[.,]\d+)?|-∞)\s*[;,]\s*(-?\d+(?:[.,]\d+)?|\+?∞)\s*([\)\]])/g)];
        if (/trục\s*số|tập\s*hợp|khoảng|nửa\s*khoảng/i.test(txt) && intervalMatches.length > 0 && !/tam\s*giác|đường\s*tròn|hình\s*vuông|tọa\s*độ/i.test(txt)) {
            bar.style.display = 'flex';
            bar.innerHTML = '<span style="color:#7dd3fc">📏 Phát hiện biểu diễn: <b>Trục số & Tập hợp (' + intervalMatches.map(m => m[0]).join(', ') + ')</b></span><button type="button" id="qcAddIntervalBtn" class="button button-primary" style="min-height:28px;padding:0 11px;font-size:11.5px">📏 Vẽ trục số</button>';
            bar.querySelector('#qcAddIntervalBtn').onclick = () => {
                const cvs = document.createElement('canvas');
                cvs.width = 340;
                cvs.height = 210;
                const rawCtx = cvs.getContext('2d');
                rawCtx.fillStyle = '#fff';
                rawCtx.fillRect(0, 0, 340, 210);
                const ctx = __qcCreateAnimatedRecorder(rawCtx, 340, 210);
                const nums = [];
                intervalMatches.forEach(m => {
                    const a = parseFloat(m[2].replace(',', '.')), b = parseFloat(m[3].replace(',', '.'));
                    if (Number.isFinite(a))
                        nums.push(a);
                    if (Number.isFinite(b))
                        nums.push(b);
                });
                const minV = nums.length ? Math.min(...nums) - 2 : -5;
                const maxV = nums.length ? Math.max(...nums) + 2 : 5;
                const mapX = (v) => 36 + ((v - minV) / (maxV - minV || 1)) * 268;
                intervalMatches.slice(0, 2).forEach((m, idx) => {
                    const y = intervalMatches.length === 1 ? 110 : (75 + idx * 72);
                    const lBr = m[1], rBr = m[4];
                    const v1 = parseFloat(m[2].replace(',', '.')), v2 = parseFloat(m[3].replace(',', '.'));
                    const x1 = Number.isFinite(v1) ? mapX(v1) : 28;
                    const x2 = Number.isFinite(v2) ? mapX(v2) : 312;
                    ctx.strokeStyle = '#0f172a';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(22, y);
                    ctx.lineTo(318, y);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.moveTo(311, y - 5);
                    ctx.lineTo(318, y);
                    ctx.lineTo(311, y + 5);
                    ctx.stroke();
                    ctx.strokeStyle = '#0284c7';
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.moveTo(x1, y);
                    ctx.lineTo(x2, y);
                    ctx.stroke();
                    ctx.strokeStyle = '#94a3b8';
                    ctx.lineWidth = 1.3;
                    for (let gx = 28; gx < x1 - 4; gx += 7) {
                        ctx.beginPath();
                        ctx.moveTo(gx - 3, y + 6);
                        ctx.lineTo(gx + 3, y - 6);
                        ctx.stroke();
                    }
                    for (let gx = x2 + 6; gx < 308; gx += 7) {
                        ctx.beginPath();
                        ctx.moveTo(gx - 3, y + 6);
                        ctx.lineTo(gx + 3, y - 6);
                        ctx.stroke();
                    }
                    ctx.fillStyle = '#0f172a';
                    ctx.font = 'bold 16px Arial';
                    if (Number.isFinite(v1)) {
                        ctx.fillText(lBr, x1 - 4, y + 5);
                        ctx.font = 'bold 12px Arial';
                        ctx.fillText(String(v1), x1 - 6, y + 24);
                    }
                    if (Number.isFinite(v2)) {
                        ctx.font = 'bold 16px Arial';
                        ctx.fillText(rBr, x2 - 4, y + 5);
                        ctx.font = 'bold 12px Arial';
                        ctx.fillText(String(v2), x2 - 6, y + 24);
                    }
                });
                attachGeneratedImageToQuestion(cvs.toDataURL('image/png'), 'Trục số', ctx.__ops);
            };
            return;
        }
        // 0B. NHẬN DIỆN HỆ TRỤC TỌA ĐỘ Oxy, ĐIỂM A(x; y) VÀ VECTƠ
        const coordPts = [...txt.matchAll(/\b([A-Z])\s*\(\s*(-?\d+(?:[.,]\d+)?)\s*[;,]\s*(-?\d+(?:[.,]\d+)?)\s*\)/g)];
        if ((/Oxy|tọa\s*độ|vectơ|vector/i.test(txt) && coordPts.length >= 1) || coordPts.length >= 2) {
            bar.style.display = 'flex';
            bar.innerHTML = '<span style="color:#7dd3fc">🧭 Phát hiện tọa độ Oxy: <b>' + coordPts.map(p => p[0]).join(', ') + '</b></span><button type="button" id="qcAddOxyBtn" class="button button-primary" style="min-height:28px;padding:0 11px;font-size:11.5px">🧭 Vẽ hệ trục Oxy</button>';
            bar.querySelector('#qcAddOxyBtn').onclick = () => {
                const cvs = document.createElement('canvas');
                cvs.width = 340;
                cvs.height = 210;
                const rawCtx = cvs.getContext('2d');
                rawCtx.fillStyle = '#fff';
                rawCtx.fillRect(0, 0, 340, 210);
                const ctx = __qcCreateAnimatedRecorder(rawCtx, 340, 210);
                const ptsData = coordPts.map(m => ({ name: m[1], x: parseFloat(m[2].replace(',', '.')), y: parseFloat(m[3].replace(',', '.')) }));
                const maxAbs = Math.max(4, ...ptsData.map(p => Math.max(Math.abs(p.x), Math.abs(p.y)) + 1));
                const cx = 170, cy = 110, sc = Math.min(145 / maxAbs, 85 / maxAbs);
                ctx.strokeStyle = '#e2e8f0';
                ctx.lineWidth = 1;
                for (let i = -Math.floor(maxAbs); i <= Math.floor(maxAbs); i++) {
                    if (i === 0)
                        continue;
                    ctx.beginPath();
                    ctx.moveTo(cx + i * sc, 14);
                    ctx.lineTo(cx + i * sc, 196);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.moveTo(24, cy - i * sc);
                    ctx.lineTo(316, cy - i * sc);
                    ctx.stroke();
                }
                ctx.strokeStyle = '#334155';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(22, cy);
                ctx.lineTo(318, cy);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(312, cy - 4);
                ctx.lineTo(318, cy);
                ctx.lineTo(312, cy + 4);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(cx, 198);
                ctx.lineTo(cx, 12);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(cx - 4, 18);
                ctx.lineTo(cx, 12);
                ctx.lineTo(cx + 4, 18);
                ctx.stroke();
                ctx.fillStyle = '#0f172a';
                ctx.font = 'bold 12px Arial';
                ctx.fillText('x', 322, cy + 4);
                ctx.fillText('y', cx + 6, 16);
                ctx.fillText('O', cx - 13, cy + 14);
                const pScreen = {};
                ptsData.forEach(p => {
                    const sx = cx + p.x * sc, sy = cy - p.y * sc;
                    pScreen[p.name] = [sx, sy];
                    ctx.save();
                    ctx.strokeStyle = '#94a3b8';
                    ctx.lineWidth = 1.2;
                    ctx.setLineDash([3, 3]);
                    ctx.beginPath();
                    ctx.moveTo(sx, sy);
                    ctx.lineTo(sx, cy);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.moveTo(sx, sy);
                    ctx.lineTo(cx, sy);
                    ctx.stroke();
                    ctx.restore();
                    ctx.fillStyle = '#0284c7';
                    ctx.beginPath();
                    ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#0f172a';
                    ctx.fillText(p.name + '(' + p.x + ';' + p.y + ')', sx + 6, sy - 6);
                });
                for (const vm of txt.matchAll(/(?:vectơ|vector|vec)\s*([A-Z])([A-Z])/gi)) {
                    const A = pScreen[vm[1].toUpperCase()], B = pScreen[vm[2].toUpperCase()];
                    if (A && B) {
                        ctx.strokeStyle = '#e11d48';
                        ctx.lineWidth = 2.2;
                        ctx.beginPath();
                        ctx.moveTo(A[0], A[1]);
                        ctx.lineTo(B[0], B[1]);
                        ctx.stroke();
                        const ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
                        ctx.beginPath();
                        ctx.moveTo(B[0], B[1]);
                        ctx.lineTo(B[0] - 9 * Math.cos(ang - 0.35), B[1] - 9 * Math.sin(ang - 0.35));
                        ctx.moveTo(B[0], B[1]);
                        ctx.lineTo(B[0] - 9 * Math.cos(ang + 0.35), B[1] - 9 * Math.sin(ang + 0.35));
                        ctx.stroke();
                    }
                }
                if (/tam\s*giác/i.test(txt) && ptsData.length >= 3) {
                    ctx.strokeStyle = '#0284c7';
                    ctx.lineWidth = 1.8;
                    ctx.beginPath();
                    ctx.moveTo(pScreen[ptsData[0].name][0], pScreen[ptsData[0].name][1]);
                    ctx.lineTo(pScreen[ptsData[1].name][0], pScreen[ptsData[1].name][1]);
                    ctx.lineTo(pScreen[ptsData[2].name][0], pScreen[ptsData[2].name][1]);
                    ctx.closePath();
                    ctx.stroke();
                }
                attachGeneratedImageToQuestion(cvs.toDataURL('image/png'), 'Hệ trục Oxy', ctx.__ops);
            };
            return;
        }
        // 0C. NHẬN DIỆN ĐA GIÁC ĐỀU & HÌNH QUẠT TRÒN
        const mPolyReg = txt.match(/(ngũ\s*giác|lục\s*giác|bát\s*giác)\s*(?:đều)?\s*([A-Z]{5,8})?/i);
        const mSector = txt.match(/(?:hình\s*quạt(?:\s*tròn)?|cung\s*tròn)\s*(?:([A-Z]{2,3}))?/i);
        if ((mPolyReg || mSector) && !/tam\s*giác|tứ\s*giác/i.test(txt)) {
            const titlePoly = mPolyReg ? (mPolyReg[1][0].toUpperCase() + mPolyReg[1].slice(1) + ' đều') : 'Hình quạt tròn';
            bar.style.display = 'flex';
            bar.innerHTML = '<span style="color:#7dd3fc">🛑 Phát hiện hình học: <b>' + titlePoly + '</b></span><button type="button" id="qcAddPolyRegBtn" class="button button-primary" style="min-height:28px;padding:0 11px;font-size:11.5px">🎨 Vẽ ' + titlePoly + '</button>';
            bar.querySelector('#qcAddPolyRegBtn').onclick = () => {
                const cvs = document.createElement('canvas');
                cvs.width = 340;
                cvs.height = 210;
                const rawCtx = cvs.getContext('2d');
                rawCtx.fillStyle = '#fff';
                rawCtx.fillRect(0, 0, 340, 210);
                const ctx = __qcCreateAnimatedRecorder(rawCtx, 340, 210);
                ctx.strokeStyle = '#0f172a';
                ctx.fillStyle = '#0f172a';
                ctx.lineWidth = 2;
                ctx.font = 'bold 13px Arial';
                if (mPolyReg) {
                    const sides = /ngũ/.test(mPolyReg[1].toLowerCase()) ? 5 : (/lục/.test(mPolyReg[1].toLowerCase()) ? 6 : 8);
                    const customLbls = mPolyReg[2] ? [...mPolyReg[2].toUpperCase()] : [...'ABCDEFGH'.slice(0, sides)];
                    const cx = 170, cy = 108, r = 72;
                    const pts = [];
                    for (let i = 0; i < sides; i++) {
                        const a = -Math.PI / 2 + (i * 2 * Math.PI) / sides;
                        pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a), customLbls[i] || '']);
                    }
                    ctx.beginPath();
                    pts.forEach((p, idx) => { if (idx === 0)
                        ctx.moveTo(p[0], p[1]);
                    else
                        ctx.lineTo(p[0], p[1]); });
                    ctx.closePath();
                    ctx.stroke();
                    if (/tâm\s*O|ngoại\s*tiếp/i.test(txt)) {
                        ctx.beginPath();
                        ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.fillText('O', cx - 13, cy + 4);
                        if (/ngoại\s*tiếp/i.test(txt)) {
                            ctx.beginPath();
                            ctx.arc(cx, cy, r, 0, Math.PI * 2);
                            ctx.stroke();
                        }
                    }
                    pts.forEach(p => {
                        const vx = p[0] - cx, vy = p[1] - cy, l = Math.hypot(vx, vy) || 1;
                        ctx.fillText(p[2], p[0] + (vx / l) * 13 - 5, p[1] + (vy / l) * 13 + 5);
                    });
                }
                else {
                    const mAng = txt.match(/(\d+(?:[.,]\d+)?)\s*(?:°|độ)/);
                    const deg = mAng ? Math.max(20, Math.min(300, parseFloat(mAng[1].replace(',', '.')))) : 75;
                    const rad = deg * Math.PI / 180;
                    const cx = 170, cy = 148, r = 92;
                    const aStart = -Math.PI / 2 - rad / 2, aEnd = -Math.PI / 2 + rad / 2;
                    const pA = [cx + r * Math.cos(aStart), cy + r * Math.sin(aStart)];
                    const pB = [cx + r * Math.cos(aEnd), cy + r * Math.sin(aEnd)];
                    ctx.save();
                    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
                    ctx.beginPath();
                    ctx.moveTo(cx, cy);
                    ctx.arc(cx, cy, r, aStart, aEnd);
                    ctx.closePath();
                    ctx.fill();
                    ctx.restore();
                    ctx.beginPath();
                    ctx.moveTo(cx, cy);
                    ctx.lineTo(pA[0], pA[1]);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.moveTo(cx, cy);
                    ctx.lineTo(pB[0], pB[1]);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.arc(cx, cy, r, aStart, aEnd);
                    ctx.stroke();
                    ctx.fillText('O', cx - 5, cy + 16);
                    ctx.fillText('A', pA[0] - 14, pA[1] - 4);
                    ctx.fillText('B', pB[0] + 6, pB[1] - 4);
                    ctx.fillStyle = '#0284c7';
                    ctx.fillText(deg + '°', cx - 10, cy - 22);
                }
                attachGeneratedImageToQuestion(cvs.toDataURL('image/png'), titlePoly, ctx.__ops);
            };
            return;
        }
        // QUÉT KHÔNG GIỚI HẠN MỌI ĐỐI TƯỢNG HÌNH HỌC TRONG ĐỀ (Tam giác, Tứ giác, Đường tròn, Elip)
        const cleanShapeTxt = txt.replace(/(?:nằm\s+)?(?:ngoài|trong|của|với)\s+tam\s*giác(?![A-Z]|\s+[A-Z]{3})/gi, ' ');
        const triMatches = [...cleanShapeTxt.matchAll(/tam\s*giác(?:\s+(?:vuông|cân|đều|tù|nhọn))?(?:\s+cân)?(?:\s+([A-Z]{3}))?(?:\s+(?:vuông|cân))?(?:\s+tại\s+([A-Z]))?(?:\s+([A-Z]{3}))?/gi)];
        const quadMatches = [...cleanShapeTxt.matchAll(/(hình\s*(?:vuông|chữ\s*nhật|bình\s*hành|thang(?:\s*vuông|\s*cân)?|thoi)|tứ\s*giác)\s*([A-Z]{4})?/gi)];
        const mCir = txt.match(/(đường\s*tròn|hình\s*tròn|elip)/i);
        if (triMatches.length || quadMatches.length || mCir) {
            const tris = [];
            for (const m of triMatches) {
                const explicitTri = (m[1] || m[3] || '').toUpperCase();
                // Tìm thêm "vuông tại C" / "vuông ở C" / "góc C = 90" nằm ở vế sau của câu (VD: "tam giác ABC biết AB > AC và vuông tại C")
                const mLateRight = txt.match(/(?:vuông\s*(?:góc\s*)?(?:tại|ở)\s*([A-Z])|(?:góc|∠)\s*([A-Z])\s*=\s*90\s*(?:°|độ)?)/i);
                const rightAt = (m[2] || (mLateRight && (mLateRight[1] || mLateRight[2])) || '').toUpperCase();
                const isRight = /vuông/i.test(m[0]) || !!rightAt;
                const isEqui = /đều/i.test(m[0]);
                let letters = explicitTri;
                if (!letters) {
                    if (rightAt) {
                        const code = rightAt.charCodeAt(0);
                        letters = code >= 67 ? (String.fromCharCode(code - 2) + String.fromCharCode(code - 1) + rightAt) : (rightAt + String.fromCharCode(code + 1) + String.fromCharCode(code + 2));
                    }
                    else {
                        letters = 'ABC';
                    }
                }
                if (new Set([...letters]).size < 3 || (rightAt && !letters.includes(rightAt))) {
                    bar.style.display = 'none';
                    return;
                }
                tris.push({ raw: m[0], letters, rightAt, isRight, isEqui });
            }
            const quads = quadMatches.map(m => ({
                raw: m[0],
                kind: m[1].toLowerCase(),
                title: m[1][0].toUpperCase() + m[1].slice(1),
                letters: (m[2] || 'ABCD').toUpperCase()
            }));
            let circleCenters = [];
            const isElip = mCir && /elip/i.test(mCir[1]);
            if (mCir && !isElip) {
                const foundCenters = new Set();
                for (const cm of txt.matchAll(/(?:\btâm\s+([A-Za-z]'?)(?=\s*(?:,|và)\s*[A-Za-z]'?\b|\b)(?:\s*(?:,|và)\s*([A-Za-z]'?)\b)?(?:\s*(?:,|và)\s*([A-Za-z]'?)\b)?|(?:đường\s*tròn|hình\s*tròn)\s*\(\s*([A-Za-z]'?)\s*\)|\(\s*([A-Za-z]'?)\s*\)\s*(?:và|,)\s*\(\s*([A-Za-z]'?)\s*\))/gi)) {
                    [cm[1], cm[2], cm[3], cm[4], cm[5], cm[6]].filter(Boolean).forEach(c => foundCenters.add(c.toUpperCase()));
                }
                circleCenters = foundCenters.size ? [...foundCenters] : ['O'];
                const mInter = txt.match(/(?:giao\s*nhau|cắt\s*nhau|tiếp\s*xúc(?:\s*(?:ngoài|trong))?)\s*(?:tại\s*(?:điểm\s*|hai\s*điểm\s*)?)?([A-Z]'?)(?:\s*(?:,|và)\s*([A-Z]'?))?/i);
                if (mInter) {
                    const hitPts = [mInter[1], mInter[2]].filter(Boolean).map(s => s.toUpperCase());
                    if (hitPts.some(hp => circleCenters.includes(hp))) {
                        bar.style.display = 'none';
                        return;
                    }
                }
            }
            const summaryParts = [];
            if (tris.length)
                summaryParts.push(tris.length > 1 ? (tris.length + ' tam giác (' + tris.map(t => t.letters).join(', ') + ')') : ('Tam giác ' + tris[0].letters));
            if (quads.length)
                summaryParts.push(quads.length > 1 ? (quads.length + ' tứ giác (' + quads.map(q => q.letters).join(', ') + ')') : (quads[0].title + ' ' + quads[0].letters));
            if (mCir)
                summaryParts.push(isElip ? 'Elip' : (circleCenters.length > 1 ? (circleCenters.length + ' đường tròn ' + circleCenters.map(c => '(' + c + ')').join(', ')) : ('Đường tròn (' + circleCenters[0] + ')')));
            const label2D = summaryParts.join(' + ');
            bar.style.display = 'flex';
            bar.innerHTML = '<span style="color:#7dd3fc">📐 Phát hiện tổ hợp: <b>' + label2D + '</b></span><button type="button" id="qcAdd2dBtn" class="button button-primary" style="min-height:28px;padding:0 11px;font-size:11.5px">🎨 Vẽ tổ hợp hình</button>';
            bar.querySelector('#qcAdd2dBtn').onclick = () => {
                const cvs = document.createElement('canvas');
                cvs.width = 340;
                cvs.height = 210;
                const rawCtx = cvs.getContext('2d');
                rawCtx.fillStyle = '#fff';
                rawCtx.fillRect(0, 0, 340, 210);
                const ctx = __qcCreateAnimatedRecorder(rawCtx, 340, 210);
                ctx.strokeStyle = '#0f172a';
                ctx.fillStyle = '#0f172a';
                ctx.lineWidth = 2.0;
                ctx.font = 'bold 14px Arial';
                const drawSeg = (P, Q, dashed) => {
                    ctx.save();
                    if (dashed)
                        ctx.setLineDash([4, 4]);
                    ctx.beginPath();
                    ctx.moveTo(P[0], P[1]);
                    ctx.lineTo(Q[0], Q[1]);
                    ctx.stroke();
                    ctx.restore();
                };
                const renderAnglesFromText = (ptMap) => {
                    const angList = [];
                    for (const m of txt.matchAll(/(?:góc|∠|widehat)\s*([A-Z])([A-Z])([A-Z])\s*=\s*(\d+(?:[.,]\d+)?)\s*(?:°|độ)?/gi)) {
                        angList.push({ p1: m[1].toUpperCase(), v: m[2].toUpperCase(), p2: m[3].toUpperCase(), deg: m[4].replace(',', '.') + '°' });
                    }
                    for (const m of txt.matchAll(/(?:góc|∠)\s*([A-Z])\s*=\s*(\d+(?:[.,]\d+)?)\s*(?:°|độ)?/gi)) {
                        const v = m[1].toUpperCase();
                        const others = Object.keys(ptMap).filter(k => k !== v && k.length === 1);
                        if (others.length >= 2)
                            angList.push({ p1: others[0], v, p2: others[1], deg: m[2].replace(',', '.') + '°' });
                    }
                    angList.forEach(({ p1, v, p2, deg }) => {
                        const V = ptMap[v], A = ptMap[p1], B = ptMap[p2];
                        if (!V || !A || !B)
                            return;
                        let a1 = Math.atan2(A[1] - V[1], A[0] - V[0]);
                        let a2 = Math.atan2(B[1] - V[1], B[0] - V[0]);
                        let diff = a2 - a1;
                        while (diff <= -Math.PI)
                            diff += Math.PI * 2;
                        while (diff > Math.PI)
                            diff -= Math.PI * 2;
                        const arcR = 16;
                        ctx.save();
                        ctx.strokeStyle = '#0284c7';
                        ctx.lineWidth = 1.5;
                        ctx.beginPath();
                        ctx.arc(V[0], V[1], arcR, a1, a1 + diff, diff < 0);
                        ctx.stroke();
                        const midA = a1 + diff / 2;
                        ctx.fillStyle = '#0284c7';
                        ctx.font = 'bold 11px Arial';
                        ctx.fillText(deg, V[0] + Math.cos(midA) * (arcR + 13) - 9, V[1] + Math.sin(midA) * (arcR + 13) + 4);
                        ctx.restore();
                    });
                };
                const footPerp = (P, A, B) => {
                    const dx = B[0] - A[0], dy = B[1] - A[1], len2 = dx * dx + dy * dy || 1;
                    const t = ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / len2;
                    return new Array(A[0] + t * dx, A[1] + t * dy);
                };
                const drawRightMark = (H, P, B, sz = 9) => {
                    const u1 = Math.hypot(P[0] - H[0], P[1] - H[1]) || 1, u2 = Math.hypot(B[0] - H[0], B[1] - H[1]) || 1;
                    const v1 = new Array((P[0] - H[0]) / u1 * sz, (P[1] - H[1]) / u1 * sz);
                    const v2 = new Array((B[0] - H[0]) / u2 * sz, (B[1] - H[1]) / u2 * sz);
                    ctx.beginPath();
                    ctx.moveTo(H[0] + v1[0], H[1] + v1[1]);
                    ctx.lineTo(H[0] + v1[0] + v2[0], H[1] + v1[1] + v2[1]);
                    ctx.lineTo(H[0] + v2[0], H[1] + v2[1]);
                    ctx.stroke();
                };
                // NẾU CÓ TỔ HỢP ĐA HÌNH (NHIỀU TAM GIÁC, NHIỀU TỨ GIÁC, HOẶC ĐA GIÁC + ĐƯỜNG TRÒN) -> DÙNG BỘ GIẢI HỢP NHẤT
                const isMultiScene = (tris.length + quads.length + (mCir ? Math.max(1, circleCenters.length) : 0)) >= 2;
                if (isMultiScene) {
                    const P = {};
                    const polys = [];
                    let freeSlotX = 55;
                    // 1. Dựng tất cả các Tứ giác (tự ghép cạnh chung nếu trùng 2 đỉnh với hình đã có)
                    quads.forEach((q) => {
                        const p = [...q.letters];
                        const isRect = /chữ\s*nhật/.test(q.kind), isSquare = /vuông/.test(q.kind) && !/thang/.test(q.kind);
                        const isRhombus = /thoi/.test(q.kind), isTrap = /thang/.test(q.kind);
                        const shared = p.filter(ch => P[ch]);
                        if (shared.length >= 2) {
                            const p1 = P[shared[0]], p2 = P[shared[1]];
                            const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
                            const nx = -dy * (isRect ? 0.65 : 1), ny = dx * (isRect ? 0.65 : 1);
                            const unplaced = p.filter(ch => !P[ch]);
                            if (unplaced[0])
                                P[unplaced[0]] = new Array(p2[0] + nx, p2[1] + ny);
                            if (unplaced[1])
                                P[unplaced[1]] = new Array(p1[0] + nx, p1[1] + ny);
                        }
                        else {
                            const w = isSquare ? 96 : (isRect ? 125 : 110), h = isSquare ? 96 : 82;
                            const x0 = freeSlotX, y0 = 60;
                            freeSlotX += w + 38;
                            if (isRhombus) {
                                P[p[0]] = new Array(x0 + w / 2, y0 - 12);
                                P[p[1]] = new Array(x0 + w, y0 + h / 2);
                                P[p[2]] = new Array(x0 + w / 2, y0 + h + 12);
                                P[p[3]] = new Array(x0, y0 + h / 2);
                            }
                            else if (isTrap) {
                                P[p[0]] = new Array(x0 + 22, y0);
                                P[p[1]] = new Array(x0 + w - 22, y0);
                                P[p[2]] = new Array(x0 + w + 10, y0 + h);
                                P[p[3]] = new Array(x0 - 10, y0 + h);
                            }
                            else {
                                P[p[0]] = new Array(x0, y0);
                                P[p[1]] = new Array(x0 + w, y0);
                                P[p[2]] = new Array(x0 + w - (isRect || isSquare ? 0 : 18), y0 + h);
                                P[p[3]] = new Array(x0 - (isRect || isSquare ? 0 : 18), y0 + h);
                            }
                        }
                        polys.push(p);
                    });
                    // 2. Dựng tất cả các Tam giác (tự ghép cạnh chung / đỉnh chung nếu trùng đỉnh với hình trước)
                    tris.forEach((t) => {
                        let p = [...t.letters];
                        if (t.isRight && t.rightAt && p.includes(t.rightAt))
                            p = [t.rightAt, ...p.filter(ch => ch !== t.rightAt)];
                        const shared = p.filter(ch => P[ch]);
                        if (shared.length >= 2) {
                            const u = shared[0], v = shared[1], wL = p.find(ch => !P[ch]);
                            const pu = P[u], pv = P[v];
                            const mx = (pu[0] + pv[0]) / 2, my = (pu[1] + pv[1]) / 2;
                            const dx = pv[0] - pu[0], dy = pv[1] - pu[1], len = Math.hypot(dx, dy) || 70;
                            // Đẩy đỉnh thứ 3 ra phía đối diện với trọng tâm các điểm cũ để không bị đè hình
                            const allPts = Object.values(P);
                            const gx = allPts.reduce((s, a) => s + a[0], 0) / allPts.length, gy = allPts.reduce((s, a) => s + a[1], 0) / allPts.length;
                            let nx = -dy / len, ny = dx / len;
                            if ((mx + nx * 50 - gx) ** 2 + (my + ny * 50 - gy) ** 2 < (mx - nx * 50 - gx) ** 2 + (my - ny * 50 - gy) ** 2) {
                                nx = -nx;
                                ny = -ny;
                            }
                            if (wL)
                                P[wL] = t.isRight && t.rightAt === u ? new Array(pu[0] + nx * len * 0.78, pu[1] + ny * len * 0.78) : new Array(mx + nx * len * 0.78, my + ny * len * 0.78);
                        }
                        else if (shared.length === 1) {
                            const u = shared[0], pu = P[u];
                            const unplaced = p.filter(ch => !P[ch]);
                            if (unplaced[0])
                                P[unplaced[0]] = new Array(pu[0] + 68, pu[1] + 55);
                            if (unplaced[1])
                                P[unplaced[1]] = new Array(pu[0] + 95, pu[1] - 25);
                        }
                        else {
                            const x0 = freeSlotX, y0 = 158;
                            freeSlotX += 135;
                            if (t.isRight) {
                                P[p[0]] = new Array(x0, y0);
                                P[p[1]] = new Array(x0, y0 - 95);
                                P[p[2]] = new Array(x0 + 115, y0);
                            }
                            else {
                                P[p[0]] = new Array(x0 + 55, y0 - 98);
                                P[p[1]] = new Array(x0, y0);
                                P[p[2]] = new Array(x0 + 115, y0);
                            }
                        }
                        polys.push(p);
                    });
                    // 3. Tự động căn chỉnh tỷ lệ toàn bộ các đỉnh P nằm gọn đẹp giữa khung 340x210
                    const allCoords = Object.values(P);
                    if (allCoords.length) {
                        const xs = allCoords.map(a => a[0]), ys = allCoords.map(a => a[1]);
                        const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
                        const spanX = Math.max(40, maxX - minX), spanY = Math.max(40, maxY - minY);
                        const scale = Math.min(255 / spanX, 145 / spanY, 1.15);
                        const cxOff = 170 - ((minX + maxX) / 2) * scale, cyOff = 108 - ((minY + maxY) / 2) * scale;
                        Object.keys(P).forEach(k => { P[k] = new Array(P[k][0] * scale + cxOff, P[k][1] * scale + cyOff); });
                    }
                    // Vẽ tất cả đa giác đã ghép
                    polys.forEach(poly => {
                        ctx.beginPath();
                        poly.forEach((lbl, idx) => { if (idx === 0)
                            ctx.moveTo(P[lbl][0], P[lbl][1]);
                        else
                            ctx.lineTo(P[lbl][0], P[lbl][1]); });
                        ctx.closePath();
                        ctx.stroke();
                    });
                    // 4. Bộ tính toán & giải hệ đa đường tròn (tự tính bán kính theo bất đẳng thức, tỷ lệ, số đo & hệ thức R ± r)
                    if (mCir && !isElip && !polys.length) {
                        const N = circleCenters.length;
                        const c0 = circleCenters[0], c1 = circleCenters[1] || '';
                        const evalVal = (raw) => {
                            if (!raw)
                                return NaN;
                            const s = String(raw).trim().replace(/,/g, '.')
                                .replace(/√\s*(\d+(?:\.\d+)?|\([^)]*\))/g, 'sqrt($1)')
                                .replace(/căn\s*(\d+(?:\.\d+)?|\([^)]*\))/gi, 'sqrt($1)')
                                .replace(/(\d)(sqrt\()/gi, '$1*$2');
                            const evaluator = compileMathExpr(s);
                            if (!evaluator)
                                return NaN;
                            const value = evaluator(0);
                            return Number.isFinite(value) && value > 0 ? value : NaN;
                        };
                        // Tính bán kính thực tế từng đường tròn từ số đo / tỷ lệ / bất đẳng thức (VD: O < A, R_O < R_A, R = 5, r = 3)
                        const rawRadii = circleCenters.map(() => 1.0);
                        if (N >= 2) {
                            const esc0 = c0.replace("'", "\\'"), esc1 = c1.replace("'", "\\'");
                            const is0Less1 = new RegExp('(?:R_?' + esc0 + '|\\(?' + esc0 + '\\)?)\\s*<\\s*(?:R_?' + esc1 + '|\\(?' + esc1 + '\\)?)', 'i').test(txt)
                                || new RegExp('(?:R_?' + esc1 + '|\\(?' + esc1 + '\\)?)\\s*>\\s*(?:R_?' + esc0 + '|\\(?' + esc0 + '\\)?)', 'i').test(txt);
                            const is0More1 = new RegExp('(?:R_?' + esc0 + '|\\(?' + esc0 + '\\)?)\\s*>\\s*(?:R_?' + esc1 + '|\\(?' + esc1 + '\\)?)', 'i').test(txt)
                                || new RegExp('(?:R_?' + esc1 + '|\\(?' + esc1 + '\\)?)\\s*<\\s*(?:R_?' + esc0 + '|\\(?' + esc0 + '\\)?)', 'i').test(txt);
                            if (is0Less1) {
                                rawRadii[0] = 0.65;
                                rawRadii[1] = 1.15;
                            }
                            else if (is0More1) {
                                rawRadii[0] = 1.15;
                                rawRadii[1] = 0.65;
                            }
                            // Bắt số đo bán kính cụ thể (VD: "bán kính 3 và 5" hoặc "R = 5, r = 3")
                            const mTwoR = txt.match(/bán\s*kính\s*(?:lần\s*lượt\s*(?:là\s*)?)?([0-9.,/√căn\s]+?)\s*(?:và|,)\s*([0-9.,/√căn\s]+)/i);
                            const mBigSmallR = txt.match(/\bR\s*=\s*([0-9.,/√căn]+).*?\br\s*=\s*([0-9.,/√căn]+)/i);
                            if (mTwoR) {
                                const v1 = evalVal(mTwoR[1]), v2 = evalVal(mTwoR[2]);
                                if (v1 && v2) {
                                    rawRadii[0] = v1;
                                    rawRadii[1] = v2;
                                }
                            }
                            else if (mBigSmallR) {
                                const v1 = evalVal(mBigSmallR[1]), v2 = evalVal(mBigSmallR[2]);
                                if (v1 && v2) {
                                    rawRadii[0] = v1;
                                    rawRadii[1] = v2;
                                }
                            }
                            // Bắt tỷ lệ R_O = 2 R_A hoặc R_A = 1/2 R_O
                            const mRatioR = txt.match(new RegExp('R_?' + esc0 + '\\s*=\\s*([0-9.,/]+)\\s*R_?' + esc1, 'i'));
                            if (mRatioR) {
                                const k = evalVal(mRatioR[1]);
                                if (k) {
                                    rawRadii[0] = k;
                                    rawRadii[1] = 1;
                                }
                            }
                        }
                        // Quy đổi bán kính về pixel vừa khung hình 340x210
                        const maxRaw = Math.max(...rawRadii);
                        const targetMaxPx = N === 2 ? 60 : Math.max(24, Math.min(44, Math.floor(135 / N)));
                        const pxScale = targetMaxPx / maxRaw;
                        const pxRadii = rawRadii.map(rv => Math.max(18, Math.min(68, rv * pxScale)));
                        // Giải hệ thức khoảng cách tâm (VD: OA = R + r -> tiếp xúc ngoài; OA = R - r -> tiếp xúc trong; OA = 5 -> đúng tỷ lệ số)
                        const centerPair = N >= 2 ? ('(?:' + c0.replace("'", "\\'") + c1.replace("'", "\\'") + '|' + c1.replace("'", "\\'") + c0.replace("'", "\\'") + ')') : '';
                        const isTangentIn = /tiếp\s*xúc\s*trong/i.test(txt) || (centerPair && new RegExp(centerPair + '\\s*=\\s*(?:\\|\\s*)?(?:R\\s*-\\s*r|r\\s*-\\s*R)', 'i').test(txt));
                        const isTangentOut = /tiếp\s*xúc\s*ngoài|tiếp\s*xúc(?!\s*trong)/i.test(txt) || (centerPair && new RegExp(centerPair + '\\s*=\\s*(?:R\\s*\\+\\s*r|r\\s*\\+\\s*R)', 'i').test(txt));
                        const isDisjoint = /rời\s*nhau|ngoài\s*nhau/i.test(txt) || (centerPair && new RegExp(centerPair + '\\s*>\\s*(?:R\\s*\\+\\s*r|r\\s*\\+\\s*R)', 'i').test(txt));
                        const isConcentric = /đồng\s*tâm/i.test(txt);
                        let exactDistPx = NaN;
                        if (centerPair) {
                            const mDist = txt.match(new RegExp(centerPair + '\\s*=\\s*([0-9.,/√căn]+)', 'i'));
                            if (mDist) {
                                const dVal = evalVal(mDist[1]);
                                if (dVal)
                                    exactDistPx = dVal * pxScale;
                            }
                        }
                        const circles = [];
                        if (N === 2 && isConcentric) {
                            circles.push({ name: c0, x: 170, y: 105, r: pxRadii[0] }, { name: c1, x: 170, y: 105, r: pxRadii[1] === pxRadii[0] ? pxRadii[0] * 0.58 : pxRadii[1] });
                            P[c0] = new Array(170, 105);
                            P[c1] = new Array(170, 105);
                        }
                        else if (N === 2 && isTangentIn) {
                            const bigIdx = pxRadii[0] >= pxRadii[1] ? 0 : 1, smallIdx = 1 - bigIdx;
                            const rBig = Math.max(58, pxRadii[bigIdx]), rSmall = Math.min(rBig - 16, Math.max(24, pxRadii[smallIdx]));
                            const cBigX = 165, cSmallX = cBigX + (rBig - rSmall);
                            circles[bigIdx] = { name: circleCenters[bigIdx], x: cBigX, y: 105, r: rBig };
                            circles[smallIdx] = { name: circleCenters[smallIdx], x: cSmallX, y: 105, r: rSmall };
                            P[circleCenters[bigIdx]] = new Array(cBigX, 105);
                            P[circleCenters[smallIdx]] = new Array(cSmallX, 105);
                            const mT = txt.match(/tiếp\s*xúc(?:\s*trong)?\s*(?:tại\s*(?:điểm\s*)?)?([A-Z]'?)/i);
                            if (mT)
                                P[mT[1].toUpperCase()] = new Array(cBigX + rBig, 105);
                        }
                        else {
                            const isIntersect = !isDisjoint && !isTangentOut;
                            let step = pxRadii[0] + (pxRadii[1] || pxRadii[0]);
                            if (Number.isFinite(exactDistPx) && exactDistPx > 4 && exactDistPx < 240)
                                step = exactDistPx;
                            else if (isDisjoint)
                                step = step + 22;
                            else if (isIntersect)
                                step = step * 0.68;
                            const startX = 170 - (step * (N - 1)) / 2;
                            circleCenters.forEach((cName, idx) => {
                                const cx = startX + idx * step, cy = 105;
                                circles.push({ name: cName, x: cx, y: cy, r: pxRadii[idx] });
                                P[cName] = new Array(cx, cy);
                            });
                            const mInter = txt.match(/(?:giao\s*nhau|cắt\s*nhau)\s*(?:tại\s*(?:điểm\s*|hai\s*điểm\s*)?)?([A-Z]'?)(?:\s*(?:,|và)\s*([A-Z]'?))?/i);
                            const mTanPt = txt.match(/tiếp\s*xúc(?:\s*ngoài)?\s*(?:tại\s*(?:điểm\s*)?)?([A-Z]'?)/i);
                            for (let i = 0; i < circles.length - 1; i++) {
                                const cA = circles[i], cB = circles[i + 1];
                                const d = Math.hypot(cB.x - cA.x, cB.y - cA.y);
                                if (d < cA.r + cB.r && d > Math.abs(cA.r - cB.r)) {
                                    const a = (cA.r * cA.r - cB.r * cB.r + d * d) / (2 * d);
                                    const h = Math.sqrt(Math.max(0, cA.r * cA.r - a * a));
                                    const mx = cA.x + a * (cB.x - cA.x) / d, my = cA.y + a * (cB.y - cA.y) / d;
                                    if (i === 0 && mInter) {
                                        if (mInter[1])
                                            P[mInter[1].toUpperCase()] = new Array(mx, my - h);
                                        if (mInter[2])
                                            P[mInter[2].toUpperCase()] = new Array(mx, my + h);
                                    }
                                }
                                else if (Math.abs(d - (cA.r + cB.r)) < 2 && i === 0 && mTanPt) {
                                    P[mTanPt[1].toUpperCase()] = new Array(cA.x + cA.r, 105);
                                }
                            }
                        }
                        circles.forEach(c => { ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.stroke(); });
                    }
                    else if (mCir && !isElip && polys.length) {
                        const basePoly = polys[0].map(k => P[k]);
                        const O = circleCenters[0];
                        if (/nội\s*tiếp/i.test(txt) && basePoly.length === 3) {
                            const [A, B, C] = basePoly;
                            const a = Math.hypot(B[0] - C[0], B[1] - C[1]), b = Math.hypot(A[0] - C[0], A[1] - C[1]), c = Math.hypot(A[0] - B[0], A[1] - B[1]);
                            const s = (a + b + c) / 2, area = Math.sqrt(Math.max(1, s * (s - a) * (s - b) * (s - c)));
                            const ix = (a * A[0] + b * B[0] + c * C[0]) / (a + b + c), iy = (a * A[1] + b * B[1] + c * C[1]) / (a + b + c);
                            P[O] = new Array(ix, iy);
                            ctx.beginPath();
                            ctx.arc(ix, iy, area / s, 0, Math.PI * 2);
                            ctx.stroke();
                        }
                        else {
                            const [x1, y1] = basePoly[0], [x2, y2] = basePoly[1], [x3, y3] = basePoly[2];
                            const D = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2));
                            if (Math.abs(D) > 1) {
                                const ux = ((x1 * x1 + y1 * y1) * (y2 - y3) + (x2 * x2 + y2 * y2) * (y3 - y1) + (x3 * x3 + y3 * y3) * (y1 - y2)) / D;
                                const uy = ((x1 * x1 + y1 * y1) * (x3 - x2) + (x2 * x2 + y2 * y2) * (x1 - x3) + (x3 * x3 + y3 * y3) * (x2 - x1)) / D;
                                const R = Math.hypot(x1 - ux, y1 - uy);
                                if (R < 96) {
                                    P[O] = new Array(ux, uy);
                                    ctx.beginPath();
                                    ctx.arc(ux, uy, R, 0, Math.PI * 2);
                                    ctx.stroke();
                                }
                            }
                        }
                    }
                    // 5. Giải các yếu tố phụ (đường cao, trung tuyến, đường chéo, góc, nối đoạn thẳng bất kỳ) trên hệ tọa độ chung P
                    for (const m of txt.matchAll(/đường\s*cao\s*([A-Z])([A-Z])/gi)) {
                        const topL = m[1].toUpperCase(), hL = m[2].toUpperCase();
                        const hostTri = tris.find(t => t.letters.includes(topL));
                        if (hostTri && P[topL]) {
                            const others = [...hostTri.letters].filter(ch => ch !== topL);
                            const H = footPerp(P[topL], P[others[0]], P[others[1]]);
                            P[hL] = H;
                            drawSeg(P[topL], H, false);
                            drawRightMark(H, P[topL], P[others[1]], 8);
                        }
                    }
                    for (const jm of txt.matchAll(/(?:nối|đoạn(?:\s*thẳng)?|kẻ|đường\s*chéo)\s+((?:[A-Z]'?[A-Z]'?(?:\s*(?:,|và|&)\s*)?)+)/gi)) {
                        for (const seg of jm[1].matchAll(/([A-Z]'?)([A-Z]'?)/gi)) {
                            const a = seg[1].toUpperCase(), b = seg[2].toUpperCase();
                            if (P[a] && P[b])
                                drawSeg(P[a], P[b], false);
                        }
                    }
                    renderAnglesFromText(P);
                    Object.entries(P).forEach(([lbl, pt]) => {
                        ctx.beginPath();
                        ctx.arc(pt[0], pt[1], 2.2, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.fillText(lbl, pt[0] - 5, pt[1] < 105 ? pt[1] - 7 : pt[1] + 15);
                    });
                }
                else if (tris.length === 1) {
                    const mTri = new Array(tris[0].raw), triLetters = tris[0].letters, rightAt = tris[0].rightAt;
                    const isRight = tris[0].isRight;
                    const isEqui = tris[0].isEqui;
                    let p = [...triLetters];
                    if (isRight && rightAt && p.includes(rightAt))
                        p = [rightAt, ...p.filter(ch => ch !== rightAt)];
                    const pts = {};
                    const drawTickMark = (P1, P2, count = 1) => {
                        const mx = (P1[0] + P2[0]) / 2, my = (P1[1] + P2[1]) / 2;
                        const dx = P2[0] - P1[0], dy = P2[1] - P1[1], len = Math.hypot(dx, dy) || 1;
                        const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
                        ctx.save();
                        ctx.strokeStyle = '#0284c7';
                        ctx.lineWidth = 1.6;
                        for (let k = 0; k < count; k++) {
                            const off = (k - (count - 1) / 2) * 4;
                            const bx = mx + ux * off, by = my + uy * off;
                            ctx.beginPath();
                            ctx.moveTo(bx - nx * 5, by - ny * 5);
                            ctx.lineTo(bx + nx * 5, by + ny * 5);
                            ctx.stroke();
                        }
                        ctx.restore();
                    };
                    if (isRight) {
                        const legV = p[0] + p[1], legH = p[0] + p[2];
                        const isIsoRight = /vuông\s*cân/i.test(txt) || new RegExp('cân\\s*tại\\s*' + p[0], 'i').test(txt);
                        const isLessR = (s1, s2) => new RegExp('\\b(?:' + s1 + '|' + s1[1] + s1[0] + ')\\s*<\\s*(?:' + s2 + '|' + s2[1] + s2[0] + ')\\b', 'i').test(txt)
                            || new RegExp('\\b(?:' + s2 + '|' + s2[1] + s2[0] + ')\\s*>\\s*(?:' + s1 + '|' + s1[1] + s1[0] + ')\\b', 'i').test(txt);
                        const getRatioR = (s1, s2) => {
                            const r1 = txt.match(new RegExp('\\b(?:' + s1 + '|' + s1[1] + s1[0] + ')\\s*=\\s*(\\d+(?:[.,]\\d+)?)\\s*(?:\\/\\s*(\\d+(?:[.,]\\d+)?))?\\s*(?:' + s2 + '|' + s2[1] + s2[0] + ')\\b', 'i'));
                            if (r1)
                                return parseFloat(r1[1].replace(',', '.')) / (r1[2] ? parseFloat(r1[2].replace(',', '.')) : 1);
                            return null;
                        };
                        let hPx = isIsoRight ? 124 : 115, wPx = isIsoRight ? 124 : 155;
                        if (!isIsoRight && isLessR(legV, legH)) {
                            hPx = 82;
                            wPx = 175;
                        }
                        else if (!isIsoRight && isLessR(legH, legV)) {
                            hPx = 132;
                            wPx = 92;
                        }
                        const rVH = getRatioR(legV, legH), rHV = getRatioR(legH, legV);
                        if (rVH && rVH > 0.25 && rVH < 4) {
                            hPx = rVH >= 1 ? 132 : Math.max(55, 165 * rVH);
                            wPx = rVH >= 1 ? Math.max(65, 132 / rVH) : 165;
                        }
                        else if (rHV && rHV > 0.25 && rHV < 4) {
                            wPx = rHV >= 1 ? 175 : Math.max(65, 132 * rHV);
                            hPx = rHV >= 1 ? Math.max(55, 175 / rHV) : 132;
                        }
                        const x0 = 170 - wPx / 2, y0 = 105 + hPx / 2;
                        pts[p[0]] = new Array(x0, y0);
                        pts[p[1]] = new Array(x0, y0 - hPx);
                        pts[p[2]] = new Array(x0 + wPx, y0);
                        ctx.strokeRect(x0, y0 - 13, 13, 13);
                        ctx.fillText(p[0], x0 - 18, y0 + 8);
                        ctx.fillText(p[1], x0 - 18, y0 - hPx + 4);
                        ctx.fillText(p[2], x0 + wPx + 7, y0 + 8);
                    }
                    else {
                        pts[p[0]] = new Array(170, 38);
                        pts[p[1]] = new Array(95, 168);
                        pts[p[2]] = isEqui ? new Array(245, 168) : new Array(255, 168);
                        ctx.fillText(p[0], 165, 30);
                        ctx.fillText(p[1], 77, 176);
                        ctx.fillText(p[2], pts[p[2]][0] + 7, 176);
                    }
                    // Tự động tính lại dáng tam giác theo tỷ lệ cạnh / tam giác cân (VD: AB = 1/2 AC, AB = 2AC, cân tại A)
                    if (!isRight && !isEqui) {
                        const getRatio = (s1, s2) => {
                            const r1 = txt.match(new RegExp('\\b(?:' + s1 + '|' + s1[1] + s1[0] + ')\\s*=\\s*(\\d+(?:[.,]\\d+)?)\\s*(?:\\/\\s*(\\d+(?:[.,]\\d+)?))?\\s*(?:' + s2 + '|' + s2[1] + s2[0] + ')\\b', 'i'));
                            if (r1)
                                return parseFloat(r1[1].replace(',', '.')) / (r1[2] ? parseFloat(r1[2].replace(',', '.')) : 1);
                            const r2 = txt.match(new RegExp('\\b(?:' + s2 + '|' + s2[1] + s2[0] + ')\\s*=\\s*(\\d+(?:[.,]\\d+)?)\\s*(?:\\/\\s*(\\d+(?:[.,]\\d+)?))?\\s*(?:' + s1 + '|' + s1[1] + s1[0] + ')\\b', 'i'));
                            if (r2)
                                return (r2[2] ? parseFloat(r2[2].replace(',', '.')) : 1) / parseFloat(r2[1].replace(',', '.'));
                            return null;
                        };
                        const getSideLen = (s) => {
                            const m = txt.match(new RegExp('\\b(?:' + s + '|' + s[1] + s[0] + ')\\s*=\\s*(\\d+(?:[.,]\\d+)?)\\b', 'i'));
                            return m ? parseFloat(m[1].replace(',', '.')) : NaN;
                        };
                        const isLess = (s1, s2) => new RegExp('\\b(?:' + s1 + '|' + s1[1] + s1[0] + ')\\s*<\\s*(?:' + s2 + '|' + s2[1] + s2[0] + ')\\b', 'i').test(txt)
                            || new RegExp('\\b(?:' + s2 + '|' + s2[1] + s2[0] + ')\\s*>\\s*(?:' + s1 + '|' + s1[1] + s1[0] + ')\\b', 'i').test(txt);
                        const isIsoA = new RegExp('cân\\s*tại\\s*' + p[0], 'i').test(txt);
                        let cLen = 1, bLen = 1, aLen = 1.15; // c = AB, b = AC, a = BC
                        if (isIsoA) {
                            cLen = 1.25;
                            bLen = 1.25;
                            aLen = 1.0;
                        }
                        if (isLess(p[0] + p[1], p[0] + p[2])) {
                            cLen = 0.68;
                            bLen = 1.28;
                        }
                        else if (isLess(p[0] + p[2], p[0] + p[1])) {
                            cLen = 1.28;
                            bLen = 0.68;
                        }
                        else if (isLess(p[0] + p[1], p[1] + p[2])) {
                            cLen = 0.68;
                            aLen = 1.28;
                        }
                        else if (isLess(p[1] + p[2], p[0] + p[1])) {
                            aLen = 0.68;
                            cLen = 1.28;
                        }
                        else {
                            // Dự phòng nếu đề so sánh AB < [cạnh khác] (VD gõ nhầm AB < CD) -> co ngắn cạnh AB so với AC
                            const mAnyLess = txt.match(new RegExp('\\b(?:' + p[0] + p[1] + '|' + p[1] + p[0] + ')\\s*<\\s*[A-Z]{2}\\b', 'i'));
                            const mAnyMore = txt.match(new RegExp('\\b(?:' + p[0] + p[1] + '|' + p[1] + p[0] + ')\\s*>\\s*[A-Z]{2}\\b', 'i'));
                            if (mAnyLess) {
                                cLen = 0.68;
                                bLen = 1.28;
                            }
                            else if (mAnyMore) {
                                cLen = 1.28;
                                bLen = 0.68;
                            }
                        }
                        const rAB_AC = getRatio(p[0] + p[1], p[0] + p[2]);
                        if (rAB_AC && rAB_AC > 0.2 && rAB_AC < 5) {
                            cLen = rAB_AC;
                            bLen = 1;
                        }
                        const rAB_BC = getRatio(p[0] + p[1], p[1] + p[2]);
                        if (rAB_BC && rAB_BC > 0.2 && rAB_BC < 5) {
                            aLen = cLen / rAB_BC;
                        }
                        const rAC_BC = getRatio(p[0] + p[2], p[1] + p[2]);
                        if (rAC_BC && rAC_BC > 0.2 && rAC_BC < 5) {
                            aLen = bLen / rAC_BC;
                        }
                        if (!rAB_AC && !rAB_BC) {
                            // Dự phòng nếu đề viết tỷ lệ AB = 1/2 [cạnh khác] (VD: AB = 1/2 CD) -> áp dụng tỷ lệ cho AB so với AC
                            const mAnyRatio = txt.match(new RegExp('\\b(?:' + p[0] + p[1] + '|' + p[1] + p[0] + ')\\s*=\\s*(\\d+(?:[.,]\\d+)?)(?:\\s*\\/\\s*(\\d+(?:[.,]\\d+)?))?\\s*[A-Z]{2}\\b', 'i'));
                            if (mAnyRatio) {
                                const kr = parseFloat(mAnyRatio[1].replace(',', '.')) / (mAnyRatio[2] ? parseFloat(mAnyRatio[2].replace(',', '.')) : 1);
                                if (kr > 0.2 && kr < 5) {
                                    cLen = kr;
                                    bLen = 1;
                                }
                            }
                        }
                        // Tính theo số đo thực tế nếu đề cho cụ thể (VD: AB = 3, AC = 4, BC = 5 hoặc góc A = 60°)
                        const numC = getSideLen(p[0] + p[1]), numB = getSideLen(p[0] + p[2]), numA = getSideLen(p[1] + p[2]);
                        if (numC > 0)
                            cLen = numC;
                        if (numB > 0)
                            bLen = numB;
                        if (numA > 0)
                            aLen = numA;
                        const mAngA = txt.match(new RegExp('(?:góc|∠)\\s*(?:' + p[1] + p[0] + p[2] + '|' + p[2] + p[0] + p[1] + '|' + p[0] + ')\\s*=\\s*(\\d+(?:[.,]\\d+)?)', 'i'));
                        if (mAngA && !(numA > 0)) {
                            const degA = Math.max(15, Math.min(150, parseFloat(mAngA[1].replace(',', '.')))) * Math.PI / 180;
                            aLen = Math.sqrt(Math.max(0.05, bLen * bLen + cLen * cLen - 2 * bLen * cLen * Math.cos(degA)));
                        }
                        // Đảm bảo bất đẳng thức tam giác để dựng tọa độ chuẩn xác
                        if (cLen + bLen <= aLen * 1.05)
                            aLen = (cLen + bLen) * 0.85;
                        if (aLen + cLen <= bLen * 1.05)
                            bLen = (aLen + cLen) * 0.85;
                        if (aLen + bLen <= cLen * 1.05)
                            cLen = (aLen + bLen) * 0.85;
                        const cosB = Math.max(-0.85, Math.min(0.85, (aLen * aLen + cLen * cLen - bLen * bLen) / (2 * aLen * cLen)));
                        const sinB = Math.sqrt(Math.max(0.08, 1 - cosB * cosB));
                        const rawAx = cLen * cosB, rawAy = -cLen * sinB;
                        const minX = Math.min(0, aLen, rawAx), maxX = Math.max(0, aLen, rawAx);
                        const sc = Math.min(185 / (maxX - minX || 1), 128 / (Math.abs(rawAy) || 1));
                        const offX = 170 - ((minX + maxX) / 2) * sc, baseY = 168;
                        pts[p[1]] = new Array(offX, baseY);
                        pts[p[2]] = new Array(offX + aLen * sc, baseY);
                        pts[p[0]] = new Array(offX + rawAx * sc, baseY + rawAy * sc);
                        ctx.clearRect(0, 0, 340, 210);
                        ctx.fillStyle = '#fff';
                        ctx.fillRect(0, 0, 340, 210);
                        ctx.fillStyle = '#0f172a';
                        ctx.fillText(p[0], pts[p[0]][0] - 5, pts[p[0]][1] - 8);
                        ctx.fillText(p[1], pts[p[1]][0] - 16, pts[p[1]][1] + 8);
                        ctx.fillText(p[2], pts[p[2]][0] + 7, pts[p[2]][1] + 8);
                    }
                    // Nếu có đường tròn ngoại tiếp tam giác ABC -> vẽ gộp luôn đường tròn đi qua 3 đỉnh!
                    if (/ngoại\s*tiếp/i.test(txt)) {
                        const [x1, y1] = pts[p[0]], [x2, y2] = pts[p[1]], [x3, y3] = pts[p[2]];
                        const D = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2));
                        if (Math.abs(D) > 1) {
                            const ux = ((x1 * x1 + y1 * y1) * (y2 - y3) + (x2 * x2 + y2 * y2) * (y3 - y1) + (x3 * x3 + y3 * y3) * (y1 - y2)) / D;
                            const uy = ((x1 * x1 + y1 * y1) * (x3 - x2) + (x2 * x2 + y2 * y2) * (x1 - x3) + (x3 * x3 + y3 * y3) * (x2 - x1)) / D;
                            const R = Math.hypot(x1 - ux, y1 - uy);
                            if (R < 102) {
                                ctx.beginPath();
                                ctx.arc(ux, uy, R, 0, Math.PI * 2);
                                ctx.stroke();
                                ctx.beginPath();
                                ctx.arc(ux, uy, 2.2, 0, Math.PI * 2);
                                ctx.fill();
                                ctx.fillText('O', ux - 13, uy - 4);
                            }
                        }
                    }
                    const vA = pts[p[0]], vB = pts[p[1]], vC = pts[p[2]];
                    ctx.beginPath();
                    ctx.moveTo(vA[0], vA[1]);
                    ctx.lineTo(vB[0], vB[1]);
                    ctx.lineTo(vC[0], vC[1]);
                    ctx.closePath();
                    ctx.stroke();
                    if (/cân\s*tại/i.test(txt) || /vuông\s*cân/i.test(txt)) {
                        const isoVertex = (txt.match(/cân\s*tại\s*([A-Z])/i)?.[1] || p[0]).toUpperCase();
                        if (pts[isoVertex]) {
                            const legs = p.filter(ch => ch !== isoVertex);
                            if (legs.length === 2) {
                                drawTickMark(pts[isoVertex], pts[legs[0]], 1);
                                drawTickMark(pts[isoVertex], pts[legs[1]], 1);
                            }
                        }
                    }
                    // 1. Đường cao & Hình chiếu (hỗ trợ cả liệt kê nhiều đường cao: "đường cao BS và AM")
                    const drawOneAlt = (topL, footL) => {
                        if (!topL || !footL || !pts[topL] || pts[footL])
                            return;
                        const others = p.filter(ch => ch !== topL);
                        const H = footPerp(pts[topL], pts[others[0]], pts[others[1]]);
                        pts[footL] = H;
                        drawSeg(pts[topL], H, false);
                        drawRightMark(H, pts[topL], pts[others[1]]);
                        ctx.fillText(footL, H[0] + 6, H[1] + (H[1] > pts[topL][1] + 20 ? 13 : -5));
                    };
                    for (const mAltList of txt.matchAll(/đường\s*cao\s+((?:[A-Z]{2}(?:\s*(?:,|và|&)\s*)?)+)/gi)) {
                        for (const pair of mAltList[1].matchAll(/([A-Z])([A-Z])/gi)) {
                            drawOneAlt(pair[1].toUpperCase(), pair[2].toUpperCase());
                        }
                    }
                    for (const mAlt of txt.matchAll(/(?:\b([A-Z])([A-Z])\s+là\s+đường\s*cao\b|\b([A-Z])\s+là\s+(?:hình\s*chiếu|chân\s*đường\s*cao)\s+(?:vuông\s*góc\s+)?(?:của\s+|kẻ\s*từ\s+)([A-Z]))/gi)) {
                        drawOneAlt((mAlt[1] || mAlt[4] || '').toUpperCase(), (mAlt[2] || mAlt[3] || '').toUpperCase());
                    }
                    // 2. Trung tuyến & Phân giác (cả "trung tuyến MG", "MG là đường trung tuyến", "MG là tia phân giác")
                    for (const mMed of txt.matchAll(/(?:(?:đường\s*)?(?:trung\s*tuyến|phân\s*giác)\s*([A-Z])([A-Z])|\b([A-Z])([A-Z])\s+là\s+(?:đường\s*|tia\s*)?(?:trung\s*tuyến|phân\s*giác)\b)/gi)) {
                        const topL = (mMed[1] || mMed[3] || '').toUpperCase();
                        const midL = (mMed[2] || mMed[4] || '').toUpperCase();
                        if (topL && midL && pts[topL] && !pts[midL]) {
                            const others = p.filter(ch => ch !== topL);
                            const M = new Array((pts[others[0]][0] + pts[others[1]][0]) / 2, (pts[others[0]][1] + pts[others[1]][1]) / 2);
                            pts[midL] = M;
                            drawSeg(pts[topL], M, false);
                            ctx.fillText(midL, M[0] + 6, M[1] + 13);
                        }
                    }
                    // 3. Đường trung bình (cả "đường trung bình EF" và "EF là đường trung bình")
                    for (const mMidSeg of txt.matchAll(/(?:đường\s*trung\s*bình\s*([A-Z])([A-Z])|\b([A-Z])([A-Z])\s+là\s+đường\s*trung\s*bình\b)/gi)) {
                        const l1 = (mMidSeg[1] || mMidSeg[3] || '').toUpperCase();
                        const l2 = (mMidSeg[2] || mMidSeg[4] || '').toUpperCase();
                        if (l1 && l2 && !pts[l1] && !pts[l2]) {
                            const M = new Array((vA[0] + vB[0]) / 2, (vA[1] + vB[1]) / 2), N = new Array((vA[0] + vC[0]) / 2, (vA[1] + vC[1]) / 2);
                            pts[l1] = M;
                            pts[l2] = N;
                            drawSeg(M, N, false);
                            ctx.fillText(l1, M[0] - 18, M[1]);
                            ctx.fillText(l2, N[0] + 7, N[1]);
                        }
                    }
                    // 4. Điểm đặc biệt: Trọng tâm G, Trực tâm H, Tâm nội tiếp I, Tâm ngoại tiếp O
                    const mCent = txt.match(/(?:trọng\s*tâm\s+([A-Z])\b|\b([A-Z])\s+là\s+trọng\s*tâm\b)/i);
                    if (mCent) {
                        const gL = (mCent[1] || mCent[2]).toUpperCase();
                        if (!pts[gL]) {
                            const G = new Array((vA[0] + vB[0] + vC[0]) / 3, (vA[1] + vB[1] + vC[1]) / 3);
                            pts[gL] = G;
                            drawSeg(vA, new Array((vB[0] + vC[0]) / 2, (vB[1] + vC[1]) / 2), true);
                            drawSeg(vB, new Array((vA[0] + vC[0]) / 2, (vA[1] + vC[1]) / 2), true);
                            ctx.beginPath();
                            ctx.arc(G[0], G[1], 2.5, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.fillText(gL, G[0] + 5, G[1] - 4);
                        }
                    }
                    const mOrtho = txt.match(/(?:trực\s*tâm\s+([A-Z])\b|\b([A-Z])\s+là\s+trực\s*tâm\b)/i);
                    if (mOrtho) {
                        const hL = (mOrtho[1] || mOrtho[2]).toUpperCase();
                        if (!pts[hL]) {
                            const hA = footPerp(vA, vB, vC), hB = footPerp(vB, vA, vC);
                            const d1x = hA[0] - vA[0], d1y = hA[1] - vA[1], d2x = hB[0] - vB[0], d2y = hB[1] - vB[1];
                            const det = d1x * d2y - d1y * d2x;
                            if (Math.abs(det) > 0.1) {
                                const t = ((vB[0] - vA[0]) * d2y - (vB[1] - vA[1]) * d2x) / det;
                                const Hpt = new Array(vA[0] + t * d1x, vA[1] + t * d1y);
                                pts[hL] = Hpt;
                                drawSeg(vA, hA, true);
                                drawSeg(vB, hB, true);
                                ctx.beginPath();
                                ctx.arc(Hpt[0], Hpt[1], 2.5, 0, Math.PI * 2);
                                ctx.fill();
                                ctx.fillText(hL, Hpt[0] + 5, Hpt[1] - 4);
                            }
                        }
                    }
                    // 5. Trung điểm & Điểm lấy trên cạnh (cả "M nằm trên NQ", "lấy điểm M trên NQ", "M ∈ NQ", "trung điểm M của NQ")
                    const onSegMatches = [...txt.matchAll(/(?:trung\s*điểm\s+([A-Z])\s+(?:của\s+)?([A-Z])([A-Z])|(?:lấy\s+(?:điểm\s+)?)?([A-Z])\s*(?:nằm\s+trên|thuộc|trên|∈)\s*(?:cạnh\s+|đoạn\s+|tia\s+)?([A-Z])([A-Z]))/gi)];
                    onSegMatches.forEach(m => {
                        const ptName = (m[1] || m[4] || '').toUpperCase();
                        const e1 = (m[2] || m[5] || '').toUpperCase(), e2 = (m[3] || m[6] || '').toUpperCase();
                        if (ptName && pts[e1] && pts[e2] && !pts[ptName]) {
                            const isMid = /trung\s*điểm/i.test(m[0]) || new RegExp('\\b(?:' + e1 + ptName + '|' + ptName + e1 + ')\\s*=\\s*(?:' + ptName + e2 + '|' + e2 + ptName + ')\\b', 'i').test(txt);
                            const t = isMid ? 0.5 : 0.42;
                            const P = new Array(pts[e1][0] + (pts[e2][0] - pts[e1][0]) * t, pts[e1][1] + (pts[e2][1] - pts[e1][1]) * t);
                            pts[ptName] = P;
                            ctx.beginPath();
                            ctx.arc(P[0], P[1], 2.5, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.fillText(ptName, P[0] - 14, P[1] - 5);
                        }
                    });
                    // 6. Điểm đối xứng (VD: "điểm D đối xứng với M qua G")
                    for (const mSym of txt.matchAll(/(?:điểm\s+)?([A-Z])\s+đối\s*xứng\s+(?:với\s+)?([A-Z])\s+qua\s+([A-Z])/gi)) {
                        const dL = mSym[1].toUpperCase(), srcL = mSym[2].toUpperCase(), pivL = mSym[3].toUpperCase();
                        if (!pts[dL] && pts[srcL] && pts[pivL]) {
                            const D = new Array(2 * pts[pivL][0] - pts[srcL][0], 2 * pts[pivL][1] - pts[srcL][1]);
                            pts[dL] = D;
                            drawSeg(pts[pivL], D, true);
                            ctx.beginPath();
                            ctx.arc(D[0], D[1], 2.5, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.fillText(dL, D[0] + 5, D[1] + 5);
                        }
                    }
                    // 7. Đường song song cắt cạnh tại điểm (VD: "qua M kẻ đường thẳng song song với NQ cắt MQ tại E")
                    for (const mPar of txt.matchAll(/qua\s+([A-Z])\s+(?:kẻ|vẽ)\s+(?:đường\s*thẳng\s+)?song\s*song\s+(?:với\s+)?([A-Z])([A-Z])\s+cắt\s+([A-Z])([A-Z])\s+tại\s+([A-Z])/gi)) {
                        const p0 = pts[mPar[1].toUpperCase()], a1 = pts[mPar[2].toUpperCase()], a2 = pts[mPar[3].toUpperCase()];
                        const b1 = pts[mPar[4].toUpperCase()], b2 = pts[mPar[5].toUpperCase()], hitL = mPar[6].toUpperCase();
                        if (p0 && a1 && a2 && b1 && b2 && !pts[hitL]) {
                            const dx1 = a2[0] - a1[0], dy1 = a2[1] - a1[1], dx2 = b2[0] - b1[0], dy2 = b2[1] - b1[1];
                            const det = dx1 * dy2 - dy1 * dx2;
                            if (Math.abs(det) > 0.1) {
                                const t = ((b1[0] - p0[0]) * dy2 - (b1[1] - p0[1]) * dx2) / det;
                                const E = new Array(p0[0] + t * dx1, p0[1] + t * dy1);
                                pts[hitL] = E;
                                drawSeg(p0, E, false);
                                ctx.beginPath();
                                ctx.arc(E[0], E[1], 2.5, 0, Math.PI * 2);
                                ctx.fill();
                                ctx.fillText(hitL, E[0] + 6, E[1] - 4);
                            }
                        }
                    }
                    // 8. Kẻ đường vuông góc từ điểm xuống cạnh (VD: "kẻ MK vuông góc EG")
                    const perpMatches = [...txt.matchAll(/(?:kẻ|vẽ|hạ)\s+([A-Z])([A-Z])\s*(?:vuông\s*góc|⊥)\s*(?:với\s+)?([A-Z])([A-Z])/gi)];
                    perpMatches.forEach(m => {
                        const fromL = m[1].toUpperCase(), footL = m[2].toUpperCase(), b1 = m[3].toUpperCase(), b2 = m[4].toUpperCase();
                        if (pts[fromL] && pts[b1] && pts[b2]) {
                            const K = footPerp(pts[fromL], pts[b1], pts[b2]);
                            pts[footL] = K;
                            drawSeg(pts[fromL], K, false);
                            drawRightMark(K, pts[fromL], pts[b2], 8);
                            ctx.fillText(footL, K[0] + 5, K[1] - 4);
                        }
                    });
                    // 8B. Điểm tự do nằm ngoài / trong tam giác (VD: "lấy 1 điểm K bất kì nằm ngoài tam giác, nối KA sao cho KA = 1/2 CB")
                    const mExtPt = txt.match(/(?:lấy|cho|chọn)\s+(?:1\s+|một\s+)?điểm\s+([A-Z])\s*(?:bất\s*k[ìỳ]\s*)?(?:nằm\s+)?(ngoài|trong)\s+tam\s*giác/i);
                    if (mExtPt) {
                        const kL = mExtPt[1].toUpperCase();
                        const isOutside = /ngoài/i.test(mExtPt[2]);
                        if (!pts[kL]) {
                            const gx = (vA[0] + vB[0] + vC[0]) / 3, gy = (vA[1] + vB[1] + vC[1]) / 3;
                            if (!isOutside) {
                                pts[kL] = new Array(gx + 10, gy + 8);
                            }
                            else {
                                const mAnchor = txt.match(new RegExp('(?:nối|đoạn)\\s*(?:' + kL + '([A-Z])|([A-Z])' + kL + ')|\\b(?:' + kL + '([A-Z])|([A-Z])' + kL + ')\\s*=', 'i'));
                                const anchorL = (mAnchor && (mAnchor[1] || mAnchor[2] || mAnchor[3] || mAnchor[4]) || p[0]).toUpperCase();
                                const anchorPt = pts[anchorL] || vA;
                                let targetLen = 58;
                                const normRatioTxt = txt.replace(/\s*\n\s*/g, '/');
                                const mLenRatio = normRatioTxt.match(new RegExp('\\b(?:' + kL + anchorL + '|' + anchorL + kL + ')\\s*=\\s*(\\d+(?:[.,]\\d+)?)\\s*(?:\\/\\s*(\\d+(?:[.,]\\d+)?))?\\s*([A-Z])([A-Z])\\b', 'i'));
                                if (mLenRatio && pts[mLenRatio[3].toUpperCase()] && pts[mLenRatio[4].toUpperCase()]) {
                                    const kVal = parseFloat(mLenRatio[1].replace(',', '.')) / (mLenRatio[2] ? parseFloat(mLenRatio[2].replace(',', '.')) : 1);
                                    const refP1 = pts[mLenRatio[3].toUpperCase()], refP2 = pts[mLenRatio[4].toUpperCase()];
                                    const refDist = Math.hypot(refP2[0] - refP1[0], refP2[1] - refP1[1]);
                                    if (kVal > 0 && refDist > 0)
                                        targetLen = Math.max(24, Math.min(110, kVal * refDist));
                                }
                                let dx = anchorPt[0] - gx, dy = anchorPt[1] - gy;
                                if (Math.hypot(dx, dy) < 1) {
                                    dx = -1;
                                    dy = -0.4;
                                }
                                const baseAng = Math.atan2(dy, dx) + 0.35;
                                const kx = Math.max(24, Math.min(312, anchorPt[0] + Math.cos(baseAng) * targetLen));
                                const ky = Math.max(22, Math.min(192, anchorPt[1] + Math.sin(baseAng) * targetLen));
                                pts[kL] = new Array(kx, ky);
                            }
                            ctx.beginPath();
                            ctx.arc(pts[kL][0], pts[kL][1], 2.5, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.fillText(kL, pts[kL][0] - 14, pts[kL][1] - 5);
                        }
                    }
                    // 9. Nối liệt kê nhiều đoạn thẳng cùng lúc (VD: "nối MH và GK", "đoạn thẳng MH")
                    for (const jm of txt.matchAll(/(?:nối|kẻ|vẽ|đoạn(?:\s*thẳng)?)\s+((?:[A-Za-z][A-Za-z](?:\s*(?:,|và|&)\s*)?)+)/gi)) {
                        for (const seg of jm[1].matchAll(/([A-Za-z])([A-Za-z])/g)) {
                            const l1 = seg[1].toUpperCase(), l2 = seg[2].toUpperCase();
                            if (pts[l1] && pts[l2])
                                drawSeg(pts[l1], pts[l2], false);
                        }
                    }
                    renderAnglesFromText(pts);
                }
                else if (quads.length === 1) {
                    const mQuad = new Array(quads[0].raw, quads[0].kind, quads[0].letters);
                    const p = [...(mQuad[2] || 'ABCD').toUpperCase()], kind = mQuad[1].toLowerCase();
                    const isRect = /chữ\s*nhật/.test(kind), isSquare = /vuông/.test(kind) && !/thang/.test(kind);
                    const isRhombus = /thoi/.test(kind), isTrap = /thang/.test(kind), isRightTrap = /thang\s*vuông/.test(kind);
                    const getQVal = (s) => {
                        const m = txt.match(new RegExp('\\b(?:' + s + '|' + s[1] + s[0] + ')\\s*=\\s*(\\d+(?:[.,]\\d+)?)\\b', 'i'));
                        return m ? parseFloat(m[1].replace(',', '.')) : NaN;
                    };
                    const abVal = getQVal(p[0] + p[1]), adVal = getQVal(p[0] + p[3]), cdVal = getQVal(p[2] + p[3]);
                    const abLessAd = new RegExp('\\b(?:' + p[0] + p[1] + '|' + p[1] + p[0] + ')\\s*<\\s*(?:' + p[0] + p[3] + '|' + p[3] + p[0] + ')\\b', 'i').test(txt);
                    const abMoreAd = new RegExp('\\b(?:' + p[0] + p[1] + '|' + p[1] + p[0] + ')\\s*>\\s*(?:' + p[0] + p[3] + '|' + p[3] + p[0] + ')\\b', 'i').test(txt);
                    let w = 155, h = 105, skew = isRect || isSquare ? 0 : 28;
                    if (isSquare) {
                        w = 130;
                        h = 130;
                    }
                    else if (abVal > 0 && adVal > 0) {
                        const r = Math.max(0.35, Math.min(2.8, abVal / adVal));
                        w = r >= 1 ? 175 : Math.max(70, 130 * r);
                        h = r >= 1 ? Math.max(58, 175 / r) : 130;
                    }
                    else if (abLessAd) {
                        w = 95;
                        h = 130;
                    }
                    else if (abMoreAd) {
                        w = 185;
                        h = 85;
                    }
                    const xL = 170 - w / 2, yT = 108 - h / 2;
                    let A = new Array(xL + skew / 2, yT), B = new Array(xL + w + skew / 2, yT), C = new Array(xL + w - skew / 2, yT + h), D = new Array(xL - skew / 2, yT + h);
                    if (isRhombus) {
                        A = new Array(170, yT - 12);
                        B = new Array(170 + w / 2, 108);
                        C = new Array(170, yT + h + 12);
                        D = new Array(170 - w / 2, 108);
                    }
                    else if (isTrap) {
                        const topRatio = (abVal > 0 && cdVal > 0) ? Math.max(0.3, Math.min(0.85, abVal / cdVal)) : 0.56;
                        const topW = w * topRatio;
                        A = new Array(isRightTrap ? xL : (170 - topW / 2), yT);
                        B = new Array(A[0] + topW, yT);
                        C = new Array(xL + w, yT + h);
                        D = new Array(xL, yT + h);
                    }
                    const pts = { [p[0]]: A, [p[1]]: B, [p[2]]: C, [p[3]]: D };
                    ctx.beginPath();
                    ctx.moveTo(A[0], A[1]);
                    ctx.lineTo(B[0], B[1]);
                    ctx.lineTo(C[0], C[1]);
                    ctx.lineTo(D[0], D[1]);
                    ctx.closePath();
                    ctx.stroke();
                    if (isRect || isSquare)
                        ctx.strokeRect(D[0], D[1] - 13, 13, 13);
                    ctx.fillText(p[0], A[0] - 16, A[1] - 5);
                    ctx.fillText(p[1], B[0] + 7, B[1] - 5);
                    ctx.fillText(p[2], C[0] + 7, C[1] + 13);
                    ctx.fillText(p[3], D[0] - 16, D[1] + 13);
                    if (/đường\s*chéo|giao\s*điểm|tâm\s*O/i.test(txt)) {
                        drawSeg(A, C, false);
                        drawSeg(B, D, false);
                        const mCenter = txt.match(/(?:tâm|giao\s*điểm)\s*([A-Z])/i);
                        if (mCenter) {
                            const Ox = (A[0] + C[0]) / 2, Oy = (A[1] + C[1]) / 2;
                            ctx.beginPath();
                            ctx.arc(Ox, Oy, 2.5, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.fillText(mCenter[1].toUpperCase(), Ox - 5, Oy - 8);
                        }
                    }
                    else {
                        if (new RegExp('\\b' + p[0] + p[2] + '\\b|\\b' + p[2] + p[0] + '\\b').test(txt))
                            drawSeg(A, C, false);
                        if (new RegExp('\\b' + p[1] + p[3] + '\\b|\\b' + p[3] + p[1] + '\\b').test(txt))
                            drawSeg(B, D, false);
                    }
                    const mQAlt = txt.match(/đường\s*cao\s*([A-Z])([A-Z])/i);
                    if (mQAlt && pts[mQAlt[1].toUpperCase()]) {
                        const topP = pts[mQAlt[1].toUpperCase()], H = new Array(topP[0], D[1]);
                        drawSeg(topP, H, true);
                        drawRightMark(H, topP, C);
                        ctx.fillText(mQAlt[2].toUpperCase(), H[0] - 5, H[1] + 15);
                    }
                }
                else if (mCir) {
                    if (/elip/i.test(mCir[1])) {
                        ctx.beginPath();
                        ctx.ellipse(170, 105, 95, 55, 0, 0, Math.PI * 2);
                        ctx.stroke();
                        ctx.beginPath();
                        ctx.arc(170, 105, 2.5, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.fillText('O', 155, 110);
                    }
                    else if (circleCenters.length >= 2) {
                        // BỘ GIẢI ĐA ĐƯỜNG TRÒN KHÔNG GIỚI HẠN (2, 3, 4... đường tròn)
                        const N = circleCenters.length;
                        const P = {};
                        const isTangentIn = /tiếp\s*xúc\s*trong/i.test(txt);
                        const isTangentOut = /tiếp\s*xúc\s*ngoài|tiếp\s*xúc(?!\s*trong)/i.test(txt);
                        const isIntersect = /giao\s*nhau|cắt\s*nhau/i.test(txt) || (!isTangentIn && !isTangentOut && !/rời\s*nhau|ngoài\s*nhau|đồng\s*tâm/i.test(txt));
                        const mInter = txt.match(/(?:giao\s*nhau|cắt\s*nhau)\s*(?:tại\s*(?:điểm\s*|hai\s*điểm\s*)?)?([A-Z]'?)(?:\s*(?:,|và)\s*([A-Z]'?))?/i);
                        const circles = [];
                        if (N === 2 && isTangentIn) {
                            const r1 = 68, r2 = 38, c1x = 165, c1y = 105, c2x = c1x + (r1 - r2), c2y = 105;
                            circles.push({ name: circleCenters[0], x: c1x, y: c1y, r: r1 }, { name: circleCenters[1], x: c2x, y: c2y, r: r2 });
                            P[circleCenters[0]] = new Array(c1x, c1y);
                            P[circleCenters[1]] = new Array(c2x, c2y);
                            const mT = txt.match(/tiếp\s*xúc(?:\s*trong)?\s*(?:tại\s*(?:điểm\s*)?)?([A-Z]'?)/i);
                            if (mT)
                                P[mT[1].toUpperCase()] = new Array(c1x + r1, c1y);
                        }
                        else {
                            const baseR = N === 2 ? 54 : Math.max(24, Math.min(44, Math.floor(135 / N)));
                            const step = isTangentOut ? baseR * 2 : (isIntersect ? baseR * 1.38 : baseR * 2.35);
                            const totalW = step * (N - 1);
                            const startX = 170 - totalW / 2;
                            circleCenters.forEach((cName, idx) => {
                                const r = (N === 2 && idx === 1 && isIntersect) ? baseR * 0.86 : baseR;
                                const cx = startX + idx * step, cy = 105;
                                circles.push({ name: cName, x: cx, y: cy, r });
                                P[cName] = new Array(cx, cy);
                            });
                            // Giải chính xác tọa độ giao điểm hoặc tiếp điểm giữa các cặp đường tròn liên tiếp
                            const mTanPt = txt.match(/tiếp\s*xúc(?:\s*ngoài)?\s*(?:tại\s*(?:điểm\s*)?)?([A-Z]'?)/i);
                            for (let i = 0; i < circles.length - 1; i++) {
                                const c1 = circles[i], c2 = circles[i + 1];
                                const d = Math.hypot(c2.x - c1.x, c2.y - c1.y);
                                if (isIntersect && d < c1.r + c2.r && d > Math.abs(c1.r - c2.r)) {
                                    const a = (c1.r * c1.r - c2.r * c2.r + d * d) / (2 * d);
                                    const h = Math.sqrt(Math.max(0, c1.r * c1.r - a * a));
                                    const mx = c1.x + a * (c2.x - c1.x) / d, my = c1.y + a * (c2.y - c1.y) / d;
                                    const pTop = new Array(mx, my - h), pBot = new Array(mx, my + h);
                                    if (i === 0 && mInter) {
                                        if (mInter[1])
                                            P[mInter[1].toUpperCase()] = pTop;
                                        if (mInter[2])
                                            P[mInter[2].toUpperCase()] = pBot;
                                    }
                                }
                                else if (isTangentOut && i === 0 && mTanPt) {
                                    P[mTanPt[1].toUpperCase()] = new Array(c1.x + c1.r, c1.y);
                                }
                            }
                        }
                        // Vẽ tất cả N đường tròn
                        circles.forEach(c => {
                            ctx.beginPath();
                            ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
                            ctx.stroke();
                        });
                        // Nối bất kỳ đoạn thẳng / dây chung / đường nối tâm nào được nhắc tới trong đề (VD: nối AB, nối OI, cát tuyến...)
                        for (const jm of txt.matchAll(/(?:nối|dây(?:\s*chung)?|đoạn(?:\s*thẳng)?|kẻ|vẽ)\s+([A-Z]'?)([A-Z]'?)\b/gi)) {
                            const a = jm[1].toUpperCase(), b = jm[2].toUpperCase();
                            if (P[a] && P[b])
                                drawSeg(P[a], P[b], false);
                        }
                        // Nếu có 2 giao điểm A, B và nhắc tới dây chung / giao tuyến -> tự vẽ nét đứt hoặc liền
                        if (mInter && mInter[1] && mInter[2]) {
                            const g1 = P[mInter[1].toUpperCase()], g2 = P[mInter[2].toUpperCase()];
                            if (g1 && g2 && /dây\s*chung|giao\s*tuyến/i.test(txt))
                                drawSeg(g1, g2, true);
                        }
                        renderAnglesFromText(P);
                        Object.entries(P).forEach(([lbl, pt]) => {
                            ctx.beginPath();
                            ctx.arc(pt[0], pt[1], 2.4, 0, Math.PI * 2);
                            ctx.fill();
                            const isCenter = circleCenters.includes(lbl);
                            ctx.fillText(lbl, pt[0] - (isCenter ? 14 : 4), pt[1] + (pt[1] < 105 ? -7 : (isCenter ? -5 : 15)));
                        });
                    }
                    else {
                        // BỘ GIẢI HÌNH HỌC RÀNG BUỘC 1 ĐƯỜNG TRÒN + ĐƯỜNG THẲNG
                        const O = circleCenters[0];
                        const rawLines = [];
                        const lineRe = /(?:(?:hai|2)\s+)?(?:tiếp\s*tuyến|đường\s*(?:thẳng|kính)|bán\s*kính|dây(?:\s*cung)?|cát\s*tuyến|đoạn(?:\s*thẳng)?|kẻ|vẽ|nối)\s+((?:[A-Za-z]{2}(?:\s*(?:,|và|&)\s*)?)+)/gi;
                        for (const m of txt.matchAll(lineRe)) {
                            const kind = m[0].toLowerCase();
                            for (const segM of m[1].matchAll(/([A-Za-z])([A-Za-z])/g)) {
                                rawLines.push({ p1: segM[1], p2: segM[2], kind });
                            }
                        }
                        // Kiểm tra mâu thuẫn: tiếp tuyến không bao giờ đi qua tâm O
                        const tanSegs = rawLines.filter(l => /tiếp\s*tuyến/.test(l.kind) && l.p1.toUpperCase() !== O && l.p2.toUpperCase() !== O);
                        // Tìm giao điểm chung của các tiếp tuyến (nếu có nhiều tiếp tuyến cùng xuất phát từ 1 điểm ngoài)
                        const ptCount = {};
                        tanSegs.forEach(s => {
                            if (/[A-Z]/.test(s.p1))
                                ptCount[s.p1] = (ptCount[s.p1] || 0) + 1;
                            if (/[A-Z]/.test(s.p2))
                                ptCount[s.p2] = (ptCount[s.p2] || 0) + 1;
                        });
                        const extVertex = Object.keys(ptCount).find(k => ptCount[k] >= 2) || null;
                        const cx = extVertex ? 130 : 170, cy = 105, r = extVertex ? 56 : 64;
                        const P = { [O]: new Array(cx, cy) };
                        const onCircle = (ang) => new Array(cx + r * Math.cos(ang), cy + r * Math.sin(ang));
                        let freeAngle = -Math.PI * 0.72;
                        const nextCirclePt = () => { const pt = onCircle(freeAngle); freeAngle += Math.PI * 0.45; return pt; };
                        // 1. Giải vị trí nhiều đường kính linh hoạt (vuông góc, góc bất kỳ, thẳng đứng/nằm ngang) & dây cung
                        const mDiamAngle = txt.match(/(?:(?:tạo\s*(?:nên|thành|với\s*nhau)?|hợp\s*nhau)\s*(?:một\s*)?(?:góc\s*)?|(?:góc|∠|widehat)\s*[A-Z]O[A-Z]\s*=\s*)(\d+(?:[.,]\d+)?)\s*(?:°|độ)/i);
                        const isDiamPerp = !mDiamAngle && /vuông\s*góc|⊥/i.test(txt);
                        const diamStepRad = isDiamPerp ? (Math.PI / 2) : (mDiamAngle ? (parseFloat(mDiamAngle[1].replace(',', '.')) * Math.PI / 180) : (Math.PI / 3));
                        const baseDiamAng = /thẳng\s*đứng/i.test(txt) ? (-Math.PI / 2) : Math.PI;
                        let diamCount = 0;
                        const diamList = [];
                        rawLines.forEach(l => {
                            const a = l.p1.toUpperCase(), b = l.p2.toUpperCase();
                            if (/đường\s*kính/.test(l.kind)) {
                                const ang = diamCount === 0 ? baseDiamAng : (baseDiamAng - diamCount * diamStepRad);
                                P[a] = onCircle(ang);
                                P[b] = onCircle(ang + Math.PI);
                                diamList.push([a, b]);
                                diamCount++;
                            }
                            else if (/dây/.test(l.kind)) {
                                if (!P[a])
                                    P[a] = onCircle(Math.PI * 0.75);
                                if (!P[b])
                                    P[b] = onCircle(Math.PI * 0.25);
                            }
                            else if (/bán\s*kính/.test(l.kind)) {
                                const rim = a === O ? b : a;
                                if (!P[rim])
                                    P[rim] = nextCirclePt();
                            }
                        });
                        // Vẽ ký hiệu vuông góc hoặc cung số đo góc tại tâm O khi có 2 đường kính
                        if (diamList.length >= 2 && isDiamPerp) {
                            drawRightMark(P[O], P[diamList[0][1]], P[diamList[1][1]], 9);
                        }
                        else if (diamList.length >= 2 && mDiamAngle) {
                            const degStr = mDiamAngle[1].replace(',', '.') + '°';
                            const p1 = P[diamList[0][1]], p2 = P[diamList[1][1]];
                            const a1 = Math.atan2(p1[1] - cy, p1[0] - cx);
                            const a2 = Math.atan2(p2[1] - cy, p2[0] - cx);
                            let diff = a2 - a1;
                            while (diff <= -Math.PI)
                                diff += Math.PI * 2;
                            while (diff > Math.PI)
                                diff -= Math.PI * 2;
                            ctx.save();
                            ctx.strokeStyle = '#0284c7';
                            ctx.lineWidth = 1.5;
                            ctx.beginPath();
                            ctx.arc(cx, cy, 18, a1, a1 + diff, diff < 0);
                            ctx.stroke();
                            const midA = a1 + diff / 2;
                            ctx.fillStyle = '#0284c7';
                            ctx.font = 'bold 11px Arial';
                            ctx.fillText(degStr, cx + Math.cos(midA) * 30 - 9, cy + Math.sin(midA) * 30 + 4);
                            ctx.restore();
                        }
                        // 2. Giải ràng buộc tiếp tuyến: (Hỗ trợ cả 2 tiếp tuyến cắt nhau, tiếp tuyến tại điểm & nhiều tiếp tuyến rời nhau AB, CD)
                        if (extVertex) {
                            const dExt = r * 2.15, alpha = Math.acos(r / dExt);
                            P[extVertex] = new Array(cx + dExt, cy);
                            const touchPts = tanSegs.map(s => (s.p1 === extVertex ? s.p2 : s.p1).toUpperCase());
                            touchPts.forEach((tp, idx) => {
                                const sign = idx % 2 === 0 ? -1 : 1;
                                P[tp] = onCircle(sign * alpha);
                                drawSeg(P[O], P[tp], true);
                                drawRightMark(P[tp], P[O], P[extVertex], 8);
                            });
                        }
                        else {
                            const presetAngles = [-Math.PI * 0.5, Math.PI * 0.5, 0, Math.PI];
                            tanSegs.forEach((s, idx) => {
                                const isRay = /[a-z]/.test(s.p2);
                                const p1U = s.p1.toUpperCase(), p2U = s.p2.toUpperCase();
                                // Kiểm tra đề có nói "tiếp xúc tại B" hoặc "tại điểm B" không
                                const mAt = txt.match(new RegExp('tiếp\\s*(?:xúc|điểm)\\s*(?:tại\\s*)?(' + p1U + '|' + p2U + ')\\b', 'i'));
                                const touchL = mAt ? mAt[1].toUpperCase() : (P[p1U] ? p1U : (P[p2U] ? p2U : p1U));
                                if (!P[touchL]) {
                                    P[touchL] = idx < presetAngles.length ? onCircle(presetAngles[idx]) : nextCirclePt();
                                }
                                const T = P[touchL];
                                const ux = (T[0] - cx) / r, uy = (T[1] - cy) / r, tx = -uy, ty = ux;
                                drawSeg(P[O], T, true);
                                if (isRay) {
                                    const endPt = new Array(T[0] + tx * 75, T[1] + ty * 75);
                                    drawSeg(T, endPt, false);
                                    drawRightMark(T, P[O], endPt, 8);
                                    ctx.fillText(s.p2, endPt[0] + 4, endPt[1] + 4);
                                }
                                else {
                                    const otherL = (touchL === p1U ? p2U : p1U);
                                    // Vẽ tiếp tuyến kéo dài 2 phía qua tiếp điểm T cho cân đối, đặt đầu mút còn lại ở phía thuận
                                    const sideA = new Array(T[0] - tx * 55, T[1] - ty * 55);
                                    const sideB = new Array(T[0] + tx * 68, T[1] + ty * 68);
                                    drawSeg(sideA, sideB, false);
                                    if (!P[otherL])
                                        P[otherL] = sideB;
                                    drawRightMark(T, P[O], P[otherL], 8);
                                }
                            });
                        }
                        // 3. Giải điểm nằm trên / trung điểm & hình chiếu vuông góc trên mọi đường thẳng đã dựng
                        for (const m of txt.matchAll(/(?:trung\s*điểm\s+([A-Z])\s+(?:của\s+)?([A-Z])([A-Z])|([A-Z])\s+(?:nằm\s+trên|thuộc)\s+(?:đoạn\s+|đường\s*thẳng\s+)?([A-Z])([A-Z]))/gi)) {
                            const pt = (m[1] || m[4] || '').toUpperCase(), e1 = (m[2] || m[5] || '').toUpperCase(), e2 = (m[3] || m[6] || '').toUpperCase();
                            if (pt && P[e1] && P[e2] && !P[pt]) {
                                const t = /trung\s*điểm/i.test(m[0]) ? 0.5 : 0.42;
                                P[pt] = new Array(P[e1][0] + (P[e2][0] - P[e1][0]) * t, P[e1][1] + (P[e2][1] - P[e1][1]) * t);
                            }
                        }
                        for (const m of txt.matchAll(/(?:kẻ|vẽ|hạ)\s+([A-Z])([A-Z])\s*(?:vuông\s*góc|⊥)\s*(?:với\s+)?([A-Z])([A-Z])/gi)) {
                            const fL = m[1].toUpperCase(), hL = m[2].toUpperCase(), b1 = m[3].toUpperCase(), b2 = m[4].toUpperCase();
                            if (P[fL] && P[b1] && P[b2]) {
                                const H = footPerp(P[fL], P[b1], P[b2]);
                                P[hL] = H;
                                drawSeg(P[fL], H, false);
                                drawRightMark(H, P[fL], P[b2], 8);
                            }
                        }
                        // 4. Vẽ hình tròn, tất cả các đoạn thẳng hợp lệ và gắn nhãn tự động tránh đè tâm
                        ctx.beginPath();
                        ctx.arc(cx, cy, r, 0, Math.PI * 2);
                        ctx.stroke();
                        rawLines.forEach(l => {
                            if (/[a-z]/.test(l.p2))
                                return;
                            const a = l.p1.toUpperCase(), b = l.p2.toUpperCase();
                            if (P[a] && P[b])
                                drawSeg(P[a], P[b], false);
                        });
                        renderAnglesFromText(P);
                        Object.entries(P).forEach(([lbl, pt]) => {
                            ctx.beginPath();
                            ctx.arc(pt[0], pt[1], 2.4, 0, Math.PI * 2);
                            ctx.fill();
                            if (lbl === O) {
                                ctx.fillText(lbl, pt[0] - 15, pt[1] - 5);
                                return;
                            }
                            const vx = pt[0] - cx, vy = pt[1] - cy, len = Math.hypot(vx, vy) || 1;
                            ctx.fillText(lbl, pt[0] + (vx / len) * 11 - 4, pt[1] + (vy / len) * 11 + 4);
                        });
                    }
                }
                attachGeneratedImageToQuestion(cvs.toDataURL('image/png'), label2D, ctx.__ops);
            };
            const autoBtn = bar.querySelector('#qcAdd2dBtn');
            const existingAutoCards = __qcGetAutoCards();
            if (autoBtn && existingAutoCards.length > 0 && window.__qcAutoGeoLive) {
                autoBtn.click();
            }
            return;
        }
        bar.style.display = 'none';
    }
    QCGeo.Recognition = Object.freeze({ update: updateGeoSuggestBar });
})(window);
//# sourceMappingURL=geo-recognition-engine.js.map