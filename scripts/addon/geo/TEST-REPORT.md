# Báo cáo kiểm tra — TypeScript edition

Ngày rà soát lại: 2026-12-15

## Kết quả tự động

- `tsc -p tsconfig.json --noEmit`: PASS.
- `tsc -p tsconfig.tests.json --noEmit`: PASS.
- `tsc -p tsconfig.browser-tests.json --noEmit`: PASS.
- `npm test`: PASS.
  - Math parser: 7 biểu thức hợp lệ.
  - Math parser: 5 biểu thức không hợp lệ bị từ chối.
  - Module smoke: nạp đủ 12 script biên dịch; kiểm tra plugin routing, lọc môn, render, danh mục mô hình 3D và detector.
- `npm run build:browser-test`: PASS.

## Sửa lỗi phát hiện khi chuyển đổi

- Khai báo phạm vi biến giao điểm `mInter` trong nhánh xử lý nhiều đường tròn để tránh tham chiếu biến không tồn tại.
- Bỏ một lời gọi `renderAnglesFromText(pts)` cũ ở cuối callback: biến `pts` không thuộc phạm vi đó; các nhánh dựng hình tương ứng đã tự xử lý góc.
- Bổ sung kiểu DOM cho input file, button và event target để TypeScript kiểm tra đúng API trình duyệt.
- Tạo bản sao có thể mở rộng của danh mục mô hình 3D trước khi đăng ký các khối mở rộng; tránh ghi thêm thuộc tính vào object danh mục đã bị đóng băng.
- Cập nhật smoke test để kiểm tra danh mục có ít nhất 13 mô hình sau khi nạp addon mở rộng.

## Chưa xác nhận

- Chưa chạy fixture trong Chromium thật trong phiên này; trình duyệt headless của môi trường đóng gói bị treo ngay cả với trang HTML tối giản.
- Chưa kết nối với DOM và luồng lưu câu hỏi thực tế của Quiz Craft.
- Chưa có plugin nhận diện chuyên biệt đầy đủ cho Vật lý, Hóa học, Sinh học, Địa lý và Tin học.

Do đó, các bài test tự động đạt không đồng nghĩa đã xác nhận 100% tương thích production. Cần chạy `tests/browser-smoke.html` trên staging trước khi thay thế bản đang dùng.
