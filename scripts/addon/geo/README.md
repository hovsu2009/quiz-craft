# Quiz Craft Auto Geometry — TypeScript edition

Đây là bản TypeScript hóa toàn bộ mã nguồn add-on Auto Geometry. Mã nguồn phát triển nằm trong `src/**/*.ts`; TypeScript biên dịch thành JavaScript trong `dist/` để trình duyệt chạy. Trình duyệt không cần cài TypeScript.

## Cấu trúc

```text
scripts/addon/geo/
├── src/                              # 100% mã nguồn ứng dụng TypeScript
│   ├── core/
│   │   ├── geo-core.ts               # Registry, ưu tiên và lọc plugin theo môn
│   │   ├── geo-math-utils.ts         # Hàm toán học và parser biểu thức an toàn
│   │   ├── geo-animator.ts           # Ghi thao tác Canvas và animation nét vẽ
│   │   └── geo-models.ts             # Danh mục mô hình khối 3D
│   ├── detection/
│   │   └── geo-detection.ts          # Nhận diện đồ thị và khối 3D
│   ├── recognition/
│   │   └── geo-recognition-engine.ts # Engine nhận diện/dựng hình 2D từ bản nháp
│   ├── plugins/
│   │   └── math-geometry-plugin.ts   # Plugin Toán/Hình học
│   ├── renderers/
│   │   └── geo-3d-viewer.ts           # Viewer 3D tương tác
│   ├── integration/
│   │   ├── geo-media.ts              # Preview và đồng bộ ảnh vào câu hỏi
│   │   └── geo-persistence.ts        # Lưu/khôi phục mô hình 3D
│   ├── ui/
│   │   └── geo-suggest-ui.ts         # Sự kiện giao diện và gợi ý
│   └── types/
│       ├── geo-types.d.ts            # Hợp đồng kiểu dữ liệu plugin
│       └── global.d.ts               # Kiểu cho biến toàn cục Quiz Craft
├── assets/geo-styles.css             # CSS giao diện (không phải mã TypeScript)
├── dist/                             # JavaScript được biên dịch; dùng khi chạy web
├── tests/                            # Mã kiểm thử TypeScript và fixture HTML
├── test-dist/                        # Test Node.js đã biên dịch (tự sinh)
├── test-browser/                     # Test trình duyệt đã biên dịch (tự sinh)
├── package.json
├── tsconfig.json
├── tsconfig.tests.json
├── tsconfig.browser-tests.json
└── README.md
```

## Cài đặt và biên dịch

Cần Node.js 18+ và npm.

```bash
npm install
npm run build
```

Kết quả chạy web nằm trong `dist/`. Chỉ thư mục `dist/` chứa JavaScript chạy được trên trình duyệt; `src/` là mã TypeScript để phát triển và bảo trì.

## Gắn vào Quiz Craft

Đặt thư mục này tại `scripts/addon/geo/`. Thêm CSS và script vào trang soạn câu hỏi theo đúng thứ tự:

```html
<link rel="stylesheet" href="scripts/addon/geo/assets/geo-styles.css">
<script defer src="scripts/addon/geo/dist/core/geo-math-utils.js"></script>
<script defer src="scripts/addon/geo/dist/core/geo-models.js"></script>
<script defer src="scripts/addon/geo/dist/core/geo-animator.js"></script>
<script defer src="scripts/addon/geo/dist/detection/geo-detection.js"></script>
<script defer src="scripts/addon/geo/dist/integration/geo-media.js"></script>
<script defer src="scripts/addon/geo/dist/renderers/geo-3d-viewer.js"></script>
<script defer src="scripts/addon/geo/dist/recognition/geo-recognition-engine.js"></script>
<script defer src="scripts/addon/geo/dist/integration/geo-persistence.js"></script>
<script defer src="scripts/addon/geo/dist/core/geo-core.js"></script>
<script defer src="scripts/addon/geo/dist/plugins/math-geometry-plugin.js"></script>
<script defer src="scripts/addon/geo/dist/ui/geo-suggest-ui.js"></script>
<script defer src="scripts/addon/geo/dist/index.js"></script>
```

Nếu trang hiện tại còn nạp `qc-auto-geometry.js` bản cũ, hãy bỏ script cũ khi chuyển sang bản mới để tránh đăng ký sự kiện và preview trùng lặp.

## API plugin TypeScript

Plugin mới nên triển khai hợp đồng `QCGeoPlugin` trong `src/types/geo-types.d.ts`:

```ts
const physicsPlugin: QCGeoPlugin = {
  id: 'qc-physics-graphs',
  subject: 'physics',
  priority: 40,
  detect(text) {
    return /vận tốc|gia tốc|quãng đường/i.test(text)
      ? { kind: 'motion-graph' }
      : null;
  },
  render(ctx, matchData, rawText, tools) {
    // Dùng Canvas 2D; có thể truy cập tools.math / tools.animator / tools.media.
  }
};

window.QCGeoCore?.register(physicsPlugin);
```

Sau khi thêm/sửa plugin, chạy `npm run build` để tạo JavaScript mới trong `dist/`.

## Kiểm thử

```bash
npm run typecheck
npm test
npm run build:browser-test
```

`npm test` biên dịch ứng dụng và test, sau đó chạy:
- 7 biểu thức toán hợp lệ.
- 5 biểu thức không hợp lệ cần bị từ chối.
- Nạp đủ 12 script, kiểm tra plugin routing, lọc môn, render, danh mục 3D và detector.

Fixture giao diện có tại `tests/browser-smoke.html`. Để thử, chạy server tĩnh ở thư mục dự án rồi mở `/tests/browser-smoke.html`. Fixture này kiểm tra luồng DOM, preview ảnh và viewer 3D; cần chạy trên staging của Quiz Craft để xác nhận tích hợp thật.

## Phạm vi hiện tại và giới hạn

- Các thuật toán nhận diện/dựng hình 2D được giữ từ bản nháp `qc-auto-geometry.js` và tách vào recognition engine.
- Có nhận diện đồ thị hàm số, trục số/tập hợp, tọa độ/vectơ, nhiều hình phẳng và các khối 3D cơ bản.
- Viewer 3D hỗ trợ tương tác xoay/phóng to.
- Có animation nét vẽ, lưu/khôi phục metadata 3D và đồng bộ ảnh tạo ra vào `#questionMediaFile`.
- Plugin mặc định hiện là Toán/Hình học. Các plugin chuyên biệt cho Vật lý, Hóa học, Sinh học, Địa lý, Tin học chưa được triển khai đầy đủ.
- Parser biểu thức đồ thị dùng parser toán học giới hạn, không thực thi JavaScript tùy ý.
- Đã type-check và chạy smoke test Node.js. Chưa xác nhận toàn bộ thao tác trên DOM/luồng lưu thật của Quiz Craft; cần kiểm thử trên staging trước khi đưa production.
