# Quiz Craft — Báo cáo kiểm tra bản rà soát

Ngày: 28/12/2026

## Kết quả kiểm tra tự động

- `node --check`: 108 tệp JavaScript, 0 lỗi cú pháp.
- Python `ast.parse`: 6 tệp Python, 0 lỗi cú pháp.
- HTML: 14 trang được phân tích; 0 trang có ID trùng.
- Service Worker: 138 mục precache, 0 tệp bị thiếu.
- Điều hướng: `index.html` có liên kết chính “Lộ trình học tập” đến `./study.html`; liên kết `Study` trùng ở footer đã được bỏ.
- Tích hợp tài nguyên: `study.html` nạp `study-polish.css` và `qc-study-enhancements.js`; `index.html` nạp `ui-polish.css`.

## Phát hiện còn tồn tại

- Một tham chiếu cục bộ thiếu trong trang kiểm thử cũ `scripts/addon/geo/tests/browser-smoke.html`: `../test-browser/browser-smoke.js`. Không nằm trong luồng người dùng thông thường.

## Chưa thể xác nhận

- Chưa chạy được browser end-to-end: Playwright đã có trong Python nhưng không có executable Chromium, Firefox hoặc WebKit cài trong môi trường.
- Chưa thể xác nhận Google OAuth, Google Drive upload/share, Supabase insert/select/RLS, hoặc đồng bộ nhiều thiết bị vì không có quyền truy cập tài khoản/project triển khai.
- Kiểm tra cú pháp không chứng minh mọi tương tác và logic nghiệp vụ đều đúng. Các luồng này cần smoke-test trên staging/production có cấu hình thật.

## Các bước cần làm trên môi trường triển khai

1. Mở `index.html`, nhấn “Lộ trình học tập”, xác nhận chuyển đến `study.html`.
2. Trên Study, thử tạo lộ trình, chọn chặng, đọc câu hỏi, hoàn tất bài và kiểm tra animation.
3. Thử flashcard bằng chuột, cảm ứng và bàn phím; kiểm tra thẻ đã biết/chưa biết và ôn lại.
4. Thử từng dạng câu hỏi và chia điểm trên đề có/không có TLN.
5. Kiểm tra Google OAuth, Drive share và Supabase trên đúng project; không dùng thông tin xác thực của tài khoản khác.


## Bổ sung kiểm tra giao diện Study — 28/12/2026

Đã cập nhật:
- Nút đọc câu hỏi thành biểu tượng loa nhỏ đặt trực tiếp sau nội dung câu hỏi, không còn thanh nút chữ riêng.
- Bỏ nút “Đọc lộ trình” khỏi banner; giữ thao tác đọc câu hỏi tại từng câu.
- Nút bật/tắt âm thanh trên thanh công cụ chuyển sang biểu tượng để tránh chữ bị xuống dòng.
- Khi bài luyện tập mở, khóa cuộn nền; lớp bài học là vùng cuộn duy nhất. Header và nội dung câu hỏi không tự tạo thanh cuộn lồng.
- Liên kết “Lộ trình học tập” trong `index.html` đã được xác minh trỏ tới `./study.html`.

Kiểm tra tĩnh sau cập nhật:
- 108 tệp JavaScript: `node --check` không phát hiện lỗi cú pháp.
- `study-polish.css`: số ngoặc khối cân bằng.
- Các selector khóa cuộn, biểu tượng loa và xử lý thêm nút đọc nội tuyến đều có trong mã nguồn.
- Liên kết lộ trình trên trang chủ trỏ đúng `./study.html`.
- Có 2 tham chiếu động `${...}` trong `support.html` và `play.html` bị bộ quét HTML tĩnh hiểu nhầm là đường dẫn; không phải tệp bị thiếu trong thay đổi lần này.

Giới hạn: môi trường hiện tại không có Playwright/Puppeteer và không thể xác minh trực quan bằng trình duyệt thật. Cần mở trang trên trình duyệt triển khai để kiểm tra cuối cùng ở desktop/mobile, đặc biệt hành vi cuộn và TTS của từng trình duyệt.


## Bản vá Flashcard / Study / Drive — 29/12/2026

### Đã chỉnh
- `scripts/study/qc-duo-flashcard.js`: bỏ phân loại bằng phím mũi tên; ArrowLeft/ArrowRight chỉ lùi/tiến thẻ. Thêm kéo thẻ bằng Pointer Events cho chuột/cảm ứng, nền phản hồi trái/phải, ngưỡng thả và animation hoàn tất/hoàn nguyên.
- `study.css`: thêm lớp hiển thị phản hồi hướng vuốt và trạng thái kéo.
- `scripts/study/qc-study-hub.js`: khi chưa có đề/lộ trình thực tế, không dựng chặng demo giả; hiển thị trạng thái trống và nút tạo lộ trình.
- `scripts/addon/system/qc-background-link-sync.js`: sửa URL Drive Permissions; bắt buộc tải đề lên Drive và xác nhận quyền đọc trước khi gửi metadata lên Supabase; bỏ fallback lưu payload câu hỏi lên Supabase.
- `scripts/06-submit-and-export.js`: luồng tạo link QR dành cho iOS chuyển sang tải nội dung lên Drive, cấp quyền đọc và chỉ lưu tem tham chiếu Drive trên Supabase.
- `scripts/09-events.js`: cập nhật chú thích của luồng upsert để phản ánh đúng việc lưu tham chiếu.
- `study.html`, `index.html`: cập nhật phiên bản cache cho các script đã sửa; liên kết điều hướng Study vẫn là `./study.html`.
- `README.md`: bổ sung mô tả thay đổi lưu trữ và thao tác.

### Kiểm tra tĩnh đã chạy
- `node --check` toàn bộ JavaScript trong project: không phát hiện lỗi cú pháp.
- Cân bằng ngoặc CSS của `study.css`: đạt.
- Kiểm tra đường dẫn tài nguyên cục bộ trong `index.html`, `study.html`, `play.html`, `exam-shell-study.html`: không có đường dẫn thiếu.
- Kiểm tra điều kiện trọng yếu bằng assertion: không còn phân loại bằng ArrowLeft/ArrowRight; có nhánh vuốt; URL Drive Permissions đúng; không còn fallback Supabase cho payload đề trong interceptor.
- Các mục trong ZIP được giữ nguyên cấu trúc thư mục gốc.

### Chưa thể kiểm tra thực tế
- Không có trình duyệt Chromium/Firefox/WebKit và tài khoản triển khai trong môi trường này, nên chưa chạy E2E chuột/cảm ứng, OAuth Google, quyền chia sẻ Drive, RPC/RLS Supabase hoặc tải đề từ thiết bị học sinh.
- Cần smoke-test trên staging/production với tài khoản giáo viên thật trước khi phát hành rộng. Đặc biệt xác nhận quyền `anyone:reader` được chính sách Google Workspace cho phép.

### Ghi chú về thử nghiệm trình duyệt trong lần bàn giao này
- Có thử khởi chạy Chromium headless trực tiếp với `study.html`, nhưng tiến trình bị timeout và không xuất DOM; do đó không xem đây là kiểm thử trình duyệt thành công.
- Các kiểm tra đã xác nhận ở trên là kiểm tra cú pháp/đường dẫn/điều kiện mã tĩnh, không phải xác nhận thao tác vuốt thực tế hoặc giao dịch Drive/Supabase thật.
