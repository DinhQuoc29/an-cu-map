# Tiến độ và lộ trình An Cư Map

Cập nhật: 11/12/2026. Các tỷ lệ là ước lượng theo phạm vi ngày 03/12/2026, trước khi bổ sung danh sách nhà và gỡ điểm tín hiệu ngập. **Toàn dự án khoảng 70–75% (mốc báo cáo 75%)**; phần tính năng MVP đã viết khoảng **85%**,
nhưng mức sẵn sàng cho một pilot công khai còn thấp hơn vì dữ liệu ngập và mô hình chưa
được kiểm chứng đủ.

## Tình trạng theo giai đoạn

| Giai đoạn | Ước lượng | Đã có | Còn thiếu để chốt |
| --- | ---: | --- | --- |
| Nền tảng | 100% | Spring Boot, PostGIS/Flyway, Compose, Valhalla, kiểm tra health; file Compose mặc định bind cổng vào loopback | Kiểm tra runtime sau mỗi lần cập nhật cấu hình |
| MVP Hà Nội | 85% | Bản đồ, tìm địa chỉ, báo cáo vị trí, tiện ích, chất lượng không khí, routing; gợi ý tìm kiếm hỗ trợ bàn phím; bảng báo cáo chia mục, có thể thu gọn/mở rộng trên điện thoại và xem bản đồ đồng thời; biểu tượng ngập lịch sử/cộng đồng và tiện ích cây xăng; đã đạt mốc tối thiểu 50 điểm ngập lịch sử có nguồn; importer kiểm tra schema và metadata cả dòng đã duyệt lẫn dòng chờ | Nghiệm thu với người dùng; xử lý 6 mục chờ khi có căn cứ đủ cụ thể |
| Tính năng giai đoạn 2 | 90% | Báo cáo ngập cộng đồng có giới hạn theo IP, xác nhận chéo và hết hạn; so sánh vị trí, isochrone | Pilot để kiểm tra hiểu đúng độ tin cậy, lạm dụng báo cáo, IP người dùng qua reverse proxy và hành vi trên điện thoại |
| Nhà đang cân nhắc | Đã triển khai | Lưu vị trí, giá, ghi chú và trạng thái trên trình duyệt. Mở lại báo cáo, sửa, xóa và so sánh tối đa ba vị trí | Nghiệm thu luồng lưu, mở lại và so sánh trên desktop và điện thoại |
| Cảnh báo mưa và thông tin ngập | Đang thử nghiệm | Cảnh báo theo ngưỡng mưa, địa hình, lịch sử và báo cáo cộng đồng còn hiệu lực. Đã gỡ điểm tổng hợp 0–100 khỏi giao diện và API | Chưa có đối chứng và chuỗi quan trắc đủ mô tả để đánh giá ngưỡng |
| Vận hành pilot | 60% | Có Compose profile, health check, mặc định bind loopback, script backup/restore và helper đăng ký Task Scheduler; backend backup đã khôi phục thành công vào service staging PostgreSQL 18.7/PostGIS 3.7 trên volume mới `pgdata18_stage`, không publish cổng host. Đã xác nhận Flyway v7 và 59 điểm ngập lịch sử đã duyệt. Cổng Compose DB bind `127.0.0.1:5434` | Chưa chuyển backend sang staging hoặc thống nhất nguồn DB; service PostgreSQL Windows còn `listen_addresses='*'` (pg_hba hiện chỉ cho loopback) và chưa có quyền restart để đổi listener. Chưa đăng ký lịch backup trên máy pilot, chưa có kho lưu trữ ngoài máy, HTTPS hoặc môi trường được giám sát |

Mốc dữ liệu hiện tại là 65 ghi nhận: 59 đã định vị/đối chiếu, 6 còn chờ. Hai mươi lăm
ghi nhận từ danh sách 65 điểm ngập ngày 30/9/2025 đã được thêm; nguồn không ghi độ sâu
theo từng điểm nên các dòng này để trống `depth_cm`. Hai vị trí ngày 10/9/2026 và mười bốn
vị trí ngày 17/9/2026 cũng được định vị theo báo cáo/bài báo và đối chiếu OSM. Xem
[quy trình và nguồn dữ liệu](../data/flood_history/README.md).
Trong 59 điểm đã duyệt, 47 điểm nằm trong cùng một ô mưa 0,1° và tổng cộng chỉ 4/48 ô
có dữ liệu ngập lịch sử; các ô không có điểm ghi nhận không được xem là điểm đối chứng.
Chi tiết tại [đối chiếu mô hình](flood-model-backtest.md).

## Việc nên làm tiếp theo

1. **Chốt MVP và kiểm tra với người dùng.** Mốc tối thiểu 50 ghi nhận có nguồn đã đạt.
   Đã rà lại 6 vị trí còn chờ qua bài báo và ảnh nguồn. [Dân Trí](https://dantri.com.vn/thoi-su/duong-pho-ha-noi-ngap-hang-loat-sau-tran-mua-lon-20240813201532585.htm)
   xác nhận HSDC liệt kê ba phố Nguyễn Khuyến, Tông Đản, Huỳnh Thúc Kháng trong trận mưa
   13/8/2024; [Kế hoạch 138/KH-UBND](https://thuvienphapluat.vn/van-ban/Xay-dung-Do-thi/Ke-hoach-138-KH-UBND-2024-bao-dam-thoat-nuoc-chong-ung-ngap-khu-vuc-noi-thanh-mua-mua-Ha-Noi-608967.aspx)
   nêu điểm có nguy cơ trước THCS Lý Thường Kiệt nhưng không xác nhận đoạn đó ngập hôm ấy.
   Chưa có đủ căn cứ để đặt tọa độ đại diện cho sáu dòng nên tiếp tục giữ chúng ngoài bản đồ.
   Bước kế tiếp là nghiệm thu với người dùng các luồng
   tìm kiếm, lưu và mở lại danh sách nhà, so sánh vị trí, tuyến đi và lỗi dịch vụ trên điện thoại.
2. **Kiểm chứng và nâng độ phân giải tín hiệu mưa.** Ba chẩn đoán cho các sự kiện 30/9/2025,
   13/8/2024 và 16–17/9/2026 cho thấy chuỗi dự báo lưu trữ không vượt ngưỡng tại các mốc
   được đối chiếu; 9 vị trí năm 2024 cùng nằm trong một ô mưa và 14 vị trí năm 2026 nằm trong
   ba ô. Các số đo HSDC được công bố thiếu tọa độ trạm và khoảng tích lũy riêng, nên đây là
   dấu hiệu cần điều tra, chưa đủ để kết luận mô hình bỏ sót ngập hay hiệu chỉnh ngưỡng. Điều kiện để đánh giá ngưỡng cảnh báo:
   có chuỗi quan trắc được phép dùng với tọa độ, thời gian và khoảng tích lũy rõ ràng; có điểm
   ngập lẫn điểm đối chứng; chạy backtest theo giờ trên nhiều sự kiện và ghi nhận sai số/độ phủ.
   Giữ nhãn “thử nghiệm”; xem [kết quả sơ bộ](flood-model-backtest.md).
3. **Bổ sung dữ liệu hiện trạng có cấu trúc.** Bắt đầu từ bộ dữ liệu mở về điểm ngập đô thị được liệt kê
   tại dòng 129 Phụ lục 1 của QĐ 5695/QĐ-UBND (API/JSON, cập nhật khi có biến động): thử lại endpoint,
   tìm `dataset_code`, schema/payload, điều khoản và xác nhận có bản ghi thực tế. DNS của hostname API
   chưa phân giải trong lần kiểm tra 02/12/2026; nếu còn lỗi, xin Sở Khoa học và Công nghệ, đơn vị vận hành
   Cổng dữ liệu, hướng dẫn truy cập. API metadata của danh mục hiện tìm được bảng `bhdb_ts_ranh_thoat_nuoc`
   của Sở Xây dựng với trường hình học; chỉ xem đây là lớp hạ tầng tiềm năng cho tới khi xác minh quyền lấy
   bản ghi và điều khoản. Song song, hỏi HSDC về bộ dữ liệu mưa/mực nước/ngập dùng chung ở dòng 95 Phụ lục 2
   và quy trình được phép chia sẻ ra ngoài cơ quan; cần mã trạm, tọa độ, thời điểm, khoảng tích lũy, độ sâu
   và chu kỳ cập nhật. Không coi dữ liệu dùng chung là dữ liệu công khai.
   Mẫu yêu cầu truy cập cho HSDC và Sở Khoa học và Công nghệ đã được soạn trong
   [ghi chú nguồn dữ liệu](../data/flood_history/README.md); chưa gửi.
   Open API iHanoi hiện chỉ liệt kê quản lý MiniApp. Trang mưa HSDC hiển thị số đo qua ảnh nên chưa
   dùng làm đầu vào backtest. Xem [ghi chú nguồn và API](../data/flood_history/README.md). Giữ cảnh báo mưa ở phạm vi thử nghiệm cho tới khi xác minh được nguồn, điều khoản và schema.
4. **Mở pilot có theo dõi.** Chọn nơi triển khai, thống nhất database backend với Compose, cấu hình
   geocoder phù hợp lượng truy cập, bật giám sát lỗi/độ sẵn sàng, lên lịch backup và cấu hình kho
   lưu trữ ngoài máy. Diễn tập khôi phục đã thành công; vẫn cần kiểm tra lại sau khi chọn môi trường
   pilot và có hướng dẫn xử lý sự cố trước khi mời người dùng ngoài nhóm phát triển. Xem
   [runbook pilot](pilot-runbook.md).

Chỉ mở rộng khỏi Hà Nội sau khi nghiệm thu MVP và có quy trình cập nhật dữ liệu ổn định.
