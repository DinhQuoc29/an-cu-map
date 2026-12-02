# Đối chiếu sơ bộ tín hiệu mưa: một số sự kiện Hà Nội

Cập nhật 02/12/2026. Đây là một phép chẩn đoán đầu vào, chưa phải backtest đầy đủ
và không dùng để hiệu chỉnh ngưỡng. Bản tin QĐND dẫn báo cáo Công ty Thoát nước Hà Nội
ghi nhận 65 điểm ngập; mưa tập trung mạnh từ 11:00 đến 13:00. Bản tin nêu lượng mưa
lớn nhất đo được đến 14:30 là 503,9 mm tại phường
Ô Chợ Dừa. [Nguồn QĐND](https://www.qdnd.vn/xa-hoi/tin-tuc/danh-sach-65-diem-ung-ngap-do-mua-lon-tai-ha-noi-848473)

## Cách đối chiếu

Lấy 25 điểm đã định vị từ danh sách sự kiện, quy đổi qua đúng lưới mưa 0,1 độ mà
ứng dụng dùng. 25 điểm này nằm trong ba ô lưới: 4 điểm ở ô 21.0000, 105.7300;
20 điểm ở ô 21.0000, 105.8300; và 1 điểm ở ô 21.1000, 105.8300.

Truy vấn lượng mưa theo giờ ngày 29/9–1/10/2025 từ Open-Meteo Historical Forecast API,
múi giờ Asia/Bangkok, chọn ô dự báo gần nhất. Tại 14:00 ngày 30/9, tính tổng 24 giờ
trước đó, tổng dự báo 6 giờ tiếp theo và mưa lớn nhất trong một giờ theo cùng cửa sổ
và ngưỡng hiện tại của FloodModelService: 60 mm / 24 giờ, 30 mm / 6 giờ hoặc 15 mm / 1 giờ.
Historical Forecast API lưu chuỗi dự báo bằng cách nối các giờ đầu từ các lượt chạy mô hình;
vì vậy đây là đối chiếu gần với đầu vào ứng dụng, không phải tái tạo chính xác một lượt gọi
API tại thời điểm xảy ra sự kiện. [Tài liệu API](https://open-meteo.com/en/docs/historical-forecast-api)

| Ô lưới của ứng dụng | Số điểm | Tọa độ ô thời tiết API trả về | Mưa 24 giờ lúc 14:00 | Dự báo 6 giờ | Đỉnh 1 giờ | Vượt ngưỡng mưa lúc 14:00 | Mưa 24 giờ lớn nhất trong ngày |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| 21.0000, 105.7300 | 4 | 20.984182, 105.699800 | 54,5 mm | 6,0 mm | 3,0 mm | Không | 82,0 mm lúc 03:00 |
| 21.0000, 105.8300 | 20 | 20.984182, 105.791080 | 55,6 mm | 9,7 mm | 6,0 mm | Không | 80,4 mm lúc 03:00 |
| 21.1000, 105.8300 | 1 | 21.124779, 105.823170 | 59,7 mm | 8,6 mm | 4,7 mm | Không | 79,2 mm lúc 03:00 |

## Ý nghĩa và giới hạn

- Ở mốc 14:00, cả ba ô đều không vượt ngưỡng cảnh báo mưa, trong khi bản tin cùng sự kiện
  mô tả mưa mạnh từ 11:00 đến 13:00. Vì không có giờ ngập chính xác của từng điểm, đây là
  dấu hiệu cần kiểm tra thêm, chưa đủ căn cứ để kết luận false negative.
- Cả ba ô đều vượt ngưỡng tổng mưa 24 giờ vào khoảng 03:00. Đây là cảnh báo sớm theo chuỗi
  dự báo, nhưng cần kiểm tra có phải mưa từ hôm trước tạo tín hiệu kéo dài trước đợt mưa chính.
- 25 vị trí thực tế chỉ nhận ba giá trị mưa không gian. Hai mươi điểm cùng một ô không thể
  được phân biệt theo lượng mưa riêng từng phố.
- Con số 503,9 mm là lượng đo tại trạm/điểm quan trắc đến một thời điểm; các giá trị trong
  bảng là dự báo mô hình trên ô khoảng 10 km và cửa sổ thời gian khác. Không nên coi chênh
  lệch này là phép so sánh trực tiếp, nhưng nó cho thấy cần kiểm tra độ phân giải và sai số.
- Đây mới là các điểm dương tính ngập. Chưa có tập điểm đối chứng được xác nhận là không ngập,
  và giờ ngập chính xác của từng vị trí chưa biết. Chưa thể tính precision, recall, tỷ lệ cảnh
  báo giả hoặc hiệu chỉnh xác suất từ kết quả này.

## Độ phủ của toàn bộ điểm lịch sử đã duyệt

Đối chiếu 59 dòng `reviewed=true` trong `historical_evidence.csv` với lưới thời tiết 0,1°
của `FloodGrid` cho thấy điểm ngập lịch sử hiện chỉ phủ 4/48 ô trong vùng Hà Nội: 10 điểm ở
ô 21,00/105,73; 47 điểm ở ô 21,00/105,83; mỗi ô 21,10/105,73 và 21,10/105,83 có 1 điểm.
Đây là độ phủ của các sự kiện đã được báo chí ghi nhận và định vị, không phải bản đồ đầy đủ
các nơi từng ngập. Không coi 44 ô còn lại là đối chứng không ngập; độ tập trung này cũng chưa
cho phép so sánh độ chính xác mô hình giữa các khu vực.

## Đối chiếu một số đo mưa quan trắc

Báo cáo ngày 7/10/2025 dẫn Trung tâm Dự báo khí tượng thủy văn quốc gia cho biết
cường suất mưa một giờ lớn nhất tại trạm Định Công ngày 30/9 là **101,4 mm trong
khoảng 11:00–12:00**. [Nguồn QĐND](https://www.qdnd.vn/xa-hoi/tin-tuc/chieu-7-10-tuyen-quang-thai-nguyen-va-ha-noi-tiep-tuc-co-mua-to-849537)

Do bài báo không nêu tọa độ trạm, phép so sánh dùng ô mưa của ứng dụng bao phủ khu vực
Định Công theo ranh giới [OSM](https://www.openstreetmap.org/relation/19334588), tâm ô
`21.00, 105.83`. Truy vấn [Historical Forecast API](https://open-meteo.com/en/docs/historical-forecast-api)
ngày 30/9/2025 trả lưới tại `20.984182, 105.791080`; lượng mưa ở mốc 12:00 là **2,3 mm**.
Theo [định nghĩa API](https://open-meteo.com/en/docs), lượng mưa tại mốc giờ là tổng của
giờ trước, tức khoảng 11:00–12:00.

Truy vấn có thể tái lập:

```text
https://historical-forecast-api.open-meteo.com/v1/forecast?latitude=21.0&longitude=105.83&hourly=precipitation&start_date=2025-09-30&end_date=2025-09-30&timezone=Asia%2FBangkok&timeformat=unixtime
```

Chênh lệch số học là 99,1 mm trong một giờ. Đây là so sánh giữa một điểm đo và giá trị
mô hình trên ô rộng, chưa phải đánh giá tại đúng tọa độ trạm; Historical Forecast API
ghép các giờ đầu của những lượt chạy mô hình liên tiếp. Dùng kết quả như dấu hiệu cần
cải thiện độ phân giải và kiểm tra dự báo mưa cực đoan; không hiệu chỉnh ngưỡng toàn thành
phố từ một cặp số.

## Chẩn đoán sự kiện 13/8/2024

Báo Điện tử Chính phủ dẫn báo cáo HSDC, ghi nhận mưa lớn từ khoảng 17:30 đến 19:15.
Lượng mưa lớn nhất được nêu theo quận gồm Hoàng Mai 161,4 mm, Hoàn Kiếm 92,5 mm,
Đống Đa 87,5 mm và Hai Bà Trưng 84,6 mm. Bài không nêu tọa độ trạm hoặc khoảng tích lũy
riêng của từng số đo, nên không dùng các tổng này như quan trắc 24 giờ hay 1 giờ.
[Nguồn Báo Điện tử Chính phủ](https://thanglong.chinhphu.vn/ha-noi-nhieu-tuyen-pho-ung-ngap-cuc-bo-sau-tran-mua-lon-103240813204430527.htm).

Trong chín vị trí sự kiện đã duyệt, cả chín cùng ánh xạ vào một ô mưa của ứng dụng
(`21.0000, 105.8300`). Historical Forecast API chọn tọa độ lưới gần nhất
`20.984182, 105.791080`. Áp dụng đúng cửa sổ giờ của backend tại hai mốc trong khoảng
mưa được báo cáo cho kết quả:

```text
https://historical-forecast-api.open-meteo.com/v1/forecast?latitude=21.0&longitude=105.83&hourly=precipitation&start_date=2024-08-12&end_date=2024-08-14&timezone=GMT&timeformat=unixtime
```

Với mỗi mốc, backend cộng 24 mẫu từ giờ -23 đến giờ 0; sáu mẫu tiếp theo tính dự báo
6 giờ và đỉnh 1 giờ.

| Mốc giờ địa phương | Mưa 24 giờ trước | Dự báo 6 giờ tiếp theo | Đỉnh dự báo 1 giờ | Đạt ngưỡng cảnh báo 60/30/15 mm |
| --- | ---: | ---: | ---: | --- |
| 13/8/2024 18:00 | 39,2 mm | 0,8 mm | 0,2 mm | Không |
| 13/8/2024 19:00 | 39,0 mm | 1,5 mm | 0,7 mm | Không |

Đây là dấu hiệu thứ hai cho thấy đầu vào mô hình có thể không phản ánh các sự kiện mưa
ngập đã ghi nhận. Tuy nhiên, chuỗi lưu trữ của Historical Forecast API ghép các giờ đầu
của nhiều lượt chạy, còn số đo HSDC trong bài không có tọa độ và cửa sổ tích lũy rõ ràng.
Không thể kết luận mức sai số tại trạm, kết luận mô hình đã bỏ sót ngập ở từng phố hoặc hiệu chỉnh
ngưỡng từ phép chẩn đoán này. Cả chín vị trí cùng một ô cũng cho thấy lưới 0,1° không phân
biệt được rủi ro giữa các phố trong sự kiện.

## Chẩn đoán sự kiện đêm 16–17/9/2026

Báo Điện tử Chính phủ dẫn HSDC cho biết mưa lớn xảy ra trong đêm và rạng sáng; đến 06:00
ngày 17/9 đã kiểm tra thấy nhiều điểm úng ngập. Báo cáo nêu mưa phổ biến 80–160 mm và
một số số đo theo địa điểm như Từ Liêm 199 mm, Hai Bà Trưng 188 mm, Tây Mỗ 177,3 mm,
Cầu Giấy 175,4 mm và 166 mm. Bài không nêu tọa độ trạm hoặc khoảng tích lũy ứng với từng
số đo. [Nguồn Báo Điện tử Chính phủ](https://thanglong.chinhphu.vn/ha-noi-mua-lon-dem-va-sang-som-17-9-nhieu-tuyen-pho-xuat-hien-diem-ung-ngap-103260917071053627.htm).

Mười bốn vị trí lịch sử đã duyệt của sự kiện ánh xạ vào ba ô mưa ứng dụng. Dùng
Historical Forecast API và cửa sổ tính của backend tại 06:00, khi báo cáo xác nhận các
điểm ngập, và 07:00 cho kết quả:

| Ô ứng dụng | Tọa độ lưới API gần nhất | Mốc | Mưa 24 giờ trước | Dự báo 6 giờ tiếp theo | Đỉnh dự báo 1 giờ | Đạt ngưỡng 60/30/15 mm |
| --- | --- | --- | ---: | ---: | ---: | --- |
| 21.0000, 105.8300 (8 điểm) | 20.984182, 105.791080 | 06:00 | 39,1 mm | 9,8 mm | 2,2 mm | Không |
| 21.0000, 105.8300 (8 điểm) | 20.984182, 105.791080 | 07:00 | 34,1 mm | 9,9 mm | 2,2 mm | Không |
| 21.0000, 105.7300 (5 điểm) | 20.984182, 105.699800 | 06:00 | 40,8 mm | 10,8 mm | 2,7 mm | Không |
| 21.0000, 105.7300 (5 điểm) | 20.984182, 105.699800 | 07:00 | 33,4 mm | 11,7 mm | 2,7 mm | Không |
| 21.1000, 105.7300 (1 điểm) | 21.124779, 105.731710 | 06:00 | 30,4 mm | 7,9 mm | 1,6 mm | Không |
| 21.1000, 105.7300 (1 điểm) | 21.124779, 105.731710 | 07:00 | 28,1 mm | 7,6 mm | 1,6 mm | Không |

Có thể tái lập bằng Historical Forecast API cho từng tâm ô ứng dụng với
`hourly=precipitation`, `start_date=2026-09-15`, `end_date=2026-09-18`,
`timezone=GMT` và `timeformat=unixtime`. Đầu vào này là dự báo lưu trữ, không phải
quan trắc. Số liệu HSDC thiếu thời điểm tích lũy và tọa độ từng trạm; giờ bắt đầu ngập
của từng phố cũng chưa biết. Đây là dấu hiệu cần điều tra thêm, không phải phép đo false
negative; chưa điều chỉnh ngưỡng từ các số này.

## Bước đánh giá tiếp theo

Trang [Giám sát lượng mưa HSDC](https://thoatnuochanoi.vn/rain/) hiện liệt kê 60 trạm, nhưng
các số đo hiển thị bằng ảnh và trang chưa công bố schema hay khoảng tích lũy. Thông báo về
[iHanoi](https://thanglong.chinhphu.vn/chinh-thuc-ra-mat-mini-app-ban-do-mua-ngap-tren-ihanoi-103260903160946604.htm)
xác nhận mini app lấy dữ liệu qua API HSDC. Cổng [Open API iHanoi cho đối tác](https://miniapp.hanoi.gov.vn/dev-portal/docs/open-api/danh-sach-api/)
liệt kê xác thực và các API quản lý MiniApp; quy trình đăng ký đối tác yêu cầu IP máy chủ và webhook,
nhưng không có API mưa/ngập HSDC hoặc cấp quyền dữ liệu trạm. Vì vậy, bước tiếp theo là xin feed được phép sử dụng
cùng điểm đối chứng có căn cứ cho trận mưa này.
Ngoài ra, [Cổng dữ liệu thành phố Hà Nội](https://data.hanoi.gov.vn/) có cấu hình frontend cho endpoint
`https://api-open.hanoi.gov.vn/v1/public/datasets/{dataset_code}/records`, nhưng truy vấn DNS-over-HTTPS
ngày 02/12/2026 trả NXDOMAIN cho hostname API. Văn bản gốc [QĐ 5695/QĐ-UBND trên Cổng văn bản Hà Nội](https://vanban.hanoi.gov.vn/van-ban-chi-dao-dieu-hanh/ban-hanh-danh-muc-du-lieu-mo-va-du-lieu-dung-chung-thanh-pho-ha-noi-282347)
liệt kê tại [Phụ lục 1, dòng 129](https://datafiles.hanoi.gov.vn/gov-hni/6244/VanBan/2026/10/12/PL1QD-5695-2026.pdf) bộ dữ liệu mở về điểm ngập đô thị, định dạng API/JSON, cập nhật khi có biến động;
mô tả có tên đường/khu vực, vị trí, thời gian xuất hiện, mức độ và tình trạng ngập. [Phụ lục 2, dòng 95](https://datafiles.hanoi.gov.vn/gov-hni/6244/VanBan/2026/10/12/PL2QD-5695-2026.pdf) liệt kê
dữ liệu mưa, mực nước và ngập do Công ty TNHH MTV Thoát nước Hà Nội quản lý dưới dạng dữ liệu dùng chung;
mục đích gồm theo dõi, giám sát, phân tích, cảnh báo/dự báo và vận hành hệ thống khi mưa lớn, ngập lụt.
Danh mục cho biết có nguồn dữ liệu mở phù hợp để tiếp tục truy cập, nhưng chưa xác nhận `dataset_code`, schema/payload,
điều khoản hay bản ghi thực tế; dữ liệu dùng chung HSDC cũng chưa đồng nghĩa với quyền truy cập công khai.
Thử lại endpoint và xin hướng dẫn từ Sở Khoa học và Công nghệ trước khi đưa dữ liệu vào backtest.
Tra cứu metadata bổ sung qua API danh mục mà giao diện Cổng dữ liệu sử dụng tìm thấy bảng
`bhdb_ts_ranh_thoat_nuoc` được gắn với Sở Xây dựng Hà Nội, có trường hình học; tìm “HSDC” không có kết quả.
Truy vấn “mưa” và “ngập úng” cũng không trả về bảng phù hợp trong API metadata này.
`assetCode` `1159c9b0-a7fa-416c-a684-456a9cc496c2` chỉ định danh tài sản trong metadata catalog,
không phải `dataset_code` của API bản ghi công khai.
Metadata này có thể giúp đánh giá một lớp hạ tầng thoát nước nếu được phép lấy bản ghi, nhưng chưa phải
dữ liệu mưa/ngập và chưa xác nhận điều khoản hoặc quyền sử dụng. Không đưa lớp này vào backtest trước khi
xác nhận được cách truy cập và phạm vi sử dụng.
Kiểm tra ảnh PNG của số đo ngày 02/12/2026 không thấy metadata văn bản; trang có thông tin trạm,
đường dẫn ảnh và nhịp làm mới nhưng không xác định thời điểm đo/khoảng tích lũy. Vì vậy, ảnh và
các URL hiển thị không đủ làm đầu vào backtest có thể tái lập. Khi có feed với định nghĩa trường
dữ liệu, mới chạy backtest theo giờ, kiểm tra độ phủ không gian và điều chỉnh ngưỡng. Giữ chỉ số
thử nghiệm và riskScore null cho tới khi có đánh giá đủ cả điểm ngập và điểm đối chứng.
