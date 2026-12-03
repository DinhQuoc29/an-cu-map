# Dữ liệu ngập lịch sử thực tế

Tính đến 02/12/2026, `historical_evidence.csv` có 65 ghi nhận: 59 đã đối chiếu vị trí,
6 còn chờ định vị. Trong số đã duyệt, 25 ghi nhận thuộc sự kiện 30/9/2025 được chọn từ
danh sách 65 điểm ngập do QĐND dẫn theo báo cáo Công ty Thoát nước Hà Nội. Tọa độ được
đối chiếu với giao lộ hoặc địa vật OSM gần nhất; nguồn không nêu độ sâu theo từng điểm nên
`depth_cm` để trống. Mười bốn vị trí từ trận mưa 17/9/2026 cũng được đối chiếu với extract OSM.
Hai vị trí từ trận mưa 10/9/2026 được thêm theo bản tin Nhân Dân dẫn báo cáo Công ty Thoát
nước Hà Nội: Lê Trọng Tấn (đoạn từ số 16 đến 86) và Minh Khai (chân cầu Vĩnh Tuy). Nguồn
không gắn độ sâu với từng điểm nên `depth_cm` để trống. Vị trí Lê Trọng Tấn dùng điểm gần
giữa đoạn với sai số ước tính 500 m do OSM gắn địa chỉ số 86 với Ngõ 192; vị trí Minh Khai
dùng tọa độ trạm HSDC được đối chiếu với OSM.
Vị trí Nguyễn Trãi dựa vào đoạn qua Trường Đại học Khoa học Tự nhiên, vị trí Hoàng Mai
dựa vào trụ sở UBND phường Hoàng Văn Thụ cũ, còn vị trí Thụy Khuê dựa vào đoạn dốc La Pho
được nguồn mô tả dài khoảng 50 m. Điểm Tố Hữu trước Ecolife Capital dựa vào đoạn đường
được Reatimes khoanh giữa Lương Thế Vinh và Mỗ Lao. Một ghi nhận ngày 4/6/2024 ở đầu
phố Nguyễn Huy Tưởng - Quan Nhân, giáp Vũ Trọng Phụng, dùng tọa độ trạm giám sát HSDC
đặt tại ngã ba Vũ Trọng Phụng - Quan Nhân. Ghi nhận ngày 11/10/2025 trên phố Nguyễn Huy
Tưởng dùng điểm giữa way OSM 37906446, sai số ước tính 250 m; nguồn mô tả phố dài hơn
200 m và ngập khoảng 30 cm tại nhiều vị trí.
Ghi nhận Phùng Hưng ngày 13/8/2024 dùng điểm giữa đoạn OSM 38226272 gần phố cổ; nguồn mô tả
đoạn ngập khoảng 500 m và độ sâu lớn nhất 50 cm. Ghi nhận Phạm Tu ngày 11/10/2025 dùng điểm
giữa way OSM 1494939087; extent đoạn này xấp xỉ 300 m, tương ứng với chiều dài ngập nguồn nêu.
Ghi nhận Ngõ 63 Mỹ Đình dùng điểm giữa way OSM 1207674042. Ghim bản đồ của địa chỉ số 57,
Ngõ 63 Đường Mỹ Đình trong [Foody](https://www.foody.vn/ha-noi/banh-my-doner-kebab-gia-truyen-banh-my-thien-hue-57-my-dinh)
cách way 2,2 m; tuy nhiên OSM đặt tên way là Ngõ 57 Đường Phú Mỹ nên tên đường còn khác biệt.
Sai số của điểm đại diện này đặt 100 m. Tọa độ là điểm đại diện trên đoạn đường nguồn nêu,
không khẳng định vị trí ngập chính xác tới từng căn nhà. Sáu ghi nhận còn lại chờ định vị vì
chưa đối chiếu chắc chắn được đoạn phố/ngõ hoặc mốc tương ứng trong OSM. Với Quan Nhân ngày
11/10/2025, VnExpress nêu độ sâu khoảng 30 cm và chiều dài khoảng 300 m nhưng không nêu
điểm đầu, điểm cuối hay giao lộ. Ảnh bài ngày 5/6/2024 ở Liễu Giai và Vũ Trọng Phụng đã
được rà lại; biển hiệu và khung cảnh không xác định chắc chắn đoạn phố. Ngày 13/8/2024, Dân Trí
ghi nhận phóng viên thấy ngập trên Tông Đản và Huỳnh Thúc Kháng; bài viết cũng dẫn danh sách
điểm ngập HSDC lúc 19:15, trong đó có cả ba phố Nguyễn Khuyến, Tông Đản và Huỳnh Thúc Kháng.
Nguồn không nêu đoạn hay giao lộ. Kế hoạch thoát nước năm 2024 liệt kê khu vực trước cổng
THCS Lý Thường Kiệt trên phố Nguyễn Khuyến là điểm dự kiến có nguy cơ ngập, nhưng đây không
phải xác nhận vị trí ngập trong sự kiện ngày 13/8. Chưa ghi nhận nào trong sáu dòng chờ có căn
cứ sự kiện đủ cụ thể để đặt tọa độ đại diện.

## Nhập dữ liệu

Khởi động backend mới để Flyway chạy migration V5 trước khi nhập.
Các script đọc `backend/.env`; biến môi trường thật được ưu tiên.

```powershell
pip install psycopg2-binary python-dotenv
python data/scripts/import_flood_history.py
python data/scripts/import_flood_history.py --apply
```

Lệnh đầu chỉ kiểm tra file. Lệnh `--apply` chỉ nhập dòng `reviewed=true`.
Nhập lại cập nhật cùng bản ghi theo URL nguồn, ngày sự kiện và nhãn vị trí.
Trước khi mở giao dịch, script kiểm tra đúng header, trạng thái `reviewed`, nguồn, ngày
sự kiện và độ sâu của mọi dòng; dòng `reviewed=false` phải để trống tọa độ cùng thông tin
geocode. Dòng đã duyệt còn phải có tọa độ trong vùng MVP, sai số và phương pháp đối chiếu.
Nếu có dòng sai quy ước, script dừng và không nhập một phần file.

## Ý nghĩa dữ liệu

- `location_label`: địa điểm nguồn thực sự nêu, không suy rộng toàn bộ tuyến đường.
- `event_date`: ngày xảy ra sự kiện, không phải ngày thu thập.
- `source_url`: URL bài viết cụ thể, không phải trang chủ tờ báo.
- `depth_cm`: chỉ điền khi nguồn gắn con số với đúng vị trí; không suy từ số liệu chung cả thành phố.
- `lat`, `lng`: điểm đại diện đã kiểm tra, theo WGS84.
- `location_precision_m`: phạm vi vị trí tham khảo do người nhập ước lượng.
  Tọa độ đại diện cho giao lộ, địa chỉ hoặc đầu ngõ để đối chiếu trên bản đồ.
  Bản tin thường không cho biết ranh giới vùng nước, nên độ sâu ghi nhận chỉ
  áp dụng tại địa điểm và thời điểm mà nguồn nêu.
- `geocode_method`: cách xác định vị trí, ID node OSM và ngày đối chiếu.
- `reviewed`: chỉ true sau khi đối chiếu nguồn và vị trí.

Không điền mức severity 1–5 khi nguồn chỉ xác nhận có ngập. Các ghi nhận lịch sử
không tự tạo ra xác suất ngập, hiện trạng ngập hay kết luận an toàn tại một căn nhà.
Nhiều bài cùng ghi nhận một sự kiện tại một địa điểm cần được gộp khi biên tập.

## Các ghi nhận còn chờ định vị

Các dòng này có nguồn xác nhận ngập, nhưng chưa có điểm đại diện đủ chắc chắn để nhập vào bản đồ.
Giữ nguyên `reviewed=false` và để trống tọa độ cho tới khi tìm được đoạn đường, giao lộ hoặc mốc
được nguồn sự kiện gắn trực tiếp với vị trí ngập.

| Ngày | Địa điểm nguồn nêu | Lý do còn chờ |
| --- | --- | --- |
| 13/08/2024 | Nguyễn Khuyến | HSDC xác nhận tên phố trong danh sách điểm ngập lúc 19:15; kế hoạch thoát nước nêu điểm có nguy cơ trước cổng THCS Lý Thường Kiệt, nhưng không xác nhận đoạn này ngập trong sự kiện. |
| 13/08/2024 | Tông Đản | Dân Trí ghi nhận có ngập và HSDC liệt kê phố trong danh sách lúc 19:15; không nêu đoạn hoặc giao lộ. |
| 13/08/2024 | Huỳnh Thúc Kháng | Dân Trí ghi nhận có ngập và HSDC liệt kê phố trong danh sách lúc 19:15; không nêu đoạn hoặc giao lộ. |
| 11/10/2025 | Quan Nhân | Có độ sâu khoảng 30 cm và chiều dài khoảng 300 m, nhưng không có điểm đầu/cuối hoặc giao lộ để xác định đoạn. |
| 05/06/2024 | Liễu Giai | Bản tin và ảnh không xác định được đoạn hoặc giao lộ bị ngập. |
| 05/06/2024 | Vũ Trọng Phụng | Bản tin và ảnh không xác định được đoạn cụ thể. |

## Nguồn đã đọc

Các ghi nhận năm 2026 ưu tiên báo cáo của Công ty Thoát nước Hà Nội, Trung tâm
Quản lý hạ tầng kỹ thuật và ghi nhận của lực lượng giao thông.

- [Báo Điện tử Chính phủ dẫn báo cáo lúc 06:00 ngày 17/9/2026](https://thanglong.chinhphu.vn/ha-noi-mua-lon-dem-va-sang-som-17-9-nhieu-tuyen-pho-xuat-hien-diem-ung-ngap-103260917071053627.htm).
- [VTV dẫn báo cáo lúc 06:30 ngày 17/9/2026](https://vtv.vn/nhung-tuyen-duong-nao-o-ha-noi-bi-ngap-do-mua-lon-100260917085021533.htm) và [VietnamPlus dẫn cùng mốc báo cáo](https://hanoi.vietnamplus.vn/ha-noi-nhieu-tuyen-pho-ngap-sau-van-hanh-cac-tram-bom-tieuthoat-nuoc/2403.html).
- [Báo Nhân Dân dẫn ghi nhận của lực lượng chức năng sáng 17/9/2026](https://nhandan.vn/canh-sat-giao-thong-ha-noi-no-luc-dieu-tiet-giao-thong-trong-ngap-ung-post989062.html).
- [Mưa lớn gây úng ngập cục bộ, nước rút nhanh, 10/9/2026 (Nhân Dân dẫn báo cáo Công ty Thoát nước Hà Nội)](https://nhandan.vn/ha-noi-mua-lon-gay-ung-ngap-cuc-bo-nuoc-rut-nhanh-post987672.html).
- [Báo Tin tức dẫn báo cáo dềnh nước ngày 25/7/2026](https://baotintuc.vn/ha-noi-ghi-nhan-hon-10-diem-denh-nuoc-sau-tran-mua-rang-sang-post911433.html).

- [Danh sách 65 điểm úng ngập ngày 30/9/2025 (QĐND, dẫn báo cáo Công ty Thoát nước Hà Nội)](https://www.qdnd.vn/xa-hoi/tin-tuc/danh-sach-65-diem-ung-ngap-do-mua-lon-tai-ha-noi-848473).
- [Ngập tại dốc La Pho trên phố Thụy Khuê, 13/8/2024 (Tuổi Trẻ)](https://tuoitre.vn/ha-noi-mua-to-gio-tan-tam-nhieu-tuyen-duong-ngap-cuc-bo-20240813180830215.htm).
- [Đường phố Hà Nội ngập hàng loạt sau trận mưa lớn, 13/8/2024 (Dân Trí)](https://dantri.com.vn/thoi-su/duong-pho-ha-noi-ngap-hang-loat-sau-tran-mua-lon-20240813201532585.htm): ghi nhận tại Tông Đản và Huỳnh Thúc Kháng, đồng thời dẫn danh sách điểm ngập HSDC lúc 19:15 gồm Nguyễn Khuyến, Tông Đản và Huỳnh Thúc Kháng.
- [Kế hoạch 138/KH-UBND năm 2024 về bảo đảm thoát nước, chống úng ngập khu vực nội thành mùa mưa](https://thuvienphapluat.vn/van-ban/Xay-dung-Do-thi/Ke-hoach-138-KH-UBND-2024-bao-dam-thoat-nuoc-chong-ung-ngap-khu-vuc-noi-thanh-mua-mua-Ha-Noi-608967.aspx), được [CSDL thiên tai TP Hà Nội liệt kê](https://phongchongthientai.hanoi.gov.vn/csdl-ve-thien-tai): nêu khu vực trước cổng THCS Lý Thường Kiệt trên phố Nguyễn Khuyến là điểm có nguy cơ; dùng làm bối cảnh quy hoạch, không dùng làm bằng chứng vị trí ngập ngày 13/8.
- [Ngập trên Tố Hữu, đoạn Lương Thế Vinh đến Mỗ Lao, 5/6/2024 (Reatimes)](https://reatimes.vn/ha-noi-mua-to-nhieu-tuyen-duong-ngap-sau-un-tac-202240605103917504.htm).
- [Ngập tại đầu phố Nguyễn Huy Tưởng - Quan Nhân, 4/6/2024 (Báo Tin tức/TTXVN)](https://baotintuc.vn/mua-rao-va-dong-khien-cac-phuong-tien-di-chuyen-kho-khan-tren-duong-vanh-dai-3-post851226.html).
- [Báo Điện tử Chính phủ dẫn báo cáo HSDC về mưa lớn chiều tối 13/8/2024](https://thanglong.chinhphu.vn/ha-noi-nhieu-tuyen-pho-ung-ngap-cuc-bo-sau-tran-mua-lon-103240813204430527.htm); dùng làm bối cảnh thời gian và lượng mưa theo quận, không gán số đo cho từng tọa độ.

1. [Phố cổ Hà Nội ngập sau trận mưa lớn, 13/8/2024](https://vnexpress.net/pho-co-ha-noi-ngap-sau-tran-mua-lon-4781156.html).
2. [Hà Nội mưa giông 20 phút, một số tuyến phố ngập, 11/10/2025](https://vnexpress.net/ha-noi-mua-giong-20-phut-mot-so-tuyen-pho-ngap-4950072.html).
3. [Hà Nội mưa lớn, ngập nhiều tuyến phố, 5/6/2024](https://vnexpress.net/ha-noi-mua-lon-ngap-nhieu-tuyen-pho-4754549.html).

Tọa độ trạm HSDC tại Minh Khai (chân cầu Vĩnh Tuy) được đối chiếu qua [trang vị trí trạm của Dềnh nước](https://denhnuoc.com/ha-noi/dia-diem/pho-minh-khai-chan-cau-vinh-tuy-hsdc-tram-181), trang này dẫn nguồn tọa độ từ Công ty Thoát nước Hà Nội. Đây là nguồn đối chiếu tọa độ, không phải nguồn xác nhận sự kiện ngập ngày 10/9.

CSV chỉ lưu dữ kiện địa điểm/ngày và dẫn nguồn, không sao chép toàn văn hay ảnh báo.
Các bản tin lịch sử giữ tên địa giới hành chính tại thời điểm sự kiện.
Dữ liệu demo cũ được giữ riêng trong [demo/](demo/README.md).

Bản đồ mưa ngập của iHanoi lấy tọa độ và độ sâu từ API của hệ thống trạm HSDC.
Trang [Giám sát lượng mưa HSDC](https://thoatnuochanoi.vn/rain/) hiện liệt kê 60 trạm;
giá trị trên trang được hiển thị qua ảnh theo mã trạm, nhưng chưa thấy tài liệu công khai
mô tả schema, khoảng tích lũy mưa hoặc giao diện dữ liệu có cấu trúc cho bên thứ ba.
Kiểm tra ngày 02/12/2026 cho thấy ảnh PNG số đo không có metadata văn bản; trang chỉ cung cấp
thông tin trạm/đường dẫn ảnh và nhịp làm mới. Những dữ kiện này chưa xác định thời điểm đo hay
khoảng tích lũy của giá trị, nên chưa đủ để nhập làm quan trắc có thể đối chiếu.
Nguồn phù hợp để cải thiện đánh giá là feed được HSDC cho phép sử dụng, gồm mã trạm,
tọa độ, thời điểm đo, đơn vị/khoảng tích lũy mưa, độ sâu ngập và chu kỳ cập nhật.
Bài công bố iHanoi xác nhận mini app lấy dữ liệu trực tiếp qua API trạm HSDC, nhưng
không công bố tài liệu truy cập API đó. [Thông báo ra mắt trên Báo Điện tử Chính phủ](https://thanglong.chinhphu.vn/chinh-thuc-ra-mat-mini-app-ban-do-mua-ngap-tren-ihanoi-103260903160946604.htm).
Ngày 02/12/2026, cổng [tài liệu Open API cho đối tác iHanoi](https://miniapp.hanoi.gov.vn/dev-portal/docs/open-api/danh-sach-api/)
có hướng dẫn xác thực đối tác và quản lý MiniApp, nhưng danh sách endpoint công khai không
liệt kê API mưa/ngập HSDC. Tài liệu tích hợp MiniApp không xác nhận quyền truy cập dữ liệu trạm;
cần hỏi riêng đầu mối HSDC/iHanoi về API và quyền sử dụng.
Hướng dẫn [đăng ký Open API đối tác](https://miniapp.hanoi.gov.vn/dev-portal/docs/open-api/tong-quan/)
yêu cầu IP máy chủ và webhook; sau khi duyệt mới cấp Partner Key/Secret. Bốn API được liệt kê
chỉ lấy token và quản lý MiniApp (tạo, deploy, publish), không phải API dữ liệu trạm HSDC.

Đây là đường tích hợp MiniApp, tách biệt với [Cổng dữ liệu thành phố Hà Nội](https://data.hanoi.gov.vn/).
Thành phố công bố danh mục 171 dữ liệu mở và 95 dữ liệu dùng chung; nhóm dùng chung phục vụ
chia sẻ giữa cơ quan theo chức năng, thẩm quyền, nên không mặc nhiên là feed công khai cho An Cư Map
([thông tin chính thức về Quyết định 5695/QĐ-UBND](https://thanglong.chinhphu.vn/ha-noi-cong-bo-171-tap-du-lieu-mo-va-95-tap-du-lieu-dung-chung-103261012200943132.htm)).
Frontend của Cổng dữ liệu khai báo mẫu endpoint bản ghi công khai
`https://api-open.hanoi.gov.vn/v1/public/datasets/{dataset_code}/records`
([cấu hình API trên Cổng dữ liệu](https://data.hanoi.gov.vn/data-portal/assets/dataset-api-DxJmFlzO.js)).
Kiểm tra ngày 02/12/2026, giao diện `data.hanoi.gov.vn` tải được nhưng DNS-over-HTTPS trả NXDOMAIN
cho bản ghi A và AAAA của `api-open.hanoi.gov.vn`; vì vậy chưa lấy được `dataset_code`, schema,
điều khoản hay bản ghi thực tế. Cần thử lại khi endpoint hoạt động hoặc hỏi Sở Khoa học và Công nghệ,
đơn vị được giao vận hành Cổng dữ liệu, về bộ dữ liệu ngập có thể truy cập công khai.
Kiểm tra lại ngày 03/12/2026 từ môi trường phát triển, DNS vẫn trả NXDOMAIN cho hostname này;
chưa có `dataset_code` hay endpoint bản ghi để tích hợp. Không tự suy ra tọa độ cho sáu dòng đang chờ:
các nguồn được rà lại chỉ nêu tên tuyến hoặc chiều dài đoạn, chưa xác định mốc đầu/cuối đủ chắc chắn.

Đã đối chiếu văn bản gốc [Quyết định 5695/QĐ-UBND trên Cổng văn bản Hà Nội](https://vanban.hanoi.gov.vn/van-ban-chi-dao-dieu-hanh/ban-hanh-danh-muc-du-lieu-mo-va-du-lieu-dung-chung-thanh-pho-ha-noi-282347): [Phụ lục 1, dòng 129 (PDF)](https://datafiles.hanoi.gov.vn/gov-hni/6244/VanBan/2026/10/12/PL1QD-5695-2026.pdf) liệt kê bộ **Dữ liệu về điểm ngập úng đô thị trên địa bàn thành phố Hà Nội**, định dạng API/JSON, cung cấp lần đầu tháng 10/2026 và cập nhật khi có biến động. Các trường mô tả gồm tên đường/khu vực, vị trí điểm ngập, thời gian xuất hiện, mức độ ngập và tình trạng. [Phụ lục 2, dòng 95 (PDF)](https://datafiles.hanoi.gov.vn/gov-hni/6244/VanBan/2026/10/12/PL2QD-5695-2026.pdf) liệt kê **Dữ liệu mưa, mực nước và ngập úng** do Công ty TNHH MTV Thoát nước Hà Nội quản lý trong nhóm dữ liệu dùng chung; mục đích ghi trong phụ lục gồm theo dõi, giám sát, phân tích, cảnh báo/dự báo và vận hành hệ thống khi mưa lớn, ngập lụt. Việc có tên trong danh mục xác nhận loại dữ liệu và định dạng dự kiến, nhưng chưa thay thế việc xác minh `dataset_code`, schema/payload thực tế, điều khoản truy cập và việc API đang phục vụ dữ liệu.

Kiểm tra bổ sung ngày 02/12/2026: giao diện [Cổng dữ liệu](https://data.hanoi.gov.vn/data-portal/open) gọi API metadata `POST https://apihub.hanoi.gov.vn/cobra-service-data-product-server/api/dataproduct/assets/search` ([bundle frontend](https://data.hanoi.gov.vn/data-portal/assets/index-CuiAr3JG.js)); POST phản hồi, trong khi hostname `api-open.hanoi.gov.vn` vẫn không phân giải. Truy vấn metadata “HSDC”, “mưa” và “ngập úng” không trả về bảng phù hợp; “rãnh thoát nước” tìm thấy bảng `bhdb_ts_ranh_thoat_nuoc` của Sở Xây dựng Hà Nội cùng trường hình học. `assetCode` của bảng là `1159c9b0-a7fa-416c-a684-456a9cc496c2`; đây là mã lược đồ metadata, không phải `dataset_code` của API bản ghi công khai. Kết quả tìm kiếm lược đồ không chứng minh bộ dữ liệu ở Phụ lục 1, dòng 129 chưa được phát hành và cũng không cấp quyền lấy bản ghi. Bảng rãnh thoát nước chỉ là lớp hạ tầng tiềm năng, không thay thế bộ điểm ngập hoặc feed quan trắc. Cần lấy `dataset_code` qua endpoint công khai/đơn vị vận hành và xác minh điều khoản trước khi dùng.

Đầu mối công khai của HSDC là `tnhn@thoatnuochanoi.vn` ([trang liên hệ HSDC](https://thoatnuochanoi.vn/san-pham-dich-vu/14/chuc-nang)). Khi đề nghị chia sẻ, cần xin endpoint và phương thức xác thực, schema cùng payload mẫu, hệ tọa độ và múi giờ, đơn vị/khoảng tích lũy, chu kỳ cập nhật, giới hạn truy cập, thời hạn lưu trữ, điều kiện hiển thị nguồn và quyền lưu/chia sẻ lại dữ liệu.

### Mẫu đề nghị hướng dẫn truy cập dữ liệu

**Người nhận:** `tnhn@thoatnuochanoi.vn`

**Tiêu đề:** Đề nghị hướng dẫn truy cập dữ liệu trạm mưa và điểm ngập HSDC

> Kính gửi Công ty TNHH MTV Thoát nước Hà Nội,
>
> [Tên đơn vị/nhóm] đang phát triển An Cư Map, một ứng dụng bản đồ thử nghiệm thông tin ngập tại Hà Nội. Chúng tôi được biết mini app Bản đồ mưa ngập trên iHanoi khai thác dữ liệu từ hệ thống trạm HSDC. Kính đề nghị Quý Công ty hướng dẫn đầu mối và thủ tục xin phép truy cập nguồn dữ liệu phù hợp cho mục đích hiển thị thông tin có ghi nguồn trong ứng dụng.
>
> Chúng tôi đã tham khảo cổng Open API dành cho đối tác iHanoi; tài liệu công khai hiện mô tả các API quản lý MiniApp và chưa thấy API dữ liệu mưa/ngập HSDC. QĐ 5695/QĐ-UBND liệt kê dữ liệu mưa, mực nước và ngập do Công ty quản lý trong nhóm dữ liệu dùng chung; chúng tôi hiểu đây không tự động cấp quyền truy cập cho bên ngoài. Xin hướng dẫn quy trình riêng để đề nghị truy cập feed trạm, và xác nhận nguồn dữ liệu này được HSDC cấp trực tiếp hay cần phối hợp với đầu mối iHanoi/Cổng dữ liệu thành phố.
>
> Nếu có thể chia sẻ, chúng tôi mong được biết tài liệu endpoint và phương thức xác thực; schema/payload mẫu; mã trạm, tọa độ và hệ tọa độ; thời điểm đo và múi giờ; đơn vị cùng khoảng tích lũy mưa; độ sâu/trạng thái ngập; chu kỳ cập nhật và dữ liệu lịch sử. Xin cho biết thêm giới hạn truy cập, thời hạn lưu trữ, yêu cầu ghi nguồn, và điều kiện lưu trữ hoặc hiển thị lại dữ liệu.
>
> Chúng tôi sẽ chỉ tích hợp sau khi được hướng dẫn về phạm vi sử dụng được phép và sẽ tuân thủ các yêu cầu về ghi nguồn, lưu trữ và chia sẻ dữ liệu.
>
> Trân trọng,
>
> [Tên người liên hệ]
>
> [Đơn vị / thông tin liên hệ]

### Mẫu đề nghị Sở Khoa học và Công nghệ hướng dẫn bộ dữ liệu mở

**Người nhận:** Sở Khoa học và Công nghệ Hà Nội / đơn vị vận hành Cổng dữ liệu thành phố

**Tiêu đề:** Đề nghị hướng dẫn truy cập bộ dữ liệu mở điểm ngập đô thị theo QĐ 5695/QĐ-UBND

> Kính gửi Quý Sở,
>
> Chúng tôi đang phát triển An Cư Map, ứng dụng bản đồ thử nghiệm thông tin ngập tại Hà Nội. Phụ lục 1, dòng 129 của Quyết định 5695/QĐ-UBND liệt kê bộ “Dữ liệu về điểm ngập úng đô thị trên địa bàn thành phố Hà Nội”, định dạng API/JSON, cung cấp lần đầu tháng 10/2026 và cập nhật khi có biến động.
>
> Giao diện Cổng dữ liệu khai báo endpoint bản ghi `https://api-open.hanoi.gov.vn/v1/public/datasets/{dataset_code}/records`, nhưng truy vấn DNS ngày 02/12/2026 không phân giải được hostname. Kính đề nghị hướng dẫn `dataset_code` chính thức, endpoint hiện hành, schema/từ điển trường, cách lấy bản ghi mẫu, giới hạn truy cập và điều khoản sử dụng/ghi nguồn/lưu trữ.
>
> Nếu bộ dữ liệu chưa được công bố qua API, xin cho biết đầu mối và quy trình nhận dữ liệu theo danh mục nêu trên. Chúng tôi chỉ tích hợp sau khi xác nhận được phạm vi truy cập và quyền sử dụng phù hợp.
>
> Trân trọng,
>
> [Tên người liên hệ]
>
> [Đơn vị / thông tin liên hệ]
