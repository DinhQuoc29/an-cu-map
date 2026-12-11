# Kiểm tra MVP

Cập nhật: 03/12/2026.

## Hạ tầng và chạy lại

Mở Docker Desktop, sau đó chạy từ gốc dự án:

```powershell
docker compose --profile local-db up -d db valhalla
docker compose --profile local-db ps
curl.exe http://localhost:8002/status
```

Khởi động backend và frontend theo README. `GET /api/health` trả trạng thái
database và routing. HTTP 503 nghĩa là một dịch vụ phụ thuộc chưa sẵn sàng.
Geocoder và Open-Meteo được kiểm tra bằng yêu cầu thực tế riêng vì phụ thuộc mạng ngoài.

## Luồng cần kiểm tra trên trình duyệt

| Bước | Kết quả mong đợi |
|---|---|
| Gõ tên đường hoặc địa điểm tối thiểu 3 ký tự | Có gợi ý sau khoảng 800 ms ngừng gõ |
| Chỉ dùng bàn phím ở gợi ý địa chỉ | Mũi tên đổi mục đang chọn, mục đang chọn tự cuộn vào khung nhìn, Enter chọn và Escape đóng danh sách |
| Chỉ dùng bàn phím ở ô điểm đến trong thẻ di chuyển | Gợi ý được chọn bằng mũi tên/Enter, tự cuộn vào khung nhìn; Escape đóng danh sách |
| Mở báo cáo hoặc so sánh, dùng Tab/Shift+Tab | Có thể chuyển giữa bảng và bản đồ; không khóa nền. Đóng bảng bằng nút luôn hiện ở đầu bảng hoặc Escape khi focus ở trong bảng |
| Dùng nút tay nắm trên sheet | Enter/Space hoặc nhấn chạm thu gọn/mở rộng; phím mũi tên và vuốt dọc đổi trạng thái tương ứng |
| Thu gọn sheet khi đang có nhiều thẻ | Sheet giữ giới hạn chiều cao, nội dung bên trong vẫn cuộn đến được; thao tác theo `prefers-reduced-motion` không có chuyển động kéo dài |
| Chọn gợi ý | Bản đồ di chuyển, mở báo cáo vị trí |
| Chọn điểm đến trong thẻ di chuyển | Thời gian và khoảng cách hiện ra |
| Chuyển lần lượt 4 phương tiện | Kết quả phù hợp phương tiện đang chọn |
| Sửa chữ trong điểm đến đã chọn | Kết quả cũ bị xóa, cần chọn lại một gợi ý |
| Dịch vụ routing lỗi | Thông báo chưa tính được tuyến, có nút thử tính lại |
| Geocoder lỗi | Thông báo lỗi có nút thử lại, danh sách vẫn dùng được bằng bàn phím |
| Dịch vụ được phục hồi, nhấn thử lại | Tính lại ngay, không phải đợi cache frontend hết hạn |
| Báo cáo cộng đồng qua reverse proxy | Đặt `TRUSTED_PROXY_CIDRS` theo peer IP/CIDR của ingress; chỉ vượt 5 báo cáo hoặc 20 xác nhận/giờ từ cùng IP mới nhận HTTP 429 |
| Kiểm tra ngập ở nơi chưa có dữ liệu | Hiển thị thông báo chưa có ghi nhận đã kiểm tra trong phạm vi |
| API báo cáo hoặc dịch vụ dữ liệu lỗi | Thẻ báo chưa tải được dữ liệu, có nút thử lại; không hiển thị như kết quả “không có dữ liệu” hợp lệ |
| Kiểm tra gần giao Tạ Hiện – Lương Ngọc Quyến | Ghi nhận ngày 2024-08-13, nguồn cụ thể, vị trí ước lượng |
| Kiểm tra không khí | US AQI có mức phân loại. PM10 có đơn vị µg/m³. Mỗi số có chú thích ngắn, cùng mốc dữ liệu GMT+7 và liên kết nguồn. PM2.5 có kỳ 365 ngày và độ phủ |
| Một yêu cầu không khí bị lỗi | Phần lỗi có nút thử lại. Phần còn dữ liệu vẫn hiển thị |
| Mạng ngoài bị lỗi | Thẻ tương ứng báo thiếu dữ liệu, các thẻ khác vẫn hoạt động |
| Màn hình điện thoại 390 × 844 | Ô địa chỉ và báo cáo không tràn chiều ngang |
| Mở báo cáo rồi thu/cuộn thanh trình duyệt trên điện thoại | Bản đồ theo vùng nhìn hiện tại; toàn bộ nội dung sheet vẫn cuộn tới được |
| Lưu một nhà, tải lại trang rồi mở Nhà đã lưu | Vị trí, tên, giá, ghi chú và trạng thái vẫn hiển thị |
| Sửa nhà đã lưu, mở vị trí rồi chọn hai hoặc ba nhà để so sánh | Báo cáo mở đúng vị trí, bảng so sánh dùng chung điểm đến và phương tiện |
| Xóa nhà đã lưu rồi tải lại trang | Nhà đã xóa không xuất hiện |
| Mở mục Ngập | Hiển thị ghi nhận lịch sử, cộng đồng và cảnh báo còn hiệu lực. Các vị trí thiếu ghi nhận có thông báo riêng |

## Nghiệm thu với người dùng

Thực hiện trên điện thoại thật và desktop với ít nhất một người dùng chưa tham gia phát triển. Không hướng dẫn trước các nút cần bấm; ghi lại nơi họ dừng, nhãn họ hiểu sai, thời gian hoàn thành và lỗi dịch vụ gặp phải. Chỉ đánh dấu đạt sau khi người dùng tự hoàn thành các luồng sau:

1. Tìm địa chỉ, chọn gợi ý và mở báo cáo.
2. Chọn điểm trên bản đồ, đọc kết quả ngập/không khí/tiện ích và phân biệt dữ liệu thiếu với kết quả thấp hoặc an toàn.
3. Chọn điểm đến, đổi bốn phương tiện, xử lý tuyến lỗi và thử lại.
4. Thêm hai vị trí, so sánh, thêm vị trí thứ ba, bỏ vị trí và quay lại bản đồ.
5. Xem vùng di chuyển, đổi phương tiện và tắt lớp vùng.
6. Gửi báo cáo ngập, xác nhận báo cáo khác và hiểu trạng thái chờ xác nhận/hết hạn.
7. Dùng bàn phím để mở, đi trong và đóng sheet; trên điện thoại thu gọn/mở rộng sheet bằng nút và thao tác vuốt.
8. Lưu một nhà, tải lại trang, sửa thông tin, chọn nhà để so sánh rồi xóa.

Ghi lại phản hồi trước khi sửa, sau đó lặp lại luồng bị vướng. Bảng so sánh đặt lại khi tải trang. Vị trí được người dùng chủ động lưu trong Nhà đã lưu vẫn còn trên trình duyệt và có thể xóa từ danh sách.

## Kiểm tra tự động

```powershell
cd backend
mvn test
cd ../frontend
npm run lint
npm run test -- --run
npm run build
```

Kiểm tra quy tắc nhập lịch sử ngập từ gốc dự án:

```powershell
python -m unittest discover -s data/scripts -p "test_*.py"
```

Lượt kiểm tra ngày 17/11/2026 đã chạy luồng điện thoại 390 × 844 trên Chrome
headless với API thực, gồm tìm địa chỉ, chọn điểm đến Phố Tràng Thi, đổi bốn
phương tiện, giả lập một phản hồi lỗi tuyến và nhấn thử lại thành công. Không phát
hiện lỗi JavaScript hoặc tràn chiều ngang trong luồng này.

API không khí trả 8.760/8.760 giờ cho kỳ 2025-11-17 đến 2026-11-16.
Database phát triển ngày 02/12/2026 có 60 bản ghi demo bị loại, 59 ghi nhận lịch sử đã duyệt và 0 chưa duyệt.
Nhập lại CSV không tăng số ghi nhận đã duyệt.

Testcontainers 1.21.4 dùng để tương thích Docker mới. Kiểm tra tích hợp dùng
database tạm, không sửa database phát triển.

Kiểm tra giao diện ngày 03/12/2026: `npm run lint`, `npm run test -- --run` (21 test)
và `npm run build` đều đạt. Build còn cảnh báo bundle MapLibre khoảng 803 kB chưa nén;
đây là điểm cần theo dõi khi kiểm tra tốc độ tải trên điện thoại. Checklist nghiệm thu
với người dùng bên trên chưa được đánh dấu hoàn tất.

Bố cục cập nhật ngày 03/12/2026: báo cáo chia mục, có đầu bảng và thanh hành động cố định;
bảng bên trái trên desktop, bảng đáy 55% màn hình trên điện thoại (có thể mở rộng).
Bảng không khóa bản đồ hay giữ vòng Tab: có thể chọn điểm và tiếp tục xem bản đồ khi mở bảng.
Đã kiểm tra trình duyệt Chromium ở 390 × 844 và 1440 × 900 bằng API giả lập cho giao diện:
không tràn ngang, nút đóng trong vùng nhìn, mở/đóng lại bảng, đổi mục tiện ích và hiện ghim
ngập lịch sử/cây xăng; không có lỗi JavaScript. Backend có 8 test thuộc `AnCuApplicationTests`
và `FloodServiceTest` đạt trên PostGIS tạm. Đã nạp 427 cây xăng vào database phát triển
từ `hanoi.osm.pbf`; môi trường khác cần chạy importer với `--category fuel`.
Đã rebuild và khởi động lại backend/web Docker local tại `http://localhost:8088`.
Kiểm tra API thực: health UP (database/routing), tiện ích trả sáu nhóm và ba cây xăng
gần vị trí 21.0285,105.8542; đánh giá ngập tại 21.035,105.852 trả hai ghi nhận lịch sử có tọa độ.

## Giới hạn còn lại

- Cập nhật 02/12/2026: 65 ghi nhận lịch sử có nguồn; 59 vị trí đã đối chiếu với OSM,
  6 còn chờ định vị. Trong đó có 25 điểm thuộc danh sách ngập ngày 30/9/2025; không có
  độ sâu theo từng điểm nên không gán `depth_cm`. Xem [nguồn và cách nhập](../data/flood_history/README.md).
- Không có mô hình xác suất ngập đã hiệu chỉnh. Chưa có tập điểm không ngập để tính độ chính xác; xem [đối chiếu dự báo lịch sử sơ bộ](flood-model-backtest.md) cho các chẩn đoán sự kiện 30/9/2025, 13/8/2024 và 16–17/9/2026. `riskScore=null` có chủ đích.
- Chưa tích hợp dữ liệu hiện trạng HSDC/iHanoi hoặc OpenAQ.
- Thời gian Valhalla chưa tính ùn tắc. Dữ liệu graph hiện là extract Hà Nội.
- Endpoint Photon công khai phục vụ giai đoạn phát triển; có thể đổi qua
  `PHOTON_BASE_URL` khi triển khai cho nhiều người dùng.
