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

* `ai-prompt.js` — Câu lệnh mẫu (prompt) hướng dẫn AI xuất JSON chuẩn Quiz Craft.
* `qc-smart-import.js` — Tách câu hỏi & giải đáp án tự động từ PDF, Word (`.docx`), ảnh bằng AI.
* `qc-i18n.js` — Bộ máy chuyển đổi đa ngôn ngữ (Việt, Anh, Trung, Nhật, Hàn).
* `qc-pwa.js` — Đăng ký Service Worker (`sw.js` ở thư mục gốc) và nút cài đặt ứng dụng.
* `qc-teacher-navigation-guard.js` — Cảnh báo xác nhận trước khi rời trang khi đang soạn đề.
* `qc-keyword-loader.js`, `qc-keywords-finish.js`, `autocomplete.js` — Nạp từ điển gợi ý gõ nhanh theo từng môn học từ `faster_text/`.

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
