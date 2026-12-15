/* Quiz Craft – lightweight Canvas 2D projection viewer for 3D solids. */
(function (global) {
    'use strict';
    const QCGeo = global.QCGeo = global.QCGeo || {};
    const MODELS_3D = QCGeo.models3D = Object.assign({}, QCGeo.models3D || {});
    // Bổ sung các mô hình 3D mở rộng: Nón cụt, Chóp cụt, Trụ cụt, Bát diện đều
    (function registerExtended3DModels() {
        const mkCircleVerts = (r, y, n = 16) => Array.from({ length: n }, (_, i) => {
            const a = (i / n) * Math.PI * 2;
            return [r * Math.cos(a), y, r * Math.sin(a)];
        });
        const mkCircleEdges = (off, n = 16) => Array.from({ length: n }, (_, i) => [off + i, off + ((i + 1) % n)]);
        // 1. Hình nón cụt (đáy dưới R = 1.25, đáy trên r = 0.65, tâm O, O')
        const nSeg = 16;
        MODELS_3D.frustum_cone = {
            name: 'Hình nón cụt',
            verts: [[0, 1.05, 0], [0, -1.05, 0], ...mkCircleVerts(1.25, 1.05, nSeg), ...mkCircleVerts(0.65, -1.05, nSeg)],
            edges: [[0, 1], [0, 2], [1, 2 + nSeg],
                [2, 2 + nSeg], [2 + nSeg / 2, 2 + nSeg + nSeg / 2],
                ...mkCircleEdges(2, nSeg), ...mkCircleEdges(2 + nSeg, nSeg)
            ],
            defaultLabels: ['O', "O'", 'A', '', '', '', '', '', '', '', 'B', '', '', '', '', '', '', '', "A'", '', '', '', '', '', '', '', "B'"]
        };
        // 2. Hình trụ cụt (đáy dưới ngang, mặt cắt trên nghiêng)
        const topTiltVerts = mkCircleVerts(1.05, -0.95, nSeg).map(([x, y, z]) => [x, y - x * 0.42, z]);
        MODELS_3D.trunc_cyl = {
            name: 'Hình trụ cụt',
            verts: [[0, 1.05, 0], [0, -0.95, 0], ...mkCircleVerts(1.05, 1.05, nSeg), ...topTiltVerts],
            edges: [[0, 1], [2, 2 + nSeg], [2 + nSeg / 2, 2 + nSeg + nSeg / 2],
                ...mkCircleEdges(2, nSeg), ...mkCircleEdges(2 + nSeg, nSeg)
            ],
            defaultLabels: ['O', "O'", 'A', '', '', '', '', '', '', '', 'B', '', '', '', '', '', '', '', "A'", '', '', '', '', '', '', '', "B'"]
        };
        // 3. Hình chóp cụt tứ giác ABCD.A'B'C'D'
        MODELS_3D.frustum_quad = {
            name: 'Hình chóp cụt tứ giác',
            verts: [
                [-1.15, 1.0, 1.15], [1.15, 1.0, 1.15], [1.15, 1.0, -1.15], [-1.15, 1.0, -1.15],
                [-0.62, -1.0, 0.62], [0.62, -1.0, 0.62], [0.62, -1.0, -0.62], [-0.62, -1.0, -0.62]
            ],
            edges: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]],
            defaultLabels: ['A', 'B', 'C', 'D', "A'", "B'", "C'", "D'"]
        };
        // 4. Hình chóp cụt tam giác ABC.A'B'C'
        MODELS_3D.frustum_tri = {
            name: 'Hình chóp cụt tam giác',
            verts: [
                [0, 1.0, 1.3], [1.15, 1.0, -0.75], [-1.15, 1.0, -0.75],
                [0, -1.0, 0.68], [0.6, -1.0, -0.4], [-0.6, -1.0, -0.4]
            ],
            edges: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3], [0, 3], [1, 4], [2, 5]],
            defaultLabels: ['A', 'B', 'C', "A'", "B'", "C'"]
        };
        // 5. Khối bát diện đều SABCDS'
        MODELS_3D.octahedron = {
            name: 'Khối bát diện đều',
            verts: [[0, -1.35, 0], [-1.1, 0, 1.1], [1.1, 0, 1.1], [1.1, 0, -1.1], [-1.1, 0, -1.1], [0, 1.35, 0]],
            edges: [
                [0, 1], [0, 2], [0, 3], [0, 4], [5, 1], [5, 2], [5, 3], [5, 4],
                [1, 2], [2, 3], [3, 4], [4, 1]
            ],
            defaultLabels: ['S', 'A', 'B', 'C', 'D', "S'"]
        };
    })();
    function normalizeViewerConfig(config) {
        if (!config || typeof config !== 'object')
            return null;
        const source = String(config.rawText || config.title || '');
        const text = source.toLocaleLowerCase('vi');
        const base = String(config.base || '').replace(/[^a-z]/gi, '');
        const labelBase = source.match(/(?:hình\s*)?chóp\s+[A-Z]\s*\.\s*([A-Z]{3,4})\b/i);
        const labels = Array.isArray(config.labels) ? config.labels : [];
        const baseCount = base.length || (labelBase ? labelBase[1].length : Math.max(0, labels.filter(Boolean).length - 1));
        const legacyKind = String(config.kind || '').trim().toLowerCase();
        let type = String(config.type || legacyKind || '').trim().toLowerCase();
        if (type === 'pyramid' || type === 'tetra' || type === 'tetrahedron') {
            type = baseCount === 4 || /chóp\s*tứ\s*giác/.test(text) ? 'pyramid_quad' : 'pyramid_tri';
        }
        else if (type === 'prism' || type === 'triangular_prism')
            type = 'prism_tri';
        else if (type === 'frustum' || type === 'truncated_pyramid')
            type = /tam\s*giác/.test(text) ? 'frustum_tri' : 'frustum_quad';
        if (!MODELS_3D[type] && MODELS_3D[legacyKind])
            type = legacyKind;
        if (!MODELS_3D[type]) {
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
        }
        return MODELS_3D[type] ? Object.assign({}, config, { type }) : null;
    }
    window.__qcMount3DViewer = function (hostEl, cfg) {
        cfg = normalizeViewerConfig(cfg);
        const model = MODELS_3D[cfg && cfg.type];
        if (!hostEl || !model) {
            if (hostEl)
                hostEl.dataset.qc3dError = 'unsupported-model';
            return false;
        }
        delete hostEl.dataset.qc3dError;
        hostEl.innerHTML = '';
        const box = document.createElement('div');
        box.style.cssText = 'margin:6px 0;padding:6px;border-radius:10px;border:1px solid #38bdf8;background:#0b1120;display:inline-block;user-select:none;touch-action:none';
        const cvs = document.createElement('canvas');
        cvs.width = 180;
        cvs.height = 138;
        cvs.style.cssText = 'display:block;border-radius:7px;background:#ffffff;cursor:grab';
        const foot = document.createElement('div');
        foot.style.cssText = 'margin-top:4px;display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:10px;font-weight:750;color:#7dd3fc';
        const tip = document.createElement('span');
        tip.textContent = '🧊 ' + (cfg.title || model.name);
        const zoomBtn = document.createElement('button');
        zoomBtn.type = 'button';
        zoomBtn.textContent = '🔍 Phóng to';
        zoomBtn.style.cssText = 'padding:2px 6px;border-radius:6px;border:1px solid #38bdf8;background:#0f172a;color:#7dd3fc;font-size:10px;font-weight:700;cursor:pointer';
        zoomBtn.onclick = (ev) => {
            ev.stopPropagation();
            const ov = document.createElement('div');
            ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,.82);display:flex;align-items:center;justify-content:center;padding:16px';
            const card = document.createElement('div');
            card.style.cssText = 'background:#0f172a;border:1px solid #38bdf8;border-radius:14px;padding:12px;text-align:center';
            const bigSlot = document.createElement('div');
            const closeBtn = document.createElement('button');
            closeBtn.type = 'button';
            closeBtn.textContent = '✕ Đóng';
            closeBtn.style.cssText = 'margin-top:8px;padding:5px 14px;border-radius:8px;border:0;background:#ef4444;color:#fff;font-weight:700;cursor:pointer';
            closeBtn.onclick = () => ov.remove();
            ov.onclick = (e) => { if (e.target === ov)
                ov.remove(); };
            card.append(bigSlot, closeBtn);
            ov.append(card);
            document.body.append(ov);
            window.__qcMount3DViewer(bigSlot, Object.assign({}, cfg, { _big: true }));
        };
        if (cfg._big) {
            cvs.width = 340;
            cvs.height = 260;
            zoomBtn.style.display = 'none';
        }
        foot.append(tip, zoomBtn);
        box.append(cvs, foot);
        hostEl.append(box);
        const FACES_MAP = {
            cube: [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]],
            box_rect: [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]],
            frustum_quad: [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]],
            pyramid_quad: [[1, 2, 3, 4], [0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1]],
            pyramid_tri: [[1, 2, 3], [0, 1, 2], [0, 2, 3], [0, 3, 1]],
            prism_tri: [[0, 1, 2], [3, 4, 5], [0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5]],
            frustum_tri: [[0, 1, 2], [3, 4, 5], [0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5]],
            octahedron: [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [5, 2, 1], [5, 3, 2], [5, 4, 3], [5, 1, 4]]
        };
        // Ma trận xoay 3x3 theo hệ tọa độ màn hình (kéo hướng nào mặt trước đi đúng hướng đó)
        let rotMat = new Array(1, 0, 0, 0, 1, 0, 0, 0, 1);
        const applyScreenRot = (ax, ay) => {
            const cY = Math.cos(ay), sY = Math.sin(ay), cX = Math.cos(ax), sX = Math.sin(ax);
            const m = rotMat;
            const r00 = cY * m[0] + sY * m[6], r01 = cY * m[1] + sY * m[7], r02 = cY * m[2] + sY * m[8];
            const r20 = -sY * m[0] + cY * m[6], r21 = -sY * m[1] + cY * m[7], r22 = -sY * m[2] + cY * m[8];
            const n10 = cX * m[3] - sX * r20, n11 = cX * m[4] - sX * r21, n12 = cX * m[5] - sX * r22;
            const n20 = sX * m[3] + cX * r20, n21 = sX * m[4] + cX * r21, n22 = sX * m[5] + cX * r22;
            rotMat = new Array(r00, r01, r02, n10, n11, n12, n20, n21, n22);
        };
        applyScreenRot(-0.35, -0.55);
        const projectPoint = ([x, y, z], sc) => {
            const m = rotMat;
            const x1 = m[0] * x + m[1] * y + m[2] * z;
            const y2 = m[3] * x + m[4] * y + m[5] * z;
            const z2 = m[6] * x + m[7] * y + m[8] * z;
            const f = sc / (4.4 + z2);
            return { x: cvs.width / 2 + x1 * f * 1.25, y: cvs.height / 2 + y2 * f * 1.25, z: z2, rot: new Array(x1, y2, z2) };
        };
        let zoomMult = 1.0, dragging = false, lx = 0, ly = 0;
        const ctx = cvs.getContext('2d');
        const labels = cfg.labels || model.defaultLabels;
        const draw = () => {
            const scaleBase = (cfg._big ? 210 : 112) * zoomMult;
            ctx.clearRect(0, 0, cvs.width, cvs.height);
            const projFull = model.verts.map(v => projectPoint(v, scaleBase));
            const rotV = projFull.map(p => p.rot);
            const proj = projFull.map(p => ({ x: p.x, y: p.y, z: p.z }));
            const faces = FACES_MAP[cfg.type];
            let faceVis = [];
            if (faces) {
                faceVis = faces.map(fIdx => {
                    const p0 = rotV[fIdx[0]], p1 = rotV[fIdx[1]], p2 = rotV[fIdx[2]];
                    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
                    const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
                    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
                    if (nx * p0[0] + ny * p0[1] + nz * p0[2] < 0) {
                        nx = -nx;
                        ny = -ny;
                        nz = -nz;
                    }
                    return (nx * (-p0[0]) + ny * (-p0[1]) + nz * (-4.4 - p0[2])) > 0;
                });
            }
            ctx.lineWidth = cfg._big ? 2.2 : 1.7;
            ctx.strokeStyle = '#0f172a';
            ctx.fillStyle = '#0f172a';
            ctx.font = cfg._big ? 'bold 15px Arial' : 'bold 11.5px Arial';
            // Dựng bảng tra cứu tọa độ 3D động cho tất cả các đỉnh + các điểm phát sinh (trung điểm, tâm đáy...)
            const dynVerts = model.verts.map(v => [...v]);
            const dynProj = proj.map(p => ({ ...p }));
            const dynLabels = [...labels];
            const vMap = {};
            dynLabels.forEach((lb, idx) => { if (lb)
                vMap[lb.toUpperCase()] = idx; });
            const addDynPoint = (name, x, y, z) => {
                const up = name.toUpperCase();
                if (vMap[up] !== undefined)
                    return vMap[up];
                const pr = projectPoint([x, y, z], scaleBase);
                const idx = dynVerts.length;
                dynVerts.push([x, y, z]);
                dynProj.push({ x: pr.x, y: pr.y, z: pr.z });
                dynLabels.push(name);
                vMap[up] = idx;
                return idx;
            };
            const rTxt = cfg.rawText || '';
            const extraLines = [];
            // 1. Tự tính các điểm phát sinh trên mô hình 3D (trung điểm, điểm trên cạnh, nằm giữa hình, nằm trong/ngoài hình)
            const extraPointIdx = [];
            for (const m of rTxt.matchAll(/(?:trung\s*điểm\s+([A-Z]'?)\s+(?:của\s+)?([A-Z]'?)([A-Z]'?)|([A-Z]'?)\s+(?:nằm\s+trên|thuộc)\s+(?:cạnh\s+|đoạn\s+)?([A-Z]'?)([A-Z]'?))/gi)) {
                const ptL = (m[1] || m[4] || '').toUpperCase();
                const aL = (m[2] || m[5] || '').toUpperCase(), bL = (m[3] || m[6] || '').toUpperCase();
                if (ptL && vMap[aL] !== undefined && vMap[bL] !== undefined) {
                    const va = dynVerts[vMap[aL]], vb = dynVerts[vMap[bL]];
                    const t = /trung\s*điểm/i.test(m[0]) ? 0.5 : 0.4;
                    extraPointIdx.push(addDynPoint(ptL, va[0] + (vb[0] - va[0]) * t, va[1] + (vb[1] - va[1]) * t, va[2] + (vb[2] - va[2]) * t));
                }
            }
            // Điểm nằm giữa hình / tâm hình / trong hình (VD: "điểm M nằm giữa hình", "tâm O của hình hộp")
            for (const mIn of rTxt.matchAll(/(?:điểm\s+|tâm\s+)?([A-Z]'?)\s+(?:là\s+điểm\s+(?:bất\s*kì\s+|bất\s*kỳ\s+)?)?(?:nằm\s+)?(?:ở\s+)?(?:giữa|tâm|bên\s*trong|trong)\s+(?:của\s+)?(?:hình|khối)/gi)) {
                const ptL = mIn[1].toUpperCase();
                if (vMap[ptL] === undefined) {
                    const isExactCenter = /giữa|tâm/i.test(mIn[0]);
                    extraPointIdx.push(addDynPoint(ptL, isExactCenter ? 0 : 0.25, isExactCenter ? 0 : 0.15, isExactCenter ? 0 : -0.2));
                }
            }
            // Điểm nằm ngoài hình / lơ lửng bên ngoài (tự tính khoảng cách nếu có điều kiện như "KA = 2 lần AB")
            let outSlot = 0;
            for (const mOut of rTxt.matchAll(/(?:điểm\s+)?([A-Z]'?)\s+(?:là\s+điểm\s+(?:bất\s*kì\s+|bất\s*kỳ\s+)?)?(?:nằm\s+)?(?:ở\s+)?(?:bên\s*)?ngoài\s+(?:của\s+)?(?:hình|khối)/gi)) {
                const ptL = mOut[1].toUpperCase();
                if (vMap[ptL] === undefined) {
                    let ox = outSlot % 2 === 0 ? 1.85 : -1.85;
                    let oy = -0.85 + outSlot * 0.45;
                    let oz = 0.25;
                    const mRel = rTxt.match(new RegExp('\\b(?:' + ptL + '([A-Z]\'?)|([A-Z]\'?)' + ptL + ')\\b[^.?!]{0,45}?(?:bằng|=)\\s*(\\d+(?:[.,]\\d+)?)(?:\\s*\\/\\s*(\\d+(?:[.,]\\d+)?))?\\s*(?:lần\\s*)?(?:khoảng\\s*cách\\s*|độ\\s*dài\\s*)?([A-Z]\'?)([A-Z]\'?)', 'i'));
                    if (mRel) {
                        const anchorL = (mRel[1] || mRel[2] || '').toUpperCase();
                        const ref1L = (mRel[5] || '').toUpperCase(), ref2L = (mRel[6] || '').toUpperCase();
                        const kMult = parseFloat(mRel[3].replace(',', '.')) / (mRel[4] ? parseFloat(mRel[4].replace(',', '.')) : 1);
                        if (vMap[anchorL] !== undefined && vMap[ref1L] !== undefined && vMap[ref2L] !== undefined && kMult > 0) {
                            const va = dynVerts[vMap[anchorL]], vr1 = dynVerts[vMap[ref1L]], vr2 = dynVerts[vMap[ref2L]];
                            const refLen = Math.hypot(vr2[0] - vr1[0], vr2[1] - vr1[1], vr2[2] - vr1[2]) || 1.5;
                            const targetLen = Math.min(2.6, Math.max(0.6, kMult * refLen * 0.62));
                            const dirLen = Math.hypot(va[0], va[1], va[2]) || 1;
                            ox = va[0] + (va[0] / dirLen) * targetLen;
                            oy = va[1] + (va[1] / dirLen) * targetLen * 0.7;
                            oz = va[2] + (va[2] / dirLen) * targetLen;
                        }
                    }
                    outSlot++;
                    extraPointIdx.push(addDynPoint(ptL, ox, oy, oz));
                }
            }
            // Tự động thu phóng lại toàn bộ hình 3D nếu có điểm ngoài khối vượt khung
            if (outSlot > 0) {
                const fitScale = scaleBase * 0.76;
                dynVerts.forEach((v, idx) => {
                    const pr = projectPoint(v, fitScale);
                    dynProj[idx] = { x: pr.x, y: pr.y, z: pr.z };
                });
            }
            // Chấm tròn nhỏ đánh dấu các điểm phát sinh M, K... để nhìn rõ trên không gian 3D
            extraPointIdx.forEach(idx => {
                const dp = dynProj[idx];
                if (!dp)
                    return;
                ctx.save();
                ctx.fillStyle = '#0284c7';
                ctx.beginPath();
                ctx.arc(dp.x, dp.y, cfg._big ? 3.2 : 2.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            });
            // Đường cao hình chóp (VD: "đường cao SH" hoặc "SO vuông góc với đáy")
            const mAlt3D = rTxt.match(/(?:đường\s*cao\s+([A-Z])([A-Z])|([A-Z])([A-Z])\s*(?:vuông\s*góc|⊥)\s*(?:với\s+)?(?:mặt\s*phẳng\s*)?(?:đáy|\([A-Z]{3,4}\)))/i);
            if (mAlt3D && (cfg.type === 'pyramid_quad' || cfg.type === 'pyramid_tri')) {
                const topL = (mAlt3D[1] || mAlt3D[3] || '').toUpperCase();
                const footL = (mAlt3D[2] || mAlt3D[4] || '').toUpperCase();
                if (vMap[topL] === 0 && footL) {
                    const fIdx = addDynPoint(footL, 0, 0.95, 0);
                    extraLines.push([0, fIdx, true]);
                }
            }
            // Nối liệt kê nhiều đoạn thẳng cùng lúc (hỗ trợ cả chữ thường như "nối ka", "nối BH và AG")
            for (const jm of rTxt.matchAll(/(?:nối|đường\s*chéo|đoạn(?:\s*thẳng)?|kẻ|vẽ)\s+((?:[A-Za-z]'?[A-Za-z]'?(?:\s*(?:,|và|&)\s*)?)+)/gi)) {
                for (const seg of jm[1].matchAll(/([A-Za-z]'?)([A-Za-z]'?)/g)) {
                    const ia = vMap[seg[1].toUpperCase()], ib = vMap[seg[2].toUpperCase()];
                    if (ia !== undefined && ib !== undefined && ia !== ib)
                        extraLines.push([ia, ib, true]);
                }
            }
            ctx.lineWidth = cfg._big ? 2.2 : 1.7;
            ctx.strokeStyle = '#0f172a';
            ctx.fillStyle = '#0f172a';
            ctx.font = cfg._big ? 'bold 15px Arial' : 'bold 11.5px Arial';
            model.edges.forEach(([a, b]) => {
                let isHidden = false;
                if (faces) {
                    const adj = faces.map((f, idx) => (f.includes(a) && f.includes(b)) ? faceVis[idx] : null).filter(v => v !== null);
                    isHidden = adj.length > 0 && adj.every(v => !v);
                }
                else {
                    const midZ = (rotV[a][2] + rotV[b][2]) / 2;
                    isHidden = midZ > 0.15 || (labels[a] === 'O' || labels[b] === 'O' || labels[a] === "O'" || labels[b] === "O'");
                }
                ctx.save();
                if (isHidden)
                    ctx.setLineDash([4, 4]);
                ctx.beginPath();
                ctx.moveTo(dynProj[a].x, dynProj[a].y);
                ctx.lineTo(dynProj[b].x, dynProj[b].y);
                ctx.stroke();
                ctx.restore();
            });
            // Vẽ các đoạn thẳng nối thêm bên trong hình không gian (màu xanh đậm nét đứt xoay theo 360°)
            extraLines.forEach(([a, b, dashed]) => {
                ctx.save();
                ctx.strokeStyle = '#0284c7';
                ctx.lineWidth = cfg._big ? 2.0 : 1.6;
                if (dashed)
                    ctx.setLineDash([4, 3]);
                ctx.beginPath();
                ctx.moveTo(dynProj[a].x, dynProj[a].y);
                ctx.lineTo(dynProj[b].x, dynProj[b].y);
                ctx.stroke();
                ctx.restore();
            });
            dynProj.forEach((p, i) => {
                if (!dynLabels[i])
                    return;
                const dx = p.x < cvs.width / 2 ? -13 : 5;
                const dy = p.y < cvs.height / 2 ? -4 : 11;
                ctx.fillText(dynLabels[i], p.x + dx, p.y + dy);
            });
        };
        cvs.addEventListener('wheel', e => {
            e.preventDefault();
            e.stopPropagation();
            const step = e.deltaY < 0 ? 1.1 : 0.9;
            zoomMult = Math.max(0.45, Math.min(2.6, zoomMult * step));
            draw();
        }, { passive: false });
        cvs.addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; ly = e.clientY; cvs.style.cursor = 'grabbing'; cvs.setPointerCapture(e.pointerId); });
        cvs.addEventListener('pointermove', e => {
            if (!dragging)
                return;
            const dx = (e.clientX - lx) * 0.015;
            const dy = (e.clientY - ly) * 0.015;
            applyScreenRot(dy, -dx);
            lx = e.clientX;
            ly = e.clientY;
            draw();
        });
        const stop = () => { dragging = false; cvs.style.cursor = 'grab'; };
        cvs.addEventListener('pointerup', stop);
        cvs.addEventListener('pointercancel', stop);
        draw();
    };
    QCGeo.Renderers = QCGeo.Renderers || {};
    QCGeo.Renderers.normalizeViewerConfig = normalizeViewerConfig;
    QCGeo.Renderers.mount3DViewer = global.__qcMount3DViewer;
})(window);
//# sourceMappingURL=geo-3d-viewer.js.map