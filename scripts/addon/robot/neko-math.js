/* Neko-Orb — bộ giải toán nhẹ, không tải mô hình và không dùng eval/Function.
 * Hỗ trợ số học, phương trình đa thức một ẩn đến bậc hai và một số bài toán mẫu.
 */
(function (global) {
  'use strict';

  const EPS = 1e-10;
  const cleanPoly = p => {
    const out = [Number(p[0] || 0), Number(p[1] || 0), Number(p[2] || 0)];
    for (let i = 0; i < 3; i++) if (Math.abs(out[i]) < EPS) out[i] = 0;
    return out;
  };
  const degree = p => p[2] !== 0 ? 2 : p[1] !== 0 ? 1 : 0;
  const fmt = n => {
    if (!Number.isFinite(n)) return String(n);
    const rounded = Math.abs(n) < EPS ? 0 : Number(n.toFixed(8));
    return rounded.toLocaleString('vi-VN', { maximumFractionDigits: 8 });
  };
  function formatPolynomial(p) {
    const terms = [];
    for (let power = 2; power >= 0; power--) {
      const coefficient = p[power] || 0;
      if (Math.abs(coefficient) < EPS) continue;
      const magnitude = Math.abs(coefficient);
      const variable = power === 2 ? 'x²' : power === 1 ? 'x' : '';
      const body = variable ? `${Math.abs(magnitude - 1) < EPS ? '' : fmt(magnitude)}${variable}` : fmt(magnitude);
      if (!terms.length) terms.push(`${coefficient < 0 ? '-' : ''}${body}`);
      else terms.push(`${coefficient < 0 ? '−' : '+'} ${body}`);
    }
    return terms.join(' ') || '0';
  }
  const add = (a, b) => cleanPoly([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
  const sub = (a, b) => cleanPoly([a[0] - b[0], a[1] - b[1], a[2] - b[2]]);
  const scale = (a, k) => cleanPoly(a.map(v => v * k));

  function multiply(a, b) {
    const c = [0, 0, 0, 0, 0];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) c[i + j] += a[i] * b[j];
    if (Math.abs(c[3]) > EPS || Math.abs(c[4]) > EPS) throw new Error('Chỉ hỗ trợ phương trình đến bậc hai.');
    return cleanPoly(c.slice(0, 3));
  }

  function normalizeMath(raw) {
    let s = String(raw || '').trim().toLowerCase();
    // Bỏ lời dẫn trước khi đổi dấu hai chấm thành phép chia.
    s = s.replace(/^(?:hãy\s+)?(?:giải\s+(?:phương\s+trình\s*)?|giải\s+|tính\s+|tìm\s+(?:x|ẩn\s*x)\s*[:：]?\s*|cho\s+hỏi\s+|giá\s+trị\s+của\s+)/i, '');
    s = s.replace(/^bậc\s+(?:nhất|hai)\s*[:：]?\s*/i, '').replace(/^pt\s*[:：]?\s*/i, '');
    s = s.replace(/[−–—]/g, '-').replace(/[×·⋅]/g, '*').replace(/[÷:]/g, '/');
    s = s.replace(/²/g, '^2').replace(/³/g, '^3');
    s = s.replace(/√\s*(\d+(?:[.,]\d+)?|\([^)]*\))/g, 'sqrt($1)');
    s = s.replace(/\bcăn(?:\s+bậc hai)?\s+(?:của\s+)?(\d+(?:[.,]\d+)?|\([^)]*\))/g, 'sqrt($1)');
    s = s.replace(/\bnhân\b/g, '*').replace(/\bcộng\b/g, '+').replace(/\btrừ\b/g, '-').replace(/\bchia\b/g, '/').replace(/\bmũ\b/g, '^');
    s = s.replace(/(\d),(\d)/g, '$1.$2');
    s = s.replace(/(\d)\s+x\s+(\d)/gi, '$1*$2');
    s = s.replace(/\s*(?:là\s*)?(?:bao\s+nhiêu|bằng\s+mấy|mấy)\s*[?.!]*$/i, '');
    return s.replace(/[?.!;]+$/g, '').trim();
  }

  function tokenize(source) {
    const tokens = [];
    let i = 0;
    while (i < source.length) {
      if (/\s/.test(source[i])) { i++; continue; }
      const rest = source.slice(i);
      const number = rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)/);
      if (number) { tokens.push({ type: 'number', value: Number(number[0]) }); i += number[0].length; continue; }
      const sqrt = rest.match(/^sqrt\b/);
      if (sqrt) { tokens.push({ type: 'sqrt', value: 'sqrt' }); i += sqrt[0].length; continue; }
      const ch = source[i];
      if (/[xX]/.test(ch)) { tokens.push({ type: 'x', value: 'x' }); i++; continue; }
      if ('+-*/^()='.includes(ch)) { tokens.push({ type: ch, value: ch }); i++; continue; }
      return null;
    }
    // Nhân ngầm: 2x, 3(x+1), (x+1)(x-1).
    const out = [];
    for (let j = 0; j < tokens.length; j++) {
      const current = tokens[j], previous = out[out.length - 1];
      if (previous && ['number', 'x', ')'].includes(previous.type) && ['x', '(', 'sqrt'].includes(current.type)) out.push({ type: '*', value: '*' });
      if (previous && previous.type === ')' && current.type === 'number') out.push({ type: '*', value: '*' });
      out.push(current);
    }
    return out;
  }

  function parsePolynomial(source) {
    const tokens = tokenize(source);
    if (!tokens || !tokens.length || tokens.some(t => t.type === '=')) return null;
    let at = 0;
    const peek = () => tokens[at]?.type;
    const take = type => { if (peek() !== type) return false; at++; return true; };

    function expression() {
      let left = term();
      while (peek() === '+' || peek() === '-') {
        const op = tokens[at++].type, right = term();
        left = op === '+' ? add(left, right) : sub(left, right);
      }
      return left;
    }
    function term() {
      let left = unary();
      while (peek() === '*' || peek() === '/') {
        const op = tokens[at++].type, right = unary();
        if (op === '*') left = multiply(left, right);
        else {
          if (degree(right) !== 0 || Math.abs(right[0]) < EPS) throw new Error('Không thể chia cho biểu thức chứa ẩn hoặc chia cho 0.');
          left = scale(left, 1 / right[0]);
        }
      }
      return left;
    }
    function unary() {
      if (take('+')) return unary();
      if (take('-')) return scale(unary(), -1);
      return power();
    }
    function power() {
      let base = primary();
      if (take('^')) {
        const exponent = unary();
        if (degree(exponent) !== 0 || !Number.isInteger(exponent[0]) || exponent[0] < 0 || exponent[0] > 12) throw new Error('Chỉ hỗ trợ số mũ nguyên từ 0 đến 12.');
        const n = exponent[0];
        if (degree(base) > 0 && n > 2) throw new Error('Phương trình chỉ hỗ trợ ẩn đến bậc hai.');
        if (n === 0) return [1, 0, 0];
        if (n > 1) {
          let powered = base;
          for (let i = 1; i < n; i++) powered = multiply(powered, base);
          base = powered;
        }
      }
      return base;
    }
    function primary() {
      if (take('(')) {
        const value = expression();
        if (!take(')')) throw new Error('Thiếu dấu đóng ngoặc.');
        return value;
      }
      if (take('sqrt')) {
        if (!take('(')) throw new Error('Hãy viết căn dưới dạng sqrt(...).');
        const value = expression();
        if (!take(')') || degree(value) !== 0 || value[0] < 0) throw new Error('Căn bậc hai hiện chỉ hỗ trợ số không âm.');
        return [Math.sqrt(value[0]), 0, 0];
      }
      const token = tokens[at++];
      if (!token) throw new Error('Biểu thức chưa hoàn chỉnh.');
      if (token.type === 'number') return [token.value, 0, 0];
      if (token.type === 'x') return [0, 1, 0];
      throw new Error('Biểu thức không hợp lệ.');
    }

    const result = expression();
    if (at !== tokens.length) throw new Error('Còn ký tự chưa được xử lý.');
    return cleanPoly(result);
  }

  function solveEquation(raw) {
    const equal = raw.indexOf('=');
    if (equal < 0 || raw.indexOf('=', equal + 1) >= 0) return null;
    const leftText = raw.slice(0, equal).trim();
    const rightText = raw.slice(equal + 1).trim();
    if (!leftText || !rightText || !/[xX]/.test(leftText + rightText)) return null;
    try {
      const left = parsePolynomial(leftText), right = parsePolynomial(rightText);
      if (!left || !right) return null;
      const p = sub(left, right), a = p[2], b = p[1], c = p[0];
      const steps = [`Chuyển vế, thu gọn: **${formatPolynomial(p)} = 0**.`];
      if (Math.abs(a) < EPS && Math.abs(b) < EPS) {
        return { kind: 'equation', text: Math.abs(c) < EPS ? `Phương trình đúng với mọi số thực.\n\n${steps[0]}` : `Phương trình vô nghiệm vì hai vế rút gọn thành hai giá trị khác nhau.\n\n${steps[0]}` };
      }
      if (Math.abs(a) < EPS) {
        const x = -c / b;
        const lhs = `${fmt(b)}x`;
        const rhs = fmt(-c);
        return { kind: 'equation', text: `**Nghiệm: x = ${fmt(x)}**\n\n${steps[0]}\nSuy ra **${lhs} = ${rhs}**, nên **x = ${fmt(x)}**.` };
      }
      const delta = b * b - 4 * a * c;
      steps.push(`Tính biệt thức: **Δ = b² − 4ac = ${fmt(delta)}**.`);
      if (delta < -EPS) return { kind: 'equation', text: `**Phương trình không có nghiệm thực.**\n\n${steps.join('\n')}` };
      if (Math.abs(delta) <= EPS) {
        const x = -b / (2 * a);
        steps.push(`Vì Δ = 0, phương trình có nghiệm kép **x = −b/(2a) = ${fmt(x)}**.`);
        return { kind: 'equation', text: `**Nghiệm kép: x₁ = x₂ = ${fmt(x)}**\n\n${steps.join('\n')}` };
      }
      const root = Math.sqrt(delta), x1 = (-b - root) / (2 * a), x2 = (-b + root) / (2 * a);
      steps.push(`Áp dụng công thức nghiệm: **x₁ = ${fmt(x1)}**, **x₂ = ${fmt(x2)}**.`);
      return { kind: 'equation', text: `**Hai nghiệm: x₁ = ${fmt(x1)}; x₂ = ${fmt(x2)}**\n\n${steps.join('\n')}` };
    } catch (error) {
      return { kind: 'unsupported', text: `Neko chưa giải được dạng phương trình này: ${error.message} Hiện bộ giải hỗ trợ phương trình một ẩn đến bậc hai, với phép cộng, trừ, nhân, chia cho hằng số và ngoặc.` };
    }
  }

  function solveSpecial(raw) {
    let m = raw.match(/(?:tổng\s*(?:các\s*số\s*)?từ\s*1\s*đến|tổng\s*1\s*đến)\s*(\d+)/i);
    if (m) {
      const n = Number(m[1]);
      if (n >= 0 && n <= 1e9) return { kind: 'word-problem', text: `Dùng công thức tổng ${n} số tự nhiên đầu tiên: **S = n(n + 1)/2**.\nThay số: **S = ${n} × ${n + 1} / 2 = ${fmt(n * (n + 1) / 2)}**.` };
    }
    m = raw.match(/tích\s*(?:của\s*)?(\d+)\s*số\s*(?:tự\s*nhiên|nguyên)\s*liên\s*tiếp\s*(?:có\s*)?chia\s*hết\s*cho\s*(\d+)/i);
    if (m) {
      const n = Number(m[1]), k = Number(m[2]);
      if (n > 0 && k > 0 && n <= 1000 && k <= 1000) return { kind: 'word-problem', text: n >= k ? `**Có.** Trong ${n} số nguyên liên tiếp luôn có ít nhất một bội của ${k}, nên tích của chúng chia hết cho ${k}.` : `**Chưa chắc.** ${n} số nguyên liên tiếp không nhất thiết chứa bội của ${k}.` };
    }
    m = raw.match(/(-?\d+(?:[.,]\d+)?)\s*%\s*(?:của|of)\s*(-?\d+(?:[.,]\d+)?)/i);
    if (m) {
      const rate = Number(m[1].replace(',', '.')), base = Number(m[2].replace(',', '.'));
      return { kind: 'word-problem', text: `**${fmt(rate)}% của ${fmt(base)} = ${fmt(base * rate / 100)}**.\n\nCách tính: ${fmt(base)} × ${fmt(rate)} / 100.` };
    }
    m = raw.match(/trung\s*bình\s*cộng\s*(?:của\s*)?([\d.,\s]+(?:\s+(?:và|với)\s+[\d.,\s]+)?)/i);
    if (m) {
      const values = (m[1].match(/-?\d+(?:[.,]\d+)?/g) || []).map(v => Number(v.replace(',', '.')));
      if (values.length >= 2 && values.length <= 30) {
        const sum = values.reduce((a, b) => a + b, 0), avg = sum / values.length;
        return { kind: 'word-problem', text: `Tổng các số là **${fmt(sum)}**. Có ${values.length} số.\n\nTrung bình cộng = ${fmt(sum)} / ${values.length} = **${fmt(avg)}**.` };
      }
    }
    // Bài toán chuyển động cơ bản, chấp nhận các nhãn vận tốc/quãng đường/thời gian.
    const getValue = (label) => {
      const re = new RegExp(label + "\\s*(?:là|bằng|=|:)?\\s*(-?\\d+(?:[.,]\\d+)?)\\s*(km/h|m/s|km|m|giờ|h|phút|min)?", 'i');
      const hit = raw.match(re);
      return hit ? { value: Number(hit[1].replace(',', '.')), unit: (hit[2] || '').toLowerCase() } : null;
    };
    const v = getValue('vận tốc'), s = getValue('quãng đường'), t = getValue('thời gian');
    if (v && t && !s && /quãng đường|tính\s+s\b/i.test(raw)) {
      const timeHours = /phút|min/.test(t.unit) ? t.value / 60 : t.value;
      return { kind: 'word-problem', text: `Công thức: **s = v × t**.\n\nThay số: **s = ${fmt(v.value)} × ${fmt(timeHours)} = ${fmt(v.value * timeHours)} ${v.unit === 'm/s' ? 'm' : 'km'}** (theo đơn vị thời gian đã quy đổi về giờ nếu dùng km/h).` };
    }
    if (s && t && !v && /vận tốc|tính\s+v\b/i.test(raw)) {
      const timeHours = /phút|min/.test(t.unit) ? t.value / 60 : t.value;
      if (timeHours !== 0) return { kind: 'word-problem', text: `Công thức: **v = s / t**.\n\nThay số: **v = ${fmt(s.value)} / ${fmt(timeHours)} = ${fmt(s.value / timeHours)} ${s.unit === 'm' ? 'm/h' : 'km/h'}**.` };
    }
    if (s && v && !t && /thời gian|tính\s+t\b/i.test(raw) && v.value !== 0) {
      return { kind: 'word-problem', text: `Công thức: **t = s / v**.\n\nThay số: **t = ${fmt(s.value)} / ${fmt(v.value)} = ${fmt(s.value / v.value)} giờ**.` };
    }

    // Hình chữ nhật: diện tích và chu vi.
    const rect = raw.match(/(?:hình\s*chữ\s*nhật)[\s\S]*?chiều\s*dài\s*(?:là|bằng|=|:)??\s*(-?\d+(?:[.,]\d+)?)\s*(cm|mm|m)?[\s\S]*?chiều\s*rộng\s*(?:là|bằng|=|:)??\s*(-?\d+(?:[.,]\d+)?)\s*(cm|mm|m)?/i)
      || raw.match(/chiều\s*dài\s*(-?\d+(?:[.,]\d+)?)\s*(cm|mm|m)?[\s\S]*?chiều\s*rộng\s*(-?\d+(?:[.,]\d+)?)\s*(cm|mm|m)?/i);
    if (rect && /diện\s*tích|chu\s*vi/i.test(raw)) {
      const length = Number(rect[1].replace(',', '.')), width = Number(rect[3].replace(',', '.'));
      const unit = rect[2] || rect[4] || 'đơn vị';
      if (length >= 0 && width >= 0) {
        const isArea = /diện\s*tích/i.test(raw);
        const value = isArea ? length * width : 2 * (length + width);
        return { kind: 'geometry', text: `${isArea ? 'Diện tích' : 'Chu vi'} hình chữ nhật được tính bằng ${isArea ? 'dài × rộng' : '2 × (dài + rộng)'}.\n\nThay số: **${isArea ? `${fmt(length)} × ${fmt(width)}` : `2 × (${fmt(length)} + ${fmt(width)})`} = ${fmt(value)} ${isArea ? `${unit}²` : unit}**.` };
      }
    }

    // Tam giác: diện tích = đáy × chiều cao / 2.
    const triangle = raw.match(/(?:tam\s*giác)[\s\S]*?(?:đáy|cạnh\s*đáy)\s*(?:là|bằng|=|:)??\s*(-?\d+(?:[.,]\d+)?)\s*(cm|mm|m)?[\s\S]*?chiều\s*cao\s*(?:là|bằng|=|:)??\s*(-?\d+(?:[.,]\d+)?)\s*(cm|mm|m)?/i)
      || raw.match(/(?:đáy|cạnh\s*đáy)\s*(-?\d+(?:[.,]\d+)?)\s*(cm|mm|m)?[\s\S]*?chiều\s*cao\s*(-?\d+(?:[.,]\d+)?)\s*(cm|mm|m)?[\s\S]*?tam\s*giác/i);
    if (triangle && /diện\s*tích/i.test(raw)) {
      const base = Number(triangle[1].replace(',', '.')), height = Number(triangle[3].replace(',', '.'));
      const unit = triangle[2] || triangle[4] || 'đơn vị';
      if (base >= 0 && height >= 0) return { kind: 'geometry', text: `Diện tích tam giác = đáy × chiều cao / 2.\n\nThay số: **${fmt(base)} × ${fmt(height)} / 2 = ${fmt(base * height / 2)} ${unit}²**.` };
    }

    // Hình hộp chữ nhật: thể tích = dài × rộng × cao.
    const cuboid = raw.match(/(?:hình\s*hộp\s*chữ\s*nhật)[\s\S]*?dài\s*(-?\d+(?:[.,]\d+)?)\s*(cm|mm|m)?[\s\S]*?rộng\s*(-?\d+(?:[.,]\d+)?)\s*(cm|mm|m)?[\s\S]*?cao\s*(-?\d+(?:[.,]\d+)?)\s*(cm|mm|m)?/i);
    if (cuboid && /thể\s*tích/i.test(raw)) {
      const length = Number(cuboid[1].replace(',', '.')), width = Number(cuboid[3].replace(',', '.')), height = Number(cuboid[5].replace(',', '.'));
      const unit = cuboid[2] || cuboid[4] || cuboid[6] || 'đơn vị';
      if ([length, width, height].every(n => n >= 0)) return { kind: 'geometry', text: `Thể tích hình hộp chữ nhật = dài × rộng × cao.\n\nThay số: **${fmt(length)} × ${fmt(width)} × ${fmt(height)} = ${fmt(length * width * height)} ${unit}³**.` };
    }

    // Bài toán lợi nhuận với giá bán, giá nhập, số lượng và chi phí cố định.
    const captureMoney = (labels) => {
      const hit = raw.match(new RegExp(`(?:${labels})\\s*(?:là|bằng|=|:)??\\s*(-?\\d+(?:[.,]\\d+)?)`, 'i'));
      return hit ? Number(hit[1].replace(',', '.')) : null;
    };
    const sellingPrice = captureMoney('giá\\s*bán|đơn\\s*giá\\s*bán|bán\\s*với\\s*giá');
    const inputPrice = captureMoney('giá\\s*nhập|giá\\s*vốn|chi\\s*phí\\s*mỗi\\s*sản\\s*phẩm');
    const quantity = captureMoney('số\\s*lượng|bán\\s*được|số\\s*sản\\s*phẩm');
    const fixedCost = captureMoney('chi\\s*phí\\s*cố\\s*định|chi\\s*phí\\s*khác|tiền\\s*thuê');
    if (sellingPrice !== null && inputPrice !== null && quantity !== null && /lợi\s*nhuận|tiền\s*lãi|lãi\s*ròng/i.test(raw)) {
      const revenue = sellingPrice * quantity;
      const cost = inputPrice * quantity + (fixedCost || 0);
      const profit = revenue - cost;
      return { kind: 'word-problem', text: `Doanh thu = giá bán × số lượng = ${fmt(sellingPrice)} × ${fmt(quantity)} = **${fmt(revenue)}**.\nChi phí = giá nhập × số lượng + chi phí khác = ${fmt(inputPrice)} × ${fmt(quantity)} + ${fmt(fixedCost || 0)} = **${fmt(cost)}**.\n\n**Lợi nhuận = doanh thu − chi phí = ${fmt(profit)}.** ${profit > 0 ? 'Có lãi.' : profit < 0 ? 'Bị lỗ.' : 'Hòa vốn.'}` };
    }
    return null;
  }

  function solve(rawInput) {
    const original = String(rawInput || '').trim();
    if (!original) return null;
    const special = solveSpecial(original.toLowerCase());
    if (special) return special;
    const normalized = normalizeMath(original);
    if (!normalized) return null;
    if (normalized.includes('=')) return solveEquation(normalized);

    // Chỉ thử máy tính số học nếu nội dung thực sự có dấu/toán tử số học.
    if (!/[+*/^()]|\b(?:sqrt|nhân|chia|cộng|trừ)\b/.test(normalized) && !/\d\s*-\s*\d/.test(normalized)) return null;
    if (/[xX]/.test(normalized)) return null;
    try {
      const poly = parsePolynomial(normalized);
      if (!poly || degree(poly) !== 0 || !Number.isFinite(poly[0])) return null;
      return { kind: 'arithmetic', text: `Kết quả là **${fmt(poly[0])}**.\n\nNeko đã tính biểu thức: **${normalized}**.` };
    } catch (error) {
      return { kind: 'unsupported', text: `Neko chưa tính được biểu thức này: ${error.message}` };
    }
  }

  global.QCRobotMath = { solve };
})(window);
