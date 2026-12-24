# Quiz Craft — Kiến trúc chia sẻ đề cộng đồng

## 1. Phân vai dữ liệu

Luồng **Kho Đề mẫu & Chia sẻ cộng đồng** dùng hai nơi lưu trữ với hai nhiệm vụ tách biệt:

- **Google Drive của tác giả:** lưu tệp JSON đầy đủ (`quiz-craft-public-share`, gồm câu hỏi, đáp án, media và thiết lập). Tệp được cấp quyền `anyone / reader` để người nhận link không cần đăng nhập Drive.
- **Supabase `qc_shared_catalog`:** chỉ lưu thẻ danh mục và con trỏ đến Drive (`file_id`, `drive_file_id`, tên đề, môn, khối, số câu, tác giả, `owner_key`, thời điểm kiểm tra). Không ghi nội dung câu hỏi vào bảng này.

Mã link có dạng `QCQR_<shortId>`. Trang người nhận tra thẻ trong Supabase để lấy `drive_file_id`, sau đó tải JSON từ Drive qua cầu nối `getDriveJson` hiện có. Các link `QCQR` đời cũ chưa có `drive_file_id` vẫn được đọc bằng RPC cũ để không làm hỏng link đã phát hành.

> Luồng link giao bài/QR cho học sinh (`play.html?id=...`, `qc_upsert_stored_exam`) là một hệ thống riêng vì còn liên quan đến vào thi, chống gian lận và nộp bài. Bản sửa kho đề cộng đồng không thay đổi luồng đó.

## 2. Hành vi khi mở một đề bị lỗi

Nếu một người mở đề cộng đồng nhưng không tải được tệp Drive:

1. Không xóa thẻ khỏi Supabase.
2. Không xóa/ghi đè tệp Drive.
3. Chỉ ẩn mã đề đó khỏi danh sách trên thiết bị vừa mở lỗi, đến 00:00 theo giờ thiết bị.
4. Người dùng vẫn có thể bấm “Thử lại” ngay trong hộp thoại lỗi.

Như vậy lỗi mạng, CORS, timeout hoặc sự cố tạm thời không thể khiến đề biến mất với toàn bộ người dùng.

## 3. Quét định kỳ lúc 00:00

Workflow `.github/workflows/qc-public-share-cleanup.yml` chạy hàng ngày lúc `17:00 UTC` (tương ứng `00:00` giờ Việt Nam). Script `scripts/maintenance/cleanup-public-shares.mjs`:

- Chỉ rà những thẻ `QCQR_` có `drive_file_id` (tức link mới dùng Drive).
- Kiểm tra quyền đọc tệp bằng request tải một đoạn đầu của tệp JSON.
- Chỉ gỡ thẻ Supabase khi Drive xác nhận chắc chắn `401`, `404`, `410`, hoặc thông báo rõ ràng về việc tệp không tồn tại/không được cấp quyền. HTTP `403` chung chung không bị xóa ngay vì Drive cũng dùng mã này cho giới hạn tải xuống; chỉ khi nội dung phản hồi xác nhận rõ lỗi quyền truy cập mới gỡ thẻ.
- Timeout, lỗi mạng, `429`, `5xx`, trang xác nhận tải xuống hoặc phản hồi không rõ ràng đều được giữ lại để hôm sau thử tiếp.
- Không xóa hay sửa tệp trên Drive; chỉ xóa thẻ danh mục đã xác nhận không còn hoạt động.

## 4. Cài đặt lần đầu

1. Chạy SQL migration `supabase/migrations/20261223_public_share_drive_catalog.sql` trong Supabase SQL Editor của cụm cộng đồng `acc6`.
2. Trong GitHub → **Settings** → **Secrets and variables** → **Actions**, tạo repository secret tên `QC_SUPABASE_SERVICE_ROLE_KEY` với khóa service-role/secret key của đúng dự án Supabase `acc6`. Đây là khóa quyền cao: tuyệt đối không đưa vào `config.js`, HTML, JavaScript phía trình duyệt hoặc commit vào Git.
3. Commit và push mã nguồn để GitHub Actions nhận workflow mới.
4. Vào GitHub → **Actions** → **Quiz Craft - Nightly Public Share Cleanup** → **Run workflow** để kiểm tra thủ công lần đầu.
5. Kiểm tra log. Những thẻ cũ không có `drive_file_id` được giữ nguyên để tương thích; chỉ các link mới được quét tự động.

Workflow nhận khóa quản trị qua GitHub Actions Secret vì tác vụ nền phải có quyền cập nhật/xóa thẻ bất kể RLS của người truy cập công khai. Khóa này chỉ tồn tại trong môi trường GitHub Actions, không được gửi xuống trình duyệt. Không thể chạy tác vụ thực tế cho tới khi secret được cấu hình trong repository.
