# Dữ liệu ngập lịch sử thực tế

Tính đến 23/11/2026, `historical_evidence.csv` có 33 ghi nhận, trong đó 19 ghi nhận
đủ thông tin để nhập. Đợt cập nhật bổ sung 13 ghi nhận từ các trận mưa ngày
25/7 và 17/9/2026, đồng thời xác định vị trí ngã năm Bà Triệu trong bản tin năm 2024.
14 ghi nhận còn chờ định vị và chưa xuất hiện trong báo cáo.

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
Mọi dòng được kiểm tra trước khi mở giao dịch; nếu có dòng đã duyệt không hợp lệ,
không nhập một phần file.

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

## Nguồn đã đọc

Các ghi nhận năm 2026 ưu tiên báo cáo của Công ty Thoát nước Hà Nội, Trung tâm
Quản lý hạ tầng kỹ thuật và ghi nhận của lực lượng giao thông.

- [Báo Điện tử Chính phủ dẫn báo cáo lúc 06:00 ngày 17/9/2026](https://thanglong.chinhphu.vn/ha-noi-mua-lon-dem-va-sang-som-17-9-nhieu-tuyen-pho-xuat-hien-diem-ung-ngap-103260917071053627.htm).
- [VTV dẫn báo cáo lúc 06:30 ngày 17/9/2026](https://vtv.vn/nhung-tuyen-duong-nao-o-ha-noi-bi-ngap-do-mua-lon-100260917085021533.htm) và [VietnamPlus dẫn cùng mốc báo cáo](https://hanoi.vietnamplus.vn/ha-noi-nhieu-tuyen-pho-ngap-sau-van-hanh-cac-tram-bom-tieuthoat-nuoc/2403.html).
- [Báo Nhân Dân dẫn ghi nhận của lực lượng chức năng sáng 17/9/2026](https://nhandan.vn/canh-sat-giao-thong-ha-noi-no-luc-dieu-tiet-giao-thong-trong-ngap-ung-post989062.html).
- [Báo Tin tức dẫn báo cáo dềnh nước ngày 25/7/2026](https://baotintuc.vn/ha-noi-ghi-nhan-hon-10-diem-denh-nuoc-sau-tran-mua-rang-sang-post911433.html).

1. [Phố cổ Hà Nội ngập sau trận mưa lớn, 13/8/2024](https://vnexpress.net/pho-co-ha-noi-ngap-sau-tran-mua-lon-4781156.html).
2. [Hà Nội mưa giông 20 phút, một số tuyến phố ngập, 11/10/2025](https://vnexpress.net/ha-noi-mua-giong-20-phut-mot-so-tuyen-pho-ngap-4950072.html).
3. [Hà Nội mưa lớn, ngập nhiều tuyến phố, 5/6/2024](https://vnexpress.net/ha-noi-mua-lon-ngap-nhieu-tuyen-pho-4754549.html).

CSV chỉ lưu dữ kiện địa điểm/ngày và dẫn nguồn, không sao chép toàn văn hay ảnh báo.
Các bản tin lịch sử giữ tên địa giới hành chính tại thời điểm sự kiện.
Dữ liệu demo cũ được giữ riêng trong [demo/](demo/README.md).

Bản đồ mưa ngập của iHanoi lấy tọa độ và độ sâu từ hệ thống trạm HSDC.
Muốn tăng độ chính xác hoặc theo dõi hiện trạng trong An Cư, nguồn phù hợp là
dữ liệu đo có mã trạm, tọa độ, thời điểm và độ sâu do HSDC cung cấp. Bài công bố
mô tả API mà iHanoi sử dụng. Chưa tìm được tài liệu truy cập công khai dành cho
ứng dụng bên thứ ba. [Thông báo ra mắt trên Báo Điện tử Chính phủ](https://thanglong.chinhphu.vn/chinh-thuc-ra-mat-mini-app-ban-do-mua-ngap-tren-ihanoi-103260903160946604.htm).
