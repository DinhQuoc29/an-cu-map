# Kế hoạch báo cáo đồ án An Cư Map

Lập ngày 19/12/2026. Phương án cho một người với khoảng 8 giờ làm việc còn lại. Dự kiến 20–24 trang nội dung và 10 phút trình bày gồm 7 phút nói, 3 phút demo. Điều chỉnh theo mẫu và thời lượng của trường nếu có.

**Tên đề tài đề xuất** — Xây dựng ứng dụng bản đồ hỗ trợ tìm kiếm và đánh giá vị trí nhà thuê tại Hà Nội.

**Câu hỏi xuyên suốt** — Với ngân sách dưới 4,5 triệu đồng/tháng, người thuê nên chọn căn nào nếu muốn đi học thuận tiện và có đủ tiện ích gần nhà?

Chọn hai tin A và B cùng loại, cùng đơn vị giá, có sự khác biệt thấy được về giá, thời gian đi hoặc tiện ích. Dùng đúng hai căn, một điểm đến và một phương tiện trong báo cáo, slide và demo. Cuối bài, đưa ra lựa chọn theo ưu tiên của người thuê và giải thích khi nào lựa chọn đó sẽ thay đổi.

## 1. Lịch thực hiện

| Thời gian từ lúc bắt đầu | Công việc | Hoàn thành khi |
|---|---|---|
| 0:00–0:45 | Kiểm tra mẫu của trường, mở bản demo, kiểm tra `/api/health`, thử tìm nhà, chọn A/B và điểm đến. Chạy lại các kiểm tra còn vướng nếu môi trường cho phép. | Có dàn mục, hai tin dùng được và ghi chú trạng thái dịch vụ. Nếu hệ thống chưa lên sau 20 phút, chuyển sang sơ đồ và quay lại trước lúc chụp ảnh. |
| 0:45–1:45 | Đi hết luồng, chụp ảnh, điền bảng A/B, lưu kết quả kiểm thử và quay một lượt dự phòng. | Các con số đều có ảnh hoặc log đối chiếu. |
| 1:45–3:15 | Vẽ sơ đồ kiến trúc, mô hình dữ liệu và luồng tìm nhà. Viết chương 2–3. | Giải thích được dữ liệu đến từ đâu và cách tính từng loại điểm. |
| 3:15–5:15 | Viết chương 4–5 từ ảnh và số liệu, sau đó viết chương 1, kết luận và tóm tắt. | Có bản thảo trọn vẹn, kết luận trả lời câu hỏi mở đầu. |
| 5:15–6:15 | Làm 9 slide từ sơ đồ, ảnh và bảng đã có. | Mỗi slide có một ý chính, đọc được khi trình chiếu. |
| 6:15–7:15 | Chạy thử có bấm giờ hai lần, một lần trực tiếp và một lần dùng video. | Nói và demo trong thời lượng cho phép, chuyển được sang bản dự phòng. |
| 7:15–8:00 | Soát số liệu, nguồn, mục lục, chú thích, xuất PDF và mở thử toàn bộ tệp ở chế độ ngoại tuyến. | Có bản nộp và bản sao dự phòng. |

Nếu chỉ còn 4 giờ, dành 45 phút lấy minh chứng, 2 giờ viết theo mẫu trường, 45 phút làm slide và 30 phút tập demo, xuất tệp. Giữ kiến trúc, bảng A/B và kiểm thử. Đưa mô tả API, giao diện quản lý tin và chi tiết cài đặt xuống phụ lục nếu cần.

## 2. Dàn ý báo cáo viết

| Phần | Trang | Nội dung và minh chứng |
|---|---:|---|
| 1. Đặt vấn đề | 2 | Mở bằng tình huống chọn A/B. Nêu mục tiêu, hai nhóm người dùng là người tìm nhà và người đăng tin, phạm vi Hà Nội, tiêu chí đánh giá. |
| 2. Phân tích yêu cầu và dữ liệu | 3–4 | Sơ đồ ca sử dụng cho tìm, đánh giá, lưu, so sánh và quản lý tin. Lập bảng nguồn dữ liệu, đơn vị, thời điểm cập nhật, độ phủ và hạn chế. |
| 3. Thiết kế hệ thống | 5–6 | Kiến trúc, mô hình dữ liệu, luồng tìm nhà. Giải thích truy vấn địa lý, tính điểm tiện ích, lọc điều kiện bắt buộc, xếp hạng và xử lý khi thiếu dữ liệu. |
| 4. Cài đặt và kết quả | 5–6 | Minh họa theo hành trình người thuê. Mỗi ảnh kèm thao tác, kết quả và ý nghĩa. Dùng bảng A/B để giải thích lựa chọn. Dành một mục ngắn cho đăng, sửa, ẩn tin và quyền chủ tin. |
| 5. Kiểm thử và đánh giá | 4–5 | Môi trường, ngày chạy, dữ liệu mẫu, bảng kiểm thử, kết quả thực tế, ca lỗi và hạn chế. Tách kiểm thử tự động, dùng thử và chất lượng dữ liệu. |
| Kết luận và hướng phát triển | 1 | Trả lời câu hỏi A/B, nêu đóng góp đã minh chứng, ưu tiên kiểm thử người dùng và mở rộng dữ liệu kiểm chứng ngập. |

Phần đầu gồm bìa, thông tin sinh viên và giảng viên, tóm tắt, mục lục, danh mục hình và bảng theo mẫu trường. Phần cuối gồm tài liệu tham khảo, hướng dẫn chạy và phụ lục kiểm thử. Ghi rõ nguồn của dữ liệu, bản đồ và hình tự chụp ngay dưới hình hoặc bảng.

### Ba hình kỹ thuật nên chuẩn bị

1. **Kiến trúc.** React, TypeScript và MapLibre ở trình duyệt gọi API Spring Boot. Backend dùng PostgreSQL/PostGIS, Photon cho địa chỉ, Valhalla cho tuyến đi, Open-Meteo cho môi trường và Ollama cho truy vấn tự nhiên. Ghi rõ danh sách nhà đã lưu nằm trên trình duyệt. Đối chiếu [README](../README.md) và [cấu hình triển khai](../docker-compose.yml).
2. **Mô hình dữ liệu.** Vẽ quan hệ một–nhiều từ `rental_account` đến `rental_listing`, từ `rental_listing` đến `rental_photo`. Đặt `amenity` và `flood_point` bên cạnh, chú thích ghép theo khoảng cách tọa độ. Đối chiếu [các migration](../backend/src/main/resources/db/migration/), đặc biệt V8–V12.
3. **Luồng tìm nhà.** Câu hỏi → tiêu chí có cấu trúc → kiểm tra tiêu chí → lọc tin khả dụng → tính khoảng cách hoặc tuyến khi cần → xếp hạng → hiển thị lý do. Vẽ thêm nhánh tìm cơ bản khi Ollama không sẵn sàng. Xem [mã trợ lý](../backend/src/main/java/vn/ancu/rental/assistant/).

### Hai cách tính cần giải thích khi bảo vệ

- [Điểm tiếp cận tiện ích](../backend/src/main/java/vn/ancu/amenity/AmenityService.java) dùng khoảng cách địa lý tới điểm gần nhất của sáu nhóm trong bán kính 2 km. Mỗi nhóm đóng góp `max(0, 1 − d/2000)` với d tính bằng mét. Nhóm thiếu đóng góp 0. Lấy trung bình sáu nhóm, nhân 100 và làm tròn. Khi thiếu cả sáu nhóm, API trả điểm trống. Ví dụ, trường cách 500 m đóng góp 0,75 cho nhóm trường học.
- [Điểm phù hợp tin thuê](../backend/src/main/java/vn/ancu/rental/assistant/RentalRankingService.java) xếp hạng tương đối trong tập tin sau lọc. Trọng số gốc gồm giá 35, di chuyển 30, diện tích 15, tiện ích 15, đặc điểm căn nhà 5. Chỉ dùng tiêu chí áp dụng được, nhân đôi trọng số được ưu tiên rồi chia theo tổng trọng số đang dùng. Lịch sử ngập hiển thị riêng. Bảng so sánh nhà đã lưu đánh dấu lợi thế theo từng dòng, xem [CompareSheet](../frontend/src/components/report/CompareSheet.tsx).

## 3. Bộ minh chứng dùng chung

Chụp ảnh ngang, ẩn thông tin liên hệ thật. Lưu theo thứ tự sử dụng trong bài.

| Ảnh | Cần nhìn thấy | Nơi dùng |
|---|---|---|
| 01-tim-nha | Câu hỏi, thẻ ngân sách, chế độ AI hoặc tìm cơ bản, nhãn tin mẫu | Chương 4, slide 5 |
| 02-bao-cao | Vị trí A, tiện ích gần nhất và điểm tiếp cận | Chương 4, slide 6 |
| 03-di-chuyen | Điểm đến, phương tiện, quãng đường và thời gian | Chương 4, slide 6 |
| 04-so-sanh | Tên A/B, giá tháng, thời gian và điểm tiện ích trên cùng bảng | Chương 4, slide 7 |
| 05-kiem-thu | Tổng kết test kèm thời điểm hoặc ảnh luồng lỗi và thử lại | Chương 5, slide 8 |
| 06-quan-ly | Tin của tôi và trạng thái đã cho thuê trên tài khoản thử | Chương 4 hoặc phụ lục |

### Bảng kết quả để điền sau khi chạy

Ghi ngày giờ, loại dữ liệu, điểm đến và phương tiện phía trên bảng. Dấu “—” dưới đây là chỗ chờ điền. Khi thiếu dữ liệu thực tế, ghi “chưa có dữ liệu”.

| Tiêu chí | Căn A | Căn B | Cách diễn giải |
|---|---|---|---|
| Giá thuê (đồng/tháng) | — | — | Cùng kỳ thanh toán, kiểm tra điều kiện dưới 4,5 triệu |
| Diện tích (m²) | — | — | Lấy từ tin gốc |
| Thời gian (phút) và quãng đường (km) | — | — | Cùng điểm đến và phương tiện, chưa tính ùn tắc |
| Điểm tiện ích (/100) | — | — | Nêu thêm một khoảng cách cụ thể để giải thích |
| PM2.5 trung bình 365 ngày (µg/m³) | — | — | Ghi kỳ dữ liệu, hai căn có thể cùng ô mô hình |
| Ghi nhận ngập lịch sử | — | — | Ghi phạm vi tra cứu. Thiếu ghi nhận vẫn có thể xảy ra ngập |

Kết bài bằng chênh lệch cụ thể. Nếu A rẻ hơn nhưng xa hơn, tính tiền thuê tiết kiệm mỗi tháng và số phút đi thêm mỗi lượt. Nếu các chỉ số bằng nhau, chỉ ra yếu tố còn lại giúp quyết định.

### Các ca cần ghi nhận

| Ca | Thao tác và tiêu chí đạt | Thực tế / minh chứng |
|---|---|---|
| T1 | Tìm “Phòng trọ dưới 4,5 triệu”. Kiểm tra loại và giá của từng kết quả hiển thị, kể cả mốc bằng 4,5 triệu nếu có. | Chờ chạy |
| T2 | Gửi tiếp “Trên 25 m²”. Giữ bộ lọc cũ và kiểm tra điều kiện diện tích lớn hơn 25. | Chờ chạy |
| T3 | Lưu A/B, tải lại, chọn so sánh cùng điểm đến và phương tiện. Đối chiếu giá và tuyến với báo cáo riêng. | Chờ chạy |
| T4 | Đăng tin thử, chỉnh giá, đánh dấu đã cho thuê. Kiểm tra danh sách công khai sau khi tải lại. | Chờ chạy |
| T5 | Kiểm tra chế độ tìm cơ bản khi Ollama vắng mặt. Ghi rõ chế độ hiển thị và điều kiện tìm được giữ. | Chờ chạy |
| T6 | Thử lỗi một nguồn dữ liệu trong môi trường kiểm thử. Kiểm tra thông báo, các thẻ khác và thao tác thử lại. | Chờ chạy |

Nếu có người dùng thử, nhờ họ tự tìm và so sánh hai căn trên điện thoại. Ghi thời gian, bước cần trợ giúp và nhận xét. Ghi số người tham gia thực tế. Xem [checklist nghiệm thu](mvp-validation.md).

**Mốc tham khảo ngày 18/12/2026** — 31 test frontend đạt, lint và build đạt. Backend có 28 test đạt, lớp tích hợp bị chặn khi khởi tạo Docker. Python có 4/5 test đạt, một ca dữ liệu chờ duyệt còn giữ thông tin định vị. Ghi ngày và kết quả mới nếu chạy lại. Không dùng số test làm tỷ lệ chính xác của trợ lý.

**Phạm vi dữ liệu** — Kiểm tra CSV ngày 18/12 cho thấy 59 ghi nhận đã duyệt và 6 chờ định vị. [Script tạo tin](../data/scripts/seed_rentals.py) hỗ trợ 300 tin mô phỏng, cần xác nhận số tin thực có trong môi trường trình diễn. [Đối chiếu ngập](flood-model-backtest.md) cho thấy dữ liệu lịch sử tập trung trong 4/48 ô mưa. Cảnh báo theo ngưỡng còn thử nghiệm, chưa đủ đối chứng để công bố xác suất ngập.

## 4. Kịch bản 9 slide và demo

| Slide | Thời gian nói | Nội dung chính |
|---|---:|---|
| 1 | 20 giây | Tên đồ án và câu hỏi chọn nhà với ngân sách 4,5 triệu |
| 2 | 35 giây | Người thuê cần cân nhắc tiền thuê, thời gian đi và môi trường sống |
| 3 | 40 giây | Phạm vi Hà Nội, nguồn và độ phủ dữ liệu, nhãn tin mô phỏng |
| 4 | 50 giây | Sơ đồ kiến trúc, lần theo một yêu cầu từ bản đồ tới backend |
| 5 | 55 giây | Câu hỏi chuyển thành bộ lọc thế nào và backend xếp hạng ra sao |
| 6 | 45 giây | Báo cáo một vị trí, ví dụ cách tính điểm tiện ích và thời gian đi |
| 7 | 60 giây | Bảng A/B, chênh lệch thực tế và lựa chọn theo ưu tiên. Chuyển sang demo ngay sau slide này. |
| 8 | 65 giây | Kết quả kiểm thử, ca chưa đạt, giới hạn dữ liệu và khả năng hoạt động khi dịch vụ lỗi |
| 9 | 50 giây | Trả lời câu hỏi đầu bài, đóng góp, hai hướng phát triển và mời đặt câu hỏi |

### Demo trực tiếp trong 3 phút

| Mốc | Thao tác | Điều người xem cần thấy |
|---|---|---|
| 0:00–0:40 | Mở Nhà cho thuê, nhập câu hỏi T1, chỉ vào thẻ điều kiện và nhãn tin mẫu. | Cách kiểm tra hệ thống hiểu đúng yêu cầu. |
| 0:40–1:25 | Mở A, lưu vị trí, mở báo cáo, xem một tiện ích và tuyến đến trường đã thử trước. | Khoảng cách địa lý và thời gian theo đường đi là hai đại lượng khác nhau. |
| 1:25–2:30 | Mở Nhà đã lưu với B đã chuẩn bị sẵn, chọn A/B, đặt cùng điểm đến và phương tiện. | So sánh giá và số phút đi trên cùng một màn hình. |
| 2:30–3:00 | Chốt lựa chọn theo ưu tiên. Nêu một giới hạn có thể ảnh hưởng quyết định. | Người xem hiểu vì sao chọn A hoặc B. |

Trước buổi bảo vệ, mở đúng trình duyệt đã lưu B, thử dịch vụ địa chỉ, bản đồ, tuyến và trợ lý. Nếu chờ quá 10 giây, chuyển sang kết quả chuẩn bị sẵn hoặc video và nói rõ đây là bản ghi. Nếu dùng tìm cơ bản, chỉ rõ chế độ trên màn hình. Giữ ảnh 04 trong slide để vẫn kết luận được khi mất mạng.

## 5. Kiểm tra trước khi nộp

- [ ] Báo cáo có bản chỉnh sửa và PDF, mục lục đúng trang, hình bảng đánh số, đơn vị và nguồn đầy đủ.
- [ ] Slide có bản trình chiếu và PDF. Tên A/B, giá, thời gian đi và số liệu kiểm thử thống nhất với báo cáo.
- [ ] Video MP4 và ảnh dự phòng mở được ngoại tuyến. Đã thử chuyển từ slide 7 sang demo rồi quay lại slide 8.
- [ ] Chuẩn bị trả lời vì sao dùng PostGIS, vì sao hai nhà có thể cùng AQI, AI làm phần nào, trọng số thay đổi ra sao và vì sao không thể kết luận một địa chỉ an toàn trước ngập.
