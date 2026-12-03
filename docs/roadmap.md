# Tiến độ và lộ trình An Cư Map

Cập nhật: 03/12/2026. Đây là ước lượng theo phạm vi roadmap hiện có, không phải phần trăm
đo từ số dòng code. **Toàn dự án khoảng 70–75% (mốc báo cáo 75%)**; phần tính năng MVP đã viết khoảng **85%**,
nhưng mức sẵn sàng cho một pilot công khai còn thấp hơn vì dữ liệu ngập và mô hình chưa
được kiểm chứng đủ.

## Tình trạng theo giai đoạn

| Giai đoạn | Ước lượng | Đã có | Còn thiếu để chốt |
| --- | ---: | --- | --- |
| Nền tảng | 100% | Spring Boot, PostGIS/Flyway, Compose, Valhalla, kiểm tra health; file Compose mặc định bind cổng vào loopback | Kiểm tra runtime sau mỗi lần cập nhật cấu hình |
| MVP Hà Nội | 85% | Bản đồ, tìm địa chỉ, báo cáo vị trí, tiện ích, chất lượng không khí, routing; gợi ý tìm kiếm hỗ trợ bàn phím; bảng báo cáo chia mục, có thể thu gọn/mở rộng trên điện thoại và xem bản đồ đồng thời; biểu tượng ngập lịch sử/cộng đồng và tiện ích cây xăng; đã đạt mốc tối thiểu 50 điểm ngập lịch sử có nguồn; importer kiểm tra schema và metadata cả dòng đã duyệt lẫn dòng chờ | Nghiệm thu với người dùng; xử lý 6 mục chờ khi có căn cứ đủ cụ thể |
| Tính năng giai đoạn 2 | 90% | Báo cáo ngập cộng đồng có giới hạn theo IP, xác nhận chéo và hết hạn; so sánh vị trí, isochrone | Pilot để kiểm tra hiểu đúng độ tin cậy, lạm dụng báo cáo, IP người dùng qua reverse proxy và hành vi trên điện thoại |
| Tín hiệu ngập | 40% | DEM, mưa mô hình và lịch sử đã duyệt được kết hợp thành chỉ số thử nghiệm/API cảnh báo; đã có chẩn đoán đầu vào cho ba sự kiện (30/9/2025, 13/8/2024 và 16–17/9/2026). QĐ 5695/QĐ-UBND liệt kê bộ dữ liệu mở điểm ngập đô thị ([PL1, dòng 129](https://datafiles.hanoi.gov.vn/gov-hni/6244/VanBan/2026/10/12/PL1QD-5695-2026.pdf), API/JSON, cập nhật khi có biến động) và dữ liệu mưa/mực nước/ngập HSDC trong nhóm dùng chung ([PL2, dòng 95](https://datafiles.hanoi.gov.vn/gov-hni/6244/VanBan/2026/10/12/PL2QD-5695-2026.pdf)). Metadata API của Cổng phản hồi; tìm thấy bảng rãnh thoát nước của Sở Xây dựng có trường hình học, chưa lấy bản ghi | Chưa có backtest đầy đủ hoặc hiệu chỉnh; thiếu điểm đối chứng và giờ/tọa độ quan trắc mưa có thể đối chiếu. API metadata không tìm được bảng phù hợp với “mưa”, “ngập úng” hoặc “HSDC”; hostname API bản ghi công khai chưa phân giải DNS. Cần lấy `dataset_code`, schema/payload, điều khoản và xác nhận dữ liệu đang được phục vụ từ endpoint công khai/đơn vị vận hành. Dữ liệu dùng chung HSDC không mặc nhiên có quyền truy cập công khai; Open API iHanoi chỉ mô tả xác thực đối tác và quản lý MiniApp |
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
   tìm kiếm, chọn vị trí, báo cáo, tuyến đi, lỗi dịch vụ và màn hình điện thoại.
2. **Kiểm chứng và nâng độ phân giải tín hiệu mưa.** Ba chẩn đoán cho các sự kiện 30/9/2025,
   13/8/2024 và 16–17/9/2026 cho thấy chuỗi dự báo lưu trữ không vượt ngưỡng tại các mốc
   được đối chiếu; 9 vị trí năm 2024 cùng nằm trong một ô mưa và 14 vị trí năm 2026 nằm trong
   ba ô. Các số đo HSDC được công bố thiếu tọa độ trạm và khoảng tích lũy riêng, nên đây là
   dấu hiệu cần điều tra, chưa đủ để kết luận mô hình bỏ sót ngập hay hiệu chỉnh ngưỡng. Điều kiện để chốt giai đoạn này:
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
   dùng làm đầu vào backtest. Xem [ghi chú nguồn và API](../data/flood_history/README.md). Giữ mô hình
   ở nhãn thử nghiệm cho tới khi xác minh được nguồn, điều khoản và schema.
4. **Mở pilot có theo dõi.** Chọn nơi triển khai, thống nhất database backend với Compose, cấu hình
   geocoder phù hợp lượng truy cập, bật giám sát lỗi/độ sẵn sàng, lên lịch backup và cấu hình kho
   lưu trữ ngoài máy. Diễn tập khôi phục đã thành công; vẫn cần kiểm tra lại sau khi chọn môi trường
   pilot và có hướng dẫn xử lý sự cố trước khi mời người dùng ngoài nhóm phát triển. Xem
   [runbook pilot](pilot-runbook.md).

Chỉ mở rộng khỏi Hà Nội sau khi nghiệm thu MVP và có quy trình cập nhật dữ liệu ổn định.
