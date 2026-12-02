# Mô hình tín hiệu ngập Hà Nội

Chọn một điểm trên bản đồ hoặc chọn một gợi ý địa chỉ. Mục **Nguy cơ ngập** trong
báo cáo vị trí hiển thị chỉ số thử nghiệm từ 0 đến 100, trạng thái nguồn và cảnh báo
còn hiệu lực. Mở **Xem dữ liệu dùng để tính** để kiểm tra lượng mưa, độ trũng tương
đối và số ngày có ghi nhận ngập đã duyệt.

## Dữ liệu

| Đầu vào | Cách lấy và lưu |
| --- | --- |
| Độ trũng tương đối | Chênh lệch dương giữa trung vị độ cao của tám ô xung quanh và ô chứa vị trí. 4.235 ô khoảng 1 km được tổng hợp từ bốn mảnh Copernicus GLO-30 khoảng 30 m và lưu ở `flood_terrain_grid`. GLO-30 mô tả bề mặt, bao gồm công trình và cây cối. [Thông tin dữ liệu Copernicus](https://copernicus-dem-30m.s3.amazonaws.com/readme.html) |
| Lượng mưa | Backend lấy dữ liệu mô hình Open-Meteo theo giờ ở tâm 48 ô cỡ 10 km. Mỗi ảnh chụp lưu tổng 24 giờ trước mốc giờ tròn, tổng dự báo 6 giờ từ mốc đó và lượng dự báo lớn nhất trong một giờ. [Open-Meteo Weather Forecast API](https://open-meteo.com/en/docs) |
| Lịch sử ngập | Đếm số ngày khác nhau từ ghi nhận thực đã duyệt trong bán kính 500 m. Mỗi ngày tính một lần dù có nhiều ghi nhận. Xem [quy trình nhập lịch sử](../data/flood_history/README.md). |

Backend làm mới bảng `flood_rain_grid` khoảng mỗi giờ. Mỗi lần cập nhật ghi cả lưới
trong cùng giao dịch. Lần tải thất bại giữ bản gần nhất tối đa 90 phút từ lúc lấy.
Khi trời mưa, lượng mưa mô hình có thể khác đáng kể giữa địa chỉ và ô dự báo.

## Chỉ số và cảnh báo

- **Mưa, tối đa 60 điểm.** Lấy tỷ lệ lớn nhất trong ba tỷ lệ tổng mưa 24 giờ / 100 mm,
  tổng dự báo 6 giờ / 50 mm và dự báo giờ lớn nhất / 25 mm.
- **Độ trũng, tối đa 25 điểm.** Chia độ trũng tương đối cho 5 m.
- **Lịch sử, tối đa 15 điểm.** Chia số ngày có ghi nhận ngập cho 3.

Mỗi tỷ lệ được giới hạn trong khoảng 0 đến 1 trước khi nhân với số điểm tối đa.
Tổng được làm tròn. Dưới 35 là tín hiệu thấp, 35–59 là đáng lưu ý, từ 60 là tín
hiệu cao. Các ngưỡng và trọng số chưa được hiệu chỉnh bằng dữ liệu các trận ngập.
Chỉ số chỉ dùng để sàng lọc khu vực, chưa tính hệ thống thoát nước, mực nước sông
hay độ sâu ngập thực tế. Khi thiếu độ cao hoặc mưa còn hiệu lực, chỉ số để trống.

Cảnh báo mưa xuất hiện khi tổng 24 giờ đạt 60 mm, dự báo 6 giờ đạt 30 mm hoặc một
giờ dự báo đạt 15 mm. Nếu có dữ liệu độ cao và khu vực trũng ít nhất 2 m hoặc có
lịch sử đã duyệt, hệ thống hiển thị lưu ý khả năng ngập. Cảnh báo cộng đồng xuất
hiện khi có báo cáo đã xác nhận trong 500 m và còn thời hạn.

## Chạy với cơ sở dữ liệu mới

Sau khi backend chạy Flyway V7, cài các gói Python và nhập độ cao vào PostgreSQL
mà backend đang dùng. Script đọc kết nối từ biến môi trường hoặc `backend/.env`.
Với Compose, dùng địa chỉ cổng PostgreSQL nhìn từ máy chạy script.

```powershell
python -m pip install numpy rasterio psycopg2-binary python-dotenv
python data/scripts/import_flood_terrain.py --apply
```

Script lưu mảnh đã tải tại `data/terrain/cache`. Chạy không có `--apply` để kiểm
tra lưới trước khi ghi. Backend bật lịch cập nhật mưa mặc định. Đặt
`FLOOD_RAIN_ENABLED=false` để tắt tác vụ, hoặc dùng `FLOOD_WEATHER_BASE_URL` để trỏ
tới API tương thích. Điểm cuối Open-Meteo miễn phí phục vụ mục đích phi thương mại.
[Điều khoản Open-Meteo](https://open-meteo.com/en/terms)

## API đọc công khai theo tọa độ

```text
GET /api/v1/flood/assessment?lat=21.0347&lng=105.8522
GET /api/v1/flood/alerts?lat=21.0347&lng=105.8522
```

Hai API trả HTTP 400 khi tọa độ ngoài phạm vi bản đồ Hà Nội. Kết quả đánh giá
có `evidence` và `model`, gồm phiên bản, trạng thái, đầu vào, `signalIndex` và
cảnh báo. Điểm `riskScore` của API cũ vẫn là `null`. API cảnh báo trả thời điểm
kiểm tra, phạm vi báo cáo cộng đồng, loại nguồn và thời hạn của từng cảnh báo.
Giá trị `validUntil` dùng UTC. Phản hồi đặt `Cache-Control: no-store`.

## Ghi công dữ liệu

Thông báo ghi công Copernicus WorldDEM-30 đầy đủ nằm trong phần dữ liệu của thẻ
ngập. Các tổ chức phụ trách chương trình Copernicus theo luật hoặc theo ủy quyền
không chịu trách nhiệm đối với việc sử dụng Copernicus WorldDEM-30.
[Giấy phép Copernicus WorldDEM-30](https://docs.sentinel-hub.com/api/latest/static/files/data/dem/resources/license/License-COPDEM-30.pdf)


## Đối chiếu sự kiện thực tế

Các chẩn đoán sơ bộ cho sự kiện 30/9/2025, 13/8/2024 và 16–17/9/2026 cho thấy chuỗi dự báo lưu trữ
không vượt ngưỡng mưa ở các mốc trong khoảng thời gian mưa được báo cáo. Xem
[phương pháp và kết quả](flood-model-backtest.md). Đây chưa phải backtest đầy đủ và
chưa đủ căn cứ để hiệu chỉnh mô hình.
