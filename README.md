## Cập nhật giao diện Study — 28/12/2026

- Nút đọc câu hỏi chuyển thành biểu tượng loa nhỏ ngay cuối nội dung câu hỏi; bỏ nút chữ nằm thành một hàng riêng.
- Bỏ nút đọc lộ trình khỏi banner để giảm rối; giữ tính năng đọc câu hỏi ngay tại chỗ bằng Web Speech API.
- Nút âm thanh trên thanh công cụ bài học dùng biểu tượng loa, không còn chữ bị xuống dòng.
- Chuẩn hóa vùng cuộn khi mở bài học: khóa cuộn nền, chỉ để lớp bài học cuộn; header và vùng câu hỏi không tạo hai thanh cuộn cạnh tranh.
- Xác nhận liên kết “Lộ trình học tập” trên `index.html` dùng `href="./study.html"`.

# 🎓 Quiz Craft

**HỌC TẬP · SÁNG TẠO · CHINH PHỤC**

Quiz Craft là nền tảng web hỗ trợ giáo viên, người biên soạn đề và người
học xây dựng ngân hàng câu hỏi, tạo bài tập, tổ chức làm bài trực tuyến
hoặc ngoại tuyến, quản lý kết quả và xuất báo cáo.

Dự án được khởi xướng, định hướng và điều phối bởi **Hồ Viết Sử
(HOVSU2009)**. Trong quá trình phát triển, dự án có sử dụng các công cụ
AI để hỗ trợ nghiên cứu, lập trình, phân tích lỗi và cải thiện sản phẩm.
Người phát triển chịu trách nhiệm về định hướng, lựa chọn và quyết định
đối với dự án.

🌐 **Website chính thức:** <https://hovsu2009.github.io/quiz-craft/>

> Định hướng của Quiz Craft là giúp người dùng tiếp cận công cụ học tập
> và biên soạn đề mà không biến khả năng chi trả thành rào cản. Sự ủng
> hộ dành cho dự án là tự nguyện, không phải điều kiện để sử dụng các
> chức năng thiết yếu.

------------------------------------------------------------------------

## Mục lục

-   [1. Tổng quan](#1-tổng-quan)
-   [2. Tính năng nổi bật](#2-tính-năng-nổi-bật)
-   [3. Bắt đầu sử dụng](#3-bắt-đầu-sử-dụng)
-   [4. Biên soạn và quản lý câu hỏi](#4-biên-soạn-và-quản-lý-câu-hỏi)
-   [5. Tách đề Word/PDF và nhập JSON có AI hỗ
    trợ](#5-tách-đề-wordpdf-và-nhập-json-có-ai-hỗ-trợ)
-   [6. Trợ lý AI tích hợp](#6-trợ-lý-ai-tích-hợp)
-   [7. Tự động tạo hình học và đồ
    thị](#7-tự-động-tạo-hình-học-và-đồ-thị)
-   [8. Làm thử và kiểm tra đề](#8-làm-thử-và-kiểm-tra-đề)
-   [9. Phát hành bài tập và tổ chức làm
    bài](#9-phát-hành-bài-tập-và-tổ-chức-làm-bài)
-   [10. Chống gian lận và kiểm soát bài
    thi](#10-chống-gian-lận-và-kiểm-soát-bài-thi)
-   [11. Sổ điểm và thống kê](#11-sổ-điểm-và-thống-kê)
-   [12. Dữ liệu được lưu ở đâu?](#12-dữ-liệu-được-lưu-ở-đâu)
-   [13. Tài khoản, quyền riêng tư và an
    toàn](#13-tài-khoản-quyền-riêng-tư-và-an-toàn)
-   [14. Giao diện, ngôn ngữ và ứng dụng ngoại
    tuyến](#14-giao-diện-ngôn-ngữ-và-ứng-dụng-ngoại-tuyến)
-   [15. Âm thanh và tiện ích](#15-âm-thanh-và-tiện-ích)
-   [16. Cấu trúc các trang và thành
    phần](#16-cấu-trúc-các-trang-và-thành-phần)
-   [17. Giới hạn cần biết](#17-giới-hạn-cần-biết)
-   [18. Câu hỏi thường gặp](#18-câu-hỏi-thường-gặp)
-   [19. Công nghệ và kiến trúc](#19-công-nghệ-và-kiến-trúc)
-   [20. Định hướng và đóng góp](#20-định-hướng-và-đóng-góp)
-   [21. Bản quyền](#21-bản-quyền)
-   [22. Tái cấu trúc addon và kiểm tra cập nhật](#22-tái-cấu-trúc-addon-và-kiểm-tra-cập-nhật)

------------------------------------------------------------------------

## 1. Tổng quan

Quiz Craft hướng đến một quy trình làm việc khép kín:

**Tạo dự án → Soạn câu hỏi → Rà soát → Làm thử → Thiết lập bài tập →
Phát hành → Học sinh làm bài → Chấm điểm → Xem thống kê.**

Nền tảng phục vụ các nhóm người dùng chính:

  -----------------------------------------------------------------------
  Người dùng                          Nhu cầu có thể thực hiện
  ----------------------------------- -----------------------------------
  Giáo viên                           Soạn ngân hàng câu hỏi, tạo bài
                                      kiểm tra, phát hành đề, quản lý lớp
                                      và xem kết quả.

  Người biên soạn                     Tạo, phân loại, tái sử dụng và xuất
                                      bộ câu hỏi.

  Học sinh                            Mở bài tập, làm bài, nộp bài và xem
                                      kết quả theo quyền mà giáo viên
                                      thiết lập.

  Người tự học                        Tạo bộ câu hỏi cá nhân, làm thử và
                                      tự kiểm tra kiến thức.
  -----------------------------------------------------------------------

### Thông tin sản phẩm

  -------------------------------------------------------------------------------
  Hạng mục                            Thông tin
  ----------------------------------- -------------------------------------------
  Tên                                 Quiz Craft

  Thông điệp                          Học tập · Sáng tạo · Chinh phục

  Website                             <https://hovsu2009.github.io/quiz-craft/>

  Nhà phát triển                      Hồ Viết Sử

  Nickname trực tuyến                 HOVSU2009

  Loại sản phẩm                       Ứng dụng web chạy trên trình duyệt

  Mô hình tiếp cận                    Miễn phí theo chính sách công bố của dự án;
                                      ủng hộ tự nguyện

  Ngôn ngữ giao diện chính            Tiếng Việt, Anh, Trung giản thể, Nhật và
                                      Hàn

  Dạng câu hỏi                        Trắc nghiệm, Đúng/Sai, Trả lời ngắn và Tự
                                      luận
  -------------------------------------------------------------------------------

### Quy ước về mức độ xác minh

Để tránh hiểu nhầm, README sử dụng ba cách diễn đạt:

-   **Thể hiện trong ứng dụng/mã giao diện:** có thể quan sát hoặc đối
    chiếu trong phần mã nguồn phía trình duyệt được cung cấp.
-   **Theo mô tả/chính sách của dự án:** được nêu trong trang giới
    thiệu, hướng dẫn, điều khoản hoặc tài liệu dự án; không đồng nghĩa
    toàn bộ backend đã được kiểm toán độc lập.
-   **Cần xác minh thêm:** phụ thuộc cấu hình triển khai, mã máy chủ, cơ
    sở dữ liệu hoặc thử nghiệm thực tế chưa có đầy đủ trong bộ tài liệu.

README này mô tả chức năng và luồng được ghi nhận trong tài liệu dự án.
Đây không phải chứng nhận bảo mật, kiểm thử tải hay cam kết thời gian
hoạt động của dịch vụ.

------------------------------------------------------------------------

## 2. Tính năng nổi bật

### 2.1. Soạn đề và ngân hàng câu hỏi

-   Tạo nhiều dự án riêng theo môn học, lớp, chủ đề hoặc mục đích.
-   Soạn câu hỏi thủ công hoặc nhập từ Word/PDF và dữ liệu JSON.
-   Quản lý bốn dạng câu hỏi, đáp án, lời giải, mức độ và phương tiện
    minh họa.
-   Lọc câu trùng, câu có đáp án giống nhau, câu có ảnh hoặc câu cần bổ
    sung ảnh.
-   Sắp xếp, kéo thả, nhân bản, chọn nhiều câu và thao tác hàng loạt.
-   Hoàn tác/Làm lại theo dự án bằng nút trên giao diện hoặc phím tắt.
-   Gợi ý từ khóa theo nhiều môn học và hỗ trợ định dạng một số công
    thức Toán -- Lý -- Hóa.

### 2.2. Tách đề và nhập dữ liệu

-   Kéo thả tệp `.pdf`, `.docx`, `.txt` hoặc `.json` vào bất kỳ đâu trên
    màn hình để tự động mở đúng khu vực nhập tương ứng.
-   Tách nội dung từ tệp Word `.docx` và PDF ngay trong trình duyệt hoặc
    qua Python parser cục bộ tùy chọn.
-   Nhận diện dấu hiệu đáp án như gạch chân, màu chữ nổi bật, định dạng
    khác biệt hoặc bảng đáp án cuối đề.
-   Khi đề chưa có đáp án, hiện hộp thoại cho phép tải tệp đáp án hoặc dán
    nhanh nhiều định dạng (`1A2B3C`, `1.A 2.B`, `ABABAB`, `Đ-S-Đ-S`), tự
    động bỏ qua đáp án thừa.
-   Công cụ cắt & tinh chỉnh ảnh trực quan từ PDF/Word (cắt nhanh 1 chạm
    theo khung bảng/hình, cộng/trừ vùng chọn kiểu Photoshop bằng `Ctrl`/`Alt`,
    hỗ trợ xuyên trang và ghi nhớ nguồn tệp theo dự án).
-   Dùng ChatGPT hoặc Gemini bên ngoài để hỗ trợ chuyển tài liệu thành
    JSON theo cấu trúc Quiz Craft.

### 2.3. Trợ lý AI tích hợp

Trợ lý AI được tích hợp trong Quiz Craft có phạm vi hỗ trợ tập trung vào
việc sử dụng nền tảng và một số tác vụ hỏi đáp cơ bản:

1.  Giải đáp câu hỏi về cách sử dụng Quiz Craft và giải thích các chức
    năng của ứng dụng.
2.  Tìm kiếm thông tin trên Internet và sử dụng kết quả tìm được để trả
    lời câu hỏi.
3.  Thực hiện các phép tính đơn giản.

Trợ lý này **không phải công cụ điều khiển toàn bộ ứng dụng**, không tự
thay người dùng biên soạn hay quản lý đề, và không nên được hiểu là một
trợ lý đa năng có thể thực hiện mọi tác vụ.

### 2.4. Làm thử và phát hành bài tập

-   Làm thử ngay trong trình soạn đề.
-   Xuất bài tập thành một tệp HTML độc lập.
-   Phát hành trực tuyến bằng liên kết rút gọn và mã QR.
-   Thiết lập thời gian, thang điểm, mật khẩu, quyền truy cập, cách hiện
    đáp án và quyền làm lại.
-   Tạo nhiều mã đề nhưng giữ cấu trúc bốn phần.
-   In đề giấy hoặc lưu PDF theo khổ A4.

### 2.5. Sổ điểm và báo cáo

-   Theo dõi lượt làm theo lớp và theo đề.
-   Xem biểu đồ, bảng so sánh, lịch sử làm bài và xếp hạng.
-   Nhập danh sách lớp từ Excel/CSV.
-   Quản lý dữ liệu theo dạng ma trận học sinh × đề thi.
-   Xuất báo cáo dạng `.xls` và đồng bộ sổ điểm lên Google Drive cá nhân
    theo luồng được hỗ trợ.

### 2.6. Cá nhân hóa trải nghiệm

-   Nhiều giao diện màu và chế độ tự động.
-   Năm bộ từ điển cho giao diện chính.
-   Hỗ trợ cài đặt ứng dụng web trên thiết bị tương thích.
-   Âm thanh giao diện, thư viện nhạc, phát MIDI bằng piano tích hợp và
    các hiệu ứng sau khi làm bài.

------------------------------------------------------------------------

## 3. Bắt đầu sử dụng

### 3.1. Truy cập

Mở website chính thức:

<https://hovsu2009.github.io/quiz-craft/>

Hướng dẫn thao tác chi tiết hơn có tại:

<https://hovsu2009.github.io/quiz-craft/guide.html>

### 3.2. Tạo bộ câu hỏi đầu tiên

1.  Mở ứng dụng soạn đề.
2.  Tạo một dự án mới hoặc chọn dự án đang có.
3.  Thêm câu hỏi thủ công, tách từ tài liệu Word/PDF hoặc nhập JSON.
4.  Kiểm tra nội dung, đáp án, mức độ và lời giải.
5.  Đính kèm hình ảnh hoặc phương tiện cần thiết.
6.  Chuyển sang mục **Làm thử** để kiểm tra cách hiển thị và cách chấm.
7.  Lưu dữ liệu cục bộ, xuất JSON hoặc kết nối Google Drive để sao lưu.

### 3.3. Phát hành bài tập đầu tiên

1.  Đăng nhập tài khoản giáo viên nếu luồng phát hành yêu cầu.
2.  Chọn **Xuất bài tập**.
3.  Điền tên bài, tên hiển thị và mã lớp nếu cần.
4.  Thiết lập mật khẩu, thời gian, thang điểm, cách hiện đáp án và quyền
    làm lại.
5.  Chọn xuất thành tệp HTML hoặc tạo liên kết/mã QR.
6.  Thử mở bài bằng một trình duyệt hoặc thiết bị khác trước khi gửi cho
    cả lớp.

**Khuyến nghị:** Lần đầu nên thử với một đề ngắn, ít hình ảnh và một vài
tài khoản thử nghiệm. Kiểm tra cả luồng nộp bài và nơi lưu kết quả trước
khi sử dụng cho bài kiểm tra quan trọng.

------------------------------------------------------------------------

## 4. Biên soạn và quản lý câu hỏi

### 4.1. Dự án câu hỏi

Dự án giúp tách ngân hàng câu hỏi thành các nhóm độc lập. Người dùng có
thể đặt tên dự án theo môn học, chủ đề, lớp hoặc mục tiêu ôn tập; chuyển
đổi giữa các dự án và nhập câu hỏi từ dự án khác.

Một dự án có thể chứa:

-   Nội dung câu hỏi và các lựa chọn/phát biểu.
-   Đáp án đúng hoặc đáp án tham chiếu.
-   Lời giải thích chung hoặc lời giải thích theo phương án.
-   Hình ảnh và một số phương tiện đính kèm.
-   Mức độ, loại câu và các thiết lập liên quan.

### 4.2. Bốn dạng câu hỏi

#### Trắc nghiệm

-   Có các lựa chọn, thường trình bày theo A, B, C, D.
-   Lựa chọn có thể chứa văn bản, hình ảnh hoặc kết hợp cả hai.
-   Có thể thiết lập đáp án đúng, giải thích chung và giải thích riêng
    cho từng lựa chọn.

#### Đúng/Sai

-   Một câu gồm bốn phát biểu a, b, c, d.
-   Học sinh chọn Đúng hoặc Sai cho từng phát biểu.
-   Giáo viên có thể thiết lập điểm theo số phát biểu đúng ở từng mức
    hoặc chia điểm theo cấu hình.

#### Trả lời ngắn

-   Người soạn nhập đáp án mà hệ thống dùng để đối chiếu.
-   Bộ chuẩn hóa xử lý một số khác biệt về chữ hoa/thường, khoảng trắng
    và ký hiệu số.
-   Với dữ liệu số được nhận diện đúng dạng, hệ thống có thể so sánh các
    cách viết tương đương như `0.5`, `0,5` và `1/2`.
-   Với câu trả lời văn bản, hệ thống thực hiện chuẩn hóa cơ bản trước
    khi so sánh.

#### Tự luận

-   Học sinh nhập câu trả lời dài.
-   Giáo viên có thể lưu đáp án tham khảo hoặc ý chính.
-   Điểm tự luận cần giáo viên xem xét và nhập trong khu vực kết quả;
    không nên hiểu rằng Quiz Craft tự động chấm tự luận bằng một mô hình
    AI nội bộ.

### 4.3. Hình ảnh, âm thanh, video và công thức

Trình soạn thảo hỗ trợ thêm phương tiện vào các vùng nội dung phù hợp:

-   Hình ảnh trong câu hỏi, lựa chọn, phát biểu Đúng/Sai hoặc phần giải
    thích.
-   Dán hình bằng `Ctrl + V` ở vùng hỗ trợ.
-   Kéo thả tệp vào khu vực nhận nội dung tương ứng.
-   Video và âm thanh có thể được dùng trong nội dung câu hỏi theo khả
    năng của trình phát.
-   Có phần giải thích chung và lời giải thích theo từng lựa chọn trắc
    nghiệm.

Bộ định dạng nội dung hỗ trợ một số ký hiệu Toán -- Hóa phổ biến như chỉ
số trên/dưới, phân số và mũi tên phản ứng. Đây là bộ xử lý ký hiệu theo
các mẫu thông dụng, không phải trình biên dịch đầy đủ cho mọi biểu thức
LaTeX hoặc mọi định dạng toán học phức tạp. Với biểu thức đặc biệt, hình
chụp công thức có thể là lựa chọn ổn định hơn.

### 4.4. Ngân hàng câu hỏi

Ngân hàng hỗ trợ nhiều thao tác để quản lý bộ câu hỏi dài:

-   Phân loại theo mức độ hoặc loại câu.
-   Lọc câu có ảnh, câu cần ảnh, câu trùng nội dung hoặc câu có đáp án
    giống nhau.
-   Tìm kiếm và sắp xếp theo nhiều tiêu chí.
-   Xem nhanh đáp án của các câu có thể chấm tự động.
-   Sửa, nhân bản, tách câu sang dự án mới hoặc xóa câu.
-   Chọn nhiều câu bằng thao tác nhấp, chọn theo dải bằng `Shift` hoặc
    chọn tất cả.
-   Đảo thứ tự câu và đáp án theo các thao tác hỗ trợ.
-   Kéo thả để thay đổi vị trí câu trong các trường hợp giao diện cho
    phép.
-   Hoàn tác/Làm lại bằng `Ctrl + Z`, `Ctrl + Y` hoặc `Ctrl + Shift + Z`
    tùy trình duyệt và cấu hình.

Khi bật bộ lọc, một số thao tác kéo thả hoặc sắp xếp có thể bị giới hạn
để tránh thay đổi nhầm thứ tự dữ liệu.

### 4.5. Phân tích câu hỏi

Khu vực phân tích cung cấp cái nhìn tổng quan về ngân hàng câu hỏi,
chẳng hạn:

-   Tổng số câu.
-   Số câu đã gắn và chưa gắn mức độ.
-   Tỷ lệ câu theo mức độ.
-   Phân bố theo loại câu hỏi.

Thông tin này giúp người biên soạn rà soát độ cân đối của bộ đề trước
khi phát hành. Đây là thống kê mô tả nội dung, không phải đánh giá tự
động về chất lượng sư phạm của câu hỏi.

------------------------------------------------------------------------

## 5. Tách đề Word/PDF và nhập JSON có AI hỗ trợ

Quiz Craft có hai hướng nhập tài liệu khác nhau. Hai hướng này không nên
bị nhầm thành một tính năng AI tự đọc mọi tệp ngay bên trong ứng dụng.

### 5.1. Tách đề ngoại tuyến từ Word và PDF

Bộ tách đề cục bộ được thiết kế để xử lý tài liệu ngay trong trình
duyệt, không cần gửi toàn bộ tệp sang một mô hình AI bên ngoài.

Các khả năng được mô tả gồm:

-   Đọc tài liệu Word `.docx` và PDF.
-   Bóc tách nội dung cho bốn dạng câu hỏi.
-   Xử lý một số công thức Toán/Hóa, gồm dữ liệu công thức từ Word và
    dạng biểu thức được hỗ trợ.
-   Giữ nhiều hình ảnh trong một câu hỏi.
-   Chụp bảng số liệu trong tài liệu Word thành hình ảnh để giữ bố cục.
-   Tìm dấu hiệu đáp án từ gạch chân, màu sắc nổi bật hoặc bảng đáp án
    cuối tài liệu.
-   Nhận diện một số đáp án số cho dạng Trả lời ngắn.
-   Gắn cảnh báo `⚠️ Nghi lỗi`/`⚠️ Lỗi?` cho câu chưa xác định chắc chắn
    đáp án.

**Quy trình nên dùng:**

1.  Chọn chức năng tách đề ngoại tuyến.
2.  Tải tài liệu Word hoặc PDF từ thiết bị.
3.  Chờ trình duyệt phân tích và hiển thị bản xem trước.
4.  Kiểm tra từng câu, nhất là đáp án, công thức, bảng và hình ảnh.
5.  Sửa các câu được gắn cảnh báo.
6.  Xác nhận nhập vào dự án sau khi rà soát.

**Lưu ý:** Kết quả phụ thuộc cấu trúc tài liệu gốc. Tài liệu nhiều cột,
bố cục không thống nhất, ký hiệu hiếm, bảng phức tạp hoặc đáp án không
có dấu hiệu định dạng rõ ràng có thể cần sửa thủ công. "Tách tự động"
không có nghĩa là bảo đảm giữ nguyên tuyệt đối mọi tài liệu.

### 5.2. Nhập đề bằng JSON qua ChatGPT/Gemini

Đây là quy trình dùng AI **bên ngoài** Quiz Craft để chuyển nội dung
thành JSON. Ứng dụng nhận dữ liệu JSON được tạo ra; điều này khác với
trợ lý AI tích hợp của Quiz Craft.

Quy trình:

1.  Mở mục **Nhập đề tự động (JSON)**.
2.  Sao chép prompt mẫu do Quiz Craft cung cấp.
3.  Mở ChatGPT hoặc Gemini trong dịch vụ bên ngoài.
4.  Tự tải tài liệu hoặc dán nội dung mà mình có quyền chia sẻ, kèm
    prompt yêu cầu chuyển thành JSON.
5.  Đọc lại kết quả AI, kiểm tra dữ kiện, đáp án, công thức và hình ảnh.
6.  Sao chép JSON hoặc tải tệp `.json` về thiết bị.
7.  Quay lại Quiz Craft, dán/chọn/kéo thả tệp JSON để nhập.
8.  Xem trước dữ liệu, sau đó chọn **Nối tiếp** hoặc **Thay thế** theo
    mục đích.

Bộ nhập được mô tả là có thể nhận diện một số tên trường phổ biến, chuẩn
hóa một số cấu trúc và cố gắng khôi phục các câu hợp lệ khi JSON bị lỗi
một phần. Khả năng xử lý phụ thuộc cấu trúc dữ liệu đầu vào; không phải
lỗi nào cũng có thể tự sửa.

> **Quan trọng:** AI bên ngoài có thể tạo sai nội dung, đáp án, công
> thức hoặc hình minh họa. Người ra đề phải rà soát trước khi sử dụng.
> Khi gửi tệp hoặc nội dung sang ChatGPT/Gemini, dữ liệu được xử lý theo
> chính sách của dịch vụ đó.

### 5.3. Khi nào nên dùng cách nào?

  -----------------------------------------------------------------------
  Nhu cầu                             Hướng phù hợp
  ----------------------------------- -----------------------------------
  Có sẵn tệp Word/PDF với bố cục      Dùng tách đề ngoại tuyến, sau đó
  tương đối rõ                        kiểm tra bản xem trước.

  Tài liệu dài, cần AI diễn giải hoặc Dùng AI bên ngoài để tạo JSON, sau
  chuẩn hóa thành bộ câu hỏi          đó nhập và rà soát trong Quiz
                                      Craft.

  Muốn kiểm soát từng câu và đáp án   Soạn thủ công hoặc kết hợp chỉnh
                                      sửa sau khi nhập.

  Tài liệu chứa dữ liệu riêng         Ưu tiên xử lý cục bộ; không tải lên
  tư/không được phép chia sẻ          dịch vụ AI bên ngoài nếu chưa được
                                      phép.
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 6. Trợ lý AI tích hợp

Trợ lý AI tích hợp là một chức năng hỗ trợ người dùng ngay trong Quiz
Craft. Phạm vi được mô tả trong README này gồm ba nhóm:

### 6.1. Hỏi đáp về Quiz Craft

Người dùng có thể hỏi cách sử dụng ứng dụng, cách thao tác hoặc ý nghĩa
của một chức năng. Trợ lý có thể giải thích và hướng dẫn dựa trên thông
tin mà nó có về Quiz Craft.

### 6.2. Tìm kiếm Internet

Khi câu hỏi cần thông tin bên ngoài, trợ lý có thể tìm kiếm trên
Internet và sử dụng nội dung tìm được để xây dựng câu trả lời. Người
dùng vẫn nên kiểm tra nguồn, ngày cập nhật và độ tin cậy của thông tin,
đặc biệt với nội dung quan trọng.

### 6.3. Tính toán đơn giản

Trợ lý có thể hỗ trợ một số phép tính cơ bản và bài toán tính toán đơn
giản. Với bài toán dài, nhiều bước hoặc có yêu cầu chính xác cao, người
dùng nên kiểm tra lại cách lập luận và kết quả.

### 6.4. Phân biệt hai cách sử dụng AI

  -----------------------------------------------------------------------
  Chức năng               Trợ lý AI tích hợp      ChatGPT/Gemini bên
                                                  ngoài
  ----------------------- ----------------------- -----------------------
  Giải thích cách dùng    Có                      Có thể hỏi, nhưng không
  Quiz Craft                                      phải luồng trợ giúp
                                                  tích hợp

  Tìm kiếm Internet để    Có                      Tùy dịch vụ và cách sử
  trả lời                                         dụng

  Tính toán đơn giản      Có                      Có

  Chuyển tài liệu thành   Không phải chức năng    Là quy trình AI bên
  JSON để nhập đề         được mô tả của trợ lý   ngoài được Quiz Craft
                          tích hợp                hỗ trợ bằng prompt mẫu

  Tự điều khiển toàn bộ   Không                   Không
  ứng dụng                                        
  -----------------------------------------------------------------------

Trợ lý AI không thay thế người dùng trong việc kiểm tra đề, xác nhận đáp
án, quản lý tài khoản hoặc thực hiện các thao tác mà giao diện không
cung cấp. Câu trả lời do AI tạo ra có thể thiếu hoặc sai; hãy kiểm chứng
khi cần.

------------------------------------------------------------------------

## 7. Tự động tạo hình học và đồ thị

Trong giao diện hướng đến người dùng, chức năng này được gọi là **Tự
động tạo hình học**. Tên kỹ thuật cũ `QCGeo` có thể vẫn xuất hiện trong
một số thành phần mã nguồn.

Công cụ nhận diện một số mô tả bằng văn bản hoặc công thức để dựng hình
minh họa.

### 7.1. Hình học phẳng 2D

-   Tam giác thường, tam giác vuông, cân và đều.
-   Đường cao và một số điểm nằm trong/ngoài tam giác.
-   Tứ giác như hình vuông, hình chữ nhật, hình bình hành và hình thang.
-   Đường tròn, đường kính, góc quay và các trường hợp tiếp tuyến được
    hỗ trợ.
-   Trục số và hệ tọa độ `Oxy`.

### 7.2. Đồ thị hàm số

-   Một số hàm đa thức và phân thức.
-   Một số hàm lượng giác như `sin`, `cos`, `tan`, `cot`.
-   Hàm mũ và logarit trong phạm vi bộ phân tích hỗ trợ.
-   Hệ trục tọa độ và vạch chia đơn vị.
-   Nhận diện một số tiệm cận đứng và hiển thị bằng nét đứt.
-   Thu phóng bằng con lăn chuột và hiệu ứng chuyển đổi khi chỉnh công
    thức.

### 7.3. Mô hình hình học không gian 3D

Các mô hình được mô tả gồm:

-   Hình chóp, lăng trụ và tứ diện.
-   Hình nón, hình trụ.
-   Hình nón cụt, hình trụ cụt và hình chóp cụt.
-   Khối bát diện đều.

Người dùng có thể kéo để xoay góc nhìn và phóng to/thu nhỏ ở các mô hình
được hỗ trợ.

### 7.4. Phòng vẽ mở rộng và khóa nhiều hình

-   Nhấp vào hình để mở khung vẽ lớn hơn.
-   Nhập hoặc chỉnh mô tả/công thức ở khu vực tương ứng.
-   Xoay 90°, lật ngang hoặc lật dọc.
-   Khóa nhiều hình để giữ chúng trong cùng một câu hỏi.
-   Sắp xếp các hình đã khóa trong vùng hiển thị có thể cuộn.
-   Với một số trường hợp, công thức/mô tả có thể được đưa vào đáp án
    trắc nghiệm.

### 7.5. Công cụ dành cho học sinh

Trong phòng thi và tệp HTML được xuất, các hình minh họa được mô tả là
có trình xem hỗ trợ phóng to, xoay/lật, bút vẽ nháp đường phụ và thao
tác xoay mô hình 3D ở loại hình tương ứng.

**Giới hạn:** Công cụ chỉ hỗ trợ các dạng mô hình và cú pháp mà bộ nhận
diện hiểu được. Bài hình không gian nhiều mặt cắt, hình phụ phức tạp
hoặc mô tả chưa rõ ràng có thể cần phòng vẽ mở rộng, chỉnh tay hoặc chèn
ảnh từ phần mềm hình học khác. Hình dựng tự động nên được kiểm tra trước
khi đưa vào đề chính thức.

------------------------------------------------------------------------

## 8. Làm thử và kiểm tra đề

Mục **Làm thử** cho phép người biên soạn trải nghiệm bài tập trước khi
phát hành.

Các chức năng được mô tả gồm:

-   Đồng hồ đếm ngược khi bài có giới hạn thời gian.
-   Thanh tiến độ và điều hướng câu trước/sau hoặc đến câu được chọn.
-   Hiển thị điểm tạm tính và trạng thái trả lời.
-   Tùy chọn hiển thị giải thích trong lúc làm thử.
-   Lưu tiến độ chưa nộp trên thiết bị và khôi phục khi mở lại trong
    cùng môi trường lưu trữ.
-   Tự nộp khi hết giờ theo thiết lập của bài.
-   Màn hình kết quả với điểm, số câu đúng, thời gian và thống kê theo
    mức độ.
-   Xem lại câu trả lời và làm lại bài thử sau khi chỉnh sửa nội dung.

### Danh sách kiểm tra trước khi phát hành

-   [ ] Tất cả câu hỏi hiển thị đúng và không bị mất ký tự.
-   [ ] Đáp án đúng đã được xác nhận thủ công.
-   [ ] Hình ảnh, bảng và công thức hiển thị đủ rõ.
-   [ ] Thang điểm và điểm tối đa khớp với cấu trúc đề.
-   [ ] Các câu Đúng/Sai có đủ bốn phát biểu và đúng điểm từng mức.
-   [ ] Các câu Trả lời ngắn đã thử với cách viết số tương đương.
-   [ ] Câu Tự luận đã có hướng dẫn chấm hoặc đáp án tham khảo nếu cần.
-   [ ] Thời gian, mật khẩu, quyền truy cập và cách hiện đáp án đã được
    thiết lập.
-   [ ] Đề đã được mở thử trên thiết bị/trình duyệt khác.
-   [ ] Đã có bản sao lưu hoặc tệp JSON dự phòng.

------------------------------------------------------------------------

## 9. Phát hành bài tập và tổ chức làm bài

### 9.1. Các cách phát hành

Quiz Craft hỗ trợ hai hướng phát hành chính.

**Tệp HTML độc lập**

-   Xuất bài tập thành tệp `.html` duy nhất.
-   Tệp chứa giao diện và dữ liệu cần thiết để học sinh mở bài.
-   Có thể làm bài cục bộ khi tệp đã chứa đủ nội dung và không cần chức
    năng trực tuyến.
-   Có thể đóng gói nhiều đề trong cùng một tệp khi cấu trúc xuất hỗ
    trợ.

**Liên kết rút gọn và mã QR**

-   Tạo đường dẫn rút gọn có mã nhận diện ngắn 5 ký tự theo mô tả dự án.
-   Tạo mã QR để học sinh quét và mở phòng thi trực tuyến.
-   Có thể sao chép liên kết hoặc tải ảnh mã QR theo chức năng trong hộp
    thoại xuất.
-   Khi cập nhật đề theo luồng hỗ trợ, liên kết đã phát có thể tiếp tục
    trỏ tới bản đề mới mà không cần gửi mã mới.

### 9.2. Các thiết lập khi xuất đề

  -----------------------------------------------------------------------
  Thiết lập                           Ý nghĩa
  ----------------------------------- -----------------------------------
  Tên bài tập                         Tên hiển thị cho học sinh và trong
                                      khu vực quản lý.

  Tên giáo viên                       Tên người biên soạn hiển thị trong
                                      bài.

  Mã lớp                              Giúp phân loại bài và kết quả theo
                                      lớp.

  Mật khẩu đề                         Yêu cầu học sinh nhập mật khẩu
                                      trước khi bắt đầu nếu được bật.

  Quyền truy cập                      Chọn chế độ công khai hoặc riêng tư
                                      theo thiết lập.

  Khóa bài                            Không khóa, khóa ngay hoặc khóa
                                      theo thời điểm tùy tùy chọn có sẵn.

  Thời gian                           Chọn thời lượng hoặc không giới hạn
                                      theo tùy chọn giao diện.

  Thang điểm                          Thiết lập điểm tối đa và điểm theo
                                      từng dạng câu hỏi.

  Hiện đáp án                         Quy định thời điểm hoặc cách học
                                      sinh được xem đáp án/giải thích.

  Làm lại                             Cho phép hoặc không cho phép làm
                                      lại theo cấu hình.

  Đảo đề                              Đảo thứ tự câu và/hoặc đáp án theo
                                      loại câu được hỗ trợ.

  Chống gian lận                      Bật/tắt từng cơ chế giám sát phù
                                      hợp với mục đích bài thi.

  Xác thực học sinh                   Có thể yêu cầu email hoặc dùng họ
                                      tên/lớp theo thiết lập.
  -----------------------------------------------------------------------

Tên và vị trí của tùy chọn có thể thay đổi theo phiên bản giao diện.

### 9.3. Chia mã đề

Bộ chia mã đề hỗ trợ tạo các mã đề dạng `MĐ-XXXX`.

Theo mô tả hiện tại, thứ tự bốn phần được giữ nguyên:

1.  Trắc nghiệm.
2.  Đúng/Sai.
3.  Trả lời ngắn.
4.  Tự luận.

Việc đảo diễn ra trong phạm vi từng phần và có thể đảo vị trí các phương
án trắc nghiệm. Giáo viên cần kiểm tra bản xem trước và bảng đáp án của
từng mã đề trước khi phát hành.

### 9.4. Kho đề mẫu cộng đồng

Kho đề mẫu cho phép người dùng chia sẻ đề công khai, phân loại theo môn
học và khối lớp 1--12, tìm kiếm, xem trước và sao chép đề về dự án cá
nhân. Theo tài liệu dự án, nội dung đề được đặt trên Google Drive của
người chia sẻ; khu vực cộng đồng lưu thông tin tham chiếu cần thiết để
tìm và mở tệp.

Chỉ chia sẻ tài liệu mà bạn có quyền sử dụng và công khai. Người đăng
cần kiểm tra thông tin cá nhân, đáp án và quyền sử dụng hình ảnh/tài
liệu trước khi đưa đề lên kho cộng đồng.

### 9.5. In đề A4, xuất file Word (.doc) và lưu PDF

Mô-đun in A4 (`qc-print-a4.js`) hỗ trợ xem trước trực quan, in trực tiếp, lưu PDF và tải tệp Microsoft Word (`.doc` chuẩn MHTML nhúng sẵn hình ảnh):

-   Tự động lưu thông tin Sở GD, Trường và Môn học cho các lần in sau.
-   Bố cục chuẩn bốn phần, tự động dàn 4 phương án A–B–C–D theo chiều ngang để tiết kiệm giấy.
-   Tùy chỉnh phông chữ, cỡ chữ, bật/tắt bảng đáp án, lời giải hoặc tô đỏ đáp án trực tiếp trên đề.
-   Tùy chỉnh kích thước (Tổng thể, Ngang, Cao) cho từng hình vẽ và đồng bộ chính kích thước đó sang tất cả các mã đề.
-   Tráo đề 1 chạm hoặc tạo nhiều mã đề cùng lúc (hỗ trợ xuất gộp 1 tệp Word hoặc tải riêng lẻ từng mã đề).

### 9.6. Luồng làm bài của học sinh

1.  Học sinh mở tệp HTML hoặc liên kết/mã QR do giáo viên gửi.
2.  Nhập họ tên và lớp; nhập email nếu đề yêu cầu.
3.  Nhập mật khẩu đề nếu có.
4.  Bắt đầu làm bài, theo dõi thời gian và tiến độ.
5.  Trả lời từng câu, chuyển câu và nộp bài.
6.  Hệ thống chấm tự động những dạng câu có thể chấm tự động.
7.  Câu tự luận chờ giáo viên xem và nhập điểm.
8.  Học sinh xem kết quả, lời giải hoặc bảng xếp hạng nếu giáo viên cho
    phép và kết nối cần thiết hoạt động.

### 9.7. Lưu ý với iPhone/iPad

Một số ứng dụng nhắn tin trên iOS mở tệp HTML trong trình duyệt nội bộ
không hỗ trợ chạy tệp ngoại tuyến như mong đợi. Với iPhone/iPad, nên ưu
tiên gửi **liên kết rút gọn hoặc mã QR** để học sinh mở bằng Safari. Nếu
gửi tệp HTML, học sinh có thể cần lưu tệp vào thiết bị rồi mở bằng trình
duyệt tương thích.

Trên Android và máy tính, việc mở tệp HTML thường linh hoạt hơn, nhưng
vẫn phụ thuộc trình duyệt, quyền truy cập tệp và nội dung có cần
Internet hay không.

------------------------------------------------------------------------

## 10. Chống gian lận và kiểm soát bài thi

Các cơ chế này là lớp hỗ trợ giám sát hành vi trong trình duyệt. Chúng
không thể thay thế giám thị, thiết bị khóa phòng thi hoặc quy trình kiểm
tra trực tiếp.

### 10.1. Cảnh báo rời trang theo bốn mức

Khi giáo viên bật, hệ thống theo dõi một số dấu hiệu như rời tab, chuyển
ứng dụng hoặc thu nhỏ trình duyệt. Các mức xử lý được mô tả như sau:

  -----------------------------------------------------------------------
  Mức                                 Phản hồi được mô tả
  ----------------------------------- -----------------------------------
  1                                   Cảnh báo và khóa thao tác tạm thời
                                      khoảng 10 giây.

  2                                   Khóa thao tác tạm thời khoảng 30
                                      giây.

  3                                   Khóa thao tác tạm thời khoảng 60
                                      giây và cảnh báo nghiêm trọng.

  4                                   Có thể yêu cầu xác thực/làm lại
                                      hoặc áp dụng chế độ cấm thi chờ
                                      giáo viên mở khóa, tùy thiết lập.
  -----------------------------------------------------------------------

Trong chế độ cấm thi, giáo viên có thể xem cảnh báo ở trang Sổ điểm và
sử dụng thao tác mở khóa nếu luồng đó được bật. Hành vi cụ thể phụ thuộc
cấu hình và phiên bản đang triển khai.

### 10.2. Các lớp kiểm soát bổ sung

-   **Chống khoanh bừa siêu tốc:** theo mô tả, nếu học sinh chọn đáp án
    rồi chuyển câu/nộp quá nhanh, hệ thống có thể áp dụng thời gian
    phạt.
-   **Cảnh báo mất tập trung:** có thể phủ màn hình khi học sinh đứng
    yên quá lâu ở một câu, tùy cấu hình.
-   **Chữ chìm định danh:** hiển thị thông tin định danh trên vùng đề
    theo thiết lập.
-   **Đèn pin soi đề:** làm nổi bật từng vùng nội dung để hạn chế việc
    quan sát toàn bộ đề cùng lúc.
-   **Hạn chế sao chép/chuột phải:** giảm một số thao tác phổ biến trên
    trang, nhưng không phải biện pháp bảo vệ tuyệt đối.
-   **Tạm che màn hình khi mất tiêu điểm/in trang/chụp màn hình:** được
    mô tả là tính năng có giới hạn; không thể chặn mọi phím cứng, chụp
    ảnh bằng thiết bị khác hay thao tác ở cấp hệ điều hành.

### 10.3. Giới hạn của chống gian lận

-   Trình duyệt không thể biết đầy đủ mọi hoạt động diễn ra ngoài màn
    hình.
-   Học sinh vẫn có thể sử dụng thiết bị khác hoặc chụp lại nội dung
    bằng phương thức bên ngoài.
-   Thông báo hệ điều hành, trình duyệt, chia đôi màn hình và thiết lập
    quyền riêng tư có thể ảnh hưởng việc nhận diện.
-   Các biện pháp như chặn chuột phải hoặc sao chép chỉ hạn chế thao tác
    thông thường.

Vì vậy, không nên quảng bá Quiz Craft là hệ thống chống gian lận tuyệt
đối. Với bài thi có tính quyết định cao, nên kết hợp giám sát trực tiếp,
quy trình xác minh phù hợp và phương án dự phòng.

------------------------------------------------------------------------

## 11. Sổ điểm và thống kê

Trang **Sổ điểm chi tiết** (`stats.html`) hỗ trợ giáo viên theo dõi kết
quả theo lớp và theo đề.

### 11.1. Thống kê trực tuyến

Các nhóm thông tin được mô tả gồm:

-   Điểm trung bình, điểm cao nhất và thấp nhất.
-   Số học sinh, số lượt làm và số lần thi.
-   Phân bố mức điểm.
-   Thời gian làm bài và thời điểm nộp.
-   Báo cáo theo từng đề, theo lớp hoặc theo nhóm đề.
-   Lịch sử nhiều lượt làm của học sinh.
-   Biểu đồ cột, đường, tròn, bảng so sánh và xếp hạng.

Bảng xếp hạng sắp xếp theo các tiêu chí của giao diện, chẳng hạn điểm và
thời gian. Đây chỉ là một góc nhìn về kết quả bài làm, không phải đánh
giá toàn diện năng lực học sinh.

### 11.2. Sổ điểm ma trận Excel

Sổ điểm ma trận hiển thị học sinh theo hàng và đề thi theo cột. Các thao
tác được mô tả gồm:

-   Nhập danh sách từ `.xlsx`, `.xls` hoặc `.csv`.
-   Kéo thả tệp vào vùng nhập.
-   Chọn cột dữ liệu tùy chỉnh.
-   Chọn và quản lý nhiều lớp.
-   Chọn nhiều học sinh, kể cả chọn theo dải bằng `Shift`.
-   So sánh kết quả học sinh.
-   Xem lịch sử nhiều lượt làm.
-   Xóa học sinh hoặc lịch sử thi theo quyền và thao tác được cung cấp.
-   Tùy chỉnh cột và hoàn tác/làm lại trong các thao tác được hỗ trợ.
-   Xuất báo cáo `.xls`.
-   Đồng bộ dữ liệu sổ điểm lên Google Drive cá nhân theo luồng được
    cung cấp.

### 11.3. Chấm tự luận

Các dạng Trắc nghiệm, Đúng/Sai và Trả lời ngắn có thể được chấm tự động
theo đáp án đã cấu hình. Câu Tự luận cần giáo viên xem xét và nhập điểm.
Giáo viên nên rà soát các trường hợp câu trả lời tương đương nhưng được
diễn đạt khác nhau trước khi chốt điểm.

------------------------------------------------------------------------

## 12. Dữ liệu được lưu ở đâu?

Quiz Craft sử dụng nhiều nơi lưu trữ khác nhau tùy loại dữ liệu và việc
giáo viên có kết nối Google Drive hay không. Không nên gộp tất cả thành
câu khẳng định "mọi dữ liệu đều chỉ nằm trên thiết bị" hoặc "mọi dữ liệu
đều nằm trên máy chủ".

### 12.1. Phân biệt các loại dữ liệu

  -----------------------------------------------------------------------
  Loại dữ liệu            Nơi lưu được mô tả      Điều cần lưu ý
  ----------------------- ----------------------- -----------------------
  Dự án, câu hỏi và bản   IndexedDB trên trình    Nếu chỉ lưu cục bộ, dữ
  nháp                    duyệt; `localStorage`   liệu gắn với trình
                          là phương án dự phòng;  duyệt/thiết bị đó.
                          có thể xuất JSON hoặc   
                          đồng bộ Google Drive    

  Bản sao lưu đề          Tệp JSON hoặc Google    Nên tạo bản sao lưu
                          Drive cá nhân khi đã    trước khi đổi thiết bị
                          kết nối                 hoặc xóa dữ liệu trình
                                                  duyệt.

  Tệp HTML đã xuất        Thiết bị của người tạo  Người tạo tự quản lý và
                          sau khi tải xuống       chia sẻ tệp.

  Dữ liệu phòng thi trực  Backend của dịch vụ     Cần kết nối Internet và
  tuyến                   theo cấu hình triển     phụ thuộc dịch vụ đang
                          khai                    hoạt động.

  Kết quả, lượt làm và    Backend trực tuyến; một Không nên mặc định dữ
  thống kê                số bản sao có thể được  liệu luôn tồn tại vô
                          xuất hoặc đồng bộ       thời hạn.

  Tệp đề trên Drive       Google Drive cá nhân    Quyền truy cập phụ
                          nếu người dùng kết nối  thuộc tài khoản Google
                          và lưu theo luồng hỗ    và quyền mà ứng dụng
                          trợ                     được cấp.

  Tài liệu gửi sang       Dịch vụ AI bên ngoài    Tuân theo chính sách dữ
  ChatGPT/Gemini          tương ứng               liệu của nhà cung cấp
                                                  đó.
  -----------------------------------------------------------------------

### 12.2. Lưu cục bộ và sao lưu

Trong mã nguồn được mô tả, lớp lưu trữ ưu tiên **IndexedDB**, đồng thời
có phương án dự phòng bằng `localStorage`. Dữ liệu dự án, bản nháp,
thiết lập và một số tiến độ được lưu trong bộ nhớ trình duyệt.

-   Khi chưa kết nối Google Drive, dữ liệu cục bộ thường chỉ có trên
    trình duyệt/thiết bị đang sử dụng.
-   Xóa dữ liệu trang web, đổi trình duyệt hoặc đặt lại thiết bị có thể
    khiến dữ liệu cục bộ không còn truy cập được.
-   Có thể xuất JSON để lưu bản sao độc lập.
-   Khi kết nối Google Drive, người dùng có thể lưu đề lên Drive cá nhân
    theo quyền truy cập được cấp.

### 12.3. Dữ liệu trực tuyến và thời hạn lưu

Tài liệu dự án mô tả backend sử dụng Supabase cùng một số tác vụ Google
Apps Script. Dữ liệu bài làm và thống kê trực tuyến phụ thuộc cấu hình
dịch vụ. README không coi lịch dọn dữ liệu, thời hạn lưu, hạn mức hay cơ
chế phân tải là kết quả kiểm toán độc lập.

**Khuyến nghị:** Không dùng backend trực tuyến làm nơi lưu duy nhất cho
dữ liệu quan trọng. Hãy giữ bản sao lưu phù hợp và chỉ thu thập thông
tin học sinh thực sự cần thiết.

------------------------------------------------------------------------

## 13. Tài khoản, quyền riêng tư và an toàn

### 13.1. Tài khoản và quyền sử dụng

Một số thao tác cơ bản như soạn câu hỏi và làm thử có thể thực hiện mà
không cần đăng nhập. Các luồng xuất bài tập, quản lý tài khoản hoặc đồng
bộ trực tuyến có thể yêu cầu đăng nhập tùy chức năng và cấu hình.

Vai trò giáo viên và học sinh có mục đích khác nhau. Quyền cụ thể phụ
thuộc luồng xác thực và cấu hình đang triển khai.

### 13.2. Dữ liệu cá nhân

Khi tổ chức làm bài, người tạo đề có thể yêu cầu học sinh cung cấp họ
tên, lớp hoặc email. Chỉ nên yêu cầu những trường dữ liệu thực sự cần
thiết cho mục đích tổ chức và thống kê bài làm.

Không đưa thông tin nhạy cảm không cần thiết vào nội dung câu hỏi, tên
bài hoặc dữ liệu chia sẻ công khai.

### 13.3. Dịch vụ bên ngoài

Quiz Craft có thể kết nối các dịch vụ bên ngoài như Google Drive,
Supabase, Google Apps Script, Open-Meteo và dịch vụ AI mà người dùng tự
chọn. Việc sử dụng các dịch vụ này chịu ảnh hưởng bởi kết nối mạng, cấu
hình triển khai và chính sách riêng của từng nhà cung cấp.

### 13.4. Sử dụng an toàn

-   Truy cập đúng website chính thức.
-   Dùng mật khẩu riêng, không dùng lại mật khẩu của dịch vụ khác.
-   Chỉ nhập thông tin học sinh thực sự cần cho bài thi.
-   Không tải tài liệu cá nhân hoặc tài liệu có bản quyền lên dịch vụ AI
    bên ngoài nếu chưa được phép.
-   Kiểm tra quyền truy cập trước khi chia sẻ đề hoặc đưa tài liệu vào
    Kho đề mẫu.
-   Không gửi mật khẩu, mã OTP, khóa API hoặc thông tin bí mật trong báo
    cáo lỗi.
-   Đọc trang Điều khoản và trang Bảo mật trước khi dùng cho hoạt động
    có dữ liệu nhạy cảm.

------------------------------------------------------------------------

## 14. Giao diện, ngôn ngữ và ứng dụng ngoại tuyến

### 14.1. Giao diện và chất lượng đồ họa

Giao diện chính có thanh công cụ soạn đề, vùng biên soạn, ngân hàng câu
hỏi, phần phân tích và mục làm thử. Một số nút phụ có thể được ẩn để mở
rộng không gian làm việc.

Tài liệu dự án mô tả ba mức chất lượng đồ họa:

-   **Cao:** giữ nhiều hiệu ứng và chi tiết hiển thị.
-   **Trung bình:** cân bằng giữa hiệu ứng và hiệu năng.
-   **Thấp:** giảm hiệu ứng để phù hợp thiết bị yếu hoặc người thích
    giao diện đơn giản.

Giao diện có các chủ đề màu định sẵn, chế độ tự động và tùy chọn nền
riêng theo tính năng hiện có.

### 14.2. Ngôn ngữ

Giao diện chính có năm bộ từ điển:

  Ngôn ngữ               Mã được mô tả
  ---------------------- ---------------
  Tiếng Việt             `vi_VN`
  Tiếng Anh              `en_US`
  Tiếng Trung giản thể   `zh_CN`
  Tiếng Nhật             `ja_JP`
  Tiếng Hàn              `ko_KR`

Phạm vi dịch chủ yếu áp dụng cho giao diện chính. Một số trang thông tin
phụ có thể vẫn hiển thị tiếng Việt.

### 14.3. Cài đặt ứng dụng web (PWA)

Ứng dụng có `manifest.json` và Service Worker `sw.js` để hỗ trợ cài đặt
như ứng dụng web trên thiết bị tương thích và lưu bộ nhớ đệm một số tài
nguyên tĩnh.

Cần phân biệt ba trường hợp:

1.  **Trang soạn đề đã được lưu bộ nhớ đệm:** có thể mở một số phần giao
    diện khi mất mạng, tùy tài nguyên đã được tải và chính sách bộ nhớ
    đệm.
2.  **Tệp HTML bài tập độc lập:** có thể mở cục bộ khi nội dung cần
    thiết đã được đóng gói trong tệp.
3.  **Dịch vụ trực tuyến:** đăng nhập, phát hành Link/QR, đồng bộ, thống
    kê, gửi kết quả, thời tiết và tài nguyên ngoài vẫn có thể cần
    Internet.

Do đó, không nên quảng bá toàn bộ hệ thống là hoạt động ngoại tuyến hoàn
toàn.

### 14.4. Thời tiết và quyền vị trí

Chế độ thời tiết tự động có thể sử dụng Open-Meteo. Trình duyệt có thể
hỏi quyền vị trí; nếu người dùng chấp thuận, tọa độ được dùng trong yêu
cầu lấy thời tiết. Nếu không cấp quyền, hệ thống có thể dùng vị trí mặc
định hoặc không hiển thị dữ liệu thời tiết như mong đợi.

Người dùng có thể từ chối quyền vị trí. Việc từ chối chỉ ảnh hưởng chức
năng cần vị trí.

------------------------------------------------------------------------

## 15. Âm thanh và tiện ích

Các tiện ích được mô tả trong ứng dụng gồm:

-   Âm thanh phản hồi khi thao tác và làm bài.
-   Dock phát nhạc với phát/tạm dừng, bài trước/bài sau, lặp lại, tốc
    độ, âm lượng và danh sách yêu thích.
-   Nạp một số định dạng âm thanh như MP3, WAV, OGG hoặc M4A.
-   Nạp tệp MIDI và phát chuỗi nốt bằng piano tích hợp.
-   Lưu thư viện nhạc tùy chỉnh trong bộ nhớ trình duyệt.
-   Đồng hồ hiển thị thời gian và nhắc nghỉ.
-   Hiệu ứng bầu trời, mặt trời/mặt trăng, mưa, sao băng và các thành
    phần trang trí khác theo giao diện.
-   Hoạt ảnh sau bài làm quanh khu vực điểm số; các hiệu ứng này không
    thay đổi đáp án hoặc kết quả.

Người dùng có thể tắt âm thanh hoặc giảm hiệu ứng nếu muốn tập trung
hoặc cần tiết kiệm tài nguyên thiết bị. Khi đưa nhạc hoặc media vào dự
án, cần bảo đảm có quyền sử dụng nội dung đó.

------------------------------------------------------------------------

## 16. Cấu trúc các trang và thành phần

  -----------------------------------------------------------------------
  Trang/tệp                           Vai trò
  ----------------------------------- -----------------------------------
  `index.html`                        Ứng dụng soạn đề chính.

  `play.html`                         Phòng thi trực tuyến mở qua liên
                                      kết rút gọn/mã QR.

  `exam-shell.html`                   Khung giao diện dùng cho luồng làm
                                      bài và nội dung đề xuất ra.

  `study.html`, `study.css`           Phân hệ Góc học tập (lộ trình chặng,
                                      thẻ ghi nhớ, hồ sơ và bảng xếp hạng).

  `stats.html`                        Sổ điểm, thống kê, quản lý danh
                                      sách lớp và lịch sử làm bài.

  `guide.html`                        Hướng dẫn sử dụng.

  `about.html`                        Giới thiệu sản phẩm và định hướng
                                      dự án.

  `security.html`                     Thông tin về lớp bảo vệ và cơ chế
                                      chống bot/chống gian lận.

  `terms.html`                        Điều khoản sử dụng.

  `support.html`                      Thông tin ủng hộ tự nguyện.

  `feedback.html`                     Khu vực gửi ý tưởng, đánh giá và
                                      phản hồi.

  `style.css`, `mobile.css`,          Giao diện chính, giao diện di động
  `scripts.js`                        và mã điều phối lõi.

  `schools/`                          Dữ liệu danh mục trường học 3 miền
                                      (`north/central/south_school.json`).

  `scripts/`                          Các mô-đun JavaScript được tách
                                      theo chức năng.

  `qc-*.js`                           Các tiện ích hỗ trợ soạn đề, nhập
                                      dữ liệu, xuất đề và trải nghiệm ứng
                                      dụng.

  `geo/`, `geo-*.js`                  Các thành phần tự động tạo hình học
                                      và đồ thị.

  `lang/`                             Các bộ từ điển ngôn ngữ của giao
                                      diện chính.

  `manifest.json`, `sw.js`            Khai báo ứng dụng web cài đặt được
                                      và bộ nhớ đệm ngoại tuyến.

  `robots.txt`, `sitemap.xml`,        Tệp hỗ trợ crawler và hệ thống AI
  `llms.txt`                          đọc mô tả website.

  `README.md`, `LICENSE`              Tài liệu dự án và điều kiện sử dụng
                                      mã nguồn.
  -----------------------------------------------------------------------

Tên tệp và cấu trúc thư mục thực tế có thể thay đổi theo phiên bản triển
khai. Bảng này mô tả vai trò theo hồ sơ dự án, không phải danh sách đóng
gói bất biến.

------------------------------------------------------------------------

## 17. Giới hạn cần biết

Quiz Craft là dự án web cá nhân đang được phát triển. Người dùng nên cân
nhắc các giới hạn sau:

1.  **Chất lượng tách đề phụ thuộc tài liệu:** Word/PDF có bố cục phức
    tạp, bảng nhiều lớp, công thức hiếm hoặc đáp án không được đánh dấu
    rõ có thể cần chỉnh sửa thủ công.
2.  **AI có thể trả kết quả sai:** Dữ liệu JSON từ ChatGPT/Gemini và câu
    trả lời của trợ lý AI tích hợp phải được kiểm tra khi sử dụng cho
    nội dung quan trọng.
3.  **Hình học tự động có phạm vi hỗ trợ:** Một số mô hình nâng cao hoặc
    hình có nhiều mặt cắt có thể cần dựng lại hoặc chèn ảnh từ công cụ
    khác.
4.  **Đồng bộ phụ thuộc kết nối và cấu hình:** Google Drive, Supabase,
    email OTP và các dịch vụ ngoài có thể bị ảnh hưởng bởi mạng, hạn mức
    hoặc cấu hình nhà cung cấp.
5.  **Chức năng trực tuyến cần Internet:** đăng nhập, gửi bài, đồng bộ
    điểm, liên kết trực tuyến và thống kê không thể được xem là ngoại
    tuyến hoàn toàn.
6.  **Chống gian lận không tuyệt đối:** ứng dụng web không kiểm soát
    được toàn bộ thiết bị hoặc hành vi bên ngoài trình duyệt.
7.  **Chức năng xuất:** tài liệu mô tả xuất tệp HTML độc lập, JSON,
    in/lưu PDF A4 và báo cáo `.xls`; không nên mặc định có xuất đề trực
    tiếp thành `.docx`.
8.  **Dự án cá nhân không đồng nghĩa có hỗ trợ 24/7:** thời gian xử lý
    lỗi và phản hồi phụ thuộc nguồn lực phát triển.
9.  **Không nên dùng như lớp bảo vệ duy nhất cho kỳ thi có tính quyết
    định cao:** cần giám sát, quy trình dự phòng và kiểm tra độc lập.

### Khuyến nghị trước khi dùng cho kỳ kiểm tra quan trọng

-   Thử nghiệm với một lớp hoặc nhóm nhỏ trước.
-   Kiểm tra đề trên nhiều thiết bị và trình duyệt.
-   Xuất bản sao HTML/PDF hoặc JSON dự phòng.
-   Kiểm tra quyền truy cập, mật khẩu, thời gian và cách hiển thị đáp
    án.
-   Xác nhận giáo viên nhận được kết quả sau khi học sinh nộp.
-   Có phương án làm bài thay thế nếu mạng hoặc dịch vụ ngoài gặp sự cố.
-   Không đưa dữ liệu cá nhân không cần thiết vào bài thi.

------------------------------------------------------------------------

## 18. Câu hỏi thường gặp

### Quiz Craft có miễn phí không?

Theo chính sách công bố của dự án, Quiz Craft được định hướng miễn phí
và không bắt buộc người dùng đóng góp. Sự ủng hộ là tự nguyện. Chi phí
hạ tầng vẫn có thể tồn tại đối với người phát triển; chính sách này mô
tả cách tiếp cận với người dùng, không có nghĩa mọi nhà cung cấp dịch vụ
đều miễn phí vô hạn.

### Quiz Craft có quảng cáo không?

Dự án công bố định hướng không chèn quảng cáo. Người dùng vẫn nên phân
biệt quảng cáo với các dịch vụ bên thứ ba được gọi để thực hiện chức
năng như thời tiết hoặc xác thực.

### Quiz Craft có AI riêng để tự đọc Word/PDF không?

Không nên hiểu như vậy. Có bộ tách đề chạy trong trình duyệt và có quy
trình dùng ChatGPT/Gemini bên ngoài để chuyển nội dung thành JSON. Trợ
lý AI tích hợp có phạm vi riêng: giải đáp cách sử dụng Quiz Craft, tìm
kiếm Internet để trả lời và tính toán đơn giản.

### Trợ lý AI tích hợp có thể tự thao tác mọi thứ trong Quiz Craft không?

Không. Trợ lý hỗ trợ giải đáp về nền tảng, tìm kiếm thông tin trên
Internet và tính toán đơn giản. Không nên xem đây là công cụ điều khiển
toàn bộ ứng dụng hoặc tự động thay người dùng thực hiện mọi thao tác.

### Tách đề Word/PDF có chính xác tuyệt đối không?

Không. Công cụ có thể nhận diện nhiều cấu trúc và dấu hiệu đáp án, nhưng
vẫn cần kiểm tra bản xem trước, nhất là câu có công thức, bảng hoặc bố
cục phức tạp.

### Nếu đề chưa có đáp án thì sao?

Công cụ có thể vẫn tách nội dung và gắn cảnh báo cho câu chưa xác định
được đáp án. Người biên soạn cần chọn đáp án đúng hoặc bổ sung dữ liệu
trước khi phát hành.

### Có thể xuất đề để học sinh làm khi không có mạng không?

Tệp HTML độc lập có thể làm bài cục bộ khi nội dung cần thiết được đóng
gói đầy đủ. Các chức năng gửi kết quả, đồng bộ và thống kê trực tuyến
vẫn cần kết nối mạng.

### Học sinh dùng iPhone có mở được tệp HTML trong Zalo không?

Một số trình duyệt nội bộ của ứng dụng nhắn tin trên iOS hạn chế chạy
tệp HTML ngoại tuyến. Nên gửi liên kết hoặc mã QR để học sinh mở bằng
Safari.

### Có thể in đề ra giấy không?

Có. Tài liệu dự án mô tả mô-đun in đề và lưu PDF theo khổ A4. Chức năng
này không đồng nghĩa với xuất trực tiếp tệp Word `.docx`.

### Có thể tạo nhiều mã đề không?

Có. Bộ chia mã đề hỗ trợ tạo mã riêng, đồng thời giữ cấu trúc bốn phần
Trắc nghiệm, Đúng/Sai, Trả lời ngắn và Tự luận. Giáo viên nên kiểm tra
từng mã đề và bảng đáp án tương ứng.

### Chống gian lận có ngăn được mọi cách gian lận không?

Không. Hệ thống có thể phát hiện một số trạng thái rời trang hoặc hành
vi bất thường trong trình duyệt, nhưng không thể kiểm soát thiết bị khác
hoặc mọi hoạt động bên ngoài màn hình.

### Đề và dữ liệu được lưu ở đâu?

Dự án và bản nháp có thể được lưu trong bộ nhớ trình duyệt; giáo viên có
thể kết nối Google Drive hoặc xuất JSON để sao lưu. Đề phát hành trực
tuyến và kết quả làm bài có thể dùng backend. Chi tiết phụ thuộc việc
kết nối Drive và cấu hình dịch vụ.

### Xóa dữ liệu trình duyệt có làm mất đề không?

Có thể, nếu đề chỉ được lưu cục bộ và chưa có bản sao trên Drive hoặc
tệp JSON. Hãy sao lưu trước khi xóa dữ liệu trang web hoặc đổi thiết bị.

### Quiz Craft có xuất file Word không?

Có. Trong trình chỉnh sửa & in đề A4, bạn có thể bấm **Tải file Word** để xuất tệp `.doc` (chuẩn MHTML nhúng sẵn hình ảnh sắc nét, giữ nguyên định dạng bảng 4 phương án ngang và hỗ trợ xuất gộp hoặc riêng lẻ nhiều mã đề).

### Quiz Craft có phù hợp với kỳ thi quan trọng không?

Có thể cân nhắc cho luyện tập, kiểm tra thường xuyên hoặc thi thử sau
khi đã thử nghiệm. Với kỳ thi có tính quyết định cao, nên kết hợp giám
sát trực tiếp, xác minh dữ liệu và phương án dự phòng.

### Làm sao báo lỗi hoặc gửi ý tưởng?

Có thể dùng trang Phản hồi hoặc các kênh được công bố trên website. Khi
báo lỗi, hãy mô tả các bước tái hiện, thiết bị/trình duyệt, kết quả mong
đợi và kết quả thực tế. Không gửi mật khẩu hoặc mã OTP.

------------------------------------------------------------------------

## 19. Công nghệ và kiến trúc

### 19.1. Thành phần phía trình duyệt

Theo tài liệu dự án, ứng dụng sử dụng:

-   HTML, CSS và JavaScript.
-   IndexedDB và `localStorage` cho lưu trữ cục bộ.
-   Google Drive API cho các luồng lưu trữ/sao lưu được kết nối.
-   Web Crypto API cho một số thao tác băm/mã hóa phía trình duyệt.
-   `manifest.json` và Service Worker cho khả năng cài đặt PWA và lưu bộ
    nhớ đệm.
-   Các mô-đun JavaScript riêng cho nhập đề, chia mã đề, hình học, in
    PDF và các tiện ích.

### 19.2. Thành phần dịch vụ bên ngoài

  -----------------------------------------------------------------------
  Dịch vụ                             Vai trò được mô tả
  ----------------------------------- -----------------------------------
  Supabase                            Backend dữ liệu, định danh, lượt
                                      làm bài và thống kê trực tuyến.

  Google Apps Script                  Một số tác vụ dịch vụ, tích hợp
                                      Google Drive và luồng email/OTP
                                      theo cấu hình.

  Google Drive                        Lưu trữ đề và bản sao lưu của giáo
                                      viên khi được kết nối.

  Open-Meteo                          Dữ liệu thời tiết cho giao diện tự
                                      động.

  ChatGPT/Gemini                      Công cụ AI bên ngoài được người
                                      dùng tự chọn để tạo JSON.

  Dịch vụ AI tích hợp                 Hỏi đáp về Quiz Craft, tìm kiếm
                                      Internet để trả lời và tính toán
                                      đơn giản.
  -----------------------------------------------------------------------

### 19.3. Kiến trúc backend: phạm vi có thể khẳng định

Tài liệu dự án mô tả mô hình có nhiều cụm Supabase và nhiều trạm Google
Apps Script để phân tải một số tác vụ. README nguồn có nêu sáu cụm
Supabase cùng sáu trạm Apps Script.

Tuy nhiên, các tệp cấu hình triển khai, mã Apps Script đầy đủ,
SQL/schema/RLS và một phần cấu hình máy chủ không nằm đầy đủ trong tài
liệu README. Vì thế:

-   Có thể ghi nhận đây là **kiến trúc được dự án mô tả**.
-   Không nên coi số cụm, hạn mức OTP/ngày, thuật toán phân tải hoặc
    lịch dọn dữ liệu là kết quả kiểm toán độc lập.
-   Không công khai khóa bí mật, token, mật khẩu dịch vụ hoặc thông tin
    cấu hình riêng trong README.

### 19.4. Phiên bản và cập nhật

Các thành phần như Service Worker, bộ tách đề và mô-đun giao diện có thể
thay đổi theo phiên bản. Khi cập nhật mã nguồn:

-   Kiểm tra lại luồng tạo dự án và lưu dữ liệu.
-   Kiểm tra nhập JSON và tách Word/PDF.
-   Kiểm tra phát hành HTML và Link/QR.
-   Kiểm tra gửi bài, chấm điểm và thống kê.
-   Cập nhật phiên bản cache của Service Worker khi thay đổi tài nguyên
    được lưu bộ nhớ đệm.
-   Đồng bộ README, hướng dẫn sử dụng và các trang mô tả tính năng.

------------------------------------------------------------------------

## 20. Định hướng và đóng góp

Quiz Craft được định hướng theo các nguyên tắc:

-   Dễ tiếp cận và hỗ trợ quy trình biên soạn thực tế.
-   Khuyến khích giáo viên và người học tự xây dựng nội dung.
-   Cho phép xuất, sao lưu và tái sử dụng dữ liệu do người dùng tạo.
-   Minh bạch về chức năng, cách lưu dữ liệu và giới hạn kỹ thuật.
-   Tiếp nhận phản hồi để cải thiện sản phẩm.
-   Duy trì mô hình miễn phí theo chính sách công bố; đóng góp là tự
    nguyện.

### Gửi phản hồi hoặc báo lỗi

Người dùng có thể gửi ý tưởng và lỗi qua trang phản hồi của dự án:

<https://hovsu2009.github.io/quiz-craft/feedback.html>

Một báo cáo lỗi hữu ích nên có:

1.  Tên chức năng hoặc trang đang sử dụng.
2.  Các bước tái hiện lỗi.
3.  Trình duyệt và thiết bị.
4.  Kết quả mong đợi và kết quả thực tế.
5.  Ảnh chụp màn hình nếu cần và không chứa dữ liệu riêng tư.

Không gửi mật khẩu, mã OTP, khóa API bí mật hoặc dữ liệu cá nhân của học
sinh trong báo cáo.

### Hợp tác và ủng hộ

Thông tin ủng hộ tự nguyện được công bố tại:

<https://hovsu2009.github.io/quiz-craft/support.html>

Việc ủng hộ không phải điều kiện để mở khóa các chức năng thiết yếu theo
mô hình dự án công bố. Đề xuất hợp tác nên nêu rõ mục tiêu, phạm vi,
phần đóng góp và điều kiện liên quan; việc tiếp nhận phụ thuộc nguồn lực
và định hướng của dự án.

------------------------------------------------------------------------

## 21. Bản quyền

Mã nguồn, giao diện, cấu trúc dữ liệu, tài liệu và các thành phần do dự
án tạo ra được bảo vệ theo điều kiện ghi trong tệp [`LICENSE`](LICENSE).

**Việc công khai repository hoặc README không tự động có nghĩa mã nguồn
được phát hành theo giấy phép mã nguồn mở.** Trước khi sao chép, chỉnh
sửa, phân phối lại, đóng gói lại hoặc sử dụng thương mại, hãy đọc
LICENSE và xin chấp thuận bằng văn bản nếu giấy phép yêu cầu.

Người dùng chịu trách nhiệm bảo đảm có quyền sử dụng đối với câu hỏi,
hình ảnh, âm thanh, video và tài liệu mà mình tải lên hoặc chia sẻ qua
Quiz Craft.

------------------------------------------------------------------------

## 22. Tái cấu trúc addon và kiểm tra cập nhật

Các tiện ích JavaScript được nhóm theo trách nhiệm trong `scripts/addon/`:

```text
scripts/addon/
├── editor/   # Soạn đề, kéo thả toàn trang, tách Word/PDF, cắt ảnh vùng chọn, bộ gõ và từ khóa
├── system/   # Hiệu năng, đa ngôn ngữ, PWA, Drive, in và điều hướng
├── geo/      # Hình học 2D/3D: src TypeScript, dist JavaScript và assets
└── robot/    # Neko-Orb: brain, UI, hành động, tri thức và tìm kiếm
```

### Bốn mức đồ họa

- `low`: ưu tiên thiết bị cấu hình thấp hoặc người dùng bật giảm chuyển động.
- `medium`: mức cân bằng.
- `high`: giữ các hiệu ứng chất lượng cao hiện có.
- `ultra`: mức cao nhất; vào ban đêm mới bổ sung nền sao, tinh vân, hố đen và Mặt trăng. Không dùng ánh sáng chạy theo con trỏ.

Lần đầu mở ứng dụng, `qc-perf-boost.js` ước lượng cấu hình từ số lõi CPU, bộ nhớ thiết bị (nếu trình duyệt cung cấp), loại thiết bị và tùy chọn giảm chuyển động. Người dùng có thể chọn lại trong `#graphicsSelect` trên máy tính hoặc `#graphicsSelectMobile` trên màn hình hẹp; hai bộ chọn luôn đồng bộ. Watchdog quan sát độ trễ luồng chính và có thể hạ một bậc đồ họa khi phát hiện nhiều lần khựng.

### Kho đề mẫu & chia sẻ cộng đồng

Luồng chia sẻ cộng đồng được tách riêng trong `scripts/addon/system/qc-public-share-service.js`: Google Drive của tác giả giữ JSON đề đầy đủ; Supabase `acc6` chỉ giữ metadata và `drive_file_id`. Khi một link mở lỗi, thẻ chỉ bị ẩn cục bộ trên thiết bị đó đến 00:00, không xóa dữ liệu của người khác. GitHub Actions có workflow rà link Drive mỗi đêm và chỉ gỡ thẻ đã xác nhận không còn truy cập được; lỗi quota, timeout và lỗi máy chủ được giữ lại để kiểm tra tiếp.

Cài đặt schema và lịch quét được mô tả tại [`docs/public-share-architecture.md`](docs/public-share-architecture.md). Workflow cần GitHub Actions Secret `QC_SUPABASE_SERVICE_ROLE_KEY`; không đặt khóa quyền cao trong mã trình duyệt. Luồng giao bài/QR `play.html?id=...` vẫn giữ RPC riêng và không bị thay đổi.

### Bộ gõ nội bộ

`qc-vn-ime.js` hỗ trợ bảy lựa chọn: `off`, `telex`, `vni`, `viqr`, `math`, `en` và `ru`. `math` chuyển các toán tử/ký hiệu thông dụng thành ký hiệu toán học; `en` bật spellcheck; `ru` hỗ trợ phiên âm Latinh sang Cyrillic.

### Neko-Orb và hình học

Neko-Orb có lệnh **Soi lỗi đề** để tổng hợp những câu đang được gắn cờ bởi `.is-suspect`, `q.suspect` hoặc `q.missingAnswer`. Đây là rà soát cờ trạng thái, không thay thế bước đọc lại nội dung và đáp án.

Mã nguồn hình học nằm trong `scripts/addon/geo/src/`; các file trình duyệt nằm trong `scripts/addon/geo/dist/`. Sau khi sửa TypeScript, build và chạy kiểm tra bằng các lệnh tại thư mục `scripts/addon/geo/`:

```bash
npx tsc -p tsconfig.json
npx tsc -p tsconfig.tests.json
node test-dist/tests/math-parser.test.js
node test-dist/tests/module-smoke.test.js
npx tsc -p tsconfig.browser-tests.json
```

### Sổ điểm và dữ liệu thống kê

Nút **Thống kê nhanh** tính phổ điểm, xếp hạng lớp/đề và tốc độ nộp bài trực tiếp từ `allHistory`/`allExams` đang có trong bộ nhớ; việc mở bảng này không tự gọi thêm RPC. Phân tích câu hỏi sai cần dữ liệu trả lời theo từng câu trong bản ghi lịch sử. Nếu dữ liệu nguồn không có các trường đó, giao diện phải thông báo chưa đủ dữ liệu thay vì tự suy đoán.

Khi cập nhật tài nguyên runtime, cần kiểm tra đường dẫn `<script>`, `<link>`, import, worker và danh sách `ASSETS` trong `sw.js`; sau đó tăng `CACHE_NAME` để trình duyệt tải bộ tài nguyên mới.

------------------------------------------------------------------------

------------------------------------------------------------------------

## Tài liệu liên quan

  -----------------------------------------------------------------------
  Tài liệu                            Nội dung
  ----------------------------------- -----------------------------------
  [Hướng dẫn sử dụng](guide.html)     Hướng dẫn thao tác và quy trình sử
                                      dụng.

  [Phòng thi trực tuyến](play.html)   Trang mở bài tập qua liên kết/mã
                                      QR.

  [Sổ điểm chi tiết](stats.html)      Quản lý kết quả và danh sách lớp.

  [Giới thiệu](about.html)            Mục tiêu và thông tin dự án.

  [Bảo mật](security.html)            Mô tả các lớp bảo vệ và giới hạn.

  [Điều khoản](terms.html)            Quy định sử dụng dịch vụ.

  [Phản hồi](feedback.html)           Gửi ý tưởng và báo lỗi.

  [Ủng hộ](support.html)              Hình thức đồng hành tự nguyện.

  [Giấy phép](LICENSE)                Điều kiện sử dụng mã nguồn.
  -----------------------------------------------------------------------

------------------------------------------------------------------------

*Quiz Craft --- Học tập · Sáng tạo · Chinh phục.*

## Neko-Orb 2.0

Neko dùng bộ xử lý hội thoại JavaScript có ngữ cảnh, bộ giải toán an toàn, kho kiến thức Quiz Craft và tra cứu Wikipedia/DuckDuckGo; không tải mô hình AI dung lượng lớn, không cần WebGPU hay API key. Bộ nhớ sở thích được lưu cục bộ bằng IndexedDB; khung trò chuyện có thể kéo thả và ghi nhớ vị trí trên thiết bị. Các nút nhập/xuất Neko Passport đã được gỡ khỏi giao diện. Neko không phải mô hình ngôn ngữ tổng quát như ChatGPT: những dạng toán đã hỗ trợ được giải trực tiếp, câu hỏi kiến thức sẽ được thử tra cứu, còn câu hỏi mở hoặc suy luận phức tạp có thể vượt quá khả năng. Xem `NEKO-ORB-2.0.md` để biết chi tiết.

## Cập nhật v28 — Tự xem trước câu hỏi và giới hạn một hình

- Thêm `scripts/addon/geo/qc-editor-live-sync.js`: hiển thị bản xem trước của câu hỏi đang soạn ở đầu danh sách bên phải. Bản xem trước cập nhật theo nội dung nhập; câu hỏi chưa đạt điều kiện hợp lệ được đánh dấu là bản nháp và chưa tính vào đề.
- Thêm `scripts/addon/geo/qc-single-figure-guard.js`: khi câu hỏi đã có hình minh họa, ẩn các nút tạo/chèn hình khác. Muốn thay hình, hãy xóa hình hiện tại trước.
- Đồng bộ hình hình học được tạo vào mô hình câu hỏi ngay sau khi sinh; khi câu hỏi đủ điều kiện, nội dung và hình được lưu vào danh sách bên phải.
- Giữ animation vẽ nét theo đường đi của bút trong bộ dựng hình hình học hiện có. Nhận diện lời mô tả phụ thuộc các mẫu hình học đã hỗ trợ; đây không phải AI tổng quát và không cam kết hiểu mọi mô tả bất kỳ.
- Cache Service Worker được nâng lên `v28`.

## Admin Hub — chỉ dùng cục bộ

`admin.html` không nằm trong gói công khai. Bản Admin Hub riêng cần được chép vào thư mục dự án cục bộ, cùng cấp với `config.js`; trang đọc danh sách cụm Supabase từ cấu hình đó. Trang chặn hostname không phải `localhost`/`127.0.0.1`/`::1`. Không commit hoặc triển khai `admin.html` lên GitHub Pages.

## Bản sửa v29 — hình học và bản xem trước

- Hình tự động có thể được cập nhật tại chỗ khi người dùng sửa mô tả; vẫn chỉ giữ một hình cho mỗi câu hỏi.
- Ảnh tải lên thủ công không bị hệ thống tự ghi đè.
- Bản xem trước bên phải được làm mới khi media thay đổi và sau khi tự lưu câu hỏi.
- Khu vực gợi ý hình tự giãn theo nội dung; phần chèn mô hình 3D thủ công thu gọn mặc định.
- Service Worker cache đã nâng lên `v29`.

## v34 — Phân bổ điểm Đúng/Sai theo thứ tự ưu tiên

- Chỉnh mốc 1/2/3 ý đúng chỉ cập nhật các mốc ở phía sau; các mốc trước đó được giữ nguyên.
- Chỉnh mốc 4 ý đúng sẽ đồng bộ điểm tối đa của loại Đúng/Sai và cân lại phần điểm phía sau.
- Chế độ BGD dùng tỷ lệ 0,1 / 0,25 / 0,5 / 1.
- Chế độ chia đều chia phần tăng thêm theo mỗi ý đúng như nhau (các mốc tích lũy 0,25 / 0,5 / 0,75 / 1 trên điểm tối đa).
- Lựa chọn BGD/Chia đều được lưu cùng cấu hình đề.

## v38 — Sửa nhập Word/PDF và nhận diện đáp án

- Sửa ghép chữ PDF có khoảng cách ký tự bất thường; giữ dấu và khoảng cách từ tốt hơn khi PDF tách text thành từng ký tự.
- Nhận diện đáp án qua màu chữ nổi bật, highlight/shading, gạch chân, dấu sao/dấu kiểm và định dạng riêng trong Word.
- Đọc bảng đáp án cuối đề, đáp án trắc nghiệm tách riêng, đáp án Đúng/Sai a–d và đáp án số phần Trả lời ngắn.
- Khi có nhiều lựa chọn cùng được đánh dấu hoặc không đủ dấu hiệu, câu được để ở trạng thái cần rà soát thay vì tự đoán.
- Thêm Python parser cục bộ tùy chọn (`run_parser.py`, `qc_parser/`, `start_python_parser.bat`). Bộ nhập JavaScript trong trình duyệt vẫn hoạt động độc lập, không cần cài Python. Xem `IMPORT-FIX-v38.md`.
- Sửa phản hồi CORS preflight của Python parser và nâng cache Service Worker lên `v38`.

## v40 — Kéo thả toàn trang, bổ sung đáp án linh hoạt & cắt ảnh thông minh

- Thêm kéo thả tệp toàn màn hình (`qc-global-file-drop.js`): thả `.pdf`/`.docx`/`.json` ở bất kỳ vị trí nào để tự động mở đúng khu vực nhập, kèm nút **Xóa** dọn sạch danh sách câu chờ.
- Hộp thoại bổ sung đáp án khi đề thiếu khóa đáp án (`qc-offline-solver.js`): hỗ trợ nhập dính liền (`1A2B3C`), chuỗi không đánh số (`ABABAB`), Đúng/Sai (`Đ-S-Đ-S`), Trả lời ngắn và tự động bỏ qua đáp án thừa.
- Trình cắt & tinh chỉnh ảnh từ PDF/Word (`qc-crop-pro-addon.js` + `qc-crop-memory.js`): nhận diện nhanh 1 chạm theo khung bảng/hình khi rê chuột, giữ `Ctrl` để cộng vùng (kể cả xuyên trang), giữ `Alt` để trừ vùng, tự xếp ngang hàng các phương án cùng dòng và ghi nhớ tệp nguồn theo dự án bằng IndexedDB.
- Tách toàn bộ mã JavaScript nội tuyến khỏi `index.html` sang `scripts.js` và đồng bộ cache Service Worker lên `v40`.

## Cập nhật v45 — Xuất Word A4 nhiều mã đề, Tự chia điểm & Tối ưu đồng bộ Drive

- Nâng cấp trình xuất & in giấy A4 (`qc-print-a4.js`): hỗ trợ tải file Word (`.doc` chuẩn MHTML nhúng ảnh giữ đúng tỉ lệ), chọn phông/cỡ chữ, ẩn mặc định bảng đáp án & lời giải, và hộp thoại **Tạo nhiều đề nhanh** (xuất gộp 1 file hoặc tải riêng lẻ từng mã đề).
- Thêm công cụ chỉnh kích thước ảnh trực tiếp trên trang A4 (Tổng thể %, Ngang, Cao, Tỉ lệ gốc) và tự động đồng bộ kích thước riêng của từng câu sang mọi mã đề.
- Thêm chọn nhanh thang điểm (`10`, `20`, `100`) và nút **Tự chia điểm** (`qc-scale-auto-split.js`) tự động tính điểm khớp chuẩn với số câu thi hoặc số câu rút ra từ kho.
- Tối ưu phát hành Link & Mã QR (`qc-background-link-sync.js`): đối chiếu 95% nội dung từ bản cũ, nén ảnh WebP nhàn rỗi, lưu nội dung đề lên Google Drive cá nhân (mở quyền đọc cho tệp phát hành) và chỉ lưu mã định tuyến siêu nhẹ trên Supabase kèm thanh tiến trình `%`.

## Cập nhật v46 — Nhập đáp án nhanh tương tác, Góc học tập (Study) & Tối ưu giao diện di động

- **Bảng Nhập & Sửa đáp án nhanh tương tác (`qc-quick-answer-import.js`):** Hiển thị ma trận câu hỏi theo từng phần (Trắc nghiệm, Đúng/Sai, Trả lời ngắn) với hiệu ứng bung mở và trượt nền mượt mà; hỗ trợ cọ chấm nhanh 1 chạm, bộ đếm phân bố đáp án `A/B/C/D`, soi sáng đỏ các câu trùng đáp án, giữ phím `Ctrl` để kéo chuột tô nhanh, nhập bàn phím tuần tự kiểu Excel (`A–D` / `1–4` / `Enter`, `Shift + 1/2` cho Đúng/Sai) và lịch sử Hoàn tác/Làm lại (`Ctrl + Z`, `Ctrl + Shift + Z`, `Ctrl + Y`).
- **Quản lý và lọc xóa dự án (`02-projects-and-teachers.js`):** Bổ sung thanh tìm kiếm nhanh theo tên đề/mã lớp và bộ lọc theo lượt thi trong hộp thoại Xóa dự án, kèm hiệu ứng thu gọn/mở rộng mượt cho các nhóm dự án cục bộ và đám mây.
- **Tối ưu giao diện điện thoại (`mobile.css`, `qc-mobile-app.js`):** Sắp xếp lại lưới công cụ mở rộng cân đối 2 cột, ẩn trình phát nhạc nền trên màn hình hẹp để tăng không gian soạn đề, và tự động khôi phục trạng thái thanh điều hướng đáy khi đóng hộp thoại tài khoản.
- **Phân hệ Góc học tập (`study.html`, `scripts/study/`):**
  - **Danh mục trường học 4 cấp (`qc-school-directory.js`):** Tự động tải dữ liệu trường học 3 miền (`schools/*.json`, schema `2.0.0`) theo luồng chọn tuần tự `Tỉnh/Thành phố → Quận/Huyện → Phường/Xã → Trường học`.
  - **Tạo lộ trình học tập từ Prompt AI (`qc-study-roadmap-prompt.js`, `qc-student-creator.js`):** Cung cấp bộ prompt chuẩn quy tắc ký hiệu Quiz Craft để học sinh tạo lộ trình nhiều chặng qua ChatGPT/Gemini bên ngoài và kéo thả/nhập tệp `.json` trực tiếp lên bản đồ học tập.
  - **Bảng xếp hạng thực tế & Thẻ thành tích (`qc-study-hub.js`):** Loại bỏ dữ liệu mẫu ảo trên bảng xếp hạng; bổ sung chức năng tải ảnh Thẻ thành tích (PNG) và chia sẻ liên kết so tài bạn bè.
- Nâng cấp Service Worker cache lên `v46` và đồng bộ cấu trúc tài nguyên mới.

## Nhật ký sửa lỗi — 28/12/2026


### Thay đổi trong bản rà soát tiếp theo

- Thêm liên kết **Lộ trình học tập** vào điều hướng chính của `index.html`, trỏ đến `./study.html`.
- Bỏ liên kết `Study` trùng ở footer của `index.html`.
- Tích hợp `ui-polish.css` vào trang chính để các nút sao chép dùng màu trung tính đã định nghĩa.
- Tích hợp `study-polish.css` và `scripts/study/qc-study-enhancements.js` vào `study.html`; trước đó hai tài nguyên này có trong thư mục nhưng chưa được trang Study nạp.
- Đảm bảo các tài nguyên Study mới được Service Worker precache.

### Kiểm tra đã thực hiện

- `node --check` cho 108 tệp JavaScript: không có lỗi cú pháp.
- Phân tích cú pháp Python cho 6 tệp: không có lỗi.
- Kiểm tra 14 trang HTML: không có ID trùng.
- Kiểm tra 138 mục precache của Service Worker: không thiếu tệp.
- Kiểm tra liên kết nội bộ HTML: còn một tham chiếu thiếu trong trang smoke-test cũ `scripts/addon/geo/tests/browser-smoke.html` đến `../test-browser/browser-smoke.js`; đây là tài nguyên test, không phải luồng trang chính.

### Giới hạn cần biết

- Chưa chạy được kiểm thử trình duyệt end-to-end vì môi trường hiện tại không có executable Chromium/Firefox/WebKit đã cài. Không tuyên bố đã xác nhận thao tác UI trên trình duyệt thật.
- Không có quyền truy cập project Supabase, Google OAuth, Google Drive hoặc tài khoản người dùng; các luồng xác thực, upload, RLS và đồng bộ cloud cần kiểm thử trên project triển khai.
- Không đưa khóa bí mật hoặc thông tin đăng nhập của tài khoản khác vào mã nguồn. Nếu cần dùng project Supabase khác, chủ sở hữu cần cung cấp URL/anon key công khai và tự chạy migration trên đúng project.


## Bản vá kiểm tra cuối tháng 12/2026

- Flashcard Study: vuốt trái để đưa thẻ vào nhóm **Chưa chắc lắm**, vuốt phải để đánh dấu **Đã chắc chắn**. Có phản hồi nền theo hướng kéo và animation thẻ bay khi vượt ngưỡng. `ArrowLeft`/`ArrowRight` chỉ điều hướng thẻ trước/sau; không ghi nhận phân loại.
- Study không còn tự tạo các chặng demo khi chưa có đề thực tế. Trang vẫn mở bình thường và hiển thị trạng thái trống cùng lối tạo/nhập lộ trình.
- Lưu đề chia sẻ: nội dung đề được tải lên Google Drive trước; Supabase chỉ nhận mã tệp Drive cùng metadata/tham chiếu. Nếu Drive hoặc quyền đọc công khai thất bại, luồng lưu dừng với thông báo lỗi, không fallback lưu payload đề lên Supabase.
- Các dữ liệu nghiệp vụ riêng như tài khoản, lịch sử, điểm số và bản ghi trạng thái cấm/mở khóa vẫn sử dụng Supabase theo các luồng hiện có.
- Link điều hướng chính “Lộ trình học tập” trên `index.html` tiếp tục trỏ trực tiếp tới `./study.html`.
