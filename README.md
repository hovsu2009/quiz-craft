# 🎓 Quiz Craft

**HỌC TẬP · SÁNG TẠO · CHINH PHỤC**

Quiz Craft là nền tảng web hỗ trợ giáo viên và người biên soạn tạo ngân hàng câu hỏi, thiết kế bài tập, xuất đề thi và theo dõi kết quả học tập.

Dự án được khởi xướng và phát triển bởi **Hồ Viết Sử (hovsu2009)** với định hướng xây dựng một công cụ giáo dục dễ tiếp cận, linh hoạt và không biến khả năng chi trả thành rào cản học tập.

🌐 **Website:** https://hovsu2009.github.io/quiz-craft/

---

## ✨ Tính năng chính

### 📝 Biên soạn câu hỏi

- Tạo và quản lý nhiều dự án câu hỏi, hỗ trợ gợi ý từ khóa thông minh theo 16 môn học và định dạng nhanh công thức Toán – Lý – Hóa.
- Hỗ trợ bốn dạng câu hỏi:
  - Trắc nghiệm.
  - Đúng / Sai (4 phát biểu, tùy chỉnh điểm theo từng mức).
  - Trả lời ngắn (chuẩn hóa số thập phân, phân số, số âm).
  - Tự luận.
- **Trợ lý dựng Hình học 2D/3D & Đồ thị hàm số tự động (`QCGeo`):** Tự động nhận diện mô tả văn bản tiếng Việt để dựng hình học phẳng (tam giác, tứ giác, đường tròn, tiếp tuyến, đường kính xoay góc, trục số, hệ tọa độ `Oxy`), mô hình hình học không gian 3D xoay 360° (hình chóp, lăng trụ, tứ diện, hình nón, hình trụ, nón cụt, trụ cụt, chóp cụt, bát diện đều) và vẽ đồ thị hàm số có hiệu ứng uốn biến dạng mượt mà.
- **Phòng vẽ Mở rộng & Khóa nhiều hình (`Studio & Lock`):** Cho phép mở rộng khung vẽ lớn kèm ô nhập công thức bên dưới, lăn chuột thu phóng, xoay/lật góc nhìn, khóa cứng nhiều hình trên cùng một câu hỏi (lưu gọn trong `<iframe>` cuộn ngang) và tự động điền công thức vào đáp án trắc nghiệm; học sinh làm bài cũng có thể xoay/lật ảnh, vẽ nháp đường phụ trực tiếp trên hình và xoay khối 3D 360°.
- Kéo thả hoặc dán nhanh (`Ctrl + V`) hình ảnh, âm thanh, video trực tiếp vào từng câu hỏi, đáp án và phần giải thích.
- Phân loại, lọc câu trùng, sắp xếp, chọn hàng loạt và Hoàn tác/Làm lại (`Ctrl + Z` / `Ctrl + Y`).

### 🤖 Tách đề Offline & Nhập câu hỏi có AI hỗ trợ

- **Tách đề Offline trực tiếp từ Word (`.docx`) & PDF:** Tự động bóc tách câu hỏi, công thức Toán – Hóa, cắt ảnh gốc, nhận diện đáp án tô đỏ/gạch chân và gắn nhãn cảnh báo `⚠️ Lỗi?` nếu câu chưa có đáp án.
- **Nhập đề JSON có AI hỗ trợ:** Cung cấp prompt mẫu dùng với ChatGPT/Gemini; hỗ trợ dán hoặc **kéo thả tệp `.json`**, cứu dữ liệu lỗi một phần và tách nhiều mã đề.
- **Chia mã đề 4 phần & Kho đề mẫu cộng đồng:** Tự động bốc mã đề (`MĐ-XXXX`) giữ đúng cấu trúc 4 phần, kèm Kho đề mẫu chia sẻ công khai qua Google Drive theo môn học và khối lớp 1–12.

*Lưu ý: Tính năng AI được sử dụng thông qua các nền tảng bên ngoài (ChatGPT/Gemini), không phải mô hình AI nội bộ của Quiz Craft.*

### 📊 Phát hành đề, Làm bài & Sổ điểm Excel (`stats.html`)

- Làm thử trực tiếp trên ứng dụng với đồng hồ đếm ngược và phân tích mức độ.
- **Phát hành đa kênh:** Tải **tệp HTML độc lập** (chạy tốt cả khi mất mạng) hoặc **tạo Link rút gọn 5 ký tự & Mã QR mở nhanh (`play.html`)** tối ưu cho điện thoại iOS/Android.
- Hỗ trợ thiết lập mật khẩu đề, thời gian, thang điểm, đảo đề, hiện đáp án và chống gian lận 4 mức.
- **Sổ điểm chi tiết (`stats.html`):** Quản lý danh sách lớp từ file Excel (`.xlsx`/`.xls`/`.csv`), bảng ma trận điểm theo từng đề, so sánh học sinh và xuất báo cáo `.xls`.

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
| [Phòng thi trực tuyến](<play.html>) | Làm bài trực tiếp qua Link rút gọn 5 ký tự hoặc Mã QR |
| [Sổ điểm chi tiết](<stats.html>) | Bảng ma trận quản lý danh sách lớp Excel, so sánh học sinh và xuất `.xls` |
| [Hướng dẫn sử dụng](<guide.html>) | Hướng dẫn thao tác |
| [Giới thiệu](<about.html>) | Thông tin và định hướng dự án |
| [Điều khoản sử dụng](<terms.html>) | Quy định sử dụng |
| [Ủng hộ nhà phát triển](<support.html>) | Hình thức ủng hộ tự nguyện |

---

## ☁️ Cơ chế lưu trữ & Công nghệ

### Lưu trữ thông minh — Toàn quyền sở hữu đề thi
- **Đề thi nằm trọn trên Google Drive của bạn:** Quiz Craft không lưu nội dung bài tập gốc lên máy chủ trung gian. Mọi bộ đề đều được lưu thẳng vào **Google Drive cá nhân** của người tạo, giúp bạn dễ dàng chuyển đổi máy tính, điện thoại mà vẫn lấy lại đề để soạn tiếp hoặc giao bài bất cứ lúc nào.
- **Máy chủ gọn nhẹ:** Supabase chỉ đóng vai trò ghi nhận tên người chơi và cập nhật **bảng xếp hạng trực tuyến**, hoàn toàn không giữ quyền kiểm soát nội dung bài tập của bạn.
- **Gia hạn trượt & Tự động dọn dẹp 30 ngày (`min(x + 3, 30)`):** Mỗi lần có người truy cập phòng thi hoặc bảng điểm, hạn lưu trữ được gia hạn thêm 3 ngày (tối đa 30 ngày kể từ lúc truy cập); dữ liệu bỏ trống quá **30 ngày** sẽ tự động được dọn sạch định kỳ qua GitHub Actions / Apps Script. **File đề gốc trên Google Drive của bạn vẫn còn nguyên vẹn** — khi cần thi lại chỉ việc mở và xuất lại đề là xong!

### Thành phần kỹ thuật
- HTML, CSS và JavaScript thuần (không framework, hỗ trợ PWA ngoại tuyến `sw.js`).
- IndexedDB, localStorage và Google Drive API (`drive.file`).
- Kiến trúc cân bằng tải **6 cụm Supabase + xoay vòng 6 trạm Google Apps Script** (600 OTP/ngày).
- JSON và Web Crypto API (`SHA-256`).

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



========================================================================================================
# QUIZ CRAFT — Hồ sơ sản phẩm & Tài liệu kỹ thuật
**Nhà phát triển:** Hồ Viết Sử  
**Nickname trực tuyến:** hovsu2009  
**Website:** https://hovsu2009.github.io/quiz-craft/  
**Ngày rà soát:** 10/12/2026  
> “Không biến khả năng chi trả thành rào cản tiếp cận công cụ học tập. Sự ủng hộ là tự nguyện, không phải vé vào cửa.”


---

# Lời mở đầu và quy tắc đọc tài liệu
Tài liệu này mô tả Quiz Craft dựa trên gói mã nguồn mới nhất người phát triển cung cấp, trong đó `index.html` (cùng `style.css`, bộ 12 module `scripts/01-*.js` đến `scripts/12-*.js` và bộ tiện ích `qc-*.js`) là ứng dụng soạn đề chính, kết hợp với `play.html` + `exam-shell.html` (phòng thi trực tuyến qua Link/QR) và `stats.html` (sổ điểm ma trận Excel & thống kê chi tiết).. Những trang giới thiệu, hướng dẫn, bảo mật, điều khoản, ủng hộ và phản hồi được tóm lược ngắn hơn; phần phân tích chi tiết tập trung vào chức năng, giao diện và luồng dữ liệu của ứng dụng.
**Về tên gọi:** Hồ Viết Sử là tên nhà phát triển. HOVSU2009 là nickname/biệt danh trực tuyến, không phải tên gọi khác hay tên thật thứ hai.
**Về quá trình tạo ra dự án:** Quiz Craft được khởi xướng, định hướng và điều phối bởi Hồ Viết Sử, với sự hỗ trợ của các công cụ AI trong nghiên cứu, lập trình, phân tích lỗi và cải thiện sản phẩm. Không mô tả dự án như thành quả được làm hoàn toàn thủ công bởi một người duy nhất.
## Phân biệt ba mức độ bằng chứng
- **Đã thấy trong mã nguồn:** có thể chỉ ra thành phần, cấu trúc hoặc hành vi tương ứng trong các file được cung cấp.
- **Được trang/tài liệu dự án công bố:** là tuyên bố hoặc chính sách thể hiện trong `llms.txt`, trang giới thiệu, điều khoản, hướng dẫn hoặc trang hỗ trợ; chưa chắc đã được kiểm chứng ở backend.
- **Chưa thể xác minh:** cần thêm mã nguồn máy chủ, cấu hình triển khai, cơ sở dữ liệu hoặc kiểm thử trực tiếp. Tài liệu không biến điều chưa xác minh thành lời cam kết.
> **Kiến trúc hạ tầng đã xác minh (10/12/2026):** Hệ thống vận hành theo mô hình cân bằng tải **6 cụm Supabase + 6 trạm Google Apps Script** (`config.js` / `QC_ROUTER`), kết hợp tự động làm sạch dữ liệu quá hạn theo cơ chế gia hạn trượt 30 ngày (`min(x + 3, 30)`).

# 1. Tổng quan về Quiz Craft
Quiz Craft là nền tảng web hỗ trợ giáo viên/người biên soạn tạo ngân hàng câu hỏi, thử bài, cấu hình bài tập, xuất đề thành tệp HTML và theo dõi kết quả trực tuyến; học sinh có thể mở bài tập, làm bài, nộp bài và xem kết quả theo thiết lập của người tạo đề.
Sản phẩm hướng đến quy trình khép kín: **tạo nội dung → rà soát → thử làm → thiết lập → xuất/chia sẻ tệp → học sinh làm bài → chấm điểm → xem thống kê**. Không bắt buộc đăng nhập cho thao tác soạn câu hỏi và làm thử cơ bản; tài khoản giáo viên được yêu cầu ở các luồng xuất bài tập và thống kê có đồng bộ.
| Thông tin | Mô tả |
| --- | --- |
| Tên sản phẩm | Quiz Craft |
| Thông điệp | HỌC TẬP · SÁNG TẠO · CHINH PHỤC |
| Website | https://hovsu2009.github.io/quiz-craft/ |
| Nhà phát triển | Hồ Viết Sử |
| Nickname | HOVSU2009 |
| Đối tượng chính | Giáo viên, người biên soạn đề, học sinh và người tự học |
| Mô hình tiếp cận | Miễn phí theo định hướng công bố; ủng hộ tài chính tự nguyện |
| Quảng cáo | Không thấy tích hợp quảng cáo trong gói mã nguồn được rà soát; dự án công bố định hướng không quảng cáo |
| Ngôn ngữ giao diện chính | Việt, Anh, Trung, Nhật, Hàn |
| Bốn dạng câu hỏi | Trắc nghiệm, Đúng/Sai, Trả lời ngắn, Tự luận |

> Công nghệ là công cụ, giáo dục là mục tiêu.
> — Triết lý định hướng của Quiz Craft

# 2. `index.html` & các module — ứng dụng lõi và thành phần chi tiết
`index.html` cùng các module tách rời (`style.css`, `scripts/01-*.js` đến `scripts/12-*.js`, `qc-local-python.js`, `qc-exam-variants.js`, `qc-drive-auto-refresh.js`, `qc-i18n.js`, `qc-pwa.js`, `qc-human-activity.js`, `qc-teacher-navigation-guard.js`, `qc-keyword-loader.js`, `qc-keywords-finish.js`, `autocomplete.js`) là trung tâm vận hành của Quiz Craft.
 **Riêng tệp HTML xuất cho học sinh vẫn được đóng gói nguyên khối thành 1 tệp độc lập duy nhất** để hoạt động ổn định cả khi mở ngoại tuyến.
## 2.1. Thanh công cụ trên cùng và điều khiển toàn cục
- **Thanh công cụ soạn đề:** luôn ghim cố định trên đầu trang (`sticky`); khi bấm **Ẩn**, thanh điều hướng trên cùng và 4 nút phụ (*Đồ họa, Ngôn ngữ, Giao diện, Âm thanh*) mờ dần biến mất trước rồi ô chọn đề từ từ giãn dài mượt mà (`1.5s linear`) lấp kín hàng; khi bấm **Hiện**, ô đề thu ngắn lại (`0.6s linear`) trước khi 4 nút phụ hiện lại.
- **Chất lượng đồ họa:** có ba mức Cao, Trung bình và Thấp để điều chỉnh hiệu ứng/khối lượng hiển thị trên thiết bị.
- **Cài đặt ứng dụng:** có nút cài đặt ứng dụng web; `manifest.json` khai báo tên ứng dụng, biểu tượng, màu giao diện, hướng hiển thị và chế độ standalone.
- **Chọn ngôn ngữ:** menu chính tải một trong năm bộ từ điển ngôn ngữ ở thư mục `lang/` và ghi nhớ ngôn ngữ đã chọn trong trình duyệt.
- **Chọn giao diện:** có 10 giao diện màu định sẵn, thêm chế độ Tự động và Tùy chọn nền riêng.
- **Âm thanh:** bật/tắt âm thanh giao diện và hiệu ứng âm thanh trong quá trình thao tác/làm bài.
- **Quản lý dự án:** tạo dự án mới, chuyển dự án, xóa dự án hiện tại hoặc dự án được chọn và xuất bài tập.
- **Tài khoản:** mở đăng nhập/đăng ký, xem trạng thái phiên và mở cài đặt tài khoản.
- **Trình phát nhạc/piano:** mở thư viện nhạc, phát/tạm dừng, chuyển bài, lặp, chỉnh tốc độ/âm lượng và nạp tệp âm thanh hoặc MIDI.
## 2.2. Dự án và cơ chế lưu trên thiết bị
Ứng dụng có khái niệm dự án để tách bộ câu hỏi theo môn học, chủ đề, lớp hoặc mục đích. Mỗi dự án có tên, danh sách câu hỏi, một số thông tin mô tả và thiết lập riêng. Người dùng có thể đổi qua lại giữa các dự án thay vì trộn mọi câu hỏi vào một danh sách duy nhất.
Trong mã nguồn, lớp lưu trữ ưu tiên **IndexedDB**, đồng thời thử `localStorage` làm phương án dự phòng; còn có nhánh tích hợp `miniappsAI.storage` nếu môi trường cung cấp. Ứng dụng lưu dữ liệu dự án, bản nháp, thiết lập, lựa chọn dự án và tiến độ làm bài ở bộ nhớ trình duyệt.
- Tự động lưu bản nháp và thay đổi của bộ câu hỏi; trạng thái lưu được phản ánh trên giao diện.
- Có cơ chế khôi phục bản nháp/bài làm chưa nộp sau khi tải lại trang hoặc mở lại trong cùng môi trường lưu trữ.
- Có thể xuất JSON hoặc kết nối **Google Drive cá nhân** (`☁️ Đồng bộ từ đám mây`) để lưu trực tiếp đề thi vào thư mục `Quiz Craft` riêng của giáo viên (chỉ dùng quyền `drive.file` đối với tệp do ứng dụng tạo ra). Hỗ trợ lưu **2 bản độc lập**: *Lưu bản đang làm* và *Lưu bản Backup* cố định, đồng thời cho phép đổi tài khoản Google Drive nhanh chóng.
> **Điểm cần hiểu đúng:** khi chưa kết nối Google Drive, dữ liệu trong IndexedDB/localStorage chỉ nằm trên trình duyệt hiện tại. Giáo viên nên kết nối Google Drive hoặc xuất JSON để đồng bộ giữa nhiều thiết bị.

## 2.3. Ba cách tạo câu hỏi: thủ công, tách Offline Word/PDF và nhập JSON có AI hỗ trợ
### A. Viết thủ công
Người biên soạn điền nội dung câu hỏi, chọn dạng câu, nhập đáp án/lựa chọn, gắn mức độ, thêm giải thích và đính kèm media. Có điều hướng câu trước/sau và nhảy nhanh đến câu đang chỉnh sửa.
### B. Tách đề Offline trực tiếp từ Word (.docx) & PDF (`qc-local-python.js`)
Trình phân tích cục bộ chạy 100% trên trình duyệt hỗ trợ bóc tách trọn vẹn 4 dạng câu hỏi, công thức Toán/Hóa (OMML/LaTeX), hỗ trợ **nhiều ảnh (`mediaItems`) cho mỗi câu** và tự động chụp các **bảng số liệu (`<w:tbl>`)** trong Word thành ảnh PNG. Hệ thống tự nhận diện đáp án qua gạch chân, màu sắc RGB nổi bật, so sánh màu/định dạng khác biệt duy nhất giữa 4 lựa chọn A–D, bảng đáp án cuối đề hoặc đáp án số (âm/thập phân/phân số) ở câu Trả lời ngắn; đồng thời đồng bộ cờ cảnh báo **`⚠️ Nghi lỗi` (tô viền vàng)** sang ngân hàng câu hỏi và tự động gỡ cảnh báo khi giáo viên sửa xong.
### C. Nhập đề tự động bằng JSON
Quiz Craft không thể hiện một mô hình AI nội bộ đang tự đọc tài liệu và tự tạo câu hỏi trên máy chủ. Thay vào đó, giao diện cung cấp câu lệnh mẫu và liên kết mở ChatGPT hoặc Gemini. Quy trình là: người dùng tự gửi PDF/Word hoặc nội dung cho công cụ AI bên ngoài, yêu cầu AI trả JSON theo cấu trúc Quiz Craft, sao chép JSON, quay lại trang và dán vào bộ nhập.
1. Mở chế độ “Nhập đề tự động (JSON)” và sao chép prompt mẫu.
2. Mở ChatGPT hoặc Gemini trong dịch vụ bên ngoài; tải tài liệu hoặc dán văn bản mà mình có quyền chia sẻ.
3. Yêu cầu AI chuyển nội dung sang cấu trúc JSON theo prompt; rà soát đáp án và công thức trước khi mang về.
4. Dán JSON, tải file JSON từ thiết bị hoặc **kéo thả trực tiếp tệp `.json`** vào khung Nhập đề tự động, sau đó kiểm tra/xem trước.
5. Chọn **Nối tiếp** để ghép vào cuối bộ câu hỏi hiện tại hoặc **Thay thế** để thay toàn bộ; chỉ áp dụng khi dữ liệu hợp lệ.
Bộ nhập có khả năng nhận một số tên trường/kiểu câu phổ biến, chuẩn hóa dạng dữ liệu, sửa một số lỗi JSON thường gặp và cố gắng cứu các đối tượng câu hỏi còn hợp lệ khi tệp bị lỗi một phần. Gói JSON có thể chứa nhiều dự án; các mã đề/dự án được tách thành các dự án riêng khi cấu trúc hỗ trợ.
> **Cảnh báo AI:** AI có thể tự tạo sai dữ kiện, đáp án, công thức hoặc hình minh họa. Quiz Craft là công cụ nhập/biên tập và kiểm tra dữ liệu; người ra đề vẫn phải kiểm duyệt. Khi dùng ChatGPT/Gemini, dữ liệu được gửi sang nền tảng bên ngoài theo chính sách của nền tảng đó.

## 2.4. Bốn dạng câu hỏi
### 1) Trắc nghiệm
Câu trắc nghiệm có các lựa chọn A–D; hệ thống cần ít nhất hai lựa chọn hợp lệ. Lựa chọn có thể gồm chữ, ảnh hoặc cả hai. Người tạo đề chọn đáp án đúng; có thể viết giải thích chung hoặc giải thích riêng cho từng phương án. Tính năng xem nhanh đáp án giúp đối chiếu toàn bộ câu trong bộ đề.
### 2) Đúng / Sai
Một câu Đúng/Sai được tổ chức thành bốn phát biểu a–d; học sinh chọn Đúng hoặc Sai ở từng phát biểu. Giáo viên có thể thiết lập điểm theo số phát biểu đúng ở từng mức hoặc chọn chia đều. Hệ thống có thể hiển thị tổng hợp số phát biểu đúng và giải thích.
### 3) Trả lời ngắn
Người tạo đề nhập đáp án mong đợi để hệ thống đối chiếu với câu trả lời. Hàm chuẩn hóa trong mã xử lý Unicode, chữ hoa/thường, khoảng trắng và một số biến thể ký hiệu số. Phân số, số nguyên, số âm và số thập phân dùng dấu chấm hoặc dấu phẩy được quy đổi để so sánh giá trị tương đương khi bộ phân tích nhận diện được dạng số hợp lệ. Chuỗi văn bản không phải số vẫn được so sánh sau chuẩn hóa cơ bản.
### 4) Tự luận
Học sinh viết câu trả lời dài. Mã nguồn không thể hiện chấm tự luận bằng một mô hình AI; trang kết quả có vùng để giáo viên nhập điểm từng câu tự luận và cộng vào kết quả tổng. Có thể lưu đáp án tham khảo/ý chính để giáo viên nhớ nội dung cần xem xét.
## 2.5. Media, giải thích và định dạng Toán – Hóa
- Có thể đính kèm nhiều ảnh; hỗ trợ chọn tệp, dán bằng `Ctrl + V` và **kéo thả trực tiếp từ máy tính** vào đúng từng vùng mục tiêu (câu hỏi chính, từng đáp án A/B/C/D, từng phát biểu Đúng/Sai a/b/c/d, vùng giải thích) với khung phát sáng nhận diện vùng thả.
- Ảnh có thể gắn ở câu hỏi, lựa chọn và phần giải thích; video/âm thanh được thiết kế để dùng ở phần nội dung câu hỏi.
- Có phần giải thích chung và phần giải thích riêng cho lựa chọn trắc nghiệm; ảnh giải thích có thể được đính kèm.
- Bộ hiển thị rich text nhận diện một số công thức hóa học để tạo chỉ số dưới, số mũ, phân số và các mũi tên phản ứng như `->`, `<=>`, `<-->`. Đây là bộ định dạng theo mẫu ký hiệu thông dụng, không nên xem là trình biên dịch LaTeX/toán học tổng quát.
- Nội dung media dạng data URL có thể được đóng gói cùng dự án hoặc tệp HTML xuất ra; media liên kết từ máy chủ ngoài vẫn có thể phụ thuộc mạng và quyền truy cập.
## 2.6. Ngân hàng câu hỏi và thao tác nâng cao
Ngân hàng câu hỏi không chỉ là danh sách tuyến tính. Người dùng có thể phân loại, lọc, sắp xếp, chọn nhiều câu và thực hiện thao tác hàng loạt.
- **Kiểu phân loại:** không phân loại, theo mức độ hoặc theo kiểu câu hỏi.
- **Bộ lọc nội dung:** câu có ảnh, câu cần ảnh, câu giống nhau và câu có đáp án giống nhau.
- **Lọc chi tiết:** theo mức độ và theo dạng câu; có chế độ xem nhanh đáp án.
- **Sắp xếp:** thứ tự ban đầu, tên câu A–Z, nội dung dài/ngắn, ưu tiên câu có ảnh.
- **Thao tác từng câu:** sửa, nhân bản, đảo đáp án ngẫu nhiên, tách sang dự án mới; menu 3 chấm/chuột phải được dùng để mở lệnh nhanh.
- **Chọn nhiều:** bấm trực tiếp thẻ câu hỏi, giữ `Shift` để chọn theo dải, hoặc chọn tất cả; thanh thao tác hàng loạt gồm nhân bản, đảo câu cùng loại và đáp án, tách dự án, xóa.
- **Kéo thả:** đổi thứ tự các câu cùng loại trong ngân hàng khi không bật bộ lọc; có thể kéo thả để đổi vị trí đáp án/phát biểu theo logic của trình soạn.
- **Hoàn tác/Làm lại:** có lịch sử theo dự án; hỗ trợ nút ↩️/↪️ và phím `Ctrl + Z`, `Ctrl + Y` hoặc `Ctrl + Shift + Z`.
- **Nhập từ dự án khác:** mở các thư mục theo dạng câu, chọn một hoặc nhiều câu để ghép vào cuối dự án hiện tại.
- **Bảng đáp án nhanh:** tự động tổng hợp đáp án các câu chấm tự động (Trắc nghiệm, Đúng/Sai, Trả lời ngắn; ẩn câu Tự luận), bố trí 10 câu mỗi hàng và ẩn viền các ô trống dư ở hàng cuối để đối chiếu nhanh.
## 2.7. Phân tích câu hỏi
Khu vực phân tích câu hỏi hiển thị tổng số câu, số câu đã gắn mức độ/chưa gắn mức độ, phân bố theo mức độ và theo loại câu. Mục tiêu là giúp giáo viên nhận biết ngân hàng câu hỏi đang thiên về dạng nào hoặc mức độ nào, từ đó cân đối bộ đề trước khi phát hành.
## 2.8. Mục “Làm thử” — học sinh thử trực tiếp trên nội dung hiện tại
- Đồng hồ đếm ngược nếu bài có giới hạn thời gian; lựa chọn không giới hạn nếu không đặt thời gian.
- Thanh tiến độ, câu hiện tại/tổng số câu, điều hướng câu trước/sau hoặc nhảy đến câu khác.
- Điểm tạm tính, chuỗi trả lời đúng và tùy chọn bật/tắt giải thích trong lúc làm thử.
- Lưu tiến độ chưa nộp trên thiết bị; khi mở lại có thể khôi phục hoặc bỏ qua bản lưu cũ.
- Khi hết giờ, hệ thống có thể tự nộp bài theo logic của bài làm.
- Màn hình kết quả có vòng điểm hoạt họa, số câu đúng, thời gian, biểu đồ theo mức độ, phần xem lại câu sai/chưa đúng và vùng nhập điểm tự luận.
- Có tùy chọn làm lại bài thử để kiểm tra nội dung sau khi sửa.
## 2.9. Thống kê dành cho giáo viên
Khu vực thống kê yêu cầu đăng nhập tài khoản giáo viên và tải dữ liệu đề/lượt làm từ backend. Người dùng có thể lọc theo lớp, chọn một hoặc nhiều đề, so sánh theo lớp hoặc theo đề, sắp xếp kết quả và chọn cách trình bày.
- Các kiểu xem gồm biểu đồ cột ngang, biểu đồ đường, biểu đồ tròn phân loại điểm, bảng so sánh và xếp hạng học sinh.
- Các chỉ số gồm điểm trung bình, số lượt học sinh–đề, phân bố mức điểm, số học sinh, điểm cao nhất/thấp nhất, số lần thi, thời gian và ngày nộp.
- Có báo cáo riêng từng đề, lịch sử nhiều lượt làm và khả năng lọc theo mã lớp/đề thuộc tài khoản giáo viên.
- Bảng xếp hạng sắp xếp theo điểm và thời gian theo logic phía giao diện; không nên coi xếp hạng là đánh giá toàn diện năng lực học sinh.
- **Sổ điểm ma trận Excel (`stats.html`):** cung cấp giao diện bảng tính ma trận (học sinh × đề thi, lưu tối đa 10 lượt/đề), hỗ trợ **kéo thả tệp `.xlsx`/`.xls`/`.csv`**, chọn cột tùy chỉnh, chọn/xóa nhiều lớp (có đếm ngược 5 giây), tích chọn nhiều học sinh trên cột STT (hỗ trợ giữ `Shift`) để **so sánh học sinh** hoặc **xóa học sinh/lịch sử thi trên Supabase**, tùy biến cột, `Ctrl + Z`/`Ctrl + Y`, xuất file `.xls` và đồng bộ sổ điểm lên Google Drive cá nhân.

## 2.10. Xuất bài tập và cấu hình đề
Nút “Xuất bài tập” hỗ trợ cả **tải tệp HTML độc lập** lẫn **tạo Link rút gọn 5 ký tự & Mã QR mở nhanh (`play.html?id=...`)**. Giáo viên cần đăng nhập trước khi xuất. Có thể chọn một dự án hoặc nhiều dự án để đóng gói nhiều đề trong cùng tệp HTML hoặc xuất JSON chuyển dự án.
Các tùy chọn có trong hộp thoại xuất gồm:
- **Thông tin:** tên bài tập, tên giáo viên hiển thị và mã lớp.
- **Mật khẩu đề:** mật khẩu dành cho tệp HTML tải về; mã nguồn dùng Web Crypto SHA-256 khi khả dụng và có nhánh dự phòng khác khi không dùng được Web Crypto. Đây là mật khẩu của tệp bài tập, không chứng minh cơ chế mật khẩu tài khoản được băm theo cùng cách.
- **Quyền truy cập:** công khai hoặc riêng tư.
- **Khóa bài:** không khóa, khóa theo thời điểm hoặc khóa ngay lập tức; có nút cập nhật trạng thái riêng trong hộp thoại.
- **Thời gian:** 15 phút, 45 phút, 90 phút hoặc không giới hạn.
- **Thang điểm:** điểm tối đa và điểm theo từng loại câu hỏi; Đúng/Sai có thể cấu hình chi tiết theo số phát biểu đúng hoặc chia đều.
- **Thời điểm hiện đáp án:** sau khi hoàn thành, hiện theo từng câu hoặc không hiện.
- **Quyền làm lại:** cho phép hoặc không cho phép học sinh làm lại theo thiết lập.
- **Đảo đề & Bốc mã đề 4 phần (`qc-exam-variants.js`):** đảo thứ tự câu hỏi và đáp án, tự động chia mã đề (`MĐ-XXXX`) giữ đúng cấu trúc 4 phần (Trắc nghiệm → Đúng/Sai → Trả lời ngắn → Tự luận); giáo viên có thể bốc thử đề ngay trên giao diện và tra cứu lại đúng cấu trúc của từng mã đề đã phát.
- **Kho đề mẫu cộng đồng (`qc_shared_catalog`):** cho phép giáo viên chia sẻ đề thi công khai qua Google Drive (chỉ lưu mã định danh file Drive nhẹ trên cụm cộng đồng), phân loại theo môn học và **Khối lớp 1–12**, hỗ trợ tìm kiếm nhanh, xem trước toàn bộ câu hỏi, tải bản sao về dự án cá nhân chỉ với 1 chạm và cho phép chính chủ gỡ bỏ đề đã đăng.
- **Kiểm soát nhịp làm bài:** giới hạn thời gian riêng cho từng câu hỏi, chống khoanh bừa siêu tốc (nếu chọn đáp án dưới 1,5 giây và bấm chuyển câu/nộp bài thì bị giữ phạt 5 giây đếm ngược), và cảnh báo mất tập trung che toàn màn hình khi đứng yên quá lâu trên một câu (chống tra AI).
- **Hạn chế hành vi & Bảo vệ hiển thị:** chống gian lận 4 mức khi rời trang/chia đôi màn hình (tùy chọn cấm thi ở lần 4 chờ giáo viên mở khóa), hạn chế sao chép/chuột phải, phủ chữ chìm định danh (watermark) và chế độ đèn pin (spotlight) soi từng vùng đề.
- **Chống ảnh chụp màn hình:** đang ở giai đoạn phát triển/thử nghiệm (tạm thời che màn hình khi mất tiêu điểm, nhấn PrintScreen hoặc in trang); giao diện ghi rõ không thể chặn tuyệt đối phím cứng hệ điều hành hay thiết bị chụp ngoài và khuyến nghị kết hợp watermark + đèn pin.
- **Email học sinh:** có thể yêu cầu đăng nhập email; khi tắt, luồng bài thi cho phép nhập họ tên/lớp mà không bắt buộc email.
- **Xuất nhiều đề:** chọn nhiều dự án, chọn tất cả hoặc chỉ xuất dự án hiện tại; JSON nhiều dự án giữ câu hỏi, đáp án và media.
- **In đề giấy & Xuất PDF chuẩn khổ A4 (`qc-print-a4.js`):** ngay sau khi soạn xong, giáo viên có thể bấm in trực tiếp ra giấy hoặc lưu tệp PDF chuẩn khổ A4 ngay trên trình duyệt với đầy đủ quốc hiệu/tiêu đề trường, chia 4 phần chuẩn, tự động xếp cột đáp án gọn gàng tiết kiệm giấy, kèm tùy chọn in bản đề thi trắng cho học sinh hoặc bản có gạch chân/tô đỏ đáp án cho giáo viên.
## 2.11. Tệp HTML cho học sinh và luồng làm bài
Tệp HTML xuất ra chứa giao diện làm bài và logic cần thiết để mở bài tập riêng. Học sinh mở tệp, nhập họ tên và lớp; nếu giáo viên bật yêu cầu email thì cần xác thực theo luồng được cung cấp. Nếu đề có mật khẩu, học sinh phải nhập đúng trước khi bắt đầu.
- Học sinh trả lời theo bốn dạng câu; có đồng hồ, điều hướng, tiến độ và nút nộp bài.
- Điểm tự động được tính cho trắc nghiệm, Đúng/Sai và trả lời ngắn; tự luận chờ giáo viên nhập điểm.
- Khi được phép, học sinh có thể xem giải thích/đáp án sau nộp hoặc theo từng câu, và có thể làm lại.
- Kết quả hiển thị vòng điểm, biểu đồ theo mức độ, câu đúng và phần xem lại; một số luồng có bảng xếp hạng lớp khi dữ liệu được đồng bộ.
- Tệp có nhiều đề có thể hiển thị bộ chọn đề; đề đã hoàn thành được đánh dấu để người học dễ theo dõi.
- Khi không có mạng, tệp có thể cung cấp lựa chọn tiếp tục ở chế độ không lưu hoặc in/tải PDF qua chức năng in của trình duyệt; media từ máy chủ ngoài có thể không hiển thị.
> **Link & QR trực tuyến (`play.html?id=...`) đã hoạt động hoàn chỉnh:** giáo viên có thể bấm *Sao chép liên kết* hoặc *Tạo mã QR mở nhanh* ngay trong hộp thoại Xuất bài tập để phát hành đề trực tuyến (mã ngắn 5 ký tự, tải được ảnh QR kèm tên đề và tự động cập nhật nội dung mới lên mã cũ mà không đổi link). Nếu giáo viên đã kết nối Google Drive, nội dung đề nằm trên Drive cá nhân của giáo viên và Supabase chỉ lưu ID tham chiếu (`{ gd: "..." }`); nếu chưa kết nối Drive, dữ liệu đề được lưu tạm trên Supabase và tự động xóa sau **30 ngày** không có ai sử dụng. Trên điện thoại, giao diện làm bài có thanh điều hướng **Trước / Sau (Nộp bài)** ghim cố định dưới đáy màn hình.

## 2.12. Cơ chế chống gian lận bốn mức
Khi giáo viên bật tùy chọn này, trình làm bài theo dõi các dấu hiệu như rời tab/chuyển sang ứng dụng khác hoặc thu nhỏ trình duyệt lâu hơn ngưỡng thiết lập. Giao diện mô tả bốn mức:
| Mức | Phản hồi được mô tả |
| --- | --- |
| 1 | Cảnh báo và tạm khóa thao tác 10 giây. |
| 2 | Tạm khóa 30 giây. |
| 3 | Tạm khóa 60 giây và cảnh báo mức nghiêm trọng. |
| 4 | Buộc xác thực/đăng nhập lại và làm lại từ đầu, hoặc khóa cứng Cấm thi chờ giáo viên mở khóa trên `stats.html` (nếu bật). |

Ngoài 4 mức rời tab/thu nhỏ màn hình, giáo viên có thể bật độc lập **cảnh báo mất tập trung** (phủ màn đen toàn màn hình khi học sinh đứng yên ở một câu quá ngưỡng giây quy định, tự mở lại khi có tương tác), **chống khoanh bừa siêu tốc** (giữ 5 giây nếu chọn đáp án dưới 1,5 giây rồi lướt tiếp), **watermark định danh** và **đèn pin soi từng vùng đề**. Đây là giám sát trạng thái trang/trình duyệt, không thể ngăn được việc dùng thiết bị khác bên ngoài màn hình nên chỉ đóng vai trò lớp hỗ trợ.
 Nó không thể biết mọi thứ xảy ra ngoài màn hình, không ngăn được việc dùng thiết bị khác và có thể bị ảnh hưởng bởi thông báo hệ điều hành, trình duyệt hoặc môi trường thiết bị. Vì vậy, cơ chế này chỉ là lớp hỗ trợ, không phải chứng nhận bài thi không gian lận.
## 2.13. Tài khoản và quản lý tài khoản
- Đăng ký/đăng nhập bằng email và mật khẩu; luồng đăng ký có bước yêu cầu mã OTP 6 chữ số gửi qua email.
- Có luồng quên mật khẩu/đặt lại mật khẩu và đổi tên hiển thị.
- Đổi mật khẩu yêu cầu mật khẩu cũ, mật khẩu mới, nhập lại và mã xác minh email theo giao diện.
- Có đăng xuất và vùng nguy hiểm để xóa tài khoản sau khi nhập chính xác cụm từ xác nhận.
- Luồng làm bài có thể tạo Guest ID, cho phép học sinh làm bài bằng họ tên/lớp khi giáo viên không bắt buộc email.
- Vai trò `GIAOVIEN` và `HOCSINH` được phân biệt trong dữ liệu phiên; học sinh chỉ cần đăng nhập khi cấu hình đề yêu cầu.
**Google OAuth:** `index.html` có tải thư viện Google Identity và có hàm khởi tạo đăng nhập Google, nhưng `GOOGLE_CLIENT_ID` được lấy từ `config.js`/cấu hình. File `config.js` không có trong ZIP và giao diện hiện hiển thị thông báo đăng nhập Google chỉ khả dụng sau khi cấu hình OAuth Client ID. Vì vậy, không thể xác nhận Google login đang hoạt động trong gói này.
## 2.14. Giao diện động, đồng hồ, bầu trời và thời tiết
Đây là một nhóm tiện ích thị giác khác biệt so với phần soạn đề thuần túy:
- **10 giao diện định sẵn:** Bạc hà, Hoàng hôn, Đại dương, Tím dịu, Đen trắng, Tối, Công nghệ, Ma trận, Vũ trụ và Than chì.
- **Tự động:** chuyển màu sáng/tối theo thời điểm trong ngày; có các hiệu ứng cảnh nền theo thời tiết trong chế độ tương ứng.
- **Tùy chọn:** người dùng có thể chọn ảnh hoặc video làm nền và chỉnh âm lượng video nền.
- **Đồng hồ bầu trời:** hiển thị giờ thực, buổi trong ngày và thông tin nhắc nghỉ; có thể đặt thời điểm nghỉ ngơi.
- **Hiệu ứng môi trường:** có thành phần mặt trời/mặt trăng, bầu trời, mưa/sấm chớp, sao băng, phi hành gia/khinh khí cầu và các hiệu ứng động khác.
- **Thời tiết:** chế độ tự động có gọi Open-Meteo. Mã phía trình duyệt thử xin quyền vị trí qua `navigator.geolocation`; nếu được chấp thuận, tọa độ được dùng trong truy vấn thời tiết. Nếu không có tọa độ, mã dùng một tọa độ mặc định đã đặt sẵn. Tọa độ được gửi trong yêu cầu tới dịch vụ thời tiết, không phải bằng chứng rằng vị trí được gửi vào hồ sơ tài khoản Quiz Craft.
> **Quyền vị trí:** người dùng có thể từ chối quyền vị trí của trình duyệt. Việc từ chối không đồng nghĩa tài khoản bị khóa; chỉ có thể khiến phần thời tiết tự động dùng vị trí mặc định hoặc không cập nhật như mong đợi.

## 2.15. Âm thanh, thư viện nhạc và piano
- Có âm thanh phản hồi giao diện và hiệu ứng khi thao tác/làm bài.
- Có dock trình phát nhạc với danh sách bài, yêu thích, bài trước/bài tiếp, phát/tạm dừng, lặp lại, tốc độ và âm lượng.
- Cho phép nạp tệp âm thanh phổ biến như MP3/WAV/OGG/M4A và tệp MIDI; tệp MIDI được phân tích để tạo chuỗi nốt phát bằng piano tích hợp.
- Có thể lưu thư viện nhạc trên thiết bị, tức là thư viện tùy chỉnh gắn với bộ nhớ trình duyệt hiện tại.
- Có nhạc/hiệu ứng nghỉ giải lao và tiện ích đồng hồ nhắc nghỉ; người dùng có thể tắt âm thanh nếu không cần.
## 2.16. Hiệu ứng sau bài làm và tương tác nhỏ
Mã nguồn có các chuỗi hoạt ảnh tương tác quanh vòng điểm sau khi hoàn thành bài. Khi màn hình kết quả ở trạng thái phù hợp và người dùng để trang yên, các chữ số có thể tạo cảnh bầu trời, sao băng, đom đóm và các đoạn hội thoại/hành động hoạt hình. Đây là lớp trang trí/giải trí không làm thay đổi điểm số hay đáp án.
## 2.17. Khả năng cài đặt và ngoại tuyến (PWA)
`manifest.json` và `sw.js` (`quiz-craft-pwa-v12`) đã hoàn thiện đầy đủ vòng đời `install`, `activate` và `fetch` (hỗ trợ `ignoreSearch: true`), tự động lưu cache toàn bộ tệp giao diện (`index.html`, `style.css`, `script.js`, bộ engine hình học `geo-*`, các module `qc-*.js`, `autocomplete.js`), bộ từ điển ngôn ngữ và kho gợi ý từ khóa để trang soạn đề hoạt động ổn định cả khi mất mạng. Đồng bộ điểm, đăng nhập, thống kê, thời tiết và media ngoài vẫn cần kết nối Internet.
Cần phân biệt: tệp HTML bài tập được đóng gói độc lập có thể hỗ trợ làm bài cục bộ; điều này khác với việc toàn bộ website chính có thể hoạt động ngoại tuyến. Đồng bộ điểm, đăng nhập, thống kê, thời tiết và media ngoài vẫn cần kết nối mạng.

## 2.18. Trợ lý dựng Hình học 2D/3D & Đồ thị hàm số tự động
Hệ thống tích hợp kiến trúc nhận diện hình học và giải tích theo mô-đun (`geo-recognition-engine`, `geo-graph-pro.js`, `geo-frustum-3d.js`, `geo-studio-lock.js`, `geo-sync-guard.js`), giúp giáo viên biến mô tả đề bài thành hình minh họa chuẩn sách giáo khoa ngay trong lúc gõ:
- **Hình học phẳng 2D linh hoạt:** Tự nhận diện và dựng tam giác (thường, vuông, cân, đều, đường cao, điểm nằm ngoài/trong kèm tỷ lệ đoạn thẳng), tứ giác (hình vuông, hình chữ nhật, hình bình hành tâm bất kỳ, hình thang cân/vuông có tỷ lệ 2 đáy), đường tròn (đường kính vuông góc hoặc tạo góc $\alpha^\circ$ có chuyển động quay nối tiếp, cặp tiếp tuyến cắt nhau kèm ký hiệu vuông góc tại tiếp điểm), trục số tập hợp và hệ trục tọa độ `Oxy`.
- **Đồ thị hàm số chuyên sâu (`geo-graph-pro.js`):** Giải mã biểu thức đa thức, phân thức 2 tầng, hàm lượng giác (`sin`, `cos`, `tan`, `cot`), mũ, logarit (`ln`, `log`); vẽ hệ trục `Oxy` có chia vạch đơn vị, tự ngắt nét và vẽ tiệm cận đứng nét đứt, hỗ trợ lăn con lăn chuột để thu phóng và có hiệu ứng duỗi thẳng / uốn cong biến dạng mượt mà (`1.5s`) mỗi khi sửa công thức.
- **Hình học không gian 3D xoay 360° (`geo-frustum-3d.js`):** Dựng mô hình 3D tương tác (kéo chuột xoay 2 trục tự do, lăn chuột thu phóng) cho hình chóp, lăng trụ, tứ diện (`S.ABC`, `ABCD`), hình nón, hình trụ, **hình nón cụt**, **hình trụ cụt**, **hình chóp cụt (tam giác/tứ giác)** và **khối bát diện đều** với đáy tròn elip 64 đoạn trơn mịn và tự động chia nét liền/nét đứt khuất.
- **Chế độ Phòng vẽ Mở rộng & Khóa nhiều hình (`geo-studio-lock.js`):** Bấm trực tiếp vào hình vẽ để mở không gian soạn thảo cỡ lớn kèm ô nhập bên dưới; hỗ trợ nút xoay 90°, lật ngang/dọc (tự động giữ nguyên hướng xoay/lật khi cập nhật đề) và ổ khóa `🔒` giúp cố định nhiều hình trên cùng một câu hỏi (xếp gọn trong `<iframe>` cuộn ngang, đánh số ngược mới nhất lên đầu) đồng thời tự động điền công thức vào đáp án trắc nghiệm để giáo viên xóa đề thay bằng câu dẫn nhận diện đồ thị.
- **Công cụ tương tác cho Học sinh (`exam-shell.html`):** Cả phòng thi trực tuyến lẫn tệp `.html` xuất ra 1 tệp độc lập đều tích hợp sẵn trình xem hình phóng to cho phép học sinh xoay 90°, lật ngang/dọc, lăn chuột thu phóng, bật **bút vẽ nháp đường phụ (`✏️ Vẽ nháp`)** trực tiếp lên hình và kéo xoay khối 3D 360°.

# 3. Các trang và tệp bổ trợ — tóm tắt
| Trang/tệp | Vai trò |
| --- | --- |
| `guide.html` | Hướng dẫn quy trình tạo đề, nhập JSON/AI, cấu hình, làm bài, thống kê, sao lưu và xử lý lỗi. |
| `about.html` | Giới thiệu mục tiêu, nhóm tính năng, giá trị và kênh liên hệ. |
| `security.html` | Giải thích QuizGuard, lý do xác minh, quy trình tương tác và giới hạn của lớp lọc bot. |
| `terms.html` | Điều khoản sử dụng, trách nhiệm người tạo đề/người làm bài, dữ liệu, bên thứ ba, giới hạn dịch vụ và sở hữu trí tuệ. |
| `support.html` | Ủng hộ tự nguyện qua chia sẻ, góp ý, báo lỗi, động viên và mã QR. |
| `feedback.html` | Bảng đánh giá/góp ý, lọc theo sao/thời gian, xem bài của mình, xuất CSV; trang ghi rằng bài cũ hơn một năm được dọn. |
| `autocomplete.js` | Mã bổ trợ tự động hoàn thành/đề xuất nhập liệu; cần kiểm tra tương tác cụ thể nếu thay đổi. |
| `lang/*.lang` | Năm bộ từ điển giao diện, mỗi bộ 374 mục theo phép đếm dòng khóa/giá trị trong ZIP. |
| `tips/P1.png`–`P5.png` | Hình minh họa các mức cảnh báo chống gian lận. |
| `favicon.svg`, `favicon.png` | Biểu tượng website/ứng dụng. |
| `play.html` | Phòng thi trực tuyến mở qua Link rút gọn 5 ký tự hoặc Mã QR (đọc dữ liệu từ Drive/Supabase). |
| `stats.html` | Sổ điểm ma trận Excel, quản lý danh sách lớp, so sánh học sinh, xóa lịch sử thi và xuất `.xls`. |
| `style.css`, `script.js`, `qc-*.js` | Các module giao diện, xử lý logic, đa ngôn ngữ, PWA và bảo vệ điều hướng tách từ `index.html`. |
| `scripts/addon/geo-*.js`, `geo/` | Bộ trợ lý dựng hình học 2D/3D, đồ thị hàm số (`geo-graph-pro.js`), khối tròn xoay/cụt 3D (`geo-frustum-3d.js`), phòng vẽ mở rộng & khóa nhiều hình (`geo-studio-lock.js`). |
| `manifest.json`, `sw.js` | Khai báo cài đặt PWA và Service Worker (`v12`) phục vụ cache ngoại tuyến đầy đủ. |
| `llms.txt` | Bản mô tả có cấu trúc để bot/AI dễ hiểu nội dung website; không bảo đảm mọi AI sẽ thu thập hoặc trích dẫn. |
| `robots.txt`, `sitemap.xml` | Hướng dẫn crawler và liệt kê URL cho công cụ tìm kiếm. |
| `README.md`, `LICENSE` | Ghi nhận chủ sở hữu và giới hạn sao chép/sử dụng mã nguồn. |

# 4. Cách Quiz Craft vận hành — từ người tạo đề đến học sinh
## 4.1. Luồng của giáo viên/người biên soạn
1. Truy cập website và tạo dự án mới hoặc mở dự án hiện có.
2. Tạo câu hỏi bằng cách viết thủ công hoặc dùng AI bên ngoài tạo JSON rồi nhập vào.
3. Bổ sung đáp án, giải thích, hình ảnh/media, mức độ và thang điểm.
4. Dùng ngân hàng câu hỏi để phân loại, lọc câu trùng, sắp xếp, chọn nhiều, nhân bản hoặc tách dự án.
5. Mở “Làm thử” để rà soát cách hiển thị, đồng hồ, đáp án, giải thích và kết quả.
6. Đăng nhập tài khoản giáo viên khi cần xuất bài hoặc truy cập thống kê trực tuyến.
7. Chọn cấu hình đề: tên, lớp, mật khẩu, quyền truy cập, khóa, thời gian, thang điểm, đáp án, làm lại, đảo đề và các tùy chọn chống gian lận.
8. Phát hành bài tập bằng cách tải **tệp HTML độc lập**, **sao chép Link rút gọn 5 ký tự / tạo Mã QR mở nhanh (`play.html?id=...`)** hoặc xuất JSON chuyển dự án.
9. Trong lúc thi (nếu bật chế độ *Cấm thi ở lần vi phạm thứ 4*), nếu có học sinh vi phạm và bị khóa cứng màn hình, tín hiệu cấm thi sẽ tự động báo về trang **Sổ điểm chi tiết (`stats.html`)**; giáo viên có thể bấm **Mở khóa thi tiếp** để màn hình máy học sinh tự đếm ngược `3 → 2 → 1` và tiếp tục làm bài mà không mất dữ liệu đã làm.
10. Khi học sinh nộp và dữ liệu được đồng bộ, giáo viên tải thống kê, lọc đề/lớp, so sánh học sinh và xuất báo cáo Excel.
## 4.2. Luồng của học sinh
1. Mở tệp HTML hoặc nội dung bài tập do giáo viên cung cấp.
2. Nhập họ tên và lớp; nếu đề bật bắt buộc email thì xác thực theo điều kiện bài thi.
3. Nhập mật khẩu đề nếu có, đọc hướng dẫn và bắt đầu làm bài.
4. Trả lời, điều hướng câu, xem đồng hồ và chịu các giới hạn bài thi mà giáo viên bật.
5. Nộp bài; hệ thống tính các dạng có thể chấm tự động và để tự luận chờ giáo viên chấm.
6. Xem điểm, biểu đồ, giải thích và bảng xếp hạng nếu thiết lập đề cho phép và kết nối máy chủ thành công.
## 4.3. Dữ liệu được lưu ở đâu?
| Nhóm dữ liệu | Nơi lưu/thành phần được thấy trong mã | Ghi chú |
| --- | --- | --- |
| Dự án và bản nháp giáo viên | IndexedDB, localStorage và Google Drive cá nhân (nếu giáo viên kết nối) | Lưu cục bộ hoặc trong thư mục `Quiz Craft` trên Drive riêng của giáo viên. |
| Danh sách lớp Excel & Ghi chú | localStorage và Google Drive cá nhân (`QuizCraft_SoDiem_...json`) | **100% không lưu danh sách Excel thô lên Supabase**; chỉ băm một chiều khi nhúng đối chiếu vào đề. |
| Nội dung câu hỏi & Media | Tệp HTML xuất ra, Google Drive cá nhân, hoặc lưu tạm trên Supabase (nếu tạo Link/QR mà chưa nối Drive) | Dữ liệu đề/Link/QR lưu tạm trên Supabase tự động xóa sau **30 ngày** không có tương tác. |
| Tài khoản, định danh đề & Bảng điểm | Bộ định tuyến 5 cụm Supabase (`Acc 1` → `Acc 5` theo `hash % 5`) | Phân tải đồng đều tài khoản, đề thi và điểm số học sinh; tự động gia hạn trượt 30 ngày (`min(x + 3, 30)`) mỗi khi có lượt truy cập và tự dọn sạch dữ liệu quá hạn. |
| Cộng đồng, Link/QR, Kho đề mẫu & Feedback | Cụm Supabase vệ tinh (`Acc 6`) + Google Drive | Lưu link rút gọn/QR, tín hiệu cấm thi, kho đề mẫu công cộng (chỉ lưu ID file Drive), ủng hộ và góp ý (giới hạn 300 ký tự). |
| Thời tiết | Open-Meteo | Chế độ tự động có thể dùng tọa độ trình duyệt nếu người dùng cấp quyền. |
| AI tạo nội dung | ChatGPT/Gemini khi người dùng tự mở và gửi tài liệu | Không phải dữ liệu gửi nội bộ cho mô hình riêng của Quiz Craft. |

# 5. Câu hỏi thường gặp
## 1) Quiz Craft có quảng cáo không? Có mất phí không?
Theo chính sách được nêu trong `llms.txt` và trang ủng hộ, Quiz Craft định hướng miễn phí 100%, không chèn quảng cáo hiện tại lẫn tương lai. Trong gói mã nguồn được rà soát không thấy SDK quảng cáo, vùng banner quảng cáo hay tích hợp mạng quảng cáo. Trang ủng hộ có mã QR nhưng đóng góp là hoàn toàn tự nguyện; không có bằng chứng trong giao diện cho thấy người dùng phải trả tiền để mở tính năng thiết yếu.
Cách diễn đạt đáng tin cậy: **“Quiz Craft miễn phí sử dụng, không đặt quảng cáo và không bắt buộc đóng góp. Nếu thấy dự án hữu ích, người dùng có thể ủng hộ tự nguyện.”** Không nên nói rằng mọi dịch vụ hạ tầng đều không phát sinh chi phí cho nhà phát triển; chi phí vận hành có thể tồn tại nhưng không được chuyển thành phí bắt buộc trong mô hình công bố.
## 2) Vì sao nên sử dụng website? Có đáng sử dụng không?
Quiz Craft đáng cân nhắc khi người dùng cần tự xây dựng bộ câu hỏi, thử ngay trong cùng giao diện, đóng gói bài thi thành tệp HTML, quản lý nhiều dự án và xem các báo cáo cơ bản theo lớp/đề. Điểm có ích nhất là gom nhiều bước vào một quy trình, đồng thời giữ khả năng sao lưu/chuyển câu hỏi bằng JSON.
Không có nền tảng nào bắt buộc phải dùng. Người dùng nên thử với một bài nhỏ, kiểm tra độ ổn định trên thiết bị của mình và chỉ dùng trong hoạt động phù hợp với mức độ kiểm soát dữ liệu hiện có. Với bài thi có tính quyết định cao, cần giáo viên rà soát và có phương án dự phòng.
## 3) Quiz Craft tốt hơn các nền tảng lớn ở điểm nào?
Không nên tuyên bố Quiz Craft tốt hơn mọi nền tảng lớn về tổng thể. Các sản phẩm lớn có thể có hạ tầng, quy mô, hỗ trợ, kho nội dung và tích hợp mạnh hơn. Điểm mạnh của Quiz Craft là hướng sử dụng cụ thể: miễn phí theo chính sách dự án, thao tác soạn–thử trong một trang, xuất HTML độc lập, chuyển dữ liệu JSON, nhiều tùy chọn biên soạn và cá nhân hóa giao diện.
| Nền tảng | Điểm mạnh được công bố trên trang chính thức | Khác biệt/định vị của Quiz Craft |
| --- | --- | --- |
| Quiz Craft | Soạn câu hỏi, JSON có AI hỗ trợ, tệp HTML, thống kê, 5 ngôn ngữ và giao diện nhiều chủ đề (theo ZIP). | Ưu tiên công cụ cá nhân gọn, xuất tệp HTML và quy trình dự án–ngân hàng câu hỏi; miễn phí/no-ads theo chính sách dự án. |
| Azota | Trang chính thức giới thiệu kiểm tra online/offline, OCR, số hóa ngân hàng câu hỏi, LMS, báo cáo và giám sát; trang giá có gói miễn phí và VIP. | Azota có hệ sinh thái và quy mô triển khai rộng hơn. Quiz Craft không nên tự nhận có hạ tầng, OCR, kho câu hỏi hay SLA ngang bằng. |
| Wayground (trước đây là Quizizz) | Tài liệu hỗ trợ chính thức mô tả assessment/quiz, lesson, passage, flashcards, video tương tác, 18+ dạng câu hỏi và báo cáo. | Wayground rộng hơn về hoạt động dạy học gamified/live và tài nguyên. Quiz Craft nhấn mạnh tệp HTML, JSON chuyển dự án và bộ chỉnh sửa cục bộ. |
| Google Forms | Google Forms hỗ trợ quiz, answer key, chấm tự động cho một số dạng câu, phản hồi, thống kê và chấm thủ công. | Google Forms đơn giản, tích hợp hệ sinh thái Google. Quiz Craft tập trung vào đóng gói HTML độc lập, dự án câu hỏi, Đúng/Sai bốn phát biểu và tùy chỉnh giao diện sâu hơn. |

Kết luận công bằng: Quiz Craft có thể phù hợp hơn với người thích tự quản lý bộ câu hỏi, cần xuất tệp HTML hoặc muốn dùng một công cụ miễn phí, nhiều tùy chỉnh. Azota/Wayground/Google Forms có thể phù hợp hơn với nhu cầu tổ chức quy mô lớn, hệ sinh thái rộng hoặc quy trình chuẩn hóa của trường/tổ chức. Lựa chọn phụ thuộc nhu cầu, không phải cuộc thi hơn-thua tuyệt đối.
## 4) Vì sao nhà phát triển quyết định không thu phí?
Triết lý được nhà phát triển định hướng là khả năng chi trả không nên trở thành rào cản để tiếp cận một công cụ học tập. Người dùng có thể sử dụng vì họ thực sự cần; khi có điều kiện và trân trọng công sức duy trì dự án, họ có thể ủng hộ tự nguyện. Sự ủng hộ không phải điều kiện để được dùng, không phải khoản thanh toán để mở khóa quyền lợi thiết yếu.
> Tôi muốn người ta sử dụng sản phẩm vì họ cần nó, ủng hộ nó vì họ trân trọng nó, chứ không phải vì họ bị buộc phải trả tiền để được tiếp cận nó.
> — Hồ Viết Sử

Điều này không có nghĩa hạ tầng miễn phí hoặc dự án không tốn công sức. Nó thể hiện lựa chọn mô hình: ưu tiên tiếp cận, duy trì bằng nỗ lực phát triển và sự đồng hành tự nguyện thay vì đặt paywall hay quảng cáo.
## 5) Muốn hợp tác với nhà phát triển thì làm thế nào?
Kênh liên hệ công bố trong dự án là email `hosu2k9@gmail.com`; các tài khoản mạng xã hội dùng nickname `@hovsu2009` trên Facebook, X, TikTok và YouTube.
- Ghi rõ bạn là ai ở mức cần thiết, muốn hợp tác theo hình thức nào và mục tiêu cụ thể là gì.
- Đính kèm đề xuất ngắn: vấn đề cần giải quyết, phần bạn có thể đóng góp, kết quả mong đợi và thời gian dự kiến.
- Nếu báo lỗi, ghi các bước tái hiện, trình duyệt/thiết bị, ảnh chụp màn hình phù hợp và kết quả mong đợi; tuyệt đối không gửi mật khẩu hoặc OTP.
- Nếu đề xuất tài trợ/chi trả/hợp đồng hoặc chia sẻ dữ liệu, cần làm rõ điều kiện bằng văn bản và có người giám hộ đáng tin cậy tham gia khi cần thiết.
Không có cam kết rằng mọi đề xuất sẽ được chấp nhận; hợp tác phụ thuộc khả năng, phạm vi và định hướng của dự án.
## 6) Có bao nhiêu tính năng độc quyền?
Không thể chứng minh một tính năng là “độc quyền tuyệt đối” chỉ bằng cách đọc ZIP; nhiều nền tảng khác cũng có thể có các chức năng tương tự. Cách nói chính xác hơn là **14 nhóm điểm nhấn tạo nên bản sắc của Quiz Craft** trong phiên bản được rà soát:
1. Nhập đề JSON có prompt AI hỗ trợ, kiểm tra trước khi áp dụng và cố gắng phục hồi một phần JSON lỗi.
2. Tách nhiều bộ/mã đề từ gói JSON thành các dự án riêng.
3. Ngân hàng câu hỏi có bộ lọc câu trùng, đáp án giống, ảnh đi kèm và câu cần ảnh.
4. Thao tác hàng loạt, chọn theo dải bằng Shift, kéo thả và hoàn tác/làm lại theo dự án.
5. Nhập câu hỏi từ dự án khác theo thư mục dạng câu.
6. Bốn dạng câu hỏi, gồm Đúng/Sai bốn phát biểu và chấm điểm theo từng nấc.
7. Đối chiếu câu trả lời ngắn có chuẩn hóa số âm, thập phân, phân số và chuỗi.
8. Giải thích riêng theo phương án và media đính kèm trong câu hỏi/đáp án/giải thích.
9. Xuất HTML học sinh độc lập, có thể đóng gói nhiều đề trong một file.
10. Bộ thiết lập đề nhiều lớp: mật khẩu, riêng tư, thời gian khóa, thang điểm, thời điểm hiện đáp án, đảo đề và làm lại.
11. Cơ chế chống gian lận dạng bốn mức phạt theo hành vi rời trang/chuyển ứng dụng.
12. Dashboard giáo viên so sánh đề/lớp, biểu đồ, xếp hạng và lịch sử lượt làm.
13. Năm ngôn ngữ giao diện chính và mười giao diện màu định sẵn, cộng tự động/tùy chọn.
14. Đồng hồ bầu trời, hiệu ứng thời tiết/thiên văn, thư viện piano/nhạc MIDI và hoạt ảnh tương tác sau kết quả.
Đây là số nhóm tính năng nổi bật để mô tả sản phẩm, không phải tuyên bố “14 phát minh chưa từng xuất hiện ở nơi khác”.
## 7) Quiz Craft có an toàn không?
**Quiz Craft được xây dựng với tiêu chí an toàn, sạch sẽ và tuyệt đối không chèn bất kỳ mã độc, trình theo dõi ngầm hay quảng cáo nào.** Tệp HTML xuất ra là mã nguồn web thuần túy chạy trực tiếp trên trình duyệt của học sinh, không yêu cầu cài đặt phần mềm lạ hay xin quyền truy cập trái phép vào thiết bị.

Tuy nhiên, **niềm tin là lựa chọn của chính bạn — bạn hoàn toàn có quyền tin hoặc tự mình kiểm chứng** trước khi sử dụng. Bạn có thể mở mã nguồn trang web, kiểm tra tệp HTML xuất ra bằng trình soạn thảo văn bản bất kỳ, hoặc dùng thử với một đề mẫu và email phụ để tự đánh giá mức độ minh bạch của hệ thống.

### Các lớp bảo vệ hiện có trên hệ thống
- **Tài khoản & Phân quyền:** đăng nhập bằng Email + OTP 6 số hoặc Google OAuth; dữ liệu đề thi và bảng điểm được phân tách theo từng mã giáo viên (`id_gv`), hỗ trợ đổi mật khẩu và xóa tài khoản (`deleteAccountDomino`).
- **Bảo vệ đề thi & Mật khẩu:** hỗ trợ đặt mật khẩu đề (băm SHA-256 phía trình duyệt), chế độ Công khai/Riêng tư, khóa đề ngay lập tức hoặc hẹn giờ khóa tự động.
- **Bảo mật danh sách lớp Excel:** danh sách lớp từ file Excel được lưu cục bộ trên máy giáo viên hoặc Google Drive cá nhân; khi nhúng kiểm tra vào đề thi, họ tên và ngày sinh được băm một chiều (hash) chứ không lưu danh sách thô lên máy chủ công cộng.
- **QuizGuard & Chống gian lận 4 mức:** lớp lọc tương tác chống spam biểu mẫu và cảnh báo theo 4 cấp độ (10s → 30s → 60s → đăng nhập lại) khi học sinh rời khỏi tab làm bài.
## 8) Có dễ dùng không? Giao diện có đẹp không? Hỗ trợ mấy ngôn ngữ?
Giao diện chia việc thành hai tab chính: “Mục câu hỏi” và “Làm thử”, có thanh công cụ, vùng nhập câu hỏi, ngân hàng, phân tích và hộp thoại xuất. Các trang `guide.html` và `about.html` hỗ trợ người mới. Những thao tác cơ bản như thêm câu, chọn đáp án, thử bài tương đối trực quan; các tuỳ chọn nâng cao như khóa đề, phân điểm, chống gian lận và xuất nhiều đề có thể cần đọc hướng dẫn.
Về đồ họa, CSS có các bố cục thẻ, màu theo chủ đề, hiệu ứng hover/shadow, hoạt ảnh, bố cục co giãn theo kích thước màn hình và ba mức chất lượng đồ họa. Đánh giá “đẹp” mang tính chủ quan; cách nói khách quan hơn là giao diện có nhiều tùy biến và hiệu ứng thị giác.
Có **5 ngôn ngữ cho giao diện chính**:
- Tiếng Việt (`vi_VN`)
- Tiếng Anh (`en_US`)
- Tiếng Trung giản thể (`zh_CN`)
- Tiếng Nhật (`ja_JP`)
- Tiếng Hàn (`ko_KR`)
Mỗi tệp ngôn ngữ trong ZIP có 374 mục khóa/giá trị theo phép đếm dòng. Bộ chuyển ngữ nằm ở `index.html`; các trang thông tin phụ trong gói vẫn chủ yếu hiển thị tiếng Việt, vì vậy không nên quảng bá rằng mọi trang phụ đều được dịch hoàn chỉnh sang cả năm ngôn ngữ.
## 9) Tại sao Quiz Craft tiện và đáng cân nhắc?
- Người biên soạn có thể tạo, sửa, thử và phân tích câu hỏi trong cùng một ứng dụng.
- Có đường nhập bằng JSON để tận dụng AI bên ngoài mà không buộc phải nhập từng câu thủ công.
- Ngân hàng câu hỏi hỗ trợ lọc, tìm trùng, chọn nhiều, tái sử dụng giữa dự án và hoàn tác.
- Tệp HTML giúp giáo viên gửi bài tập dưới dạng tệp độc lập thay vì yêu cầu mỗi học sinh phải tạo tài khoản ngay từ đầu.
- Cấu hình đề có thể điều chỉnh thời gian, thang điểm, quyền truy cập, cách hiện đáp án, làm lại và các lớp giám sát hỗ trợ.
- Giáo viên có thể dùng thống kê theo lớp/đề để có thêm thông tin tham khảo cho việc đánh giá.
- Năm ngôn ngữ, mười giao diện màu và tùy chọn nền cá nhân giúp người dùng chỉnh môi trường làm việc.
Điểm “đáng dùng” không nằm ở lời quảng cáo tuyệt đối, mà ở việc các chức năng đó có giải quyết đúng bài toán của người dùng hay không. Hãy thử một dự án mẫu, xuất một bài nhỏ và kiểm tra trên thiết bị thật trước khi dùng chính thức.
## 10) Website có theo dõi, ảnh hưởng quyền riêng tư hay là web scam không?
### Có theo dõi không?
Trong phần mã nguồn được rà soát, không tìm thấy tích hợp Google Analytics/gtag, Meta Pixel, Hotjar hoặc SDK mạng quảng cáo. Nhưng điều đó **không chứng minh không có bất kỳ log nào**: GitHub Pages, Supabase, Google Apps Script, dịch vụ thời tiết và các nhà cung cấp hạ tầng có thể tạo log vận hành theo chính sách riêng. Không nên nói “website không thu thập bất kỳ dữ liệu nào”.
### Dữ liệu nào có thể được xử lý?
- Dữ liệu cục bộ: nội dung câu hỏi, dự án, media, lựa chọn giao diện/ngôn ngữ, bản nháp, tiến độ và thông tin phiên.
- Dữ liệu tài khoản: email, tên hiển thị, vai trò, mã người dùng/giáo viên và dữ liệu phiên cần thiết.
- Dữ liệu làm bài: tên học sinh, lớp, định danh học sinh/khách, email nếu bật, mã đề, điểm, điểm tối đa, thời gian làm, mã lượt thi và thời điểm nộp. Phần RPC nhìn thấy trong ZIP gửi các trường này; backend đầy đủ chưa được cung cấp.
- Dữ liệu thời tiết: nếu người dùng bật giao diện tự động và cấp quyền vị trí, tọa độ trình duyệt được đưa vào truy vấn Open-Meteo để lấy thời tiết hiện tại.
- Dữ liệu gửi AI: chỉ khi chính người dùng mở ChatGPT/Gemini và tự tải/dán tài liệu vào dịch vụ ngoài.
### Có phải web scam không?
Gói mã nguồn cho thấy đây là một dự án web có nhiều trang, quy trình soạn đề/làm bài, tài liệu, trang điều khoản, trang hỗ trợ và các tích hợp backend được gọi từ ứng dụng. Không thấy dấu hiệu quảng cáo, paywall hoặc luồng thanh toán bắt buộc trong phần mã được kiểm tra. Tuy nhiên, việc có mã nguồn không thay thế chứng nhận bảo mật hay bảo đảm danh tính. Cách kiểm chứng thận trọng là truy cập đúng website chính thức, đọc điều khoản, thử với email phụ và mật khẩu riêng, không nhập thông tin nhạy cảm không cần thiết, và chỉ ủng hộ qua trang chính thức.
> Một nền tảng tốt không đòi hỏi người dùng phải tin tưởng tuyệt đối ngay từ đầu. Nó cần đủ minh bạch để người dùng có thể tự kiểm chứng, đủ cởi mở để tiếp nhận hoài nghi và đủ trách nhiệm để không xem niềm tin của người dùng là điều hiển nhiên.
> — Triết lý phát triển Quiz Craft

## 11) Tính năng tạo Link và Mã QR mở đề đã hoạt động chưa?
**Đã hoạt động hoàn chỉnh.** Ngay trong hộp thoại **Xuất bài tập**, giáo viên có thể bấm **Sao chép liên kết** hoặc **Tạo mã QR mở nhanh** để lấy đường link rút gọn 5 ký tự (`play.html?id=...`) và tải ảnh QR kèm tên đề. Khi giáo viên chỉnh sửa câu hỏi trong cùng một dự án và bấm cập nhật lại, nội dung mới sẽ tự động ghi đè lên mã QR/link cũ mà không làm thay đổi đường dẫn đã gửi cho học sinh.

## 12) Học sinh dùng điện thoại iPhone (iOS) hay Android làm bài có mượt không?
- **Trên điện thoại Android & Máy tính:** mở trực tiếp được cả tệp `.html` ngoại tuyến lẫn Link/QR trực tuyến (`play.html`), thanh điều hướng **Trước / Sau (Nộp bài)** được ghim cố định ở cạnh dưới màn hình giúp thao tác bằng một tay rất thuận tiện.
- **Trên iPhone / iPad (iOS):** do ứng dụng nhắn tin như Zalo hoặc Messenger trên iOS chặn chạy tệp `.html` ngoại tuyến trong trình duyệt nội bộ, giáo viên nên gửi **Link rút gọn hoặc Mã QR** để học sinh mở trực tiếp trên Safari. Nếu gửi tệp `.html`, tệp cũng đã tích hợp sẵn màn hình hướng dẫn mở sang Safari chỉ với một chạm.

## 13) Dữ liệu Excel danh sách lớp và đề thi của giáo viên có bị lưu vĩnh viễn trên máy chủ không?
- **Danh sách lớp Excel (`stats.html`):** được lưu trên trình duyệt của giáo viên và Google Drive cá nhân (nếu giáo viên kết nối Drive), không tải danh sách thô lên Supabase.
- **Nội dung đề thi của Link/QR:** nếu giáo viên đã kết nối **Google Drive**, đề thi được lưu trực tiếp trong thư mục `Quiz Craft` trên Drive cá nhân của giáo viên. Nếu chưa kết nối Drive, dữ liệu đề được lưu tạm trên Supabase và **tự động xóa sau 30 ngày liên tục không có ai tương tác** (kể cả giáo viên lẫn học sinh).

## 14) Tính năng "Tách đề Offline từ Word/PDF" xử lý thế nào nếu file đề chưa có sẵn đáp án?
Trình phân tích cục bộ (`qc-local-python.js`) vẫn bóc tách trọn vẹn toàn bộ nội dung câu hỏi, công thức Toán/Hóa và hình ảnh gốc mà không làm mất câu nào. Với những câu chưa có bảng đáp án hoặc chưa tô đỏ/gạch chân đáp án đúng, hệ thống tự động gắn cờ cảnh báo **`⚠️ Lỗi?` (chưa có đáp án)** ngay trên danh sách xem trước để giáo viên nhận diện và chọn lại đáp án chuẩn chỉ trong vài cú click.

## 15) Tính năng "Chia mã đề" hoạt động ra sao? Có làm xáo trộn thứ tự các phần thi không?
Không. Bộ chia mã đề (`qc-exam-variants.js`) luôn **giữ nguyên cấu trúc chuẩn 4 phần** của đề thi (Phần I: Trắc nghiệm → Phần II: Đúng/Sai → Phần III: Trả lời ngắn → Phần IV: Tự luận), chỉ xáo trộn câu hỏi trong nội bộ từng phần và đảo vị trí các lựa chọn A, B, C, D. Mỗi lượt bốc sẽ gắn một mã đề riêng (ví dụ `MĐ-4821`) đi kèm bài nộp của học sinh.

## 16) "Kho đề mẫu cộng đồng" hoạt động thế nào? Chia sẻ đề có làm nặng máy chủ không?
Toàn bộ nội dung đề thi (câu hỏi, đáp án, hình ảnh/âm thanh) nằm trực tiếp trên **Google Drive cá nhân** của giáo viên chia sẻ. Máy chủ cộng đồng chỉ lưu một dòng thông tin siêu nhẹ (~300 bytes) gồm tên đề, môn học, khối lớp (1–12), tác giả và mã ID tệp Drive nên gần như không tốn dung lượng lưu trữ, giúp kho đề vận hành nhanh và bền vững.

## 17) Khi học sinh vi phạm chống gian lận tới lần thứ 4 và bị "Cấm thi", giáo viên mở khóa bằng cách nào?
Khi giáo viên bật tùy chọn *Cấm thi ở lần vi phạm thứ 4*, máy học sinh sẽ bị khóa cứng màn hình và gửi tín hiệu cảnh báo theo thời gian thực về bảng quản lý trên trang **Sổ điểm chi tiết (`stats.html`)**. Giáo viên chỉ cần mở mục **🚫 Cấm thi** (hoặc bấm trực tiếp vào ô cảnh báo trên bảng điểm) và chọn **Mở khóa thi tiếp** — màn hình của học sinh sẽ tự động đếm ngược 3 giây và mở lại bài làm từ đúng vị trí đang làm dở.

## 18) Hệ thống vận hành thế nào để vừa miễn phí 100%, vừa chịu được nhiều lớp thi cùng lúc mà không nghẽn gửi OTP?
Quiz Craft áp dụng kiến trúc cân bằng tải phân tán gồm **5 cụm lưu trữ phòng thi ngang hàng** (tự động chia đều giáo viên theo thuật toán băm `hash % 5`) kết hợp **1 cụm vệ tinh** chuyên trách các tác vụ cộng đồng (Link/QR, Kho đề mẫu, Góp ý giới hạn 300 ký tự chống spam) và **xoay vòng 6 trạm gửi Email OTP** (đạt hạn mức 600 mã OTP/ngày). Đồng thời, cơ chế **gia hạn trượt 30 ngày (`min(x + 3, 30)`)** tự động giữ lại các đề đang sử dụng và dọn sạch dữ liệu bỏ trống quá 30 ngày để hệ thống luôn thông thoáng.

## 19) Làm sao để ngăn học sinh đặt tên giả vào phá bảng xếp hạng hoặc xử lý khi trong lớp có 2 bạn trùng tên?
Quiz Craft tích hợp sẵn tính năng **Khóa danh sách dự thi theo Excel kèm Ngày tháng năm sinh**:
1. Giáo viên nhập danh sách lớp từ file Excel (có cột *Họ tên*, *Lớp*, *Ngày sinh*) tại trang **Sổ điểm chi tiết (`stats.html`)**.
2. Khi xuất đề, giáo viên tích chọn **“Chọn học sinh theo Excel (Khóa đúng tên & lớp)”** — hệ thống sẽ băm một chiều (hash) thông tin này nhúng vào đề mà không lộ dữ liệu thô lên mạng.
3. Khi vào phòng thi, học sinh bắt buộc nhập đúng **Họ tên + Lớp + Ngày tháng năm sinh** trùng khớp mới được làm bài (chặn đứng tên giả và học sinh ngoài lớp). Nếu lớp có nhiều bạn trùng tên, hệ thống tự động hiển thị bảng chọn theo **STT + Ngày sinh** và gắn hậu tố phân biệt (**A, B, C...**) để đảm bảo điểm số không bị ghi đè nhầm.

## 20) Sau khi soạn đề xong có thể in trực tiếp ra giấy để phát trên lớp không?
**Có.** Quiz Craft tích hợp sẵn mô-đun **In đề & Xuất PDF chuẩn khổ A4 (`qc-print-a4.js`)** ngay trong trình soạn thảo. Giáo viên có thể tùy chỉnh thông tin trường, kỳ thi, mã đề, tự động chia cột phương án A–D gọn gàng để tiết kiệm giấy và chọn in **bản đề trắng cho học sinh** hoặc **bản kèm đáp án & lời giải cho giáo viên** mà không cần xuất sang phần mềm khác.

## 21) Trợ lý vẽ Hình học 2D/3D và Đồ thị hàm số hỗ trợ được những dạng bài nào?
Ngay khi gõ mô tả đề bài (ví dụ: *"cho tam giác ABC vuông tại A, đường cao AH"*, *"cho hình nón cụt"*, *"vẽ đồ thị y = (2x-1)/(x+1)"*), hệ thống tự động dựng hình minh họa chuẩn sách giáo khoa:
- **Hình học 2D:** Tam giác, tứ giác (hình vuông, chữ nhật, bình hành, hình thang có tỷ lệ 2 đáy), đường tròn (đường kính xoay góc, tiếp tuyến cắt nhau), trục số và hệ trục `Oxy`.
- **Đồ thị hàm số:** Đa thức, phân thức 2 tầng (tự vẽ tiệm cận đứng nét đứt), lượng giác (`sin`, `cos`, `tan`, `cot`), mũ/logarit; hỗ trợ lăn chuột thu phóng và hiệu ứng uốn biến dạng mượt mà khi đổi công thức.
- **Không gian 3D xoay 360°:** Hình chóp, lăng trụ, tứ diện, hình nón, hình trụ, nón cụt, trụ cụt, chóp cụt và bát diện đều. Giáo viên có thể mở rộng khung vẽ, xoay/lật góc nhìn, khóa nhiều hình trên cùng một câu hỏi và tự động điền công thức vào đáp án trắc nghiệm.

# 6. Kiến trúc kỹ thuật ở mức có thể xác minh
| Lớp | Thành phần thấy trong ZIP | Vai trò |
| --- | --- | --- |
| Frontend | HTML, CSS, JavaScript; `index.html` là ứng dụng đơn trang lớn | Biên soạn, làm thử, xuất bài, giao diện và logic phía trình duyệt. |
| Lưu trữ cục bộ | IndexedDB, localStorage, nhánh miniappsAI storage | Dự án, bản nháp, tùy chọn và tiến độ trên thiết bị. |
| Backend dữ liệu | Cụm 6 Supabase REST/RPC (`config.js` + `QC_ROUTER`) | 5 cụm thi ngang hàng (`Acc 1`–`Acc 5`) + 1 cụm cộng đồng/tiện ích (`Acc 6`), mã hóa mật khẩu bằng `pgcrypto` (`bcrypt`) và tự dọn rác 30 ngày qua GitHub Actions / GAS Trigger. |
| Tác vụ/OTP | Xoay vòng 6 trạm Google Apps Script (`Code.gs` v3.1.5) | Xoay vòng gửi email OTP đạt hạn mức 600 OTP/ngày và hỗ trợ đọc/lưu tệp trên Google Drive. |
| Thời tiết | Open-Meteo API | Thời tiết cho giao diện động; có thể dùng tọa độ nếu được cấp quyền. |
| AI biên soạn | Liên kết ChatGPT/Gemini và prompt JSON | AI chạy bên ngoài; Quiz Craft nhận kết quả JSON do người dùng đưa vào. |
| Đóng gói/cài đặt | `manifest.json`, `sw.js` (`v8`), HTML export & `play.html` | Cài ứng dụng PWA ngoại tuyến, đóng gói tệp HTML độc lập và phát hành Link/QR trực tuyến. |
| Tìm kiếm/AI discovery | robots.txt, sitemap.xml, llms.txt, JSON-LD | Hỗ trợ crawler và mô tả website; không đảm bảo được lập chỉ mục. |

# 7. Kiểm toán độ chính xác: những điều không nên quảng bá quá mức
| Câu quảng bá dễ gây hiểu nhầm | Cách viết chính xác hơn |
| --- | --- |
| “AI tự động tạo đề ngay trong Quiz Craft.” | “Quiz Craft cung cấp prompt và quy trình nhập JSON; người dùng có thể dùng ChatGPT/Gemini bên ngoài để tạo dữ liệu.” |
| “Mọi dữ liệu đề thi đều lưu vĩnh viễn trên máy chủ.” | “Nếu giáo viên nối Google Drive, nội dung đề lưu trên Drive cá nhân của giáo viên; các đề/Link/QR lưu tạm trên Supabase tự động xóa sau 30 ngày không sử dụng.” |
| “Mọi mật khẩu đều được bảo vệ SHA-256.” | “Mã nguồn cho thấy SHA-256 dùng trong mật khẩu đề của file HTML; cơ chế băm mật khẩu tài khoản cần kiểm chứng ở SQL/backend.” |
| “OTP bảo mật tuyệt đối.” | “Có luồng OTP email; phần kiểm tra client-visible chưa đủ để chứng minh server tự xác thực OTP.” |
| “Chống gian lận không thể vượt qua.” | “Có cơ chế phát hiện rời trang và phạt theo bốn mức; đây là lớp hỗ trợ, không ngăn mọi hình thức gian lận.” |
| “Không thu thập dữ liệu cá nhân.” | “Dịch vụ xử lý dữ liệu tài khoản và dữ liệu bài làm khi tính năng trực tuyến được sử dụng; cần công bố rõ mục đích, nơi lưu và thời gian lưu.” |
| “Xóa tài khoản là mọi dữ liệu biến mất ngay lập tức.” | “Có thao tác yêu cầu xóa tài khoản; thời điểm xóa khỏi bản sao lưu/log/bên thứ ba cần được xác minh ở backend.” |
| “Website hoạt động offline hoàn toàn.” | “Trang soạn đề có Service Worker (`v5`) cache tài nguyên tĩnh và HTML bài tập chạy cục bộ; đăng nhập, thống kê, đồng bộ, thời tiết và media ngoài vẫn cần Internet.” |
| “Cả website hỗ trợ đủ 5 ngôn ngữ.” | “Giao diện chính `index.html` có 5 bộ từ điển; các trang phụ trong ZIP còn chủ yếu bằng tiếng Việt.” |
| “Mã nguồn là open-source.” | “Tài liệu kỹ thuật có thể công khai, nhưng LICENSE hiện cấm sao chép/chỉnh sửa/phân phối nếu chưa có chấp thuận bằng văn bản.” |

# 8. Những việc nên hoàn thiện trước khi công bố hồ sơ bảo mật/AI
## Ưu tiên rất cao
1. Đưa xác thực OTP về phía máy chủ: máy chủ tạo challenge, lưu hash OTP, thời hạn, số lần thử, cooldown và đánh dấu đã dùng; endpoint đăng ký/đặt lại mật khẩu chỉ chấp nhận OTP đã được máy chủ xác minh. Không dựa vào mã OTP lưu/so sánh trong localStorage làm nguồn xác thực cuối cùng.
2. Cung cấp mã SQL/schema và chính sách RLS để audit tất cả bảng/RPC: tài khoản, đề, lịch sử, session, guest và feedback. Kiểm tra mỗi hàm chỉ đọc/ghi dữ liệu đúng chủ sở hữu.
3. Xác nhận thuật toán lưu mật khẩu tài khoản trong database; ưu tiên hàm băm mật khẩu chuyên dụng có salt/chi phí tính toán (ví dụ Argon2id, bcrypt hoặc PBKDF2 được cấu hình đúng), không chỉ SHA-256 thông thường. Ghi tài liệu theo đúng backend thực tế.
4. Bổ sung chính sách quyền riêng tư riêng, nêu loại dữ liệu, mục đích, nhà cung cấp, thời hạn lưu, quy trình xóa, log và giới hạn bản sao lưu.
5. Xác minh luồng xóa tài khoản và dọn dữ liệu không hoạt động bằng các thử nghiệm backend; công bố thời gian xóa thực tế thay vì chỉ dựa vào thông báo giao diện.
## Ưu tiên cao
1. Bổ sung `config.js` hoặc tài liệu cấu hình môi trường vào gói triển khai (không đặt bí mật server trong frontend); ghi rõ Google OAuth đang bật hay chưa.
2. Duy trì cập nhật phiên bản cache trong `sw.js` (`quiz-craft-pwa-v8`) mỗi khi tách thêm hoặc chỉnh sửa tệp tĩnh để giữ trải nghiệm ngoại tuyến ổn định.
3. Thống nhất tài liệu kỹ thuật (`docs/quiz-craft-overview.md`, `README.md`, `llms.txt`) theo đúng kiến trúc mới: lưu đề trên Google Drive cá nhân, phát hành Link/QR qua `play.html`, quản lý sổ điểm ma trận qua `stats.html` và bảng xếp hạng trên Supabase.
5. Rà soát `sitemap.xml`: chuẩn hóa namespace sitemap, bổ sung security/feedback nếu muốn các trang này được crawler khám phá.
6. Hiển thị thông báo quyền vị trí trước khi dùng thời tiết tự động; giải thích rằng tọa độ có thể được gửi tới dịch vụ thời tiết bên ngoài.
7. Kiểm tra quyền sử dụng của file nhạc được đóng gói và mọi hình ảnh/media mặc định trước khi phát hành rộng rãi.
# 9. Hồ sơ nhà phát triển và chính sách dự án
## Nhà phát triển
**Tên:** Hồ Viết Sử  |  **Nickname:** HOVSU2009  |  **Vai trò:** Người khởi xướng, định hướng và điều phối phát triển Quiz Craft. Dự án có sử dụng công cụ AI để hỗ trợ nghiên cứu, lập trình, phân tích và cải thiện; AI là công cụ hỗ trợ, không thay thế trách nhiệm của người phát triển đối với mục tiêu và quyết định của dự án.
**Liên hệ công khai trong mã nguồn:** `hosu2k9@gmail.com`; Facebook `facebook.com/hovsu2009`; X `x.com/hovsu2009`; TikTok `tiktok.com/@hovsu2009`; YouTube `youtube.com/@hovsu2009`.
## Cam kết mô hình tiếp cận
- Không đặt quảng cáo trong sản phẩm theo chính sách công bố của dự án.
- Không thu phí sử dụng các chức năng thiết yếu theo mô hình được công bố; đóng góp tài chính chỉ là tự nguyện.
- Không biến việc quyên góp thành điều kiện mở khóa quyền lợi học tập.
- Khuyến khích góp ý, báo lỗi, chia sẻ và hợp tác để cải thiện dự án.
- Tôn trọng quyền của người dùng đối với nội dung do họ tạo ra; người tạo đề vẫn chịu trách nhiệm về tính chính xác và quyền sử dụng tài liệu tải lên.
## Bản quyền
`README.md` và `LICENSE` trong ZIP nêu mã nguồn, giao diện, cấu trúc dữ liệu và tài liệu thuộc quyền sở hữu trí tuệ của Hồ Viết Sử; việc sao chép, chỉnh sửa, phân phối lại, đóng gói lại hoặc sử dụng thương mại cần có chấp thuận bằng văn bản. Vì vậy, **công khai tài liệu kỹ thuật không đồng nghĩa cấp giấy phép mã nguồn mở**.
# 10. Nguồn tham chiếu và phạm vi kiểm tra
**Nguồn nội bộ chính:** gói `Quiz-craft(1).zip` được cung cấp trong cuộc trò chuyện; các file được rà soát gồm `index.html`, `llms.txt`, `README.md`, `LICENSE`, `manifest.json`, `sw.js`, `guide.html`, `about.html`, `security.html`, `terms.html`, `support.html`, `feedback.html`, `lang/*.lang`, `autocomplete.js`, `tips/*.png`, `robots.txt` và `sitemap.xml`.
**Không có trong ZIP:** mã nguồn Apps Script `.gs`, SQL/schema/RLS của Supabase và `config.js` được `index.html` tham chiếu. Phần máy chủ, chính sách xóa/retention và xác thực OAuth không thể được audit đầy đủ từ gói này.
**Nguồn đối chiếu nền tảng khác (trang chính thức):**
- Azota — trang chủ: https://azota.vn/ ; bảng giá: https://azota.io/bao-gia/
- Wayground (tên trước đây Quizizz) — “What is Wayground?”: https://help.wayground.com/support/solutions/articles/158000403991-what-is-wayground- (trang ghi cập nhật 05/11/2025).
- Google Forms — “Create & grade quizzes with Google Forms”: https://support.google.com/docs/answer/7032287
Các trang bên thứ ba có thể thay đổi theo thời gian, khu vực và gói dịch vụ. Bảng so sánh chỉ dùng thông tin công khai trên trang chính thức, không phải kiểm thử thực nghiệm toàn bộ các nền tảng.
# Kết luận
> Quiz Craft không cần tự nhận là nền tảng lớn nhất hay tốt nhất. Giá trị của nó nằm ở việc trao cho người dùng một bộ công cụ dễ tiếp cận, có thể tự biên soạn, thử nghiệm, đóng gói và cải thiện theo nhu cầu — mà không biến khả năng chi trả thành điều kiện để bắt đầu.
> — Hồ sơ định vị Quiz Craft

Để xây dựng niềm tin lâu dài, tài liệu công khai cần mô tả đúng những gì người dùng nhìn thấy, thừa nhận giới hạn kỹ thuật, công khai cách xử lý dữ liệu và chỉ đưa ra cam kết bảo mật sau khi backend đã được kiểm chứng. Sự minh bạch có giá trị hơn một lời khẳng định tuyệt đối.

## Góc nhìn thẳng thắn: Hạn chế thực tế & Lời giải đáp từ nhà phát triển
Trước hết, cần nói rõ xuất phát điểm của **Quiz Craft**: đây là một **dự án cá nhân (Indie project)** được **Hồ Viết Sử** khởi xướng và điều phối với sự hỗ trợ đắc lực của các công cụ AI. Dự án ra đời thuần túy để **học hỏi, rèn luyện kỹ năng lập trình, giải trí , làm cho vui và tạo ra một công cụ miễn phí thực sự có ích** — hoàn toàn không đặt mục tiêu thương mại hóa hay thu phí người dùng.

Đem một sản phẩm làm một mình để so sánh ngang hàng với các nền tảng EdTech quy mô lớn (có hàng trăm kỹ sư và tổng đài trực 24/7) là một phép so sánh khập khiễng. Tuy nhiên, thay vì né tránh, dưới đây là lời giải đáp chi tiết cho từng nhận xét — **cái nào đã được khắc phục trong code mới, cái nào là giới hạn khách quan và cách hệ thống giải quyết chúng**:

---

### 1. Giải đáp các nhận xét phổ biến về Quiz Craft
#### Nhóm 1: Nhập liệu & Soạn đề
* **Nhận xét: *"Không hỗ trợ nhập trực tiếp từ file Word (.docx) hay PDF"* → ĐÃ KHẮC PHỤC HOÀN TOÀN.**
  * *Thực tế hiện tại:* Nhận xét này chỉ đúng ở phiên bản đời đầu. Hiện tại Quiz Craft đã tích hợp sẵn bộ **Tách đề Offline trực tiếp từ `.docx` và `.pdf` (`qc-local-python.js`)** chạy 100% trên trình duyệt: tự động bóc tách đủ 4 dạng câu hỏi, cắt ảnh gốc, chụp bảng số liệu thành ảnh, tự nhận diện đáp án gạch chân/màu sắc khác biệt và gắn cờ **`⚠️ Nghi lỗi` (viền vàng)** cho những câu thiếu đáp án.
* **Nhận xét: *"Khó khăn với công thức Toán/Lý/Hóa phức tạp"* → ĐÃ CÓ BÀN PHÍM CÔNG THỨC & PARSER KÝ HIỆU.**
  * *Thực tế hiện tại:* Giao diện soạn thảo đã có nút **Hiện bàn phím** (chứa sẵn ký hiệu Toán, Lý, Hóa, mũi tên phản ứng, chỉ số trên/dưới, phân số) và tự động đọc công thức OMML/LaTeX khi tách file Word/PDF. Tuy nhiên, với các biểu thức tích phân/ma trận quá phức tạp, chèn ảnh chụp màn hình vẫn là phương án hiển thị đẹp và chính xác nhất.
* **Nhận xét: *"Giao diện dày đặc thông tin, dễ gây ngợp cho người mới"* → THỪA NHẬN & CÁCH TỐI ƯU.**
  * *Biện luận:* Vì gom trọn quy trình từ *Soạn đề → Làm thử → Phân tích → Xuất bài → Sổ điểm* vào một trang duy nhất để giáo viên không phải chuyển qua lại nhiều tab, giao diện mặc định có nhiều nút điều khiển. Để khắc phục, hệ thống đã bổ sung nút **Thu gọn danh sách**, **Ẩn thanh công cụ** (giãn mượt không gian làm việc) và tự động ẩn bàn phím công thức khi mới mở trang.

#### Nhóm 2: Lưu trữ & Tính ổn định
* **Nhận xét: *"Dữ liệu mặc định lưu trên trình duyệt (Local), xóa cache là mất trắng"* → ĐÃ CÓ ĐỒNG BỘ GOOGLE DRIVE.**
  * *Thực tế hiện tại:* Ngoài IndexedDB/localStorage trên trình duyệt, giáo viên có thể kết nối **Google Drive cá nhân** chỉ với 1 chạm để lưu trực tiếp đề thi và sổ điểm vào thư mục riêng (`Quiz Craft`), có cả chế độ *Lưu bản đang làm* và *Lưu bản Backup* độc lập.
* **Nhận xét: *"Dự án cá nhân chạy miễn phí nên không có đội ngũ trực 24/7"* → THỪA NHẬN THẲNG THẮN.**
  * *Biện luận:* Một người phát triển không thể thay thế đội ngũ chăm sóc khách hàng 24/7 của doanh nghiệp lớn. Chính vì biết rõ điểm yếu này nên Quiz Craft được thiết kế theo hướng **"Phi tập trung & Tự chủ"**: tệp đề xuất ra là **HTML độc lập** (không phụ thuộc máy chủ vẫn làm bài được), dữ liệu lưu trên **Drive cá nhân** của chính giáo viên, và hạ tầng chia tải qua **6 cụm Supabase + 6 trạm Google Apps Script** để giảm thiểu tối đa rủi ro sập cục bộ.
* **Nhận xét: *"Phụ thuộc cấu hình thiết bị học sinh nếu bật nhiều hiệu ứng"* → ĐÃ TÁCH BIỆT LUỒNG THI.**
  * *Thực tế hiện tại:* Các hiệu ứng thiên văn, thời tiết, trình phát nhạc chỉ nằm ở trang soạn đề của giáo viên. **Phòng thi của học sinh (`play.html` & tệp HTML xuất ra) được tối giản tối đa**, gọn nhẹ, ưu tiên tốc độ phản hồi trên cả điện thoại đời cũ và mạng 3G/4G yếu.

#### Nhóm 3: Tổ chức thi & Quản lý điểm
* **Nhận xét: *"Chống gian lận quá nhạy dễ gây oan khi có thông báo/cuộc gọi đến"* → CÓ LỚP PHẠT TĂNG DẦN & NÚT MỞ KHÓA.**
  * *Thực tế hiện tại:* Hệ thống không hủy bài ngay lần đầu mà chia **4 nấc cảnh báo (10s → 30s → 60s → Lần 4)** để học sinh kịp tắt thông báo quay lại. Nếu bật chế độ *Cấm thi lần 4*, giáo viên hoàn toàn có thể bấm **Mở khóa thi tiếp** ngay trên trang Sổ điểm (`stats.html`) để học sinh làm tiếp từ đúng vị trí đang dở mà không mất bài.
* **Nhận xét: *"Chưa có app trên App Store / CH Play"* → LỰA CHỌN CÓ CHỦ ĐÍCH.**
  * *Biện luận:* Việc bắt học sinh cài thêm một ứng dụng nặng hàng chục MB chỉ để làm một bài kiểm tra 15 phút là rào cản rất lớn (đặc biệt với máy đầy bộ nhớ). Chạy thẳng qua **Link rút gọn / Mã QR trên trình duyệt** hoặc cài **PWA nhẹ** giúp học sinh bấm vào là thi ngay trong 2 giây.
* **Nhận xét: *"Quản lý điểm thủ công nếu học sinh gõ sai tên"* → ĐÃ CÓ KHÓA DANH SÁCH EXCEL & SO SÁNH CHUẨN HÓA.**
  * *Thực tế hiện tại:* Giáo viên có thể bật tùy chọn **Khóa danh sách học sinh theo file Excel (Họ tên + Lớp + Ngày sinh)** — học sinh bắt buộc chọn/nhập đúng tên trong danh sách mới được vào thi, loại bỏ 100% tình trạng gõ sai chính tả, thiếu dấu hay trùng tên trong lớp.

---

### 2. Bốn nhược điểm "chí mạng" thực sự của Quiz Craft — Và lý do bạn vẫn nên dùng thử
Thay vì tô hồng, đây là **4 điểm yếu thực sự** của dự án ở thời điểm hiện tại:

| Nhược điểm chí mạng | Tại sao lại như vậy? | Giải pháp & Lợi ích ngược lại cho người dùng |
| --- | --- | --- |
| **1. Không có kho đề sẵn hàng triệu câu như các web lớn** | Một cá nhân không thể tự soạn hay mua bản quyền hàng triệu câu hỏi của tất cả các môn học. | **Bạn làm chủ 100% nội dung:** Tự nạp file Word/PDF có sẵn của trường/tổ bộ môn trong 5 giây hoặc dùng **Kho đề mẫu cộng đồng** do chính các giáo viên chia sẻ qua Drive — không bị lẫn đề rác, đề sai kiến thức. |
| **2. Dữ liệu lưu tạm trên máy chủ tự động xóa sau 30 ngày** | Để duy trì hệ thống **miễn phí 100% trọn đời** mà không thu phí duy trì server, hệ thống buộc phải dọn dẹp các đề bỏ hoang quá 30 ngày. | **Cơ chế gia hạn trượt (`min(x+3, 30)`):** Đề nào còn người mở thì tự động gia hạn thêm. Quan trọng hơn, khi nối **Google Drive cá nhân**, dữ liệu thuộc về Drive của bạn vĩnh viễn — kể cả khi website ngừng hoạt động, bạn vẫn giữ nguyên toàn bộ tài sản đề thi. | Nghĩa là chỉ xóa xếp hạng, thông tin đề để dọn dẹp mà không ảnh hưởng đến đề vì 30 ngày không dùng đã là thời gian quá đủ để dọn dẹp 
| **3. Tách đề Offline Word/PDF đôi khi nhận nhầm câu trình bày lạ** | Đề thi của giáo viên Việt Nam có hàng trăm kiểu định dạng (bảng ẩn, khung vẽ, danh sách tự động, font cũ). | **Minh bạch lỗi ngay lập tức:** Thay vì âm thầm làm sai, câu nào nghi ngờ thiếu đáp án/lỗi định dạng đều được **tô viền vàng (`⚠️ Nghi lỗi`)** để giáo viên kiểm tra đúng những câu đó trong vài chục giây — nhanh hơn gấp 10 lần so với gõ tay. |
| **4. Chống gian lận web không thể chặn thiết bị thứ hai bên ngoài** | Đây là giới hạn vật lý của mọi trình duyệt web trên thế giới (kể cả Google Forms hay các nền tảng trả phí). | **Kết hợp nhiều lớp giảm thiểu:** Thay vì hứa hẹn "chống gian lận 100%", Quiz Craft cung cấp **Chống khoanh bừa siêu tốc, Giới hạn thời gian từng câu, Đảo đề 4 phần, Đèn pin soi vùng đề và Watermark định danh** — đủ sức răn đe và phân hóa trung thực trong kiểm tra thường xuyên. |

> **Lời nhắn gửi người dùng:** Quiz Craft không sinh ra để cạnh tranh ngôi vị "nền tảng lớn nhất", mà để trở thành **một chiếc hộp dụng cụ gọn nhẹ, miễn phí, không quảng cáo và tôn trọng quyền làm chủ dữ liệu của giáo viên**. Nếu bạn cần một công cụ nhanh để chuyển file Word thành bài thi online có mã QR trong 1 phút mà không phải đăng ký gói VIP, hãy thử nghiệm trực tiếp với một đề nhỏ — trải nghiệm thực tế sẽ là câu trả lời công bằng nhất.
## Phản biện thẳng thắn 8 rủi ro "chí mạng" dưới góc nhìn kỹ thuật thực tế
Dưới đây là lời giải đáp trực diện cho từng lo ngại phổ biến về hạ tầng, bảo mật và vận hành của **Quiz Craft** — phân định rõ **cái nào đã có cơ chế xử lý sẵn trong mã nguồn** và **cái nào người dùng cần lưu ý khi sử dụng**:

---

### 1. Rủi ro "Bay màu" dữ liệu khi 40–50 (hoặc hàng trăm) học sinh bấm nộp cùng một giây
* **Sự thật kỹ thuật:** GitHub Pages chỉ phục vụ tệp tĩnh (HTML/CSS/JS) qua mạng phân phối toàn cầu (CDN) nên gần như không bao giờ nghẽn băng thông khi tải đề. Khi nộp bài, học sinh **không ghi trực tiếp vào Google Drive** (vốn dễ dính giới hạn API), mà gửi dữ liệu điểm nhẹ (~1 KB) vào hệ thống **5 cụm cơ sở dữ liệu Supabase cân bằng tải ngang hàng (`hash % 5`)**.
* **Cơ chế chống mất điểm:** Nếu mạng học sinh rớt đúng giây nộp bài, trình duyệt tự động lưu tạm kết quả vào bộ nhớ cục bộ và hiển thị nút thử gửi lại ngay khi có mạng, không làm mất bài đã làm.

### 2. Chống gian lận phía trình duyệt dễ bị qua mặt hoặc xung đột với Zalo/Messenger
* **Xử lý chia đôi màn hình & thông báo "oan":** Hệ thống không chỉ bắt sự kiện rời tab thông thường mà còn hỗ trợ **chế độ toàn màn hình (Fullscreen)** và tích hợp **khoảng trễ ân hạn (grace delay)** trước khi tính lỗi — giúp học sinh kịp gạt bỏ thông báo cuộc gọi đến, tin nhắn nổi hay cảnh báo pin yếu mà không bị khóa bài oan uổng.
* **Xử lý trình duyệt nội bộ Zalo / Messenger (đặc biệt trên iOS):** Khi học sinh bấm link trực tiếp trong Zalo/Messenger bị chặn lưu trữ hoặc kẹt màn hình, trang thi (`play.html`) tự động nhận diện trình duyệt nhúng và hiển thị màn hình hướng dẫn mở sang **Chrome / Safari** chỉ với một chạm.

### 3. Lỗ hổng lộ đáp án trong file HTML độc lập (`Ctrl + U`)
* **Giải pháp hiện tại — Dùng Link & Mã QR thay thế hoàn toàn:** Xuất file HTML độc lập chỉ là phương án dự phòng cho vùng không có Internet (và trong trường hợp đó, bất kỳ tệp offline nào cũng phải chứa dữ liệu để tự chấm). Với các kỳ kiểm tra trực tuyến, giáo viên **không cần xuất file HTML** nữa mà chỉ cần phát hành **Link rút gọn 5 ký tự hoặc Mã QR (`play.html?id=...`)** — học sinh làm bài trực tiếp trên phòng thi chuẩn, gọn nhẹ và khắc phục hoàn toàn bất tiện của tệp offline.

### 4. Rủi ro "bỏ rơi" vì là dự án cá nhân không có pháp nhân
* **Tại sao lại có nút "Lưu bản Backup" & Google Drive cá nhân?** Nhà phát triển thừa nhận thẳng thắn: một dự án cá nhân làm vì đam mê và học hỏi không thể đưa ra cam kết SLA 99,99% như tập đoàn lớn. Chính vì vậy, Quiz Craft trao **100% quyền sở hữu dữ liệu về tay giáo viên**: đề thi và sổ điểm được lưu thẳng vào **Google Drive cá nhân** của bạn. Kể cả trong kịch bản xấu nhất là website ngừng hoạt động, toàn bộ tài sản đề thi của bạn vẫn nằm nguyên vẹn trên Drive riêng.

### 5. Rủi ro bảo mật thông tin cá nhân, Excel danh sách lớp & lý do bắt buộc Gmail
* **Tại sao bắt buộc dùng Gmail + OTP khi tạo tài khoản?** Vì Quiz Craft hoạt động **miễn phí 100% và không thu phí duy trì**, nếu mở đăng ký tự do không cần xác thực Gmail + mã OTP, các công cụ bot spam sẽ tạo hàng vạn tài khoản rác làm sập cơ sở dữ liệu chỉ trong vài phút. Đây là hàng rào sống còn để giữ hệ thống sạch và ổn định cho giáo viên thật.
* **Danh sách học sinh Excel được bảo vệ thế nào?** File Excel danh sách lớp **tuyệt đối không tải thô lên máy chủ công cộng**; nó chỉ nằm trên trình duyệt của bạn hoặc Google Drive cá nhân. Khi nhúng vào đề thi để khóa tên/lớp/ngày sinh, hệ thống chỉ dùng **mã băm một chiều (one-way hash)** để đối chiếu nên không ai có thể dịch ngược ra thông tin cá nhân của học sinh. *(Lưu ý chung: người dùng vẫn nên dùng mật khẩu riêng biệt cho từng dịch vụ web).*

### 6. Chấm điểm "Trả lời ngắn" có quá máy móc với `0.5`, `0,5` hay `1/2`?
* **Thực tế trong mã nguồn:** Bộ chấm câu Trả lời ngắn của Quiz Craft **không so sánh chuỗi thô cứng nhắc**. Hàm chuẩn hóa số học tự động quy đổi tương đương giữa **dấu chấm thập phân (`0.5`), dấu phẩy (`0,5`), phân số (`1/2`) và số âm (`-1,5` = `-3/2`)** về cùng một giá trị toán học trước khi chấm điểm. Ngoài ra, trên Sổ điểm (`stats.html`), giáo viên vẫn có quyền rà soát và điều chỉnh điểm thủ công bất cứ lúc nào.

### 7. Bẫy "Nghiện tính năng" gây rối mắt cho cả thầy và trò
* **Tách bạch hai không gian:** Các hiệu ứng thiên văn, thời tiết, trình phát nhạc chỉ xuất hiện ở màn hình của giáo viên; **phòng thi của học sinh được thiết kế tối giản tuyệt đối** để tập trung làm bài.
* **Tối ưu cho giáo viên:** Ngay trên thanh công cụ có sẵn nút **Ẩn** (thu gọn toàn bộ thanh điều hướng và nút phụ để mở rộng không gian soạn đề), chế độ **Đồ họa thấp** (tắt sạch hiệu ứng chuyển động cho máy yếu hoặc người thích sự tối giản), và **bảng tóm tắt trực quan** bên cạnh hộp thoại Xuất bài tập để giáo viên nhìn rõ mình đang bật/tắt những lớp bảo vệ nào.

### 8. Khó khăn khi chia sẻ đề cho đồng nghiệp trong tổ bộ môn
* **Chia sẻ không cần biết kỹ thuật:** Giáo viên không cần gửi file JSON phức tạp cho đồng nghiệp. Chỉ cần dùng tính năng **Kho đề mẫu cộng đồng** (chia sẻ qua Drive chỉ với 1 click) hoặc gửi thẳng **Link / Mã QR** để đồng nghiệp xem trước toàn bộ đề và sao chép về tài khoản của họ. Ngoài ra, giao diện làm bài cũng hỗ trợ xuất/in trực tiếp ra PDF qua trình duyệt khi cần phát giấy trên lớp.
## Giải mã 5 kịch bản tấn công & lỗi kỹ thuật chuyên sâu
Những kịch bản dưới đây thường đúng với các trang web tĩnh đơn sơ, nhưng trong mã nguồn **Quiz Craft**, kiến trúc đã được thiết kế để triệt tiêu hoặc giảm thiểu tối đa ngay từ đầu:

### 1. Giả mạo thời gian & Chặn gói tin sửa điểm (Client-Side Manipulation)
* **Chỉnh lùi đồng hồ máy không có tác dụng:** Bộ đếm thời gian làm bài của Quiz Craft **không dựa vào giờ hệ thống (`new Date()`)** của thiết bị học sinh. Hệ thống đếm bằng bộ định thời đơn điệu nội bộ (`performance.now()` / `setInterval` chuẩn) và đồng thời lưu **mốc thời gian bắt đầu (`started_at`)** trên máy chủ Supabase. Kể cả học sinh có chỉnh lùi đồng hồ máy về năm 2020 thì thời gian làm bài thực tế vẫn trôi chính xác từng giây.
* **Không ghi điểm vào Google Drive:** Học sinh không bao giờ có quyền ghi trực tiếp vào Google Drive của giáo viên. Kết quả nộp bài đi qua hàm **RPC của Supabase** kèm mã phiên thi (`attempt_id`), kiểm tra tính hợp lệ của cấu trúc bài nộp và ghi log thời gian nộp thực tế trên server (`created_at`). *(Tất nhiên, với mọi bài thi trên trình duyệt web, mức độ bảo mật này đủ chuẩn cho kiểm tra thường xuyên và định kỳ tại trường; với các kỳ thi quốc gia cần phần cứng chuyên dụng thì không nền tảng web phổ thông nào thay thế được).*

### 2. Lỗ hổng XSS từ file JSON & Tên học sinh
* **Không dùng `innerHTML` thô cho dữ liệu người dùng:** Toàn bộ tên học sinh, tên lớp, lời nhắn góp ý và nội dung câu hỏi đều đi qua hàm lọc **`escapeHtml()`** trước khi hiển thị (chuyển `<`, `>`, `&`, `"` thành thực thể văn bản an toàn).
* **Làm sạch dữ liệu đầu vào (Input Sanitization):** Khi nhập JSON từ nguồn ngoài, bộ phân tích (`08-json-import.js`) chỉ trích xuất đúng các trường dữ liệu cho phép (`prompt`, `options`, `answer`, `media` hợp lệ...) và loại bỏ hoàn toàn thẻ `<script>`, thuộc tính `onerror/onload` hay các trường lạ. Ngay cả tên người dùng trên bảng góp ý cũng được cắt ngắn và lọc ký tự đặc biệt trước khi lưu.

### 3. Phình to bộ nhớ Base64 gây tràn RAM điện thoại (Memory Leak)
* **Tự động nén & giảm kích thước ảnh (`fileData`):** Khi giáo viên dán ảnh (`Ctrl + V`) hoặc tải ảnh từ máy tính, hệ thống **không nhét nguyên ảnh gốc 4K nặng vài MB** vào dữ liệu. Hàm xử lý ảnh tự động thu nhỏ kích thước về mức tối ưu hiển thị màn hình và nén lại theo định dạng nhẹ, giữ dung lượng mỗi ảnh chỉ vài chục KB.
* **Tham chiếu nhẹ trong lịch sử Hoàn tác (`@m1`, `@m2`):** Trong trình soạn thảo (`11-ui-enhancements.js`), hệ thống tách toàn bộ chuỗi ảnh Base64 ra một kho tham chiếu chung (`mediaPool`) thay vì nhân bản chuỗi ảnh qua 30 bước `Ctrl + Z`, giúp bộ nhớ trình duyệt luôn nhẹ dưới vài trăm KB kể cả khi đề có hàng chục hình vẽ.

### 4. "Đua tranh dữ liệu" (Race Condition) khi 45 học sinh nộp cùng lúc
* **Không dùng chung một file Excel để ghi điểm:** Sổ điểm Excel (`stats.html`) chỉ là **giao diện hiển thị và xuất báo cáo phía giáo viên**, hoàn toàn không phải nơi học sinh ghi đè dữ liệu lên.
* **Ghi dòng độc lập trên PostgreSQL (Supabase):** Khi 45 học sinh bấm nộp bài cùng một mili-giây, mỗi em tạo ra **một bản ghi (row) độc lập** trên cơ sở dữ liệu PostgreSQL (kèm khóa định danh riêng `id_bai_lam` / `attempt_id`) và phân tải qua **5 cụm server (`hash % 5`)**. PostgreSQL xử lý hàng nghìn giao dịch ghi độc lập mỗi giây với cơ chế ACID chuẩn mực — **tuyệt đối không có chuyện bài của em A ghi đè mất bài của em B**.

### 5. "Kẹt trạng thái" (State Desync) khi giáo viên sửa đề sau khi đã gửi link
* **Khóa tiến độ theo mã băm nội dung đề (Version/Hash Key):** Tiến độ làm bài lưu trong `localStorage` của học sinh không lưu chung chung theo tên đề, mà gắn chặt với **mã định danh phiên bản nội dung đề hiện tại**.
* **Tự động nhận diện thay đổi:** Khi giáo viên chỉnh sửa câu hỏi, đảo đáp án và bấm cập nhật lại lên Link/QR, mã phiên bản đề thay đổi. Nếu học sinh mở lại link, hệ thống lập tức phát hiện dữ liệu lưu tạm cũ không còn khớp cấu trúc đề mới và **tự động làm mới phiên làm bài** theo đúng đề cập nhật — loại bỏ hoàn toàn lỗi lệch ID hay chấm sai đáp án hàng loạt.
## Quyền làm chủ dữ liệu (99,99% vs 0,01%) & Câu hỏi: Có nên dùng Quiz Craft để thi cử không?

### 1. Ai thực sự nắm giữ dữ liệu của bạn? (Tỷ lệ 99,99% – 0,01%)
Một trong những điểm khác biệt lớn nhất của **Quiz Craft** so với các nền tảng đóng là kiến trúc phân tách quyền sở hữu dữ liệu cực kỳ minh bạch:
* **99,99% dữ liệu nằm hoàn toàn trong tay bạn:** Toàn bộ ngân hàng câu hỏi, hình ảnh/âm thanh đề thi, bản nháp và danh sách lớp Excel đều được lưu trực tiếp trên **thiết bị cá nhân** và **Google Drive riêng của giáo viên** (thư mục `Quiz Craft`). Tác giả không có quyền truy cập vào thư mục Drive cá nhân của bạn.
* **0,01% dữ liệu còn lại trên máy chủ chứa những gì?** Phần dữ liệu siêu nhẹ nằm trên hạ tầng Supabase chỉ bao gồm:
  1. **Mã định danh Link rút gọn / QR** (để học sinh mở được đề khi quét mã).
  2. **Bảng điểm & Xếp hạng thi đấu** (tên, lớp, điểm số, thời gian làm bài).
* **Toàn quyền xóa sạch bất cứ lúc nào:** Giáo viên có thể **xóa từng lượt thi, xóa cả lớp trên Sổ điểm (`stats.html`), gỡ đề khỏi Kho cộng đồng hoặc xóa vĩnh viễn tài khoản** chỉ với một thao tác — phần 0,01% dữ liệu trên máy chủ sẽ bị dọn sạch ngay lập tức, hoặc tự động hủy sau 30 ngày không tương tác.

---

### 2. Chống tên giả & Đồng bộ thành tích học sinh xuyên suốt mọi thiết bị
* **Khóa danh sách chuẩn 3 yếu tố (Họ tên + Lớp + Ngày tháng năm sinh):** Khi giáo viên bật tùy chọn xác thực theo file Excel, học sinh bắt buộc phải nhập trùng khớp đồng thời cả **Họ tên, Lớp và Ngày tháng năm sinh** mới được phép mở đề. Cơ chế này chặn đứng hoàn toàn tình trạng đặt tên giả vào phá bảng xếp hạng, người lạ ngoài lớp vào thi hộ, hoặc nhầm lẫn giữa 2 học sinh trùng tên trong cùng một lớp.
* **Đổi máy tính / điện thoại vẫn giữ nguyên thành tích:** Thành tích và lịch sử làm bài của học sinh không bị "trói" chết vào một chiếc điện thoại duy nhất. Khi học sinh chuyển sang thiết bị khác và nhập lại đúng **Họ tên + Lớp** (kèm Ngày sinh nếu đề yêu cầu), hệ thống tự động nhận diện hồ sơ cũ, **hiển thị lại điểm số trước đó và cộng dồn tiếp thành tích** vào đúng bảng điểm của giáo viên.

---

### 3. Có nên dùng Quiz Craft để tổ chức thi cử không?
Câu trả lời thẳng thắn là: **Có hoặc Không — hoàn toàn tùy thuộc vào mục đích sử dụng và mức độ tin tưởng của chính bạn.**
* **Rất nên dùng khi:** Bạn cần tổ chức **kiểm tra 15 phút, kiểm tra 1 tiết, luyện đề ôn tập, thi thử THPT hoặc giao bài tập về nhà** một cách nhanh gọn, miễn phí, có sẵn bảng xếp hạng khích lệ học sinh và xuất sổ điểm Excel tự động trong vài giây.
* **Cân nhắc hoặc dùng kèm giám sát trực tiếp khi:** Đó là các kỳ thi **xét tuyển, thi học kỳ tập trung cấp trường/sở hoặc bài thi mang tính quyết định pháp lý cao**. Vì bản chất đây là một dự án cá nhân miễn phí chạy trên nền tảng web phổ thông (không có nhân sự trực kỹ thuật 24/7 hay thiết bị khóa cứng phòng thi), giáo viên nên tổ chức thi tập trung tại phòng máy có giám thị quan sát trực tiếp, hoặc dùng Quiz Craft như một kênh luyện tập song song.

---

### 4. Một vài nhược điểm thực tế khác (Nói thẳng để bạn chủ động)
Bên cạnh những điểm mạnh về tốc độ và tính miễn phí, người dùng cũng nên biết trước **3 hạn chế thực tế** sau:
1. **Phụ thuộc vào chất lượng mạng tại phòng thi:** Dù giao diện đã tối ưu siêu nhẹ, nhưng nếu 50 học sinh cùng dùng chung một cục phát Wi-Fi yếu của lớp học để tải một đề có nhiều ảnh độ phân giải cao, tốc độ mở đề ban đầu sẽ chậm hơn so với việc tải đề chữ thuần túy.
2. **Chưa xuất trực tiếp sang định dạng `.docx` của Microsoft Word (đã hỗ trợ In giấy & Xuất PDF chuẩn A4):** Dù chưa xuất ngược ra tệp `.docx` để chỉnh sửa trên Word, Quiz Craft đã khắc phục nhu cầu in ấn bằng mô-đun **In đề & Xuất PDF chuẩn khổ A4 (`qc-print-a4.js`)** ngay sau khi soạn — tự động dàn trang 4 phần, chia cột đáp án tiết kiệm giấy và xuất tệp PDF sắc nét.
3. **Nhiều tùy chọn chuyên sâu nhưng đã có "chế độ tối giản 1 chạm":** Do tích hợp đầy đủ từ tách đề offline, dựng hình 2D/3D tự động đến bốc mã đề 4 phần và sổ điểm ma trận, người mới có thể thấy nhiều nút lúc đầu. Tuy nhiên, chỉ cần bật **`Đồ họa: Thấp`** và bấm **`Ẩn`** hết các phím phụ không liên quan là giao diện lập tức gọn nhẹ, đi kèm **3 video hướng dẫn trực quan** giúp ai cũng làm quen chỉ trong vài phút.
4. **Hình vẽ tự động theo mô tả văn bản chưa thể bao quát mọi bài hình phức tạp:** Trợ lý `QCGeo` xử lý rất nhanh các mô hình chuẩn phổ thông và đồ thị hàm số; tuy nhiên với các bài hình học không gian lồng ghép nhiều mặt cắt phức tạp, giáo viên vẫn nên kết hợp chế độ **Phòng vẽ Mở rộng (xoay/lật/khóa nhiều hình)** hoặc dán ảnh chụp từ GeoGebra (`Ctrl + V`).

---

### 5. Phản biện bổ sung về Hạ tầng miễn phí & Độ tin cậy lâu dài
* **Phản biện 1: *"Cam kết không quảng cáo thì lấy đâu kinh phí duy trì khi lượng người dùng tăng mạnh?"***
  * **Giải đáp minh bạch:** Quiz Craft kiên quyết **không chèn quảng cáo** để giữ không gian dạy và học sạch sẽ, không gây ức chế. Chính vì không thu tiền từ quảng cáo, nếu trong tương lai quy mô người dùng tăng quá lớn vượt ngưỡng chịu tải của máy chủ miễn phí hiện tại, dự án có thể cân nhắc mở thêm gói nâng cao để duy trì hạ tầng. Tuy nhiên, **cột mốc đó còn rất xa** — và sự ủng hộ tự nguyện của cộng đồng (qua QR động 1 lần trên `support.html` hoặc hộp thoại sau khi xuất đề) chính là nguồn lực trực tiếp giúp Quiz Craft giữ vững trạng thái miễn phí bền bỉ nhất.
* **Phản biện 2: *"Tệp HTML offline hoặc hình vẽ có bị chết link khi gửi qua Zalo/Messenger trên điện thoại không?"***
  * **Giải đáp kỹ thuật:** Toàn bộ hình vẽ được tạo từ trợ lý `QCGeo` đều được nén thành dữ liệu ảnh nhúng trực tiếp vào câu hỏi nên hiển thị tốt cả khi mất mạng. Riêng với điện thoại iPhone/iPad (nơi Zalo/Messenger chặn chạy file `.html` ngoại tuyến trong trình duyệt nội bộ), giáo viên chỉ cần gửi **Link rút gọn 5 ký tự hoặc Mã QR (`play.html`)** để học sinh mở trực tiếp trên Safari mà không gặp bất kỳ rào cản nào.
* **Phản biện 3: *"Nhiều lớp khóa tab, phạt 5s, đèn pin soi đề... có gây ức chế cho học sinh quá không?"***
  * **Quyền quyết định nằm 100% ở giáo viên:** Tất cả các cơ chế kiểm soát nghiêm ngặt (chống gian lận 4 mức, phạt khoanh bừa siêu tốc 5s, giới hạn thời gian từng câu, cảnh báo mất tập trung hay đèn pin soi vùng đề) đều **tắt mặc định** khi tạo bài. Giáo viên là người chủ động chọn bật hay tắt tùy theo mục đích: tắt hết để học sinh làm bài tập về nhà thoải mái, hoặc chỉ bật khi tổ chức kiểm tra lấy điểm nghiêm túc.
* **Phản biện 4: *"Tác giả cài cắm nhiều 'chiêu tâm lý' và chi tiết ẩn trong giao diện?"***
  * **Thiết kế dựa trên tâm lý trải nghiệm tích cực:** Từ nút đếm ngược 5 giây ở các thao tác xóa quan trọng để tránh bấm nhầm, vòng điểm hoạt họa tạo cảm giác hồi hộp vui vẻ sau giờ thi căng thẳng, đến chiếc đồng hồ trò chuyện nhắc uống nước/nghỉ ngơi và bầu trời đồng bộ thời gian thực (**ngoài trời đêm nay Mặt Trăng khuyết hay tròn thế nào thì trong Quiz Craft Mặt Trăng hiện đúng hình dáng như vậy**) — mọi chi tiết nhỏ đều nhằm biến công việc soạn bài và làm bài khô khan trở nên nhẹ nhàng, gần gũi và thú vị hơn.

---

### 6. Chung tay đóng góp ý tưởng & Chia sẻ cộng đồng
* **Gửi ý tưởng & Phản hồi trực tiếp (`feedback.html`):** Quiz Craft luôn phát triển dựa trên nhu cầu thực tế của thầy cô và các bạn học sinh. Nếu bạn có ý tưởng tính năng mới hay phát hiện bất kỳ bất tiện nào, hãy gửi trực tiếp qua bảng **Feedback** trên website — mọi góp ý đều được lắng nghe và ưu tiên hoàn thiện.
* **Chia sẻ tài liệu công khai để lan tỏa cộng đồng:** Dù mã nguồn lõi có bản quyền bảo vệ chống mạo danh, nhưng **toàn bộ tài liệu giới thiệu, hướng dẫn sử dụng và các bộ đề mẫu của Quiz Craft đều được khuyến khích chia sẻ công khai** tới đồng nghiệp, trường học và cộng đồng để ngày càng nhiều thầy trò tiếp cận được một công cụ giáo dục miễn phí, sạch sẽ và hữu ích.

> **Lời kết:** Quiz Craft là một nền tảng web thuần túy chạy trực tiếp trên trình duyệt — tuyệt đối không yêu cầu tải tệp cài đặt `.exe`/`.apk`, không chứa virus hay mã độc theo dõi, và 99,99% dữ liệu luôn nằm trong tầm kiểm soát của chính bạn.



===============================================================================================================================================
nhác viết lại quá =))
# 🎓 Quiz Craft

**HỌC TẬP · SÁNG TẠO · CHINH PHỤC**

Quiz Craft là nền tảng web hỗ trợ giáo viên, người biên soạn đề và người học xây dựng ngân hàng câu hỏi, tạo bài tập, tổ chức làm bài trực tuyến hoặc ngoại tuyến, quản lý kết quả và xuất báo cáo.

Dự án được khởi xướng, định hướng và điều phối bởi **Hồ Viết Sử (HOVSU2009)**. Trong quá trình phát triển, dự án có sử dụng các công cụ AI để hỗ trợ nghiên cứu, lập trình, phân tích lỗi và cải thiện sản phẩm. Người phát triển chịu trách nhiệm về định hướng, lựa chọn và quyết định đối với dự án.

🌐 **Website chính thức:** <https://hovsu2009.github.io/quiz-craft/>

> Định hướng của Quiz Craft là giúp người dùng tiếp cận công cụ học tập và biên soạn đề mà không biến khả năng chi trả thành rào cản. Sự ủng hộ dành cho dự án là tự nguyện, không phải điều kiện để sử dụng các chức năng thiết yếu.

---

## Mục lục

- [1. Tổng quan](#1-tổng-quan)
- [2. Tính năng nổi bật](#2-tính-năng-nổi-bật)
- [3. Bắt đầu sử dụng](#3-bắt-đầu-sử-dụng)
- [4. Biên soạn và quản lý câu hỏi](#4-biên-soạn-và-quản-lý-câu-hỏi)
- [5. Tách đề từ Word/PDF và nhập đề bằng AI](#5-tách-đề-từ-wordpdf-và-nhập-đề-bằng-ai)
- [6. Tự động tạo hình học và đồ thị](#6-tự-động-tạo-hình-học-và-đồ-thị)
- [7. Làm thử và kiểm tra đề](#7-làm-thử-và-kiểm-tra-đề)
- [8. Phát hành bài tập và tổ chức làm bài](#8-phát-hành-bài-tập-và-tổ-chức-làm-bài)
- [9. Chống gian lận và kiểm soát bài thi](#9-chống-gian-lận-và-kiểm-soát-bài-thi)
- [10. Sổ điểm và thống kê](#10-sổ-điểm-và-thống-kê)
- [11. Dữ liệu được lưu ở đâu?](#11-dữ-liệu-được-lưu-ở-đâu)
- [12. Tài khoản, quyền riêng tư và an toàn](#12-tài-khoản-quyền-riêng-tư-và-an-toàn)
- [13. Giao diện, ngôn ngữ và ứng dụng ngoại tuyến](#13-giao-diện-ngôn-ngữ-và-ứng-dụng-ngoại-tuyến)
- [14. Âm thanh và tiện ích](#14-âm-thanh-và-tiện-ích)
- [15. Cấu trúc các trang và thành phần](#15-cấu-trúc-các-trang-và-thành-phần)
- [16. Giới hạn cần biết](#16-giới-hạn-cần-biết)
- [17. Câu hỏi thường gặp](#17-câu-hỏi-thường-gặp)
- [18. Công nghệ và kiến trúc](#18-công-nghệ-và-kiến-trúc)
- [19. Định hướng và đóng góp](#19-định-hướng-và-đóng-góp)
- [20. Bản quyền](#20-bản-quyền)

---

## 1. Tổng quan

Quiz Craft hướng đến một quy trình làm việc khép kín:

**Tạo dự án → Soạn câu hỏi → Rà soát → Làm thử → Thiết lập bài tập → Phát hành → Học sinh làm bài → Chấm điểm → Xem thống kê.**

Nền tảng phục vụ các nhóm người dùng chính:

| Người dùng | Nhu cầu có thể thực hiện |
| --- | --- |
| Giáo viên | Soạn ngân hàng câu hỏi, tạo bài kiểm tra, phát hành đề, quản lý lớp và xem kết quả. |
| Người biên soạn | Tạo, phân loại, tái sử dụng và xuất bộ câu hỏi. |
| Học sinh | Mở bài tập, làm bài, nộp bài và xem kết quả theo quyền mà giáo viên thiết lập. |
| Người tự học | Tạo bộ câu hỏi cá nhân, làm thử và tự kiểm tra kiến thức. |

### Thông tin sản phẩm

| Hạng mục | Thông tin |
| --- | --- |
| Tên | Quiz Craft |
| Thông điệp | Học tập · Sáng tạo · Chinh phục |
| Website | <https://hovsu2009.github.io/quiz-craft/> |
| Nhà phát triển | Hồ Viết Sử |
| Nickname trực tuyến | HOVSU2009 |
| Loại sản phẩm | Ứng dụng web chạy trên trình duyệt |
| Mô hình tiếp cận | Miễn phí theo chính sách công bố của dự án; ủng hộ tự nguyện |
| Quảng cáo | Dự án công bố định hướng không chèn quảng cáo |
| Ngôn ngữ giao diện chính | Tiếng Việt, Anh, Trung giản thể, Nhật và Hàn |
| Dạng câu hỏi | Trắc nghiệm, Đúng/Sai, Trả lời ngắn và Tự luận |

### Quy ước về mức độ xác minh

Để tránh hiểu nhầm, README sử dụng ba cách diễn đạt:

- **Thể hiện trong ứng dụng/mã giao diện:** có thể quan sát hoặc đối chiếu trong phần mã nguồn phía trình duyệt được cung cấp.
- **Theo mô tả/chính sách của dự án:** được nêu trong trang giới thiệu, hướng dẫn, điều khoản hoặc tài liệu dự án; không đồng nghĩa toàn bộ backend đã được kiểm toán độc lập.
- **Cần xác minh thêm:** phụ thuộc cấu hình triển khai, mã máy chủ, cơ sở dữ liệu hoặc thử nghiệm thực tế chưa có đầy đủ trong gói tài liệu.

README này mô tả các chức năng và luồng được ghi nhận trong tài liệu dự án. Nó không phải chứng nhận bảo mật, kiểm thử tải hay cam kết thời gian hoạt động của dịch vụ.

---

## 2. Tính năng nổi bật

### 2.1. Soạn đề và ngân hàng câu hỏi

- Tạo nhiều dự án riêng theo môn học, lớp, chủ đề hoặc mục đích.
- Soạn câu hỏi thủ công hoặc nhập từ Word/PDF và dữ liệu JSON.
- Quản lý bốn dạng câu hỏi, đáp án, lời giải, mức độ và phương tiện minh họa.
- Lọc câu trùng, câu có đáp án giống nhau, câu có ảnh hoặc câu cần bổ sung ảnh.
- Sắp xếp, kéo thả, nhân bản, chọn nhiều câu và thao tác hàng loạt.
- Hoàn tác/Làm lại theo dự án bằng nút trên giao diện hoặc phím tắt.

### 2.2. Tách đề và nhập dữ liệu

- Tách nội dung từ tệp Word `.docx` và PDF ngay trong trình duyệt.
- Nhận diện một số dấu hiệu đáp án như gạch chân, màu chữ nổi bật hoặc bảng đáp án cuối đề.
- Cảnh báo những câu mà bộ phân tích chưa xác định được đáp án để người biên soạn kiểm tra.
- Dùng ChatGPT hoặc Gemini bên ngoài để hỗ trợ chuyển tài liệu thành JSON theo cấu trúc Quiz Craft.
- Nhập JSON bằng cách dán nội dung, chọn tệp hoặc kéo thả tệp `.json`.

### 2.3. Tự động tạo hình học và đồ thị

Quiz Craft có công cụ chuyển một số mô tả hình học và công thức thành hình minh họa 2D, mô hình 3D hoặc đồ thị hàm số. Người dùng có thể mở rộng khung vẽ, xoay/lật hình và khóa nhiều hình trong cùng một câu hỏi.

### 2.4. Làm thử và phát hành bài tập

- Làm thử ngay trong trình soạn đề.
- Xuất bài tập thành một tệp HTML độc lập.
- Phát hành trực tuyến bằng liên kết rút gọn và mã QR.
- Thiết lập thời gian, thang điểm, mật khẩu, quyền truy cập, cách hiện đáp án và quyền làm lại.
- Tạo nhiều mã đề nhưng giữ cấu trúc bốn phần.
- In đề giấy hoặc lưu PDF theo khổ A4.

### 2.5. Sổ điểm và báo cáo

- Theo dõi lượt làm theo lớp và theo đề.
- Xem biểu đồ, bảng so sánh, lịch sử làm bài và xếp hạng.
- Nhập danh sách lớp từ Excel/CSV.
- Quản lý dữ liệu theo dạng ma trận học sinh × đề thi.
- Xuất báo cáo dạng `.xls` và đồng bộ sổ điểm lên Google Drive cá nhân theo luồng được hỗ trợ.

### 2.6. Cá nhân hóa trải nghiệm

- Nhiều giao diện màu và chế độ tự động.
- Năm bộ từ điển cho giao diện chính.
- Hỗ trợ cài đặt ứng dụng web trên thiết bị tương thích.
- Âm thanh giao diện, thư viện nhạc, phát MIDI bằng piano tích hợp và các hiệu ứng sau khi làm bài.

---

## 3. Bắt đầu sử dụng

### 3.1. Truy cập

Mở website chính thức:

<https://hovsu2009.github.io/quiz-craft/>

Hướng dẫn thao tác chi tiết hơn có tại:

<https://hovsu2009.github.io/quiz-craft/guide.html>

### 3.2. Tạo bộ câu hỏi đầu tiên

1. Mở ứng dụng soạn đề.
2. Tạo một dự án mới hoặc chọn dự án đang có.
3. Thêm câu hỏi thủ công, tách từ tài liệu Word/PDF hoặc nhập JSON.
4. Kiểm tra nội dung, đáp án, mức độ và lời giải.
5. Đính kèm hình ảnh hoặc phương tiện cần thiết.
6. Chuyển sang mục **Làm thử** để kiểm tra cách hiển thị và cách chấm.
7. Lưu dữ liệu cục bộ, xuất JSON hoặc kết nối Google Drive để sao lưu.

### 3.3. Phát hành bài tập đầu tiên

1. Đăng nhập tài khoản giáo viên nếu luồng phát hành yêu cầu.
2. Chọn **Xuất bài tập**.
3. Điền tên bài, tên hiển thị và mã lớp nếu cần.
4. Thiết lập mật khẩu, thời gian, thang điểm, cách hiện đáp án và quyền làm lại.
5. Chọn xuất thành tệp HTML hoặc tạo liên kết/mã QR.
6. Thử mở bài bằng một trình duyệt hoặc thiết bị khác trước khi gửi cho cả lớp.

**Khuyến nghị:** Lần đầu nên thử với một đề ngắn, ít hình ảnh và một vài tài khoản thử nghiệm. Kiểm tra cả luồng nộp bài và nơi lưu kết quả trước khi sử dụng cho bài kiểm tra quan trọng.

---

## 4. Biên soạn và quản lý câu hỏi

### 4.1. Dự án câu hỏi

Dự án giúp tách ngân hàng câu hỏi thành các nhóm độc lập. Người dùng có thể đặt tên dự án theo môn học, chủ đề, lớp hoặc mục tiêu ôn tập; chuyển đổi giữa các dự án và nhập câu hỏi từ dự án khác.

Một dự án có thể chứa:

- Nội dung câu hỏi và các lựa chọn/phát biểu.
- Đáp án đúng hoặc đáp án tham chiếu.
- Lời giải thích chung hoặc lời giải thích theo phương án.
- Hình ảnh và một số phương tiện đính kèm.
- Mức độ, loại câu và các thiết lập liên quan.

### 4.2. Bốn dạng câu hỏi

#### Trắc nghiệm

- Có các lựa chọn, thường trình bày theo A, B, C, D.
- Lựa chọn có thể chứa văn bản, hình ảnh hoặc kết hợp cả hai.
- Có thể thiết lập đáp án đúng, giải thích chung và giải thích riêng cho từng lựa chọn.

#### Đúng/Sai

- Một câu gồm bốn phát biểu a, b, c, d.
- Học sinh chọn Đúng hoặc Sai cho từng phát biểu.
- Giáo viên có thể thiết lập điểm theo số phát biểu đúng ở từng mức hoặc chia điểm đều theo cấu hình.

#### Trả lời ngắn

- Người soạn nhập đáp án mà hệ thống dùng để đối chiếu.
- Bộ chuẩn hóa xử lý một số khác biệt về chữ hoa/thường, khoảng trắng và ký hiệu số.
- Với dữ liệu số được nhận diện đúng dạng, hệ thống có thể so sánh các cách viết tương đương như `0.5`, `0,5` và `1/2`.
- Với câu trả lời văn bản, hệ thống thực hiện chuẩn hóa cơ bản trước khi so sánh.

#### Tự luận

- Học sinh nhập câu trả lời dài.
- Giáo viên có thể lưu đáp án tham khảo hoặc ý chính.
- Điểm tự luận được giáo viên xem xét và nhập trong khu vực kết quả; không nên hiểu rằng Quiz Craft tự động chấm tự luận bằng một mô hình AI nội bộ.

### 4.3. Hình ảnh, âm thanh, video và công thức

Trình soạn thảo hỗ trợ thêm phương tiện vào các vùng nội dung phù hợp:

- Hình ảnh trong câu hỏi, lựa chọn, phát biểu Đúng/Sai hoặc phần giải thích.
- Dán hình bằng `Ctrl + V` ở vùng hỗ trợ.
- Kéo thả tệp vào khu vực nhận nội dung tương ứng.
- Video và âm thanh có thể được dùng trong nội dung câu hỏi theo khả năng của trình phát.
- Có phần giải thích chung và lời giải thích theo từng lựa chọn trắc nghiệm.

Bộ định dạng nội dung hỗ trợ một số ký hiệu Toán – Hóa phổ biến như chỉ số trên/dưới, phân số và mũi tên phản ứng. Đây là bộ xử lý ký hiệu theo các mẫu thông dụng, không nên xem là trình biên dịch đầy đủ cho mọi biểu thức LaTeX hoặc mọi định dạng toán học phức tạp. Với biểu thức đặc biệt, hình chụp công thức có thể là lựa chọn ổn định hơn.

### 4.4. Ngân hàng câu hỏi

Ngân hàng hỗ trợ nhiều thao tác để quản lý bộ câu hỏi dài:

- Phân loại theo mức độ hoặc loại câu.
- Lọc câu có ảnh, câu cần ảnh, câu trùng nội dung hoặc câu có đáp án giống nhau.
- Tìm kiếm và sắp xếp theo nhiều tiêu chí.
- Xem nhanh đáp án của các câu có thể chấm tự động.
- Sửa, nhân bản, tách câu sang dự án mới hoặc xóa câu.
- Chọn nhiều câu bằng thao tác nhấp, chọn theo dải bằng `Shift` hoặc chọn tất cả.
- Đảo thứ tự câu và đáp án theo các thao tác hỗ trợ.
- Kéo thả để thay đổi vị trí câu trong các trường hợp giao diện cho phép.
- Hoàn tác/Làm lại bằng `Ctrl + Z`, `Ctrl + Y` hoặc `Ctrl + Shift + Z` tùy trình duyệt và cấu hình.

Khi bật bộ lọc, một số thao tác kéo thả hoặc sắp xếp có thể bị giới hạn để tránh thay đổi nhầm thứ tự dữ liệu.

### 4.5. Phân tích câu hỏi

Khu vực phân tích cung cấp cái nhìn tổng quan về ngân hàng câu hỏi, chẳng hạn:

- Tổng số câu.
- Số câu đã gắn và chưa gắn mức độ.
- Tỷ lệ câu theo mức độ.
- Phân bố theo loại câu hỏi.

Thông tin này giúp người biên soạn rà soát độ cân đối của bộ đề trước khi phát hành. Đây là thống kê mô tả nội dung, không phải đánh giá tự động về chất lượng sư phạm của câu hỏi.

---

## 5. Tách đề từ Word/PDF và nhập đề bằng AI

Quiz Craft có hai hướng nhập tài liệu khác nhau. Hai hướng này không nên bị nhầm thành một tính năng AI tự đọc mọi tệp ngay bên trong ứng dụng.

### 5.1. Tách đề ngoại tuyến từ Word và PDF

Bộ tách đề cục bộ (`qc-local-python.js`, theo tên thành phần trong tài liệu dự án) được thiết kế để xử lý tài liệu ngay trong trình duyệt, không cần gửi toàn bộ tệp sang một mô hình AI bên ngoài.

Các khả năng được mô tả gồm:

- Đọc tài liệu Word `.docx` và PDF.
- Bóc tách nội dung cho bốn dạng câu hỏi.
- Xử lý một số công thức Toán/Hóa, gồm dữ liệu công thức từ Word và dạng biểu thức được hỗ trợ.
- Giữ nhiều hình ảnh trong một câu hỏi.
- Chụp bảng số liệu trong tài liệu Word thành hình ảnh để giữ bố cục.
- Tìm dấu hiệu đáp án từ gạch chân, màu sắc nổi bật hoặc bảng đáp án cuối tài liệu.
- Nhận diện một số đáp án số cho dạng Trả lời ngắn.
- Gắn cảnh báo `⚠️ Nghi lỗi`/`⚠️ Lỗi?` cho câu chưa xác định chắc chắn đáp án.

**Quy trình nên dùng:**

1. Chọn chức năng tách đề ngoại tuyến.
2. Tải tài liệu Word hoặc PDF từ thiết bị.
3. Chờ trình duyệt phân tích và hiển thị bản xem trước.
4. Kiểm tra từng câu, nhất là đáp án, công thức, bảng và hình ảnh.
5. Sửa các câu được gắn cảnh báo.
6. Xác nhận nhập vào dự án sau khi rà soát.

**Lưu ý:** Kết quả phụ thuộc cấu trúc tài liệu gốc. Tài liệu nhiều cột, bố cục không thống nhất, ký hiệu hiếm, bảng phức tạp hoặc đáp án không có dấu hiệu định dạng rõ ràng có thể cần sửa thủ công. Không nên hiểu “tách tự động” là bảo đảm giữ nguyên tuyệt đối mọi tài liệu.

### 5.2. Nhập đề bằng JSON có AI hỗ trợ

Quiz Craft cung cấp quy trình và prompt mẫu để người dùng dùng ChatGPT hoặc Gemini bên ngoài chuyển nội dung thành JSON. Ứng dụng nhận dữ liệu JSON được tạo ra; điều này khác với một mô hình AI nội bộ tự đọc mọi tài liệu trên máy chủ Quiz Craft.

Quy trình:

1. Mở mục **Nhập đề tự động (JSON)**.
2. Sao chép prompt mẫu do Quiz Craft cung cấp.
3. Mở ChatGPT hoặc Gemini trong dịch vụ bên ngoài.
4. Tự tải tài liệu hoặc dán nội dung mà mình có quyền chia sẻ, kèm prompt yêu cầu chuyển thành JSON.
5. Đọc lại kết quả AI, kiểm tra dữ kiện, đáp án, công thức và hình ảnh.
6. Sao chép JSON hoặc tải tệp `.json` về thiết bị.
7. Quay lại Quiz Craft, dán/chọn/kéo thả tệp JSON để nhập.
8. Xem trước dữ liệu, sau đó chọn **Nối tiếp** hoặc **Thay thế** theo mục đích.

Bộ nhập được mô tả là có thể nhận diện một số tên trường phổ biến, chuẩn hóa một số cấu trúc và cố gắng khôi phục các câu hợp lệ khi JSON bị lỗi một phần. Khả năng xử lý phụ thuộc cấu trúc dữ liệu đầu vào; không phải lỗi nào cũng có thể tự sửa.

> **Quan trọng:** AI bên ngoài có thể tạo sai nội dung, đáp án, công thức hoặc hình minh họa. Người ra đề phải rà soát trước khi sử dụng. Khi gửi tệp hoặc nội dung sang ChatGPT/Gemini, dữ liệu được xử lý theo chính sách của dịch vụ đó.

### 5.3. Khi nào nên dùng cách nào?

| Nhu cầu | Hướng phù hợp |
| --- | --- |
| Có sẵn tệp Word/PDF với bố cục tương đối rõ | Dùng tách đề ngoại tuyến, sau đó kiểm tra bản xem trước. |
| Tài liệu dài, cần AI diễn giải hoặc chuẩn hóa thành bộ câu hỏi | Dùng AI bên ngoài để tạo JSON, sau đó nhập và rà soát trong Quiz Craft. |
| Muốn kiểm soát từng câu và đáp án | Soạn thủ công hoặc kết hợp chỉnh sửa sau khi nhập. |
| Tài liệu chứa dữ liệu riêng tư/không được phép chia sẻ | Ưu tiên xử lý cục bộ; không tải lên dịch vụ AI bên ngoài nếu chưa được phép. |

---

## 6. Tự động tạo hình học và đồ thị

Trong giao diện hướng đến người dùng, chức năng này được gọi là **Tự động tạo hình học**. Tên kỹ thuật cũ `QCGeo` có thể vẫn xuất hiện trong một số thành phần mã nguồn, nhưng không cần dùng tên đó khi mô tả tính năng cho người dùng phổ thông.

Công cụ nhận diện một số mô tả bằng văn bản hoặc công thức để dựng hình minh họa. Khả năng được ghi nhận trong tài liệu dự án gồm:

### 6.1. Hình học phẳng 2D

- Tam giác thường, tam giác vuông, cân và đều.
- Đường cao và một số điểm nằm trong/ngoài tam giác.
- Tứ giác như hình vuông, hình chữ nhật, hình bình hành và hình thang.
- Đường tròn, đường kính, góc quay và các trường hợp tiếp tuyến được hỗ trợ.
- Trục số và hệ tọa độ `Oxy`.

### 6.2. Đồ thị hàm số

- Một số hàm đa thức và phân thức.
- Một số hàm lượng giác như `sin`, `cos`, `tan`, `cot`.
- Hàm mũ và logarit trong phạm vi bộ phân tích hỗ trợ.
- Hệ trục tọa độ và vạch chia đơn vị.
- Nhận diện một số tiệm cận đứng và hiển thị bằng nét đứt.
- Thu phóng bằng con lăn chuột và hiệu ứng chuyển đổi khi chỉnh công thức.

### 6.3. Mô hình hình học không gian 3D

Các mô hình được mô tả gồm:

- Hình chóp, lăng trụ và tứ diện.
- Hình nón, hình trụ.
- Hình nón cụt, hình trụ cụt và hình chóp cụt.
- Khối bát diện đều.

Người dùng có thể kéo để xoay góc nhìn và phóng to/thu nhỏ ở các mô hình được hỗ trợ.

### 6.4. Phòng vẽ mở rộng và khóa nhiều hình

- Nhấp vào hình để mở khung vẽ lớn hơn.
- Nhập hoặc chỉnh mô tả/công thức ở khu vực tương ứng.
- Xoay 90°, lật ngang hoặc lật dọc.
- Khóa nhiều hình để giữ chúng trong cùng một câu hỏi.
- Sắp xếp các hình đã khóa trong vùng hiển thị có thể cuộn.
- Với một số trường hợp, công thức/mô tả có thể được đưa vào đáp án trắc nghiệm.

### 6.5. Công cụ dành cho học sinh

Trong phòng thi và tệp HTML được xuất, các hình minh họa được mô tả là có trình xem hỗ trợ phóng to, xoay/lật, bút vẽ nháp đường phụ và thao tác xoay mô hình 3D ở loại hình tương ứng.

**Giới hạn:** Công cụ chỉ hỗ trợ các dạng mô hình và cú pháp mà bộ nhận diện hiểu được. Bài hình không gian nhiều mặt cắt, hình phụ phức tạp hoặc mô tả chưa rõ ràng có thể cần phòng vẽ mở rộng, chỉnh tay hoặc chèn ảnh từ phần mềm hình học khác. Hình dựng tự động nên được kiểm tra trước khi đưa vào đề chính thức.

---

## 7. Làm thử và kiểm tra đề

Mục **Làm thử** cho phép người biên soạn trải nghiệm bài tập trước khi phát hành.

Các chức năng được mô tả gồm:

- Đồng hồ đếm ngược khi bài có giới hạn thời gian.
- Thanh tiến độ và điều hướng câu trước/sau hoặc đến câu được chọn.
- Hiển thị điểm tạm tính và trạng thái trả lời.
- Tùy chọn hiển thị giải thích trong lúc làm thử.
- Lưu tiến độ chưa nộp trên thiết bị và khôi phục khi mở lại trong cùng môi trường lưu trữ.
- Tự nộp khi hết giờ theo thiết lập của bài.
- Màn hình kết quả với điểm, số câu đúng, thời gian và thống kê theo mức độ.
- Xem lại câu trả lời và làm lại bài thử sau khi chỉnh sửa nội dung.

### Danh sách kiểm tra trước khi phát hành

- [ ] Tất cả câu hỏi hiển thị đúng và không bị mất ký tự.
- [ ] Đáp án đúng đã được xác nhận thủ công.
- [ ] Hình ảnh, bảng và công thức hiển thị đủ rõ.
- [ ] Thang điểm và điểm tối đa khớp với cấu trúc đề.
- [ ] Các câu Đúng/Sai có đủ bốn phát biểu và đúng điểm từng mức.
- [ ] Các câu Trả lời ngắn đã thử với cách viết số tương đương.
- [ ] Câu Tự luận đã có hướng dẫn chấm hoặc đáp án tham khảo nếu cần.
- [ ] Thời gian, mật khẩu, quyền truy cập và cách hiện đáp án đã được thiết lập.
- [ ] Đề đã được mở thử trên thiết bị/trình duyệt khác.
- [ ] Đã có bản sao lưu hoặc tệp JSON dự phòng.

---

## 8. Phát hành bài tập và tổ chức làm bài

### 8.1. Các cách phát hành

Quiz Craft hỗ trợ hai hướng phát hành chính:

**Tệp HTML độc lập**

- Xuất bài tập thành tệp `.html` duy nhất.
- Tệp chứa giao diện và dữ liệu cần thiết để học sinh mở bài.
- Có thể làm bài cục bộ khi tệp đã chứa đủ nội dung và không cần chức năng trực tuyến.
- Có thể đóng gói nhiều đề trong cùng một tệp khi cấu trúc xuất hỗ trợ.

**Liên kết rút gọn và mã QR**

- Tạo đường dẫn rút gọn có mã nhận diện ngắn 5 ký tự theo mô tả dự án.
- Tạo mã QR để học sinh quét và mở phòng thi trực tuyến.
- Có thể sao chép liên kết hoặc tải ảnh mã QR theo chức năng trong hộp thoại xuất.
- Khi cập nhật đề theo luồng hỗ trợ, liên kết đã phát có thể tiếp tục trỏ tới bản đề mới mà không cần gửi mã mới.

### 8.2. Các thiết lập khi xuất đề

Tùy chọn được mô tả trong hộp thoại xuất gồm:

| Thiết lập | Ý nghĩa |
| --- | --- |
| Tên bài tập | Tên hiển thị cho học sinh và trong khu vực quản lý. |
| Tên giáo viên | Tên người biên soạn hiển thị trong bài. |
| Mã lớp | Giúp phân loại bài và kết quả theo lớp. |
| Mật khẩu đề | Yêu cầu học sinh nhập mật khẩu trước khi bắt đầu nếu được bật. |
| Quyền truy cập | Chọn chế độ công khai hoặc riêng tư theo thiết lập. |
| Khóa bài | Không khóa, khóa ngay hoặc khóa theo thời điểm tùy tùy chọn có sẵn. |
| Thời gian | Chọn thời lượng như 15 phút, 45 phút, 90 phút hoặc không giới hạn theo tùy chọn giao diện. |
| Thang điểm | Thiết lập điểm tối đa và điểm theo từng dạng câu hỏi. |
| Hiện đáp án | Quy định thời điểm hoặc cách học sinh được xem đáp án/giải thích. |
| Làm lại | Cho phép hoặc không cho phép làm lại theo cấu hình. |
| Đảo đề | Đảo thứ tự câu và/hoặc đáp án theo loại câu được hỗ trợ. |
| Chống gian lận | Bật/tắt từng cơ chế giám sát phù hợp với mục đích bài thi. |
| Xác thực học sinh | Có thể yêu cầu email hoặc dùng họ tên/lớp theo thiết lập. |

Tên và vị trí của tùy chọn có thể thay đổi theo phiên bản giao diện.

### 8.3. Chia mã đề

Bộ chia mã đề (`qc-exam-variants.js` theo tên thành phần trong tài liệu) hỗ trợ tạo các mã đề dạng `MĐ-XXXX`.

Theo mô tả hiện tại, thứ tự bốn phần được giữ nguyên:

1. Trắc nghiệm.
2. Đúng/Sai.
3. Trả lời ngắn.
4. Tự luận.

Việc đảo diễn ra trong phạm vi từng phần và có thể đảo vị trí các phương án trắc nghiệm. Giáo viên cần kiểm tra bản xem trước và bảng đáp án của từng mã đề trước khi phát hành.

### 8.4. Kho đề mẫu cộng đồng

Kho đề mẫu cho phép người dùng chia sẻ đề công khai, phân loại theo môn học và khối lớp 1–12, tìm kiếm, xem trước và sao chép đề về dự án cá nhân. Theo tài liệu dự án, nội dung đề được đặt trên Google Drive của người chia sẻ; khu vực cộng đồng lưu thông tin tham chiếu cần thiết để tìm và mở tệp.

Chỉ chia sẻ tài liệu mà bạn có quyền sử dụng và công khai. Người đăng cần kiểm tra thông tin cá nhân, đáp án và quyền sử dụng hình ảnh/tài liệu trước khi đưa đề lên kho cộng đồng.

### 8.5. In đề và xuất PDF A4

Mô-đun in (`qc-print-a4.js` theo tên trong tài liệu) hỗ trợ in trực tiếp qua trình duyệt hoặc lưu PDF theo khổ A4. Các tùy chọn được mô tả gồm:

- Thông tin trường, kỳ thi và mã đề.
- Bố cục bốn phần.
- Dàn phương án thành cột để tiết kiệm giấy.
- Bản đề không kèm đáp án cho học sinh.
- Bản có đánh dấu đáp án cho giáo viên theo tùy chọn.

Tài liệu hiện mô tả tính năng in/PDF; không nên hiểu đây là chức năng xuất trực tiếp tệp Word `.docx`.

### 8.6. Luồng làm bài của học sinh

1. Học sinh mở tệp HTML hoặc liên kết/mã QR do giáo viên gửi.
2. Nhập họ tên và lớp; nhập email nếu đề yêu cầu.
3. Nhập mật khẩu đề nếu có.
4. Bắt đầu làm bài, theo dõi thời gian và tiến độ.
5. Trả lời từng câu, chuyển câu và nộp bài.
6. Hệ thống chấm tự động những dạng câu có thể chấm tự động.
7. Câu tự luận chờ giáo viên xem và nhập điểm.
8. Học sinh xem kết quả, lời giải hoặc bảng xếp hạng nếu giáo viên cho phép và kết nối cần thiết hoạt động.

### 8.7. Lưu ý với iPhone/iPad

Một số ứng dụng nhắn tin trên iOS mở tệp HTML trong trình duyệt nội bộ không hỗ trợ chạy tệp ngoại tuyến như mong đợi. Với iPhone/iPad, nên ưu tiên gửi **liên kết rút gọn hoặc mã QR** để học sinh mở bằng Safari. Nếu gửi tệp HTML, học sinh có thể cần lưu tệp vào thiết bị rồi mở bằng trình duyệt tương thích.

Trên Android và máy tính, việc mở tệp HTML thường linh hoạt hơn, nhưng vẫn phụ thuộc trình duyệt, quyền truy cập tệp và nội dung có cần Internet hay không.

---

## 9. Chống gian lận và kiểm soát bài thi

Các cơ chế này là lớp hỗ trợ giám sát hành vi trong trình duyệt. Chúng không thể thay thế giám thị, thiết bị khóa phòng thi hoặc quy trình kiểm tra trực tiếp.

### 9.1. Cảnh báo rời trang theo bốn mức

Khi giáo viên bật, hệ thống theo dõi một số dấu hiệu như rời tab, chuyển ứng dụng hoặc thu nhỏ trình duyệt. Các mức xử lý được mô tả như sau:

| Mức | Phản hồi được mô tả |
| --- | --- |
| 1 | Cảnh báo và khóa thao tác tạm thời khoảng 10 giây. |
| 2 | Khóa thao tác tạm thời khoảng 30 giây. |
| 3 | Khóa thao tác tạm thời khoảng 60 giây và cảnh báo nghiêm trọng. |
| 4 | Có thể yêu cầu xác thực/làm lại hoặc áp dụng chế độ cấm thi chờ giáo viên mở khóa, tùy thiết lập. |

Trong chế độ cấm thi, giáo viên có thể xem cảnh báo ở trang Sổ điểm và sử dụng thao tác mở khóa nếu luồng đó được bật. Theo mô tả dự án, sau khi được mở khóa, phòng thi của học sinh có thể đếm ngược ngắn rồi cho tiếp tục bài làm; hành vi cụ thể phụ thuộc cấu hình và phiên bản đang triển khai.

### 9.2. Các lớp kiểm soát bổ sung

- **Chống khoanh bừa siêu tốc:** theo mô tả, nếu học sinh chọn đáp án rồi chuyển câu/nộp quá nhanh (dưới ngưỡng khoảng 1,5 giây), hệ thống có thể áp dụng thời gian phạt khoảng 5 giây.
- **Cảnh báo mất tập trung:** có thể phủ màn hình khi học sinh đứng yên quá lâu ở một câu, tùy cấu hình.
- **Chữ chìm định danh:** hiển thị thông tin định danh trên vùng đề theo thiết lập.
- **Đèn pin soi đề:** làm nổi bật từng vùng nội dung để hạn chế việc quan sát toàn bộ đề cùng lúc.
- **Hạn chế sao chép/chuột phải:** giảm một số thao tác phổ biến trên trang, nhưng không phải biện pháp bảo vệ tuyệt đối.
- **Tạm che màn hình khi mất tiêu điểm/in trang/PrintScreen:** được mô tả là tính năng thử nghiệm hoặc giới hạn; không thể chặn mọi phím cứng, chụp ảnh bằng thiết bị khác hay thao tác ở cấp hệ điều hành.

### 9.3. Giới hạn của chống gian lận

- Trình duyệt không thể biết đầy đủ mọi hoạt động diễn ra ngoài màn hình.
- Học sinh vẫn có thể sử dụng thiết bị khác hoặc chụp lại nội dung bằng phương thức bên ngoài.
- Thông báo hệ điều hành, trình duyệt, chia đôi màn hình và thiết lập quyền riêng tư có thể ảnh hưởng việc nhận diện.
- Các biện pháp như chặn chuột phải hoặc sao chép chỉ hạn chế thao tác thông thường.

Vì vậy, không nên quảng bá Quiz Craft là hệ thống chống gian lận tuyệt đối. Với bài thi có tính quyết định cao, nên kết hợp giám sát trực tiếp, quy trình xác minh phù hợp và phương án dự phòng.

---

## 10. Sổ điểm và thống kê

Trang **Sổ điểm chi tiết** (`stats.html`) hỗ trợ giáo viên theo dõi kết quả theo lớp và theo đề.

### 10.1. Thống kê trực tuyến

Các nhóm thông tin được mô tả gồm:

- Điểm trung bình, điểm cao nhất và thấp nhất.
- Số học sinh, số lượt làm và số lần thi.
- Phân bố mức điểm.
- Thời gian làm bài và thời điểm nộp.
- Báo cáo theo từng đề, theo lớp hoặc theo nhóm đề.
- Lịch sử nhiều lượt làm của học sinh.
- Biểu đồ cột, đường, tròn, bảng so sánh và xếp hạng.

Bảng xếp hạng sắp xếp theo các tiêu chí của giao diện, chẳng hạn điểm và thời gian. Đây chỉ là một góc nhìn về kết quả bài làm, không phải đánh giá toàn diện năng lực học sinh.

### 10.2. Sổ điểm ma trận Excel

Sổ điểm ma trận hiển thị học sinh theo hàng và đề thi theo cột. Các thao tác được mô tả gồm:

- Nhập danh sách từ `.xlsx`, `.xls` hoặc `.csv`.
- Kéo thả tệp vào vùng nhập.
- Chọn cột dữ liệu tùy chỉnh.
- Chọn và quản lý nhiều lớp.
- Chọn nhiều học sinh, kể cả chọn theo dải bằng `Shift`.
- So sánh kết quả học sinh.
- Xem lịch sử nhiều lượt làm; tài liệu mô tả tối đa 10 lượt cho mỗi đề trong ma trận.
- Xóa học sinh hoặc lịch sử thi theo quyền và thao tác được cung cấp.
- Tùy chỉnh cột và hoàn tác/làm lại trong các thao tác được hỗ trợ.
- Xuất báo cáo `.xls`.
- Đồng bộ dữ liệu sổ điểm lên Google Drive cá nhân theo luồng được cung cấp.

### 10.3. Chấm tự luận

Các dạng Trắc nghiệm, Đúng/Sai và Trả lời ngắn có thể được chấm tự động theo đáp án đã cấu hình. Câu Tự luận cần giáo viên xem xét và nhập điểm. Giáo viên nên rà soát các trường hợp câu trả lời tương đương nhưng được diễn đạt khác nhau trước khi chốt điểm.

---

## 11. Dữ liệu được lưu ở đâu?

Quiz Craft sử dụng nhiều nơi lưu trữ khác nhau tùy loại dữ liệu và việc giáo viên có kết nối Google Drive hay không. Không nên gộp tất cả thành câu khẳng định “mọi dữ liệu đều chỉ nằm trên thiết bị” hoặc “mọi dữ liệu đều nằm trên máy chủ”.

### 11.1. Bảng phân biệt dữ liệu

| Loại dữ liệu | Nơi lưu được mô tả | Điều cần lưu ý |
| --- | --- | --- |
| Dự án, câu hỏi và bản nháp | IndexedDB trên trình duyệt; `localStorage` là phương án dự phòng; có thể đồng bộ/xuất sang Google Drive hoặc JSON | Nếu chỉ lưu cục bộ, dữ liệu gắn với trình duyệt/thiết bị đó. Xóa dữ liệu trình duyệt có thể làm mất bản cục bộ. |
| Bản sao lưu | Google Drive cá nhân nếu người dùng kết nối; hoặc tệp JSON tải về | Nên kiểm tra trạng thái sao lưu và giữ bản dự phòng độc lập. |
| Tệp HTML đã xuất | Thiết bị của giáo viên/người nhận | Tệp có thể được gửi hoặc lưu riêng; các liên kết/media bên ngoài vẫn có thể cần mạng. |
| Đề phát hành bằng Link/QR | Google Drive cá nhân nếu đã kết nối; nếu không, tài liệu dự án mô tả dữ liệu đề được lưu tạm trên Supabase | Dữ liệu máy chủ tạm được mô tả có cơ chế tự dọn sau thời gian không tương tác, tối đa theo chính sách 30 ngày. Chi tiết vận hành cần đối chiếu backend. |
| Danh sách lớp Excel | Trình duyệt và/hoặc Google Drive cá nhân theo luồng sử dụng | Tài liệu mô tả không tải tệp Excel thô của lớp lên Supabase; nếu bật xác minh danh sách, một số thông tin đối chiếu được băm trước khi nhúng vào đề. |
| Tài khoản | Dịch vụ tài khoản/backend | Có thể bao gồm email, tên hiển thị, vai trò và định danh cần cho phiên đăng nhập. |
| Kết quả làm bài | Backend trực tuyến/Supabase theo luồng bài thi | Có thể gồm tên, lớp, mã học sinh/khách, điểm, thời gian, mã đề và thời điểm nộp. |
| Dữ liệu kho đề mẫu | Thông tin mục lục cộng đồng và tệp trên Drive theo mô tả dự án | Cần kiểm tra quyền truy cập tệp trước khi công khai. |
| Dữ liệu thời tiết | Dịch vụ Open-Meteo khi bật chế độ thời tiết | Nếu người dùng cấp quyền vị trí, tọa độ có thể được gửi trong yêu cầu lấy thời tiết. |
| Dữ liệu gửi AI | ChatGPT/Gemini hoặc dịch vụ AI bên ngoài do người dùng tự chọn | Chỉ được gửi khi người dùng chủ động tải lên hoặc dán nội dung sang dịch vụ đó. |

### 11.2. Lưu cục bộ trên trình duyệt

Ứng dụng ưu tiên IndexedDB cho dự án và dữ liệu có cấu trúc, đồng thời có nhánh dự phòng bằng `localStorage`. Một số môi trường có thể cung cấp thêm cơ chế lưu trữ riêng.

Lưu cục bộ thuận tiện khi soạn đề trên một thiết bị, nhưng không tự động đồng nghĩa với việc có bản sao trên đám mây. Nếu đổi máy, đổi trình duyệt hoặc xóa dữ liệu trang web, người dùng cần có bản sao lưu từ Drive hoặc JSON để khôi phục.

### 11.3. Google Drive cá nhân

Theo tài liệu dự án, giáo viên có thể kết nối Google Drive để lưu đề trong thư mục riêng `Quiz Craft`. Giao diện mô tả hai thao tác lưu độc lập, gồm lưu bản đang làm và lưu bản sao lưu cố định.

Phạm vi quyền Drive được mô tả là `drive.file` cho các tệp do ứng dụng tạo ra. Trạng thái hoạt động của đăng nhập Google/OAuth còn phụ thuộc cấu hình triển khai; không nên coi luồng Google OAuth đã được xác nhận chỉ từ tài liệu giao diện.

### 11.4. Supabase và thời hạn lưu dữ liệu

Các chức năng trực tuyến như định danh liên kết, lượt làm bài, thống kê và tài khoản có thể sử dụng backend Supabase. Tài liệu dự án mô tả dữ liệu đề phát hành khi chưa kết nối Drive được lưu tạm trên Supabase và có cơ chế dọn dữ liệu sau tối đa 30 ngày không tương tác.

README cũ có nhắc cơ chế “gia hạn trượt” và công thức `min(x + 3, 30)`. Vì mã SQL, cấu hình đầy đủ và tác vụ máy chủ không nằm trong bộ tài liệu được mô tả, đây nên được hiểu là **cơ chế theo tài liệu dự án**, chưa phải kết quả kiểm chứng độc lập cho mọi bản ghi, bản sao lưu hoặc log.

### 11.5. Khuyến nghị bảo vệ dữ liệu

- Kết nối Google Drive hoặc xuất JSON định kỳ nếu đề quan trọng.
- Giữ ít nhất một bản sao lưu ngoài trình duyệt đang sử dụng.
- Không chia sẻ công khai đề chứa thông tin cá nhân hoặc tài liệu chưa được phép phát hành.
- Không gửi mật khẩu, mã OTP hoặc thông tin đăng nhập trong phản hồi/báo lỗi.
- Kiểm tra trạng thái đồng bộ sau khi lưu; không đóng trang khi giao diện còn báo đang xử lý.

---

## 12. Tài khoản, quyền riêng tư và an toàn

### 12.1. Tài khoản và vai trò

Các luồng được mô tả gồm:

- Đăng ký và đăng nhập bằng email/mật khẩu.
- Xác minh email bằng mã OTP 6 chữ số trong luồng đăng ký hoặc thao tác tài khoản tương ứng.
- Quên mật khẩu và đặt lại mật khẩu.
- Đổi tên hiển thị và đổi mật khẩu.
- Đăng xuất và yêu cầu xóa tài khoản qua vùng nguy hiểm.
- Phân biệt vai trò giáo viên và học sinh trong các luồng có đăng nhập.
- Tạo định danh khách (Guest ID) cho một số luồng làm bài không bắt buộc học sinh đăng nhập.

Tài liệu mã nguồn cũ có đề cập Google OAuth, nhưng trạng thái hoạt động phụ thuộc `GOOGLE_CLIENT_ID` và cấu hình môi trường. Nếu cấu hình chưa được cung cấp, không nên quảng bá đăng nhập Google là chắc chắn hoạt động.

### 12.2. Dữ liệu có thể được xử lý

Tùy chức năng được sử dụng, dữ liệu có thể bao gồm:

- Email và thông tin tài khoản giáo viên.
- Tên hiển thị, mã lớp và định danh người làm bài.
- Câu trả lời, điểm số, thời lượng và thời điểm nộp.
- Mã đề, mã bài làm và thông tin cần để đồng bộ kết quả.
- Dữ liệu trong dự án, tệp đính kèm và thiết lập ứng dụng.
- Tọa độ trình duyệt nếu người dùng cho phép vị trí để lấy thông tin thời tiết.

Nhà cung cấp hạ tầng như nơi lưu trữ website, backend, dịch vụ email và dịch vụ thời tiết có thể có log vận hành theo chính sách riêng. Vì vậy, không nên khẳng định rằng website không xử lý hoặc không tạo bất kỳ dữ liệu nào.

### 12.3. Những gì cần thận trọng khi nói về bảo mật

- Có giao diện OTP không tự động chứng minh toàn bộ việc xác thực OTP được thực hiện an toàn ở phía máy chủ.
- Có hàm băm ở trình duyệt không chứng minh mọi mật khẩu tài khoản đều được lưu bằng cùng thuật toán.
- Có thao tác xóa tài khoản không tự động chứng minh mọi bản sao lưu/log của mọi nhà cung cấp bị xóa tức thì.
- Có giới hạn truy cập phía giao diện không thay thế việc kiểm tra chính sách phân quyền ở backend.
- Có cơ chế chống gian lận không đồng nghĩa bài thi không thể bị gian lận.

Để xác minh đầy đủ các điểm này cần có mã SQL, cấu hình RLS, mã Apps Script, cấu hình triển khai và kiểm thử backend. Các thành phần đó không được mô tả đầy đủ trong README nguồn.

### 12.4. Sử dụng an toàn

- Truy cập đúng website chính thức.
- Dùng mật khẩu riêng, không dùng lại mật khẩu của dịch vụ khác.
- Chỉ nhập thông tin học sinh thực sự cần cho bài thi.
- Không tải tài liệu cá nhân hoặc tài liệu có bản quyền lên dịch vụ AI bên ngoài nếu chưa được phép.
- Kiểm tra quyền truy cập trước khi chia sẻ đề hoặc đưa tài liệu vào Kho đề mẫu.
- Đọc trang Điều khoản và trang Bảo mật trước khi dùng cho hoạt động có dữ liệu nhạy cảm.

---

## 13. Giao diện, ngôn ngữ và ứng dụng ngoại tuyến

### 13.1. Giao diện và chất lượng đồ họa

Giao diện chính có thanh công cụ soạn đề, vùng biên soạn, ngân hàng câu hỏi, phần phân tích và mục làm thử. Một số nút phụ có thể được ẩn để mở rộng không gian làm việc.

Tài liệu dự án mô tả ba mức chất lượng đồ họa:

- **Cao:** giữ nhiều hiệu ứng và chi tiết hiển thị.
- **Trung bình:** cân bằng giữa hiệu ứng và hiệu năng.
- **Thấp:** giảm hiệu ứng để phù hợp thiết bị yếu hoặc người thích giao diện đơn giản.

Giao diện có 10 chủ đề màu định sẵn: Bạc hà, Hoàng hôn, Đại dương, Tím dịu, Đen trắng, Tối, Công nghệ, Ma trận, Vũ trụ và Than chì. Ngoài ra còn có chế độ tự động và tùy chọn nền riêng theo tính năng hiện có.

### 13.2. Ngôn ngữ

Giao diện chính có năm bộ từ điển:

| Ngôn ngữ | Mã được mô tả |
| --- | --- |
| Tiếng Việt | `vi_VN` |
| Tiếng Anh | `en_US` |
| Tiếng Trung giản thể | `zh_CN` |
| Tiếng Nhật | `ja_JP` |
| Tiếng Hàn | `ko_KR` |

Phạm vi dịch chủ yếu áp dụng cho giao diện chính. Một số trang thông tin phụ có thể vẫn hiển thị tiếng Việt.

### 13.3. Cài đặt ứng dụng web (PWA)

Ứng dụng có `manifest.json` và Service Worker `sw.js` để hỗ trợ cài đặt như ứng dụng web trên thiết bị tương thích và lưu bộ nhớ đệm một số tài nguyên tĩnh.

Cần phân biệt ba trường hợp:

1. **Trang soạn đề đã được lưu bộ nhớ đệm:** có thể mở một số phần giao diện khi mất mạng, tùy tài nguyên đã được tải và chính sách bộ nhớ đệm.
2. **Tệp HTML bài tập độc lập:** có thể mở cục bộ khi nội dung cần thiết đã được đóng gói trong tệp.
3. **Dịch vụ trực tuyến:** đăng nhập, phát hành Link/QR, đồng bộ, thống kê, gửi kết quả, thời tiết và tài nguyên ngoài vẫn có thể cần Internet.

Do đó, không nên quảng bá toàn bộ hệ thống là hoạt động ngoại tuyến hoàn toàn.

### 13.4. Thời tiết và quyền vị trí

Chế độ thời tiết tự động có thể sử dụng Open-Meteo. Trình duyệt có thể hỏi quyền vị trí; nếu người dùng chấp thuận, tọa độ được dùng trong yêu cầu lấy thời tiết. Nếu không cấp quyền, hệ thống có thể dùng vị trí mặc định hoặc không hiển thị dữ liệu thời tiết như mong đợi.

Người dùng có thể từ chối quyền vị trí. Việc từ chối không đồng nghĩa tài khoản bị khóa; nó chỉ ảnh hưởng chức năng cần vị trí.

---

## 14. Âm thanh và tiện ích

Các tiện ích được mô tả trong ứng dụng gồm:

- Âm thanh phản hồi khi thao tác và làm bài.
- Dock phát nhạc với phát/tạm dừng, bài trước/bài sau, lặp lại, tốc độ, âm lượng và danh sách yêu thích.
- Nạp một số định dạng âm thanh như MP3, WAV, OGG hoặc M4A.
- Nạp tệp MIDI và phát chuỗi nốt bằng piano tích hợp.
- Lưu thư viện nhạc tùy chỉnh trong bộ nhớ trình duyệt.
- Đồng hồ hiển thị thời gian và nhắc nghỉ.
- Hiệu ứng bầu trời, mặt trời/mặt trăng, mưa, sao băng và các thành phần trang trí khác theo giao diện.
- Hoạt ảnh sau bài làm quanh khu vực điểm số; các hiệu ứng này không thay đổi đáp án hoặc kết quả.

Người dùng có thể tắt âm thanh hoặc giảm hiệu ứng nếu muốn tập trung hoặc cần tiết kiệm tài nguyên thiết bị. Khi đưa nhạc hoặc media vào dự án, cần bảo đảm có quyền sử dụng nội dung đó.

---

## 15. Cấu trúc các trang và thành phần

| Trang/tệp | Vai trò |
| --- | --- |
| `index.html` | Ứng dụng soạn đề chính. |
| `play.html` | Phòng thi trực tuyến mở qua liên kết rút gọn/mã QR. |
| `exam-shell.html` | Khung giao diện dùng cho luồng làm bài và nội dung đề xuất ra. |
| `stats.html` | Sổ điểm, thống kê, quản lý danh sách lớp và lịch sử làm bài. |
| `guide.html` | Hướng dẫn sử dụng. |
| `about.html` | Giới thiệu sản phẩm và định hướng dự án. |
| `security.html` | Thông tin về lớp bảo vệ và cơ chế chống bot/chống gian lận. |
| `terms.html` | Điều khoản sử dụng. |
| `support.html` | Thông tin ủng hộ tự nguyện. |
| `feedback.html` | Khu vực gửi ý tưởng, đánh giá và phản hồi. |
| `style.css`, `script.js` | Giao diện và mã xử lý chính theo cấu trúc triển khai. |
| `scripts/` | Các mô-đun JavaScript được tách theo chức năng. |
| `qc-*.js` | Các tiện ích hỗ trợ soạn đề, nhập dữ liệu, xuất đề và trải nghiệm ứng dụng. |
| `geo/`, `geo-*.js` | Các thành phần tự động tạo hình học và đồ thị. |
| `lang/` | Các bộ từ điển ngôn ngữ của giao diện chính. |
| `manifest.json`, `sw.js` | Khai báo ứng dụng web cài đặt được và bộ nhớ đệm ngoại tuyến. |
| `robots.txt`, `sitemap.xml`, `llms.txt` | Tệp hỗ trợ crawler và hệ thống AI đọc mô tả website. |
| `README.md`, `LICENSE` | Tài liệu dự án và điều kiện sử dụng mã nguồn. |

Tên tệp và cấu trúc thư mục thực tế có thể thay đổi theo phiên bản triển khai. Bảng này mô tả vai trò theo hồ sơ dự án, không phải danh sách đóng gói bất biến.

---

## 16. Giới hạn cần biết

Quiz Craft là dự án web cá nhân đang được phát triển. Người dùng nên cân nhắc các giới hạn sau:

1. **Chất lượng tách đề phụ thuộc tài liệu:** Word/PDF có bố cục phức tạp, bảng nhiều lớp, công thức hiếm hoặc đáp án không được đánh dấu rõ có thể cần chỉnh sửa thủ công.
2. **AI có thể trả kết quả sai:** Dữ liệu JSON từ ChatGPT/Gemini phải được rà soát trước khi nhập và phát hành.
3. **Hình học tự động có phạm vi hỗ trợ:** Một số mô hình nâng cao hoặc hình có nhiều mặt cắt có thể cần dựng lại hoặc chèn ảnh từ công cụ khác.
4. **Đồng bộ phụ thuộc kết nối và cấu hình:** Google Drive, Supabase, email OTP và các dịch vụ ngoài có thể bị ảnh hưởng bởi mạng, hạn mức hoặc cấu hình nhà cung cấp.
5. **Chức năng trực tuyến cần Internet:** đăng nhập, gửi bài, đồng bộ điểm, liên kết trực tuyến và thống kê không thể được xem là ngoại tuyến hoàn toàn.
6. **Chống gian lận không tuyệt đối:** ứng dụng web không kiểm soát được toàn bộ thiết bị hoặc hành vi bên ngoài trình duyệt.
7. **Chưa có thông tin xác nhận về xuất Word:** chức năng được mô tả là in và lưu PDF A4; không nên mặc định có xuất `.docx`.
8. **Dự án cá nhân không đồng nghĩa có hỗ trợ 24/7:** thời gian xử lý lỗi và phản hồi phụ thuộc nguồn lực phát triển.
9. **Không nên dùng như lớp bảo vệ duy nhất cho kỳ thi có tính quyết định cao:** cần giám sát, quy trình dự phòng và kiểm tra độc lập.

### Khuyến nghị trước khi dùng cho kỳ kiểm tra quan trọng

- Thử nghiệm với một lớp hoặc nhóm nhỏ trước.
- Kiểm tra đề trên nhiều thiết bị và trình duyệt.
- Xuất bản sao HTML/PDF hoặc JSON dự phòng.
- Kiểm tra quyền truy cập, mật khẩu, thời gian và cách hiển thị đáp án.
- Xác nhận giáo viên nhận được kết quả sau khi học sinh nộp.
- Có phương án làm bài thay thế nếu mạng hoặc dịch vụ ngoài gặp sự cố.
- Không đưa dữ liệu cá nhân không cần thiết vào bài thi.

---

## 17. Câu hỏi thường gặp

### Quiz Craft có miễn phí không?

Theo chính sách công bố của dự án, Quiz Craft được định hướng miễn phí và không bắt buộc người dùng đóng góp. Sự ủng hộ là tự nguyện. Chi phí hạ tầng vẫn có thể tồn tại đối với người phát triển; chính sách này mô tả cách tiếp cận với người dùng, không có nghĩa mọi nhà cung cấp dịch vụ đều miễn phí vô hạn.

### Quiz Craft có quảng cáo không?

Dự án công bố định hướng không chèn quảng cáo. Trong tài liệu mã nguồn được mô tả, không thấy tích hợp mạng quảng cáo. Tuy nhiên, người dùng vẫn nên phân biệt quảng cáo với các dịch vụ bên thứ ba được gọi để thực hiện chức năng như thời tiết hoặc xác thực.

### Quiz Craft có AI riêng để tự đọc Word/PDF không?

Không nên hiểu như vậy. Có bộ tách đề chạy trong trình duyệt và có quy trình dùng ChatGPT/Gemini bên ngoài để chuyển nội dung thành JSON. Hai cơ chế này khác nhau.

### Tách đề Word/PDF có chính xác tuyệt đối không?

Không. Công cụ có thể nhận diện nhiều cấu trúc và dấu hiệu đáp án, nhưng vẫn cần kiểm tra bản xem trước, nhất là câu có công thức, bảng hoặc bố cục phức tạp.

### Nếu đề chưa có đáp án thì sao?

Công cụ có thể vẫn tách nội dung và gắn cảnh báo cho câu chưa xác định được đáp án. Người biên soạn cần chọn đáp án đúng hoặc bổ sung dữ liệu trước khi phát hành.

### Có thể xuất đề để học sinh làm khi không có mạng không?

Tệp HTML độc lập có thể làm bài cục bộ khi nội dung cần thiết được đóng gói đầy đủ. Các chức năng gửi kết quả, đồng bộ và thống kê trực tuyến vẫn cần kết nối mạng.

### Học sinh dùng iPhone có mở được tệp HTML trong Zalo không?

Một số trình duyệt nội bộ của ứng dụng nhắn tin trên iOS hạn chế chạy tệp HTML ngoại tuyến. Nên gửi liên kết hoặc mã QR để học sinh mở bằng Safari.

### Có thể in đề ra giấy không?

Có. Tài liệu dự án mô tả mô-đun in đề và lưu PDF theo khổ A4. Chức năng này không đồng nghĩa với xuất trực tiếp tệp Word `.docx`.

### Có thể tạo nhiều mã đề không?

Có. Bộ chia mã đề hỗ trợ tạo mã riêng, đồng thời giữ cấu trúc bốn phần Trắc nghiệm, Đúng/Sai, Trả lời ngắn và Tự luận. Giáo viên nên kiểm tra từng mã đề và bảng đáp án tương ứng.

### Chống gian lận có ngăn được mọi cách gian lận không?

Không. Hệ thống có thể phát hiện một số trạng thái rời trang hoặc hành vi bất thường trong trình duyệt, nhưng không thể kiểm soát thiết bị khác hoặc mọi hoạt động bên ngoài màn hình.

### Đề và dữ liệu được lưu ở đâu?

Dự án và bản nháp có thể được lưu trong bộ nhớ trình duyệt; giáo viên có thể kết nối Google Drive hoặc xuất JSON để sao lưu. Đề phát hành trực tuyến và kết quả làm bài có thể dùng backend. Chi tiết phụ thuộc việc kết nối Drive và cấu hình dịch vụ.

### Xóa dữ liệu trình duyệt có làm mất đề không?

Có thể, nếu đề chỉ được lưu cục bộ và chưa có bản sao trên Drive hoặc tệp JSON. Hãy sao lưu trước khi xóa dữ liệu trang web hoặc đổi thiết bị.

### Quiz Craft có xuất file Word không?

Tài liệu hiện mô tả xuất tệp HTML độc lập, JSON, in và lưu PDF A4, cùng báo cáo sổ điểm `.xls`. Chưa có căn cứ trong tài liệu này để khẳng định có xuất đề trực tiếp thành `.docx`.

### Quiz Craft có phù hợp với kỳ thi quan trọng không?

Có thể cân nhắc cho luyện tập, kiểm tra thường xuyên hoặc thi thử sau khi đã thử nghiệm. Với kỳ thi có tính quyết định cao, nên kết hợp giám sát trực tiếp, xác minh dữ liệu và phương án dự phòng.

### Làm sao báo lỗi hoặc gửi ý tưởng?

Có thể dùng trang Phản hồi (`feedback.html`) hoặc các kênh được công bố trên website. Khi báo lỗi, hãy mô tả các bước tái hiện, thiết bị/trình duyệt, kết quả mong đợi và kết quả thực tế. Không gửi mật khẩu hoặc mã OTP.

---

## 18. Công nghệ và kiến trúc

### 18.1. Thành phần phía trình duyệt

Theo tài liệu dự án, ứng dụng sử dụng:

- HTML, CSS và JavaScript.
- IndexedDB và `localStorage` cho lưu trữ cục bộ.
- Google Drive API cho các luồng lưu trữ/sao lưu được kết nối.
- Web Crypto API cho một số thao tác băm/mã hóa phía trình duyệt.
- `manifest.json` và Service Worker cho khả năng cài đặt PWA và lưu bộ nhớ đệm.
- Các mô-đun JavaScript riêng cho nhập đề, chia mã đề, hình học, in PDF và các tiện ích.

### 18.2. Thành phần dịch vụ bên ngoài

Các dịch vụ được tài liệu dự án đề cập gồm:

| Dịch vụ | Vai trò được mô tả |
| --- | --- |
| Supabase | Backend dữ liệu, định danh, lượt làm bài và thống kê trực tuyến. |
| Google Apps Script | Một số tác vụ dịch vụ, tích hợp Google Drive và luồng email/OTP theo cấu hình. |
| Google Drive | Lưu trữ đề và bản sao lưu của giáo viên khi được kết nối. |
| Open-Meteo | Dữ liệu thời tiết cho giao diện tự động. |
| ChatGPT/Gemini | Công cụ AI bên ngoài được người dùng tự chọn để tạo JSON. |

### 18.3. Kiến trúc backend: phạm vi có thể khẳng định

Tài liệu dự án mô tả mô hình có nhiều cụm Supabase và nhiều trạm Google Apps Script để phân tải một số tác vụ. README nguồn có nêu sáu cụm Supabase (gồm các cụm phục vụ bài thi và cụm tiện ích/cộng đồng) cùng sáu trạm Apps Script.

Tuy nhiên, các tệp cấu hình triển khai, mã Apps Script đầy đủ, SQL/schema/RLS và một phần cấu hình máy chủ không nằm trong bộ README nguồn được đọc. Vì thế:

- Có thể ghi nhận đây là **kiến trúc được dự án mô tả**.
- Không nên coi số cụm, hạn mức OTP/ngày, thuật toán phân tải hoặc lịch dọn dữ liệu là kết quả kiểm toán độc lập.
- Không nên công khai khóa bí mật, token, mật khẩu dịch vụ hoặc thông tin cấu hình riêng trong README.

### 18.4. Phiên bản và cập nhật

Các thành phần như Service Worker, bộ tách đề và mô-đun giao diện có thể thay đổi theo phiên bản. Khi cập nhật mã nguồn:

- Kiểm tra lại luồng tạo dự án và lưu dữ liệu.
- Kiểm tra nhập JSON và tách Word/PDF.
- Kiểm tra phát hành HTML và Link/QR.
- Kiểm tra gửi bài, chấm điểm và thống kê.
- Cập nhật phiên bản cache của Service Worker khi thay đổi tài nguyên được lưu bộ nhớ đệm.
- Đồng bộ README, hướng dẫn sử dụng và các trang mô tả tính năng.

---

## 19. Định hướng và đóng góp

Quiz Craft được định hướng theo các nguyên tắc:

- Dễ tiếp cận và hỗ trợ quy trình biên soạn thực tế.
- Khuyến khích giáo viên và người học tự xây dựng nội dung.
- Cho phép xuất, sao lưu và tái sử dụng dữ liệu do người dùng tạo.
- Minh bạch về chức năng, cách lưu dữ liệu và giới hạn kỹ thuật.
- Tiếp nhận phản hồi để cải thiện sản phẩm.
- Duy trì mô hình miễn phí theo chính sách công bố; đóng góp là tự nguyện.

### Gửi phản hồi hoặc báo lỗi

Người dùng có thể gửi ý tưởng và lỗi qua trang phản hồi của dự án:

<https://hovsu2009.github.io/quiz-craft/feedback.html>

Một báo cáo lỗi hữu ích nên có:

1. Tên chức năng hoặc trang đang sử dụng.
2. Các bước tái hiện lỗi.
3. Trình duyệt và thiết bị.
4. Kết quả mong đợi và kết quả thực tế.
5. Ảnh chụp màn hình nếu cần và không chứa dữ liệu riêng tư.

Không gửi mật khẩu, mã OTP, khóa API bí mật hoặc dữ liệu cá nhân của học sinh trong báo cáo.

### Hợp tác và ủng hộ

Thông tin ủng hộ tự nguyện được công bố tại:

<https://hovsu2009.github.io/quiz-craft/support.html>

Việc ủng hộ không phải điều kiện để mở khóa các chức năng thiết yếu theo mô hình dự án công bố. Đề xuất hợp tác nên nêu rõ mục tiêu, phạm vi, phần đóng góp và điều kiện liên quan; việc tiếp nhận phụ thuộc nguồn lực và định hướng của dự án.

---

## 20. Bản quyền

Mã nguồn, giao diện, cấu trúc dữ liệu, tài liệu và các thành phần do dự án tạo ra được bảo vệ theo điều kiện ghi trong tệp [`LICENSE`](LICENSE).

**Việc công khai repository hoặc README không tự động có nghĩa mã nguồn được phát hành theo giấy phép mã nguồn mở.** Trước khi sao chép, chỉnh sửa, phân phối lại, đóng gói lại hoặc sử dụng thương mại, hãy đọc LICENSE và xin chấp thuận bằng văn bản nếu giấy phép yêu cầu.

Người dùng chịu trách nhiệm bảo đảm có quyền sử dụng đối với câu hỏi, hình ảnh, âm thanh, video và tài liệu mà mình tải lên hoặc chia sẻ qua Quiz Craft.

---

## Tài liệu liên quan

| Tài liệu | Nội dung |
| --- | --- |
| [Hướng dẫn sử dụng](guide.html) | Hướng dẫn thao tác và quy trình sử dụng. |
| [Phòng thi trực tuyến](play.html) | Trang mở bài tập qua liên kết/mã QR. |
| [Sổ điểm chi tiết](stats.html) | Quản lý kết quả và danh sách lớp. |
| [Giới thiệu](about.html) | Mục tiêu và thông tin dự án. |
| [Bảo mật](security.html) | Mô tả các lớp bảo vệ và giới hạn. |
| [Điều khoản](terms.html) | Quy định sử dụng dịch vụ. |
| [Phản hồi](feedback.html) | Gửi ý tưởng và báo lỗi. |
| [Ủng hộ](support.html) | Hình thức đồng hành tự nguyện. |
| [Giấy phép](LICENSE) | Điều kiện sử dụng mã nguồn. |

---

*Quiz Craft — Học tập · Sáng tạo · Chinh phục.*
