/* Quiz Craft – shared geometry helpers and a safe mathematical expression parser. */
(function (global) {
    'use strict';
    const QCGeo = global.QCGeo = global.QCGeo || {};
    const clamp = (value, min, max) => Math.max(min, Math.min(max, Number(value) || 0));
    const toNumber = (value, fallback = 0) => {
        const n = Number(String(value ?? '').trim().replace(',', '.'));
        return Number.isFinite(n) ? n : fallback;
    };
    const normalizeText = value => String(value ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
    function fitCanvas(canvas, width, height, pixelRatio) {
        if (!canvas)
            return null;
        const ratio = Math.max(1, Math.min(3, Number(pixelRatio) || global.devicePixelRatio || 1));
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        if (canvas.style) {
            canvas.style.width = width + 'px';
            canvas.style.height = height + 'px';
        }
        const ctx = canvas.getContext('2d');
        if (ctx && ratio !== 1)
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        return ctx;
    }
    function clearCanvas(ctx, width, height, color) {
        if (!ctx)
            return;
        ctx.clearRect(0, 0, width, height);
        if (color) {
            ctx.save();
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, width, height);
            ctx.restore();
        }
    }
    function drawArrow(ctx, x1, y1, x2, y2, head = 7) {
        const angle = Math.atan2(y2 - y1, x2 - x1);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6));
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6));
        ctx.stroke();
    }
    function drawGrid(ctx, width, height, step = 24, color = '#e2e8f0') {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x <= width; x += step) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
        }
        for (let y = 0; y <= height; y += step) {
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
        }
        ctx.stroke();
        ctx.restore();
    }
    function drawRightAngle(ctx, origin, pointA, pointB, size = 8) {
        const ax = pointA[0] - origin[0], ay = pointA[1] - origin[1];
        const bx = pointB[0] - origin[0], by = pointB[1] - origin[1];
        const al = Math.hypot(ax, ay) || 1, bl = Math.hypot(bx, by) || 1;
        const ux = ax / al, uy = ay / al, vx = bx / bl, vy = by / bl;
        ctx.beginPath();
        ctx.moveTo(origin[0] + ux * size, origin[1] + uy * size);
        ctx.lineTo(origin[0] + ux * size + vx * size, origin[1] + uy * size + vy * size);
        ctx.lineTo(origin[0] + vx * size, origin[1] + vy * size);
        ctx.stroke();
    }
    function drawPoint(ctx, x, y, label, dx = 6, dy = -6) {
        ctx.beginPath();
        ctx.arc(x, y, 2.8, 0, Math.PI * 2);
        ctx.fill();
        if (label)
            ctx.fillText(String(label), x + dx, y + dy);
    }
    function drawAxes(ctx, width, height, originX = width / 2, originY = height / 2, step = 24) {
        drawGrid(ctx, width, height, step);
        ctx.save();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.5;
        drawArrow(ctx, 10, originY, width - 10, originY);
        drawArrow(ctx, originX, height - 10, originX, 10);
        ctx.fillStyle = '#0f172a';
        ctx.font = '12px Arial';
        ctx.fillText('x', width - 13, originY - 7);
        ctx.fillText('y', originX + 7, 15);
        ctx.fillText('O', originX - 13, originY + 14);
        ctx.restore();
    }
    const FUNCTIONS = Object.freeze({
        sin: Math.sin, cos: Math.cos, tan: Math.tan,
        abs: Math.abs, sqrt: Math.sqrt, log: Math.log10 || (x => Math.log(x) / Math.LN10),
        ln: Math.log, exp: Math.exp
    });
    function tokenizeExpression(raw) {
        const source = String(raw ?? '').trim().replace(/,/g, '.').replace(/−/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/')
            .replace(/√\s*(\d+(?:\.\d+)?|\([^)]*\))/g, 'sqrt($1)')
            .replace(/căn\s*(\d+(?:\.\d+)?|\([^)]*\))/gi, 'sqrt($1)');
        const tokens = [];
        const re = /\s*(?:(\d+(?:\.\d*)?|\.\d+)|([a-zA-Z]+)|(\*\*|[+\-*/^(),]))/gy;
        let pos = 0;
        while (pos < source.length) {
            re.lastIndex = pos;
            const match = re.exec(source);
            if (!match)
                return null;
            pos = re.lastIndex;
            if (match[1])
                tokens.push({ type: 'number', value: Number(match[1]) });
            else if (match[2]) {
                const name = match[2].toLowerCase();
                if (name === 'x')
                    tokens.push({ type: 'x', value: 'x' });
                else if (name === 'pi')
                    tokens.push({ type: 'number', value: Math.PI });
                else if (Object.prototype.hasOwnProperty.call(FUNCTIONS, name))
                    tokens.push({ type: 'function', value: name });
                else
                    return null;
            }
            else if (match[3])
                tokens.push({ type: 'symbol', value: match[3] === '**' ? '^' : match[3] });
        }
        // Allow common textbook shorthand: 2x, 3(x+1), (x+1)(x-1), 2sin(x).
        const expanded = [];
        const endsValue = t => t && (t.type === 'number' || t.type === 'x' || (t.type === 'symbol' && t.value === ')'));
        const startsValue = t => t && (t.type === 'number' || t.type === 'x' || t.type === 'function' || (t.type === 'symbol' && t.value === '('));
        for (let i = 0; i < tokens.length; i++) {
            const current = tokens[i];
            const previous = expanded[expanded.length - 1];
            if (endsValue(previous) && startsValue(current))
                expanded.push({ type: 'symbol', value: '*' });
            expanded.push(current);
        }
        return expanded;
    }
    function compileMathExpr(raw) {
        const tokens = tokenizeExpression(raw);
        if (!tokens || !tokens.length)
            return null;
        let index = 0;
        const peek = value => tokens[index] && tokens[index].value === value;
        const take = () => tokens[index++];
        function primary() {
            const token = take();
            if (!token)
                throw new Error('Thiếu toán hạng');
            if (token.type === 'number')
                return () => token.value;
            if (token.type === 'x')
                return x => x;
            if (token.type === 'symbol' && token.value === '(') {
                const nested = expression();
                if (!peek(')'))
                    throw new Error('Thiếu dấu đóng ngoặc');
                take();
                return nested;
            }
            if (token.type === 'function') {
                if (!peek('('))
                    throw new Error('Hàm số cần dấu ngoặc');
                take();
                const arg = expression();
                if (!peek(')'))
                    throw new Error('Thiếu dấu đóng ngoặc của hàm');
                take();
                return x => FUNCTIONS[token.value](arg(x));
            }
            throw new Error('Biểu thức không hợp lệ');
        }
        function power() {
            const left = primary();
            if (peek('^')) {
                take();
                const right = unary();
                return x => Math.pow(left(x), right(x));
            }
            return left;
        }
        function unary() {
            if (peek('+')) {
                take();
                return unary();
            }
            if (peek('-')) {
                take();
                const value = unary();
                return x => -value(x);
            }
            return power();
        }
        function term() {
            let left = unary();
            while (peek('*') || peek('/')) {
                const op = take().value;
                const right = unary();
                const prev = left;
                left = op === '*' ? x => prev(x) * right(x) : x => prev(x) / right(x);
            }
            return left;
        }
        function expression() {
            let left = term();
            while (peek('+') || peek('-')) {
                const op = take().value;
                const right = term();
                const prev = left;
                left = op === '+' ? x => prev(x) + right(x) : x => prev(x) - right(x);
            }
            return left;
        }
        try {
            const evaluator = expression();
            if (index !== tokens.length)
                return null;
            const test = evaluator(1);
            return typeof test === 'number' ? evaluator : null;
        }
        catch (_) {
            return null;
        }
    }
    QCGeo.Math = Object.freeze({
        clamp, toNumber, normalizeText, fitCanvas, clearCanvas,
        drawArrow, drawGrid, drawRightAngle, drawPoint, drawAxes,
        tokenizeExpression, compileMathExpr
    });
})(window);
//# sourceMappingURL=geo-math-utils.js.map