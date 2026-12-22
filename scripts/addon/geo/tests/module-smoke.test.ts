export {};
/* Run with: node tests/module-smoke.test.js */
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '..', '..', 'dist');
const listeners = {};
const storage = new Map();
const localStorage = { getItem(key) { return storage.has(key) ? storage.get(key) : null; }, setItem(key, value) { storage.set(key, String(value)); }, removeItem(key) { storage.delete(key); } };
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
  console, document, localStorage, Math, Set, Map, Object, Array, Number, String, RegExp, Error,
  Uint8Array, Date,
  addEventListener(type: string, callback: (...args: any[]) => void) { (listeners[type] ||= []).push(callback); },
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
if (Object.keys(context.QCGeo.models3D).length < 13) throw new Error('Thiếu mẫu hình khối 3D mở rộng');
const autoMatches = context.QCGeoCore.scan('Cho hình lập phương ABCD.A1B1C1D1', 'auto');
if (!autoMatches.length || autoMatches[0].plugin.id !== 'qc-math-geometry') throw new Error('Auto routing không nhận diện hình học');
if (context.QCGeoCore.scan('Cho hình lập phương ABCD', 'physics').length !== 0) throw new Error('Bộ lọc môn cụ thể chưa hoạt động');
const prism = context.QCGeo.Detection.detect3DFromText('Cho hình lăng trụ tam giác ABC.A1B1C1');
if (!prism || prism.type !== 'prism_tri') throw new Error('Không nhận diện được lăng trụ tam giác');
const tetra = context.QCGeo.Detection.detect3DFromText('Cho hình tứ diện SABC');
if (!tetra || tetra.type !== 'pyramid_tri') throw new Error('Không nhận diện được hình tứ diện SABC');
if (context.QCGeoCore.scan('Cho hình tứ diện SABC', 'math').length !== 1) throw new Error('Plugin Toán không nhận diện từ khóa tứ diện độc lập');
const legacyTri = context.QCGeo.Persistence.getGeo3DForQuestion({ id: 'legacy-tri', prompt: 'Cho hình chóp S.ABC', geo3d: { kind: 'pyramid', type: 'pyramid', title: 'Hình chóp S.ABC', apex: 'S', base: 'ABC' } });
if (!legacyTri || legacyTri.type !== 'pyramid_tri') throw new Error('Không khôi phục được mô hình chóp tam giác dạng legacy');
const legacyQuad = context.QCGeo.Persistence.getGeo3DForQuestion({ id: 'legacy-quad', prompt: 'Cho hình chóp S.ABCD', geo3d: { kind: 'pyramid', type: 'pyramid', title: 'Hình chóp S.ABCD' } });
if (!legacyQuad || legacyQuad.type !== 'pyramid_quad') throw new Error('Không khôi phục được mô hình chóp tứ giác dạng legacy');
const legacyFrustum = context.QCGeo.Persistence.getGeo3DForQuestion({ id: 'legacy-frustum', prompt: 'Hình nón cụt', geo3d: { kind: 'frustum_cone', title: 'Hình nón cụt' } });
if (!legacyFrustum || legacyFrustum.type !== 'frustum_cone') throw new Error('Không khôi phục được mô hình nón cụt dạng legacy');
const viewerLegacyQuad = context.QCGeo.Renderers.normalizeViewerConfig({ type: 'pyramid', title: 'Hình chóp S.ABCD' });
if (!viewerLegacyQuad || viewerLegacyQuad.type !== 'pyramid_quad') throw new Error('Viewer không chuẩn hóa được alias chóp tứ giác');
const viewerKindFallback = context.QCGeo.Renderers.normalizeViewerConfig({ type: 'old-unknown', kind: 'octahedron', title: 'Khối bát diện' });
if (!viewerKindFallback || viewerKindFallback.type !== 'octahedron') throw new Error('Viewer không phục hồi được khóa kind hợp lệ');
context.QCGeo.Persistence.saveMap({ 'fallback-id': { type: 'pyramid_quad', title: 'Hình chóp tứ giác' } });
const fallbackQuestion = context.QCGeo.Persistence.getGeo3DForQuestion({ id: 'fallback-id', prompt: 'Hình chóp', geo3d: { type: 'broken-old-key', title: 'Dữ liệu cũ không rõ' } });
if (!fallbackQuestion || fallbackQuestion.type !== 'pyramid_quad') throw new Error('Cấu hình hỏng trên câu hỏi đã che mất bản 3D hợp lệ trong kho');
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
console.log('Module smoke test passed:', files.length, 'scripts loaded; subject routing, rendering, model catalogue, legacy 3D persistence/viewer migration and detectors passed.');
