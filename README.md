# 🎓 Quiz Craft

**HỌC TẬP · SÁNG TẠO · CHINH PHỤC**

Quiz Craft là nền tảng web hỗ trợ giáo viên và người biên soạn tạo ngân hàng câu hỏi, thiết kế bài tập, xuất đề thi và theo dõi kết quả học tập.

Dự án được khởi xướng và phát triển bởi **Hồ Viết Sử (hovsu2009)** với định hướng xây dựng một công cụ giáo dục dễ tiếp cận, linh hoạt và không biến khả năng chi trả thành rào cản học tập.

🌐 **Website:** https://hovsu2009.github.io/quiz-craft/

---

## ✨ Tính năng chính

### 📝 Biên soạn câu hỏi

- Tạo và quản lý nhiều dự án câu hỏi.
- Hỗ trợ bốn dạng câu hỏi:
  - Trắc nghiệm.
  - Đúng / Sai.
  - Trả lời ngắn.
  - Tự luận.
- Thêm hình ảnh, âm thanh, video và phần giải thích theo khả năng hỗ trợ của từng dạng câu.
- Phân loại, lọc, sắp xếp và quản lý ngân hàng câu hỏi.

### 🤖 Nhập câu hỏi có AI hỗ trợ

- Cung cấp prompt mẫu để sử dụng với ChatGPT hoặc Gemini.
- Nhập câu hỏi từ dữ liệu JSON.
- Kiểm tra và xem trước dữ liệu trước khi đưa vào ngân hàng câu hỏi.

*Lưu ý: AI được sử dụng thông qua các nền tảng bên ngoài, không phải mô hình AI nội bộ của Quiz Craft.*

### 📊 Làm bài và thống kê

- Làm thử trực tiếp trên ứng dụng.
- Xuất bài tập thành tệp HTML dành cho học sinh.
- Hỗ trợ thiết lập thời gian, thang điểm, đáp án và quyền làm lại.
- Theo dõi kết quả và thống kê bài làm theo các chức năng được hỗ trợ.

### 🎨 Trải nghiệm sử dụng

- Nhiều giao diện màu sắc và chế độ hiển thị.
- Hỗ trợ nhiều ngôn ngữ.
- Có thể cài đặt ứng dụng web trên thiết bị tương thích.
- Có các tiện ích âm thanh, giao diện động và nhắc nghỉ.

---

## 🚀 Bắt đầu sử dụng

1. Truy cập [Quiz Craft](<https://hovsu2009.github.io/quiz-craft/>).
2. Tạo dự án và bắt đầu biên soạn câu hỏi.
3. Có thể viết câu hỏi thủ công hoặc sử dụng AI bên ngoài để tạo dữ liệu JSON.
4. Kiểm tra nội dung, đáp án và thiết lập bài tập.
5. Xuất tệp HTML để gửi cho học sinh.

Xem hướng dẫn chi tiết tại: [Hướng dẫn sử dụng](<https://hovsu2009.github.io/quiz-craft/guide.html>).

---

## 📚 Tài liệu dự án

| Tài liệu | Nội dung |
| --- | --- |
| [Hồ sơ sản phẩm và tài liệu kỹ thuật](<docs/quiz-craft-overview.md>) | Mô tả sản phẩm, chức năng, công nghệ và giới hạn kỹ thuật |
| [Hướng dẫn sử dụng](<guide.html>) | Hướng dẫn thao tác |
| [Giới thiệu](<about.html>) | Thông tin và định hướng dự án |
| [Điều khoản sử dụng](<terms.html>) | Quy định sử dụng |
| [Ủng hộ nhà phát triển](<support.html>) | Hình thức ủng hộ tự nguyện |

---

## ☁️ Cơ chế lưu trữ & Công nghệ

### Lưu trữ thông minh — Toàn quyền sở hữu đề thi
- **Đề thi nằm trọn trên Google Drive của bạn:** Quiz Craft không lưu nội dung bài tập gốc lên máy chủ trung gian. Mọi bộ đề đều được lưu thẳng vào **Google Drive cá nhân** của người tạo, giúp bạn dễ dàng chuyển đổi máy tính, điện thoại mà vẫn lấy lại đề để soạn tiếp hoặc giao bài bất cứ lúc nào.
- **Máy chủ gọn nhẹ:** Supabase chỉ đóng vai trò ghi nhận tên người chơi và cập nhật **bảng xếp hạng trực tuyến**, hoàn toàn không giữ quyền kiểm soát nội dung bài tập của bạn.
- **Tự động dọn dẹp sau 30 ngày:** Nếu một phòng thi, bảng xếp hạng hoặc tài khoản bỏ trống quá **30 ngày không có ai truy cập**, hệ thống sẽ tự động dọn dẹp dữ liệu trên máy chủ cho gọn nhẹ. **File đề gốc trên Google Drive của bạn vẫn còn nguyên vẹn** — khi cần thi lại chỉ việc mở và xuất lại đề là xong!

### Thành phần kỹ thuật
- HTML, CSS và JavaScript.
- IndexedDB, localStorage và Google Drive API (`drive.file`).
- Supabase và Google Apps Script.
- JSON và Web Crypto API.

Một số thành phần backend và cấu hình triển khai không được công khai trong Repository. Vì vậy, không phải mọi chi tiết về máy chủ và bảo mật đều có thể được xác minh từ mã nguồn công khai.

---

## 💡 Định hướng dự án

Quiz Craft hướng đến các nguyên tắc:

- Dễ tiếp cận và dễ sử dụng.
- Khuyến khích sáng tạo nội dung học tập.
- Tôn trọng dữ liệu và nội dung do người dùng tạo.
- Minh bạch về chức năng và giới hạn kỹ thuật.
- Tiếp nhận phản hồi để cải thiện sản phẩm.
- Duy trì mô hình sử dụng miễn phí theo chính sách công bố; ủng hộ là hoàn toàn tự nguyện.

---

## 👨‍💻 Nhà phát triển

**Hồ Viết Sử**
Nickname: hovsu2009
Sinh ngày 11/09/2009
Hiện đang học ở trường THPT Bắc Yên Thành
một số thông tin:
- Facebook: https://facebook.com/hovsu2009
- X: https://x.com/hovsu2009
- TikTok: https://tiktok.com/@hovsu2009
- YouTube: https://youtube.com/@hovsu2009
---

## © Bản quyền

Quiz Craft là dự án có bản quyền riêng. Việc công khai Repository không đồng nghĩa với việc cấp quyền sao chép, chỉnh sửa, phân phối lại hoặc sử dụng thương mại.

Vui lòng đọc tệp [LICENSE](<LICENSE>) trước khi sử dụng mã nguồn.

---

*Quiz Craft — Học tập · Sáng tạo · Chinh phục.*
