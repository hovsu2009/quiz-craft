export {};
/* Run with: node tests/module-smoke.test.js */
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '..', '..', 'dist');
const listeners = {};
const document = {
  readyState: 'complete',
  body: {},
  head: { append() {} },
  addEventListener(type, callback) { (listeners[type] ||= []).push(callback); },
  getElementById() { return null; },
  querySelectorAll() { return []; },
  createElement() { throw new Error('Không mong đợi tạo DOM trong smoke test'); }
};
const context: any = {
  console, document, Math, Set, Map, Object, Array, Number, String, RegExp, Error,
  Uint8Array, Date,
  setTimeout() { return 1; }, clearTimeout() {}, setInterval() { return 1; }, clearInterval() {},
  devicePixelRatio: 1
};
context.window = context;
vm.createContext(context);
const files = [
  'core/geo-math-utils.js',
  'core/geo-models.js',
  'core/geo-animator.js',
  'detection/geo-detection.js',
  'integration/geo-media.js',
  'renderers/geo-3d-viewer.js',
  'recognition/geo-recognition-engine.js',
  'integration/geo-persistence.js',
  'core/geo-core.js',
  'plugins/math-geometry-plugin.js',
  'ui/geo-suggest-ui.js',
  'index.js'
];
for (const file of files) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
}
if (!context.QCGeoCore) throw new Error('QCGeoCore chưa khởi tạo');
if (!context.__qcMount3DViewer) throw new Error('Viewer 3D chưa được gắn');
if (Object.keys(context.QCGeo.models3D).length !== 8) throw new Error('Thiếu mẫu hình khối 3D');
const autoMatches = context.QCGeoCore.scan('Cho hình lập phương ABCD.A1B1C1D1', 'auto');
if (!autoMatches.length || autoMatches[0].plugin.id !== 'qc-math-geometry') throw new Error('Auto routing không nhận diện hình học');
if (context.QCGeoCore.scan('Cho hình lập phương ABCD', 'physics').length !== 0) throw new Error('Bộ lọc môn cụ thể chưa hoạt động');
const prism = context.QCGeo.Detection.detect3DFromText('Cho hình lăng trụ tam giác ABC.A1B1C1');
if (!prism || prism.type !== 'prism_tri') throw new Error('Không nhận diện được lăng trụ tam giác');
const sqrt = context.QCGeo.Math.compileMathExpr('√9 + 1');
if (!sqrt || sqrt(0) !== 4) throw new Error('Không tính được căn thức an toàn');
let physicsRendered = false;
context.QCGeoCore.register({
  id: 'test-physics', subject: 'physics', priority: 10,
  detect: text => /lực/i.test(text),
  render: () => { physicsRendered = true; }
});
if (context.QCGeoCore.scan('Tính lực tác dụng', 'math').length !== 0) throw new Error('Plugin bị chạy sai môn');
if (context.QCGeoCore.scan('Tính lực tác dụng', 'physics').length !== 1) throw new Error('Không lọc được plugin Vật lý');
const physicsRun = context.QCGeoCore.run('Tính lực tác dụng', 'physics');
if (!physicsRun.rendered || !physicsRendered) throw new Error('Plugin render() không được gọi');
console.log('Module smoke test passed:', files.length, 'scripts loaded; subject routing, rendering, model catalogue and detectors passed.');
