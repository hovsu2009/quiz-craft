# QUIZ CRAFT — Hồ sơ sản phẩm & Tài liệu kỹ thuật
**Nhà phát triển:** Hồ Viết Sử  
**Nickname trực tuyến:** HOVSU2009  
**Website:** https://hovsu2009.github.io/quiz-craft/  
**Ngày rà soát:** 01/12/2026  
> “Không biến khả năng chi trả thành rào cản tiếp cận công cụ học tập. Sự ủng hộ là tự nguyện, không phải vé vào cửa.”


---

# Lời mở đầu và quy tắc đọc tài liệu
Tài liệu này mô tả Quiz Craft dựa trên gói mã nguồn người phát triển cung cấp, trong đó `index.html` là ứng dụng chính. Những trang giới thiệu, hướng dẫn, bảo mật, điều khoản, ủng hộ và phản hồi được tóm lược ngắn hơn; phần phân tích chi tiết tập trung vào chức năng, giao diện và luồng dữ liệu của `index.html`.
**Về tên gọi:** Hồ Viết Sử là tên nhà phát triển. HOVSU2009 là nickname/biệt danh trực tuyến, không phải tên gọi khác hay tên thật thứ hai.
**Về quá trình tạo ra dự án:** Quiz Craft được khởi xướng, định hướng và điều phối bởi Hồ Viết Sử, với sự hỗ trợ của các công cụ AI trong nghiên cứu, lập trình, phân tích lỗi và cải thiện sản phẩm. Không mô tả dự án như thành quả được làm hoàn toàn thủ công bởi một người duy nhất.
## Phân biệt ba mức độ bằng chứng
- **Đã thấy trong mã nguồn:** có thể chỉ ra thành phần, cấu trúc hoặc hành vi tương ứng trong các file được cung cấp.
- **Được trang/tài liệu dự án công bố:** là tuyên bố hoặc chính sách thể hiện trong `llms.txt`, trang giới thiệu, điều khoản, hướng dẫn hoặc trang hỗ trợ; chưa chắc đã được kiểm chứng ở backend.
- **Chưa thể xác minh:** cần thêm mã nguồn máy chủ, cấu hình triển khai, cơ sở dữ liệu hoặc kiểm thử trực tiếp. Tài liệu không biến điều chưa xác minh thành lời cam kết.
> **Giới hạn quan trọng:** ZIP hiện có giao diện và JavaScript phía trình duyệt, nhưng không kèm mã nguồn Apps Script `.gs`, SQL/schema/RLS của Supabase hoặc file `config.js` dù `index.html` có tham chiếu file này. Vì vậy, không thể xác nhận đầy đủ cách máy chủ xác thực, phân quyền, xóa dữ liệu, giới hạn tần suất hay dọn dữ liệu.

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

# 2. `index.html` — ứng dụng lõi và các thành phần chi tiết
`index.html` là trung tâm vận hành của Quiz Craft. File này chứa giao diện soạn câu hỏi, ngân hàng câu hỏi, bảng phân tích, chế độ làm thử, bộ thiết lập xuất bài, tài khoản, trình làm bài được đóng gói vào HTML, các lớp giao diện động và nhiều tiện ích tương tác. Các trang còn lại chủ yếu giải thích hoặc bổ trợ cho ứng dụng chính.
## 2.1. Thanh công cụ trên cùng và điều khiển toàn cục
- **Thanh công cụ soạn đề:** có thể thu gọn/hiện lại để dành thêm không gian cho vùng làm việc.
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
- Có thể xuất JSON để sao lưu hoặc chuyển dự án; hướng dẫn cũng khuyên người dùng giữ bản sao độc lập thay vì chỉ dựa vào bộ nhớ trình duyệt.
- **Tích hợp Google Drive cá nhân (tùy chọn):** Khi giáo viên chủ động kết nối Google Drive trong mục **☁️ Đồng bộ từ đám mây**, ứng dụng sử dụng quyền phạm vi hẹp `drive.file` để lưu các bộ đề vào thư mục riêng `Quiz Craft` trên chính Drive của giáo viên, hỗ trợ tách biệt **Bản đang làm** (tự động đồng bộ bản nháp sau 15 giây chỉnh sửa) và **Bản Backup** (sao lưu mốc cố định độc lập).
> **Điểm cần hiểu đúng:** mặc định IndexedDB/localStorage lưu trên thiết bị và trình duyệt hiện tại; việc đồng bộ sang Google Drive chỉ diễn ra khi người dùng chủ động cấp quyền kết nối tài khoản Google Drive cá nhân.

## 2.3. Hai cách tạo câu hỏi: thủ công và nhập JSON có AI hỗ trợ
### A. Viết thủ công
Người biên soạn điền nội dung câu hỏi, chọn dạng câu, nhập đáp án/lựa chọn, gắn mức độ, thêm giải thích và đính kèm media. Có điều hướng câu trước/sau và nhảy nhanh đến câu đang chỉnh sửa.
### B. Nhập đề tự động bằng JSON
Quiz Craft không thể hiện một mô hình AI nội bộ đang tự đọc tài liệu và tự tạo câu hỏi trên máy chủ. Thay vào đó, giao diện cung cấp câu lệnh mẫu và liên kết mở ChatGPT hoặc Gemini. Quy trình là: người dùng tự gửi PDF/Word hoặc nội dung cho công cụ AI bên ngoài, yêu cầu AI trả JSON theo cấu trúc Quiz Craft, sao chép JSON, quay lại trang và dán vào bộ nhập.
1. Mở chế độ “Nhập đề tự động (JSON)” và sao chép prompt mẫu.
2. Mở ChatGPT hoặc Gemini trong dịch vụ bên ngoài; tải tài liệu hoặc dán văn bản mà mình có quyền chia sẻ.
3. Yêu cầu AI chuyển nội dung sang cấu trúc JSON theo prompt; rà soát đáp án và công thức trước khi mang về.
4. Dán JSON hoặc tải file JSON từ thiết bị, sau đó chọn kiểm tra/xem trước.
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
- Có thể đính kèm nhiều ảnh; hỗ trợ chọn tệp, kéo thả và dán ảnh bằng `Ctrl + V` ngay trong vùng câu hỏi hoặc đáp án phù hợp.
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
- **Bảng đáp án nhanh:** tổng hợp đáp án các câu trong dự án hiện tại, bố trí khoảng 10 câu mỗi hàng để kiểm tra nhanh.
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
## 2.18. Sổ điểm & Thống kê chi tiết (`stats.html`)
Bên cạnh bảng thống kê nhanh trong `index.html`, Quiz Craft cung cấp trang `stats.html` dạng bảng ma trận (kiểu Excel) để giáo viên quản lý danh sách lớp và điểm số chi tiết:
- **Quản lý danh sách lớp & Đồng bộ khóa thi:** hỗ trợ nhập danh sách học sinh từ tệp Excel (bao gồm các cột phụ như Ngày sinh, SBD...), chọn lại cột dữ liệu Excel, thêm học sinh thủ công và theo dõi sĩ số. Dữ liệu danh sách lớp và ngày sinh này liên kết trực tiếp với hộp thoại **Xuất bài tập** để khóa đúng danh sách thí sinh được phép vào thi.
- **Hiển thị ma trận đề – học sinh & Tra cứu tương tác trực tiếp:** tự động xếp các đề của giáo viên thành các cột ngang; hỗ trợ chọn/ẩn cột đề và nhập ghi chú trực tiếp trên ô. Giáo viên có thể **bấm trực tiếp vào tên học sinh** để mở hồ sơ học tập tổng hợp (xem điểm trung bình chung, điểm cao nhất/thấp nhất, thứ hạng và biểu đồ cột so sánh điểm qua từng đề), hoặc **bấm vào từng ô điểm của đề** để kiểm tra chi tiết lịch sử từng lượt làm (tối đa 10 lần gần nhất kèm thời gian làm bài và ngày giờ nộp).
- **Tùy chọn hiển thị & lọc:** chuyển đổi chỉ số điểm hiển thị trong ô (điểm lần cuối, điểm cao nhất hoặc điểm trung bình kèm số lần làm), lọc theo lớp, tìm kiếm học sinh, lọc trạng thái hoàn thành bài và sắp xếp thứ tự.
- **Xuất dữ liệu:** xuất bảng tổng hợp ra tệp Excel (`.xls`).
- Bảng xếp hạng sắp xếp theo điểm và thời gian theo logic phía giao diện; không nên coi xếp hạng là đánh giá toàn diện năng lực học sinh.
> **Lưu ý về nhãn “Google Sheets”:** trong giao diện có dòng mô tả kết nối Google Sheets, nhưng mã phía trình duyệt trong ZIP hiện có cầu nối Supabase và Apps Script. Không có mã Apps Script hoặc SQL đi kèm để xác định chính xác dịch vụ nào là nguồn dữ liệu cuối cùng của từng thao tác. Câu chữ “Google Sheets kết nối tự động” cần được rà soát để tránh mô tả sai kiến trúc hiện tại.

## 2.10. Xuất bài tập và cấu hình đề
Nút “Xuất bài tập” cung cấp 3 hình thức phát hành đề cho học sinh: **Tải tệp HTML độc lập**, **Sao chép liên kết thi trực tiếp (`play.html#id.xxxxx`)** và **Tạo mã QR mở nhanh** (cho phép tải ảnh PNG sắc nét kèm tên đề và mã ngắn). Theo luồng giao diện hiện tại, giáo viên cần đăng nhập trước khi xuất để đồng bộ mã đề duy nhất cho mỗi dự án (`1 dự án = 1 đề`). Có thể chọn một dự án hoặc nhiều dự án để đóng gói nhiều đề trong cùng tệp HTML; ngoài ra có thể xuất JSON để chuyển bộ câu hỏi hoặc khôi phục lại đề từ đám mây thông qua nút **Đồng bộ từ đám mây**.
Các tùy chọn có trong hộp thoại xuất gồm:
- **Thông tin & Khóa danh sách lớp (Excel):** tên bài tập, tên giáo viên hiển thị và mã lớp. Giáo viên có thể tích chọn **“Chọn học sinh theo Excel (Khóa đúng tên & lớp)”** từ danh sách lớp đã nạp ở `stats.html`. Khi bật tính năng này, học sinh bắt buộc phải nhập đúng họ tên có trong danh sách lớp mới được vào làm bài (tránh nhập tên giả/lung tung); nếu tệp Excel có cột **Ngày tháng năm sinh**, hệ thống yêu cầu đối chiếu khớp cả **Họ tên + Ngày sinh** (và hiển thị bảng chọn STT/ngày sinh nếu trong lớp có học sinh trùng tên) để hạn chế nhầm lẫn hoặc oan điểm.
- **Mật khẩu đề:** mật khẩu dành cho tệp HTML tải về; mã nguồn dùng Web Crypto SHA-256 khi khả dụng và có nhánh dự phòng khác khi không dùng được Web Crypto. Đây là mật khẩu của tệp bài tập, không chứng minh cơ chế mật khẩu tài khoản được băm theo cùng cách.
- **Quyền truy cập:** công khai hoặc riêng tư.
- **Khóa bài:** không khóa, khóa theo thời điểm hoặc khóa ngay lập tức; có nút cập nhật trạng thái riêng trong hộp thoại.
- **Thời gian:** 15 phút, 45 phút, 90 phút hoặc không giới hạn.
- **Thang điểm:** điểm tối đa và điểm theo từng loại câu hỏi; Đúng/Sai có thể cấu hình chi tiết theo số phát biểu đúng hoặc chia đều.
- **Thời điểm hiện đáp án:** sau khi hoàn thành, hiện theo từng câu hoặc không hiện.
- **Quyền làm lại:** cho phép hoặc không cho phép học sinh làm lại theo thiết lập.
- **Đảo đề:** đảo thứ tự câu hỏi và đáp án.
- **Hạn chế hành vi:** chống gian lận khi rời trang, hạn chế sao chép và tùy chọn ẩn nội dung khi chuyển ứng dụng.
- **Chống ảnh chụp màn hình:** có tùy chọn nhưng chính giao diện ghi rõ tính năng có thể không hoạt động trong giai đoạn phát triển; không được quảng bá như bảo vệ chắc chắn.
- **Email học sinh:** có thể yêu cầu đăng nhập email; khi tắt, luồng bài thi cho phép nhập họ tên/lớp mà không bắt buộc email.
- **Xuất nhiều đề:** chọn nhiều dự án, chọn tất cả hoặc chỉ xuất dự án hiện tại; JSON nhiều dự án giữ câu hỏi, đáp án và media.
## 2.11. Tệp HTML cho học sinh và luồng làm bài
Tệp HTML xuất ra chứa giao diện làm bài và logic cần thiết để mở bài tập riêng. Học sinh mở tệp, nhập họ tên và lớp (nếu giáo viên bật khóa danh sách Excel thì phải nhập đúng họ tên trong danh sách, kèm **Ngày tháng năm sinh** nếu tệp Excel có dữ liệu ngày sinh; trường hợp trùng tên trong lớp sẽ mở bảng chọn STT + ngày sinh); nếu giáo viên bật yêu cầu email thì cần xác thực theo luồng được cung cấp. Nếu đề có mật khẩu, học sinh phải nhập đúng trước khi bắt đầu.
- Học sinh trả lời theo bốn dạng câu; có đồng hồ, điều hướng, tiến độ và nút nộp bài.
- **Định danh học sinh nhất quán xuyên thiết bị (khi khóa theo Excel):** Khi đề thi áp dụng danh sách lớp Excel, hệ thống tạo mã định danh cố định gắn với **Giáo viên + Lớp + Họ tên** (`XLS-...`) thay vì phụ thuộc vào bộ nhớ tạm của trình duyệt. Nhờ đó, dù học sinh đổi sang điện thoại/máy tính khác, xóa cache hay dùng trình duyệt ẩn danh (tài khoản khách), hệ thống vẫn nhận diện đúng người học đó đã từng dự thi — tự động đồng bộ lại kết quả cũ, cộng dồn lượt làm (tối đa 10 lượt) và chặn tình trạng làm lại nhiều lần như một thí sinh mới.
- Điểm tự động được tính cho trắc nghiệm, Đúng/Sai và trả lời ngắn; tự luận chờ giáo viên nhập điểm.
- Khi được phép, học sinh có thể xem giải thích/đáp án sau nộp hoặc theo từng câu, và có thể làm lại.
- Kết quả hiển thị vòng điểm, biểu đồ theo mức độ, câu đúng và phần xem lại; một số luồng có bảng xếp hạng lớp khi dữ liệu được đồng bộ.
- Tệp có nhiều đề có thể hiển thị bộ chọn đề; đề đã hoàn thành được đánh dấu để người học dễ theo dõi.
- Khi không có mạng, tệp có thể cung cấp lựa chọn tiếp tục ở chế độ không lưu hoặc in/tải PDF qua chức năng in của trình duyệt; media từ máy chủ ngoài có thể không hiển thị.
- **Thi trực tiếp qua liên kết ngắn & Mã QR đồng bộ đám mây (Supabase & Google Drive):** Hệ thống lưu trữ dữ liệu đề thi (bao gồm câu hỏi, đáp án và media) lên kho lưu trữ Supabase hoặc lưu trực tiếp vào thư mục `Quiz Craft` trên Google Drive cá nhân của giáo viên (nếu đã kết nối), gắn với mã ngắn 5 ký tự (`play.html#id.xxxxx`). Nhờ đó, đường dẫn và mã QR luôn siêu gọn, dễ quét, tự động cập nhật nội dung mới lên đúng mã cũ khi giáo viên chỉnh sửa đề và tương thích tốt với trình duyệt iOS (Safari) lẫn các thiết bị khác.
- **Kiến trúc lưu trữ phi tập trung & Tự động dọn dẹp (30 ngày):** Quiz Craft không dùng máy chủ trung gian để giữ nội dung đề thi gốc; toàn bộ bài tập được lưu thẳng vào **Google Drive cá nhân** của người soạn nên có thể mở và chỉnh sửa từ bất kỳ máy tính hay điện thoại nào. Hệ thống Supabase chỉ lưu tên người chơi, bảng xếp hạng và mã kết nối tạm thời. Để tiết kiệm tài nguyên, các tài khoản, bảng xếp hạng và liên kết nếu **30 ngày liên tục không có ai vào** sẽ tự động được dọn dẹp; trong khi đó, **toàn bộ đề thi trên Google Drive của bạn vẫn nằm nguyên vẹn** và chỉ cần xuất lại là có thể sử dụng ngay.

## 2.12. Cơ chế chống gian lận bốn mức
Khi giáo viên bật tùy chọn này, trình làm bài theo dõi các dấu hiệu như rời tab/chuyển sang ứng dụng khác hoặc thu nhỏ trình duyệt lâu hơn ngưỡng thiết lập. Giao diện mô tả bốn mức:
| Mức | Phản hồi được mô tả |
| --- | --- |
| 1 | Cảnh báo và tạm khóa thao tác 10 giây. |
| 2 | Tạm khóa 30 giây. |
| 3 | Tạm khóa 60 giây và cảnh báo mức nghiêm trọng. |
| 4 | Buộc xác thực/đăng nhập lại theo cấu hình bài thi; có thể phải thi lại từ đầu. |

Đây là giám sát trạng thái trang/trình duyệt. Nó không thể biết mọi thứ xảy ra ngoài màn hình, không ngăn được việc dùng thiết bị khác và có thể bị ảnh hưởng bởi thông báo hệ điều hành, trình duyệt hoặc môi trường thiết bị. Vì vậy, cơ chế này chỉ là lớp hỗ trợ, không phải chứng nhận bài thi không gian lận.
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
## 2.17. Khả năng cài đặt và ngoại tuyến
ZIP có `manifest.json`, nút cài đặt ứng dụng và đoạn đăng ký service worker trong `index.html`. Tuy nhiên, file `sw.js` hiện chỉ khai báo tên cache và danh sách tài nguyên, không có các sự kiện `install`, `activate` hoặc `fetch` để thực hiện vòng đời và phục vụ cache. Do đó, tài liệu chỉ nên nói **có cấu hình PWA ở mức manifest/đăng ký**, chưa nên cam kết bộ vỏ website đã được cache ngoại tuyến đầy đủ.
Cần phân biệt: tệp HTML bài tập được đóng gói độc lập có thể hỗ trợ làm bài cục bộ; điều này khác với việc toàn bộ website chính có thể hoạt động ngoại tuyến. Đồng bộ điểm, đăng nhập, thống kê, thời tiết và media ngoài vẫn cần kết nối mạng.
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
| `manifest.json`, `sw.js` | Khai báo cài đặt PWA và file service worker; phần cache trong SW còn thiếu xử lý sự kiện. |
| `llms.txt` | Bản mô tả có cấu trúc để bot/AI dễ hiểu nội dung website; không bảo đảm mọi AI sẽ thu thập hoặc trích dẫn. |
| `robots.txt`, `sitemap.xml` | Hướng dẫn crawler và liệt kê URL cho công cụ tìm kiếm. |
| `README.md`, `LICENSE` | Ghi nhận chủ sở hữu và giới hạn sao chép/sử dụng mã nguồn. |
| `stats.html` | Trang sổ điểm chi tiết dạng ma trận Excel: nhập danh sách lớp từ Excel, theo dõi tối đa 10 lượt thi/HS/đề, ghi chú trực tiếp và xuất tệp `.xls`. |
| `autocomplete.js` & `theo_mon/*.txt` | Bộ gợi ý nhập liệu thông minh theo 16 môn học (Toán, Lý, Hóa, Sinh, Sử, Địa, Văn, Anh, Tin, Công nghệ, GDKT&PL, Thể dục, Mĩ thuật, Âm nhạc, GDQP&AN và Tổng hợp), hỗ trợ tự động định dạng ký hiệu khoa học và tính phân tử khối Hóa học. |


# 4. Cách Quiz Craft vận hành — từ người tạo đề đến học sinh
## 4.1. Luồng của giáo viên/người biên soạn
1. Truy cập website và tạo dự án mới hoặc mở dự án hiện có.
2. Tạo câu hỏi bằng cách viết thủ công hoặc dùng AI bên ngoài tạo JSON rồi nhập vào.
3. Bổ sung đáp án, giải thích, hình ảnh/media, mức độ và thang điểm.
4. Dùng ngân hàng câu hỏi để phân loại, lọc câu trùng, sắp xếp, chọn nhiều, nhân bản hoặc tách dự án.
5. Mở “Làm thử” để rà soát cách hiển thị, đồng hồ, đáp án, giải thích và kết quả.
6. Đăng nhập tài khoản giáo viên khi cần xuất bài hoặc truy cập thống kê trực tuyến.
7. Chọn cấu hình đề: tên, lớp, mật khẩu, quyền truy cập, khóa, thời gian, thang điểm, đáp án, làm lại, đảo đề và các tùy chọn chống gian lận.
8. Xuất tệp HTML học sinh hoặc JSON. Với bản GitHub Pages trong ZIP, gửi tệp HTML là luồng được hỗ trợ rõ ràng; link xuất bản online chưa có API cần thiết.
9. Khi học sinh nộp và dữ liệu được đồng bộ, giáo viên tải thống kê, lọc đề/lớp và xem báo cáo.
## 4.2. Luồng của học sinh
1. Mở tệp HTML hoặc nội dung bài tập do giáo viên cung cấp.
2. Nhập họ tên và lớp (nhập thêm **Ngày tháng năm sinh** nếu đề khóa danh sách Excel có cột ngày sinh, hoặc chọn đúng STT khi trùng tên); nếu đề bật bắt buộc email thì xác thực theo điều kiện bài thi.
3. Nhập mật khẩu đề nếu có, đọc hướng dẫn và bắt đầu làm bài.
4. Trả lời, điều hướng câu, xem đồng hồ và chịu các giới hạn bài thi mà giáo viên bật.
5. Nộp bài; hệ thống tính các dạng có thể chấm tự động và để tự luận chờ giáo viên chấm.
6. Xem điểm, biểu đồ, giải thích và bảng xếp hạng nếu thiết lập đề cho phép và kết nối máy chủ thành công.
## 4.3. Dữ liệu được lưu ở đâu?
| Nhóm dữ liệu | Nơi lưu/thành phần được thấy trong mã | Ghi chú |
| --- | --- | --- |
| Dự án, bản nháp và sao lưu giáo viên | IndexedDB, localStorage, miniappsAI storage; tùy chọn đồng bộ **Google Drive cá nhân** (`drive.file`) | Lưu cục bộ trong trình duyệt; khi kết nối Google Drive, giáo viên có thể tự động đồng bộ **Bản đang làm** và lưu **Bản Backup** cố định vào thư mục `Quiz Craft`. |
| Cài đặt/ngôn ngữ/tiến độ | localStorage và lớp lưu trữ cục bộ | Bao gồm lựa chọn giao diện, ngôn ngữ, trạng thái và tiến độ. |
| Tài khoản/phiên | Cầu nối Supabase qua REST/RPC; trạng thái phiên cũng lưu ở thiết bị | SQL và RLS không có trong ZIP nên chưa xác minh được chính sách backend. |
| Thông tin bài thi và kết quả | Cầu nối Supabase/Apps Script; API gửi mã đề, mã lớp, định danh và điểm/thời gian | Không có backend source để xác nhận toàn bộ cột dữ liệu hoặc retention. |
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
Không thể chứng minh một tính năng là “độc quyền tuyệt đối” chỉ bằng cách đọc ZIP; nhiều nền tảng khác cũng có thể có các chức năng tương tự. Cách nói chính xác hơn là **18 nhóm điểm nhấn tạo nên bản sắc của Quiz Craft** trong phiên bản được rà soát:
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
15. Gợi ý soạn câu hỏi thông minh theo 16 môn học (`autocomplete.js` + `theo_mon/*.txt`), tự động chuẩn hóa chỉ số trên/dưới, ký hiệu Toán – Lý – Hóa và tính nhanh phân tử khối ($M$).
16. Sổ điểm ma trận chi tiết (`stats.html`) cho phép nhập danh sách lớp từ Excel, bấm trực tiếp vào **tên học sinh** để xem hồ sơ + biểu đồ điểm hoặc bấm vào **từng ô điểm** để soi chi tiết tối đa 10 lượt thi, xuất báo cáo `.xls` và **khóa danh sách vào thi theo Excel** (xác thực Họ tên, Lớp, Ngày sinh và giữ nguyên lịch sử thi của học sinh ngay cả khi đổi thiết bị hoặc dùng tài khoản khách).
17. Chia sẻ bài thi qua liên kết ngắn 5 ký tự (`play.html#id.xxxxx`) đồng bộ đám mây, giữ nguyên link cũ khi giáo viên cập nhật lại đề và hỗ trợ mở trực tiếp trên trình duyệt iOS/Safari.
18. Tạo mã QR mở nhanh kèm tên đề (tải ảnh `.png`), đồng bộ chung mã đề với tệp HTML để gộp chung bảng điểm thống kê và cho phép giáo viên khôi phục đề về máy qua tính năng **Đồng bộ từ đám mây**.
## 7) Quiz Craft có an toàn không?
Có các lớp bảo vệ và kiểm soát như đăng nhập, OTP email, mật khẩu đề, quyền riêng tư, trạng thái khóa, QuizGuard, giới hạn hành vi làm bài và quyền xóa tài khoản. Tuy nhiên, **không có cơ sở để tuyên bố an toàn tuyệt đối**. Việc an toàn thực tế còn phụ thuộc triển khai backend, chính sách cơ sở dữ liệu, cách lưu mật khẩu, giới hạn tần suất, cấu hình quyền và kiểm thử bảo mật.
### Những gì đã thấy
- Ứng dụng có luồng tài khoản, email OTP, quản lý phiên, đổi mật khẩu, đăng xuất và yêu cầu xóa tài khoản.
- Mật khẩu đề trong tệp HTML có hàm SHA-256 bằng Web Crypto khi khả dụng; có nhánh dự phòng nếu môi trường không hỗ trợ.
- QuizGuard là kiểm tra tương tác cơ bản phía trình duyệt; trang bảo mật cũng nói rõ không phải xác minh danh tính và không chặn được mọi bot.
- Điều khoản cảnh báo nội dung do người dùng tải lên và chống gian lận chỉ mang tính hỗ trợ.
### Những điểm chưa thể xác minh và cần sửa/kiểm thử
- **OTP:** trong mã phía trình duyệt, mã OTP được tạo ở JavaScript, lưu trong `localStorage` và được đối chiếu trong client trước khi gọi RPC tài khoản. Không có mã SQL/Apps Script đi kèm để xác minh backend có tự kiểm tra OTP độc lập, hạn dùng và số lần thử hay không. Vì vậy chưa đủ cơ sở để quảng bá OTP là xác thực máy chủ mạnh.
- **Mật khẩu tài khoản:** lời mô tả trong `llms.txt` nói về SHA-256 cho mật khẩu tài khoản, nhưng phần JavaScript thấy rõ gửi mật khẩu tới RPC qua HTTPS; hàm SHA-256 trong client nằm ở luồng mật khẩu tệp đề. Backend SQL không được cung cấp nên không thể xác minh thuật toán băm mật khẩu tài khoản. Không nên gộp hai cơ chế thành một lời cam kết.
- **Supabase:** khóa client được dùng như khóa public/publishable trong trình duyệt; an toàn phải dựa vào chính sách RLS và quyền từng RPC. Không có SQL/RLS nên chưa thể audit phân quyền.
- **QuizGuard:** dựa vào dấu hiệu tương tác trong trình duyệt; không phải CAPTCHA bên thứ ba hoặc bằng chứng người dùng là người thật.
- **Chống gian lận/chụp màn hình:** có giới hạn ở trình duyệt và thiết bị; tùy chọn ẩn khi chụp màn hình đang được ghi nhận là thử nghiệm.
- **Xóa tài khoản và retention:** nút xóa tài khoản gọi RPC, nhưng không có backend để xác minh dữ liệu liên quan, bản sao lưu, log và dữ liệu nhà cung cấp được xóa trong bao lâu. Tuyên bố 100 ngày không hoạt động và dọn góp ý sau một năm xuất hiện trong giao diện/tài liệu, chưa xác minh được job dọn dữ liệu phía server.
- **PWA:** service worker được đăng ký nhưng file SW thiếu event handlers để cache; không nên hứa toàn site luôn offline.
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

## 11) Nếu tệp đề thi hoặc liên kết của tôi bị hết hạn / xóa trên máy chủ thì sao?
**Không hề mất dữ liệu câu hỏi!** Bạn hoàn toàn yên tâm vì ba lý do:
- **Bộ câu hỏi gốc vẫn nằm nguyên trên máy của bạn:** Chính sách tự động dọn dẹp sau 30 ngày không hoạt động chỉ áp dụng cho dữ liệu lưu tạm trên máy chủ chung Supabase (liên kết ngắn, mã QR, lượt làm trực tuyến) để tiết kiệm tài nguyên hệ thống. Toàn bộ dự án và câu hỏi bạn đã soạn vẫn được lưu an toàn trong bộ nhớ trình duyệt (IndexedDB/localStorage) trên thiết bị của bạn.
- **Lưu trữ dài hạn trên Google Drive cá nhân:** Nếu bạn đã kết nối **Google Drive cá nhân** trong mục **☁️ Đồng bộ từ đám mây**, dữ liệu đề thi và các mốc **Bản Backup** được lưu trực tiếp trong thư mục `Quiz Craft` trên Drive của bạn, không bị xóa bởi lịch dọn dẹp 30 ngày của máy chủ chung.
- **Khôi phục dễ dàng từ chính tệp HTML của học sinh:** Ngay cả khi bạn đã lỡ xóa dự án trên máy tính, chỉ cần mở một tệp HTML bài tập đã từng gửi cho học sinh trước đó: khi tệp báo hết hạn hoặc đã bị xóa trên máy chủ, giao diện sẽ hiển thị sẵn nút **“Tải JSON”** (và **“Tải PDF”**). Bạn chỉ cần bấm tải tệp JSON đó về rồi đưa lại vào mục **“Nhập đề tự động (JSON)”** trên Quiz Craft là toàn bộ câu hỏi, đáp án và hình ảnh sẽ được phục hồi nguyên vẹn để xuất lại đề mới.

## 12) Đang làm bài mà bị mất mạng (rớt Wi-Fi / 4G) thì có bị mất bài không?
**Không bị mất tiến độ đang làm.** Tệp bài tập HTML được thiết kế để hoạt động độc lập ngay trên trình duyệt:
- Toàn bộ câu trả lời và thời gian còn lại đều được tự động lưu liên tục vào bộ nhớ cục bộ của thiết bị sau mỗi thao tác.
- Nếu mở tệp khi không có Internet (hoặc bị rớt mạng giữa chừng), hệ thống sẽ thông báo rõ và cho phép học sinh chọn **“Tiếp tục làm và không lưu dữ liệu”** để hoàn thành bài và xem điểm ngay trên máy (chỉ phần đồng bộ điểm lên bảng xếp hạng của giáo viên mới cần kết nối mạng).

## 13) Tôi đổi sang máy tính hoặc trình duyệt khác thì làm sao lấy lại bộ đề cũ?
Vì dữ liệu soạn thảo được ưu tiên lưu cục bộ trên trình duyệt để đảm bảo tốc độ và quyền riêng tư, khi sang máy mới bạn có 2 cách để mang bộ đề theo:
- **Cách 1 (Nhanh nhất qua Đám mây / Google Drive):** Đăng nhập tài khoản giáo viên trên máy mới, bấm nút **“☁️ Đồng bộ từ đám mây”** ngay trên thanh tab để tải về các đề đã tạo mã QR/Liên kết trên Supabase, hoặc kết nối **Google Drive cá nhân** để tải toàn bộ **Bản đang làm** và **Bản Backup** từ thư mục `Quiz Craft` về máy.
- **Cách 2 (Dùng tệp sao lưu):** Ở máy cũ, mở mục **Xuất bài tập → Xuất JSON để chuyển dự án** (hỗ trợ xuất lẻ từng đề hoặc gộp nhiều đề cùng lúc), sau đó mang tệp `.json` sang máy mới và nhập lại.

## 14) Một học sinh có thể làm lại một đề tối đa bao nhiêu lần?
Khi giáo viên bật tùy chọn **“Cho phép học sinh làm lại bài”**, học sinh có thể làm lại để luyện tập hoặc chinh phục mức điểm mục tiêu do giáo viên đặt ra. Để tránh spam dữ liệu, hệ thống lưu trữ tối đa **10 lượt làm gần nhất** cho mỗi học sinh trên một đề thi, đồng thời ghi nhận đầy đủ điểm lần cuối, điểm cao nhất và điểm trung bình trên bảng thống kê.

## 15) Tại sao mở tệp HTML bài tập trực tiếp trong Zalo / Messenger trên iPhone (iOS) lại không bấm làm bài được?
Đây là hạn chế bảo mật từ trình duyệt nhúng (WebView) của ứng dụng trên hệ điều hành iOS khi chặn chạy JavaScript từ tệp ngoại tuyến. Để khắc phục, Quiz Craft đã tích hợp sẵn **Liên kết thi trực tiếp (`play.html#id.xxxxx`)** và **Mã QR mở nhanh**: học sinh dùng iPhone/iPad chỉ cần mở liên kết hoặc quét mã QR bằng **Safari** (hoặc Chrome) là có thể vào thi mượt mà với đầy đủ tính năng.

## 16) Nếu học sinh đổi sang máy khác hoặc dùng trình duyệt ẩn danh (nick khách) để thi lại thì hệ thống có nhận ra không?
**Có, nếu giáo viên bật khóa danh sách theo Excel.** Khi xuất bài tập có chọn danh sách lớp từ Excel, hệ thống không dùng mã khách ngẫu nhiên theo trình duyệt mà cấp một **mã định danh cố định gắn liền với Họ tên và Lớp** của học sinh đó. Vì vậy, dù học sinh chuyển sang thiết bị khác hay mở tab ẩn danh, hệ thống vẫn nhận diện chính xác lịch sử đã dự thi từ máy chủ: tự động hiển thị kết quả lần trước, tính dồn vào giới hạn tối đa 10 lượt làm (nếu cho phép làm lại) hoặc khóa lượt thi nếu giáo viên tắt quyền làm lại.

# 6. Kiến trúc kỹ thuật ở mức có thể xác minh
| Lớp | Thành phần thấy trong ZIP | Vai trò |
| --- | --- | --- |
| Frontend | HTML, CSS, JavaScript; `index.html` là ứng dụng đơn trang lớn | Biên soạn, làm thử, xuất bài, giao diện và logic phía trình duyệt. |
| Lưu trữ cục bộ | IndexedDB, localStorage, nhánh miniappsAI storage | Dự án, bản nháp, tùy chọn và tiến độ trên thiết bị. |
| Backend dữ liệu | Supabase REST/RPC bridge | Tài khoản, phiên, đăng ký đề, xác thực vào đề, lưu điểm, bảng xếp hạng và thống kê theo các lời gọi được thấy. |
| Tác vụ/OTP | Google Apps Script endpoint được gọi từ trình duyệt | Được dùng trong luồng gửi OTP/fallback; mã `.gs` không có trong ZIP. |
| Thời tiết | Open-Meteo API | Thời tiết cho giao diện động; có thể dùng tọa độ nếu được cấp quyền. |
| AI biên soạn | Liên kết ChatGPT/Gemini và prompt JSON | AI chạy bên ngoài; Quiz Craft nhận kết quả JSON do người dùng đưa vào. |
| Lưu trữ đám mây cá nhân | Google Drive REST API v3 (`scope: drive.file`) | Kết nối thư mục `Quiz Craft` trên Google Drive cá nhân của giáo viên để lưu trữ tệp đề thi, tự động đồng bộ **Bản đang làm** (15s) và tạo **Bản Backup** độc lập. |
| Đóng gói/chia sẻ | Manifest, service worker registration, HTML export, `play.html`, Supabase & Google Drive | Cài ứng dụng, đóng gói bài tập offline, xuất liên kết ngắn (`#id.xxxxx`), tạo mã QR mở nhanh và đồng bộ đề về máy. |
| Tìm kiếm/AI discovery | robots.txt, sitemap.xml, llms.txt, JSON-LD | Hỗ trợ crawler và mô tả website; không đảm bảo được lập chỉ mục. |

# 7. Kiểm toán độ chính xác: những điều không nên quảng bá quá mức
| Câu quảng bá dễ gây hiểu nhầm | Cách viết chính xác hơn |
| --- | --- |
| “AI tự động tạo đề ngay trong Quiz Craft.” | “Quiz Craft cung cấp prompt và quy trình nhập JSON; người dùng có thể dùng ChatGPT/Gemini bên ngoài để tạo dữ liệu.” |
| “Đề thi qua link/QR được lưu trữ vô hạn trên máy chủ.” | “Link ngắn (`play.html#id.xxxxx`) và mã QR lưu trữ dữ liệu trên kho đám mây và áp dụng cơ chế tự động xóa nếu 30 ngày liên tục không có người tương tác.” |
| “Mọi mật khẩu đều được bảo vệ SHA-256.” | “Mã nguồn cho thấy SHA-256 dùng trong mật khẩu đề của file HTML; cơ chế băm mật khẩu tài khoản cần kiểm chứng ở SQL/backend.” |
| “OTP bảo mật tuyệt đối.” | “Có luồng OTP email; phần kiểm tra client-visible chưa đủ để chứng minh server tự xác thực OTP.” |
| “Chống gian lận không thể vượt qua.” | “Có cơ chế phát hiện rời trang và phạt theo bốn mức; đây là lớp hỗ trợ, không ngăn mọi hình thức gian lận.” |
| “Không thu thập dữ liệu cá nhân.” | “Dịch vụ xử lý dữ liệu tài khoản và dữ liệu bài làm khi tính năng trực tuyến được sử dụng; cần công bố rõ mục đích, nơi lưu và thời gian lưu.” |
| “Xóa tài khoản là mọi dữ liệu biến mất ngay lập tức.” | “Có thao tác yêu cầu xóa tài khoản; thời điểm xóa khỏi bản sao lưu/log/bên thứ ba cần được xác minh ở backend.” |
| “Website hoạt động offline hoàn toàn.” | “HTML bài tập có luồng cục bộ; đăng nhập, thống kê, đồng bộ, thời tiết và tài nguyên bên ngoài cần mạng. Service worker của website chính chưa có cache handler.” |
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
2. Sửa hoặc hoàn thiện `sw.js` bằng install/activate/fetch event và kiểm thử cache nếu muốn tuyên bố website chính cài đặt/offline tốt.
3. Sửa nội dung giao diện nói “Google Sheets kết nối tự động” nếu backend hiện tại chủ yếu đi qua Supabase; thống nhất tên công nghệ trong `index`, `llms.txt`, README và FAQ.
4. Đồng bộ lại `llms.txt` với mã thực tế: bỏ/điều chỉnh tuyên bố xuất link online, làm rõ AI bên ngoài, mô tả chính xác password hashing và việc các trang phụ chưa dịch đủ.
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
# QUIZ CRAFT — Hồ sơ sản phẩm & Tài liệu kỹ thuật
**Nhà phát triển:** Hồ Viết Sử  
**Nickname trực tuyến:** hovsu2009  
**Website:** https://github.io  
**Ngày rà soát:** 08/12/2026  
> “Không biến khả năng chi trả thành rào cản tiếp cận công cụ học tập. Sự ủng hộ là tự nguyện, không phải vé vào cửa.”


---

# Lời mở đầu và quy tắc đọc tài liệu
Tài liệu này mô tả Quiz Craft dựa trên gói mã nguồn mới nhất người phát triển cung cấp, trong đó `index.html` (cùng các module `style.css`, `script.js` và bộ tiện ích `qc-*.js`) là ứng dụng soạn đề chính, kết hợp với `play.html` (phòng thi trực tuyến qua Link/QR) và `stats.html` (sổ điểm ma trận Excel & thống kê chi tiết). Những trang giới thiệu, hướng dẫn, bảo mật, điều khoản, ủng hộ và phản hồi được tóm lược ngắn hơn; phần phân tích chi tiết tập trung vào chức năng, giao diện và luồng dữ liệu của ứng dụng.
**Về tên gọi:** Hồ Viết Sử là tên nhà phát triển. HOVSU2009 là nickname/biệt danh trực tuyến, không phải tên gọi khác hay tên thật thứ hai.
**Về quá trình tạo ra dự án:** Quiz Craft được khởi xướng, định hướng và điều phối bởi Hồ Viết Sử, với sự hỗ trợ của các công cụ AI trong nghiên cứu, lập trình, phân tích lỗi và cải thiện sản phẩm. Không mô tả dự án như thành quả được làm hoàn toàn thủ công bởi một người duy nhất.
## Phân biệt ba mức độ bằng chứng
- **Đã thấy trong mã nguồn:** có thể chỉ ra thành phần, cấu trúc hoặc hành vi tương ứng trong các file được cung cấp.
- **Được trang/tài liệu dự án công bố:** là tuyên bố hoặc chính sách thể hiện trong `llms.txt`, trang giới thiệu, điều khoản, hướng dẫn hoặc trang hỗ trợ; chưa chắc đã được kiểm chứng ở backend.
- **Chưa thể xác minh:** cần thêm mã nguồn máy chủ, cấu hình triển khai, cơ sở dữ liệu hoặc kiểm thử trực tiếp. Tài liệu không biến điều chưa xác minh thành lời cam kết.
> **Giới hạn quan trọng:** Kho mã nguồn hiện tại cung cấp đầy đủ giao diện và logic phía trình duyệt (`index.html`, `style.css`, `script.js`, `play.html`, `stats.html`, `sw.js`...), nhưng không kèm mã nguồn Apps Script `.gs` hoặc schema/RLS nội bộ của Supabase. Vì vậy, tài liệu phân tách rõ giữa cơ chế phía client đã kiểm tra trực tiếp và các quy tắc bảo mật phía máy chủ.

# 1. Tổng quan về Quiz Craft
Quiz Craft là nền tảng web hỗ trợ giáo viên/người biên soạn tạo ngân hàng câu hỏi, thử bài, cấu hình bài tập, xuất đề thành tệp HTML và theo dõi kết quả trực tuyến; học sinh có thể mở bài tập, làm bài, nộp bài và xem kết quả theo thiết lập của người tạo đề.
Sản phẩm hướng đến quy trình khép kín: **tạo nội dung → rà soát → thử làm → thiết lập → xuất/chia sẻ tệp → học sinh làm bài → chấm điểm → xem thống kê**. Không bắt buộc đăng nhập cho thao tác soạn câu hỏi và làm thử cơ bản; tài khoản giáo viên được yêu cầu ở các luồng xuất bài tập và thống kê có đồng bộ.

| Thông tin | Mô tả |
| --- | --- |
| Tên sản phẩm | Quiz Craft |
| Thông điệp | HỌC TẬP · SÁNG TẠO · CHINH PHỤC |
| Website | https://github.io |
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
`index.html` cùng các module tách rời (`style.css`, `script.js`, `qc-smart-import.js`, `qc-i18n.js`, `qc-pwa.js`, `qc-human-activity.js`, `qc-teacher-navigation-guard.js`, `qc-keyword-loader.js`, `qc-keywords-finish.js`, `autocomplete.js`) là trung tâm vận hành của Quiz Craft. **Riêng tệp HTML xuất cho học sinh vẫn được đóng gói nguyên khối thành 1 tệp độc lập duy nhất** để hoạt động ổn định cả khi mở ngoại tuyến.
## 2.1. Thanh công cụ trên cùng và điều khiển toàn cục
- **Thanh công cụ soạn đề:** luôn ghim cố định trên đầu trang (`sticky`); khi bấm **Ẩn**, thanh điều hướng trên cùng và 4 nút phụ (*Đồ họa, Ngôn ngữ, Giao diện, Âm thanh*) mờ dần biến mất trước rồi ô chọn đề từ từ giãn dài mượt mà (`1.5s linear`) lấp kín hàng; khi bấm **Hiện**, ô đề thu ngắn lại (`0.6s linear`) trước khi 4 nút phụ hiện lại.
- **Chất lượng đồ họa:** có ba mức Cao, Trung bình và Thấp để điều chỉnh hiệu ứng/khối lượng hiển thị trên thiết bị.
- **Cài đặt ứng dụng:** có nút cài đặt ứng dụng web; `manifest.json` khai báo tên ứng dụng, biểu tượng, màu giao diện, hướng hiển thị và chế độ standalone.
- **Chọn ngôn ngữ:** menu chính tải một trong năm bộ từ điển ngôn ngữ ở thư mục `lang/` và ghi nhớ ngôn ngữ đã chọn trong trình duyệt.
- **Chọn giao diện:** có 10 giao diện màu định sẵn, thêm chế độ Tự động và Tùy chọn nền riêng.
- **Âm thanh:** bật/tắt âm thanh giao diện và hiệu ứng âm thanh trong quá trình thao tác/làm bài.
- **Quản lý dự án:** tạo dự án mới, chuyển dự án, xóa dự án (phân tách rõ 2 nhóm *Dự án hiện tại* và *Dự án trên Google Drive*) và xuất bài tập.
- **Tài khoản:** mở đăng nhập/đăng ký, xem trạng thái phiên và mở cài đặt tài khoản.
- **Trình phát nhạc/piano:** mở thư viện nhạc, phát/tạm dừng, chuyển bài, lặp, chỉnh tốc độ/âm lượng và nạp tệp âm thanh hoặc MIDI.
## 2.2. Dự án và cơ chế lưu trên thiết bị
Ứng dụng có khái niệm dự án để tách bộ câu hỏi theo môn học, chủ đề, lớp hoặc mục đích. Mỗi dự án có tên, danh sách câu hỏi, một số thông tin mô tả và thiết lập riêng. Người dùng có thể đổi qua lại giữa các dự án thay vì trộn mọi câu hỏi vào một danh sách duy nhất.
Trong mã nguồn, lớp lưu trữ ưu tiên **IndexedDB**, đồng thời thử `localStorage` làm phương án dự phòng; còn có nhánh tích hợp `miniappsAI.storage` nếu môi trường cung cấp. Ứng dụng lưu dữ liệu dự án, bản nháp, thiết lập, lựa chọn dự án và tiến độ làm bài ở bộ nhớ trình duyệt.
- Tự động lưu bản nháp và thay đổi của bộ câu hỏi; trạng thái lưu được phản ánh trên giao diện.
- Có cơ chế khôi phục bản nháp/bài làm chưa nộp sau khi tải lại trang hoặc mở lại trong cùng môi trường lưu trữ.
- Có thể xuất JSON hoặc kết nối **Google Drive cá nhân** (`☁️ Đồng bộ từ đám mây`) để lưu trực tiếp đề thi vào thư mục `Quiz Craft` riêng của giáo viên (chỉ dùng quyền `drive.file` đối với tệp do ứng dụng tạo ra). Hỗ trợ lưu **2 bản độc lập**: *Lưu bản đang làm* và *Lưu bản Backup* cố định, cho phép đổi tài khoản Google Drive nhanh chóng và **xóa dự án phân tách 2 nhóm** (*Dự án hiện tại* và *Dự án trên Google Drive*, hỗ trợ chọn nhanh các đề trùng tên và xóa song song theo lô).
> **Điểm cần hiểu đúng:** khi chưa kết nối Google Drive, dữ liệu trong IndexedDB/localStorage chỉ nằm trên trình duyệt hiện tại. Giáo viên nên kết nối Google Drive hoặc xuất JSON để đồng bộ giữa nhiều thiết bị.

## 2.3. Hai cách tạo câu hỏi: Viết thủ công và Nhập đề tự động (AI & JSON)
### A. Viết thủ công
Người biên soạn điền nội dung câu hỏi, chọn dạng câu, nhập đáp án/lựa chọn, gắn mức độ, thêm giải thích và đính kèm media. Có điều hướng câu trước/sau và nhảy nhanh đến câu đang chỉnh sửa.
### B. Nhập đề tự động (`qc-smart-import.js`)
Khu vực **✨ Nhập đề tự động** gồm 2 thẻ chuyển đổi nhanh:
1. **🤖 Nhập bằng AI (BYOK — dùng API Key cá nhân lưu cục bộ trên trình duyệt):**
   - Nhận diện tự động 3 nhà cung cấp qua tiền tố khóa: **Google Gemini** (`AIza...` / `AQ....`), **OpenRouter AI** (`sk-or-...`) và **Groq AI** (`gsk_...`).
   - Hỗ trợ chọn hoặc kéo thả trực tiếp tệp **PDF, Ảnh, Word (`.docx`)**, `.txt` hoặc dán ảnh chụp đề bằng `Ctrl + V`. Với `.docx`, hệ thống giải nén qua `JSZip` để trích xuất ảnh nhúng; với PDF/ảnh, hệ thống dùng tọa độ cắt ảnh (`cropBox`, `optionCropBoxes`) để **tách riêng ảnh câu hỏi với ảnh từng đáp án A/B/C/D** và tự động nhận diện tiêu đề đề thi (`examTitle`).
   - Trước khi thêm vào bộ đề, hệ thống mở **hộp thoại Xem trước đề** hiển thị đầy đủ câu hỏi, công thức, ảnh câu hỏi, ảnh đáp án và tên đề để giáo viên kiểm duyệt.
2. **📄 Nhập bằng JSON:**
   - Cho phép dán nội dung JSON, chọn tệp `.json` hoặc **kéo thả trực tiếp tệp `.json`** vào khung nhập.
   - Chuẩn hóa tên trường/kiểu câu phổ biến, sửa một số lỗi cú pháp JSON thường gặp, khôi phục các đối tượng câu hỏi hợp lệ nếu tệp lỗi một phần, tự tách nhiều mã đề thành các dự án riêng và cho phép chọn **Thêm vào cuối đề** hoặc **Thay thế toàn bộ**.
> **Cảnh báo AI:** AI có thể nhận diện nhầm ký hiệu toán học, cắt lệch vùng ảnh hoặc giải sai đáp án. Người ra đề cần rà soát kỹ trên hộp thoại Xem trước trước khi xác nhận thêm vào bộ đề. Khi chạy tính năng AI, dữ liệu tài liệu được trình duyệt gửi trực tiếp tới nhà cung cấp API tương ứng với khóa cá nhân của người dùng.

## 2.4. Bốn dạng câu hỏi
### 1) Trắc nghiệm
Câu trắc nghiệm có các lựa chọn A–D; hệ thống cần ít nhất hai lựa chọn hợp lệ. Lựa chọn có thể gồm chữ, ảnh hoặc cả hai. Người tạo đề chọn đáp án đúng; có thể viết giải thích chung hoặc giải thích riêng cho từng phương án. Tính năng xem nhanh đáp án giúp đối chiếu toàn bộ câu trong bộ đề.
### 2) Đúng / Sai
Một câu Đúng/Sai được tổ chức thành bốn phát biểu a–d; học sinh chọn Đúng hoặc Sai ở từng phát biểu. Giáo viên có thể thiết lập điểm theo số phát biểu đúng ở từng mức hoặc chọn chia đều. Hệ thống có thể hiển thị tổng hợp số phát biểu đúng và giải thích.
### 3) Trả lời ngắn
Người tạo đề nhập đáp án mong đợi để hệ thống đối chiếu với câu trả lời. Hàm chuẩn hóa trong mã xử lý Unicode, chữ hoa/thường, khoảng trắng và một số biến thể ký hiệu số. Phân số, số nguyên, số âm và số thập phân dùng dấu chấm hoặc dấu phẩy được quy đổi để so sánh giá trị tương đương khi bộ phân tích nhận diện được dạng số hợp lệ. Chuỗi văn bản không phải số vẫn được so sánh sau chuẩn hóa cơ bản.
### 4) Tự luận
