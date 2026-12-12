export {};
/* Run with: node tests/math-parser.test.js */
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const context: any = { console, Math, Set, Map, Object, Array, Number, String, RegExp, Error };
context.window = context;
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../dist/core/geo-math-utils.js'), 'utf8'), context);
const compile = context.QCGeo.Math.compileMathExpr;
const cases = [
  ['2x + 1', 3, 7],
  ['x^2', 3, 9],
  ['sin(pi/2)', 0, 1],
  ['sqrt(9) + 2', 0, 5],
  ['3(x+1)', 2, 9],
  ['2sin(pi/2)', 1, 2],
  ['-x^2', 3, -9]
];
for (const [source, x, expected] of cases as [string, number, number][]) {
  const fn = compile(source);
  if (typeof fn !== 'function') throw new Error('Không biên dịch được: ' + source);
  const actual = fn(x);
  if (Math.abs(actual - expected) > 1e-9) throw new Error(`${source}: cần ${expected}, nhận ${actual}`);
}
for (const bad of ['window.alert(1)', 'process.exit()', 'x;alert(1)', 'document.cookie', 'unknown(x)']) {
  if (compile(bad) !== null) throw new Error('Đã chấp nhận biểu thức không hợp lệ: ' + bad);
}
console.log('Math parser tests passed:', cases.length, 'valid cases + 5 rejected expressions.');
