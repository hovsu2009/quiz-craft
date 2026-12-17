# Cấu trúc mã nguồn JavaScript — Quiz Craft

Logic ứng dụng chính gồm cầu nối `00-supabase-bridge.js` và **12 module** trong thư mục `scripts/` (nạp tuần tự bằng `<script defer>`, không dùng ES Module để dùng chung biến toàn cục), cùng các tiện ích trong `scripts/addon/`.

## 1. Cầu nối Supabase và 12 file cốt lõi (`./scripts/`)

- `00-supabase-bridge.js` — Cầu nối Supabase/OTP và các RPC tài khoản. Được nạp sau `config.js`, trước các module ứng dụng để thiết lập API dùng chung.

| STT | Tên file | Nhiệm vụ & Chức năng chính |
|---|---|---|
| **01** | `01-core.js` | Hằng số hệ thống, lưu trữ (`IndexedDB` / `localStorage`), từ điển `LANG`, trạng thái toàn cục (`projects`, `questions`, `settings`, `el`) và định dạng công thức Toán/Hóa (`renderRichText`). |
| **02** | `02-projects-and-teachers.js` | Quản lý đa dự án, tự động lưu (`save`), giao tiếp API với Supabase / Google Apps Script và xử lý dữ liệu thống kê giáo viên. |
| **03** | `03-theme-and-ambience.js` | Hệ thống giao diện sáng/tối, nền tự động theo thời gian thực (mặt trời, mặt trăng, thời tiết), ảnh/video nền tùy chỉnh, đồng hồ nghỉ ngơi và trình phát nhạc Piano. |
| **04** | `04-question-editor.js` | Trình soạn thảo câu hỏi thủ công (Trắc nghiệm, Đúng/Sai, Trả lời ngắn, Tự luận), dán ảnh `Ctrl+V`, hiển thị danh sách ngân hàng câu hỏi (`renderBank`), lọc/sắp xếp và chọn hàng loạt. |
| **05** | `05-quiz-engine.js` | Chế độ làm bài thử của giáo viên, đếm ngược thời gian, chấm điểm tự động, chuỗi trả lời đúng, biểu đồ phân tích và xem lại câu sai. |
| **06** | `06-submit-and-export.js` | Xử lý lưu câu hỏi từ biểu mẫu, xuất/nhập file JSON, gộp nhiều đề và đóng gói file bài tập HTML độc lập cho học sinh (`exportStudentFile`), tạo link & mã QR. |
| **07** | `07-auth.js` | Đăng nhập/Đăng ký bằng Email + OTP, đăng nhập Google, quản lý phiên làm việc (`quizCraftSession`), đổi tên/mật khẩu và xóa tài khoản. |
| **08** | `08-json-import.js` | Kiểm tra cú pháp, xem trước và nhập câu hỏi từ JSON (thêm vào cuối hoặc thay thế toàn bộ bộ đề). |
| **09** | `09-events.js` | Gắn toàn bộ sự kiện DOM (`events()`) cho nút bấm, ô nhập liệu, phím tắt, chuyển tab và các hộp thoại (modal). |
| **10** | `10-boot-and-utilities.js` | Ánh xạ phần tử DOM (`cache()`), nạp dữ liệu khởi tạo (`boot()`), tạo/xóa/chuyển dự án và các hàm tiện ích dùng chung. |
| **11** | `11-ui-enhancements.js` | Hoàn tác/Làm lại (`Ctrl+Z` / `Ctrl+Y`), menu chuột phải trên từng câu hỏi, bảng xem trước minh họa chống gian lận (`tips/P1–P16`) và phóng to ảnh. |
| **12** | `12-startup.js` | Điểm khởi chạy cuối cùng: giải mã bài thi từ link mã QR (`#qcqr=`) và kích hoạt `boot()` khi DOM sẵn sàng. |

---

## 2. Thư mục tính năng bổ trợ (`./scripts/addon/`)

Các addon được chia theo trách nhiệm để dễ bảo trì và cập nhật đường dẫn độc lập:

```text
scripts/addon/
├── editor/       # Công cụ soạn đề, nhập liệu, gợi ý từ khóa, bộ gõ
├── system/       # Khởi động, i18n, PWA, hiệu năng, điều hướng, in A4
├── geo/          # Nhận diện hình học 2D/3D, nguồn TypeScript và bản build
│   ├── src/      # TypeScript nguồn
│   ├── dist/     # JavaScript được trình duyệt nạp
│   └── assets/   # CSS hình học
└── robot/        # Neko-Orb: hội thoại, tri thức cục bộ, tìm kiếm và UI
```

### `editor/`

- `ai-prompt.js` — Prompt hướng dẫn AI tạo JSON theo định dạng Quiz Craft.
- `autocomplete.js`, `qc-keyword-loader.js`, `qc-keywords-finish.js` — Gợi ý từ khóa và hoàn tất nạp từ điển.
- `offline-ai-assistant.js`, `qc-local-python.js` — Hỗ trợ nhập đề và xử lý cục bộ.
- `qc-exam-variants.js`, `qc-flashcard-practice.js` — Biến thể đề và luyện tập thẻ ghi nhớ.
- `qc-vn-ime.js` — Bảy chế độ nhập: hệ thống, Telex, VNI, VIQR, Toán nhanh, tiếng Anh và phiên âm tiếng Nga.

### `system/`

- `qc-perf-boost.js` — Tự chọn cấu hình đồ họa `low`, `medium`, `high`, `ultra`; watchdog giảm mức khi phát hiện nghẽn luồng chính. Hiệu ứng vũ trụ của `ultra` chỉ bật vào ban đêm.
- `qc-i18n.js` — Nạp bản dịch từ `lang/*.lang` và đồng bộ nhãn giao diện theo mã giá trị.
- `qc-pwa.js` — Đăng ký Service Worker và hỗ trợ cài đặt ứng dụng.
- `qc-human-activity.js`, `qc-teacher-navigation-guard.js`, `qc-print-a4.js` — Theo dõi hoạt động, điều hướng và in. Google Drive chỉ xin quyền sau khi người dùng chủ động chọn chức năng Drive.
- `qc-index-boot.js` — Tệp giữ chỗ trong cấu trúc hiện tại; chưa được nạp như một module runtime.

### `geo/`

- `src/` là nguồn TypeScript; `dist/` là JavaScript đã biên dịch được `index.html` nạp.
- Các tệp bảo vệ bổ trợ nằm trực tiếp trong thư mục `geo/`.
- Sau khi chỉnh TypeScript, cần build lại `dist/` và chạy các kiểm thử trong `tests/`.

### `robot/`

- `bot-chat-brain.js` — Hội thoại dự phòng, tính toán đơn giản và rà soát các cờ lỗi câu hỏi.
- `bot-fx-actions.js`, `bot-ui.js` — Hành động giao diện, khung chat kéo thả, luồng hội thoại và lưu vị trí khung chat.
- `bot-local-kb.js`, `bot-kb.json`, `bot-web-search.js` — Tri thức Quiz Craft và tra cứu web dự phòng.
- `neko-memory.js` — Hồ sơ/sở thích riêng theo tài khoản trên IndexedDB; không đồng bộ máy chủ và không còn giao diện nhập/xuất.
- `neko-adaptive.js` — Nhận diện yêu cầu ghi nhớ sở thích người dùng chủ động xác nhận và điều chỉnh phong cách theo ngữ cảnh.
- `neko-math.js` — Bộ giải toán JavaScript nhẹ, không dùng WebGPU, eval hoặc tải mô hình; hỗ trợ biểu thức, phương trình một ẩn bậc nhất/bậc hai và một số bài toán mẫu.

`sw.js` ở thư mục gốc quản lý danh sách tài nguyên PWA. Khi di chuyển hoặc tạo file runtime, phải cập nhật cả đường dẫn trong HTML lẫn `ASSETS` và tăng `CACHE_NAME`.

---

## 3. Quy tắc bảo trì cần nhớ

1. **Giữ đúng thứ tự nạp**: Luôn nạp từ `01` đến `12` với thuộc tính `defer`, tuyệt đối không thêm `type="module"`.
2. **Vị trí file PWA**: `sw.js` và `manifest.json` bắt buộc phải nằm ở thư mục gốc (ngang hàng `index.html`).
3. **Hàm xuất đề độc lập**: Mọi hàm được gọi bằng `.toString()` trong `06-submit-and-export.js` phải nằm ở phạm vi toàn cục (`window`).


## 4. Quy ước HTML và CSS

- `index.html` là điểm vào ứng dụng giáo viên; `config.js` chỉ được nạp **một lần** và đứng trước `00-supabase-bridge.js`.
- `style.css` tiếp tục là stylesheet chính của ứng dụng. Không tách cơ học thành nhiều file vì file hiện có nhiều lớp tinh chỉnh theo thứ tự cascade; đổi thứ tự có thể làm giao diện bị ghi đè sai.
- Các trang độc lập (`about.html`, `guide.html`, `terms.html`, `support.html`, `feedback.html`, `security.html`, `stats.html`, `play.html`, `exam-shell.html`) giữ CSS riêng tại trang khi chúng cần chạy độc lập hoặc có quy tắc đặc thù. Không gom CSS của các trang này vào `style.css` để tránh rò rỉ giao diện giữa các trang.
- `style.css` đã có các breakpoint cho màn hình nhỏ (bao gồm 768px, 560px, 480px, 420px và 360px). Khi bổ sung CSS mới, ưu tiên selector có phạm vi rõ ràng và media query phù hợp; không thêm `!important` nếu không có xung đột cụ thể cần xử lý.
