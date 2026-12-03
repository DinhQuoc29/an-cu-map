# An Cư Map

> **"Xem trước nơi ở tại Hà Nội"**

Web bản đồ giúp người thuê nhà / người mua nhà tại Hà Nội đánh giá nhanh một vị trí trước khi quyết định.

## Tính năng

Bấm vào một điểm trên bản đồ và nhận **báo cáo vị trí** gồm:

1. 🌊 **Thông tin ngập** (ghi nhận lịch sử và chỉ số thử nghiệm, chưa phải xác suất đã hiệu chỉnh)
2. 💨 **Chất lượng không khí** (trung bình dài hạn + nguồn dữ liệu)
3. 🛵 **Thời gian di chuyển** đến nơi làm/học (xe máy, ô tô, xe đạp, đi bộ)
4. 🏥 **Khoảng cách đến tiện ích**: bệnh viện, trường học, chợ, siêu thị
5. ⛽ **Cây xăng gần nhất**: tối đa ba điểm trong bán kính 2 km từ dữ liệu OSM.

Báo cáo hiển thị bên trái trên máy tính và ở đáy trên điện thoại. Bạn có thể tiếp tục kéo,
phóng to và chọn điểm trên bản đồ khi bảng mở. Điểm ngập lịch sử có dấu `◷` màu hổ phách;
báo cáo cộng đồng đã xác nhận có dấu `≈` màu xanh. Bấm biểu tượng để xem nguồn và chi tiết.

Sau khi cập nhật từ phiên bản chưa có cây xăng, nạp riêng nhóm này vào database ứng dụng:

```powershell
python data/scripts/import_osm_amenities.py --pbf infra/valhalla/data/hanoi.osm.pbf --category fuel
```

Khởi động lại backend để áp dụng API mới và xóa cache cũ. Điểm tiếp cận tiện ích tính trung bình
sáu nhóm, bao gồm cây xăng; điểm so sánh có thể thay đổi so với công thức năm nhóm trước đây.

Trong báo cáo vị trí, chọn **Xem vùng di chuyển** để xem bản đồ vùng 15 và 30 phút
theo phương tiện. Chọn **Thêm vào so sánh** ở hai hoặc ba vị trí để đối chiếu
tiện ích, PM2.5, ghi nhận ngập lịch sử và thời gian đi tới cùng điểm đến.
Mở **Điểm tiếp cận tiện ích** để xem cách tính, số lượng và khoảng cách gần nhất
theo từng nhóm dựa trên OpenStreetMap.

Mục **Ngập do cộng đồng báo** liệt kê các báo cáo trong vòng 500 m. Đánh dấu vị trí
trên bản đồ, chọn **Báo điểm ngập** và điền mức ngập bạn quan sát được. Báo cáo có
hai lượt xác nhận từ các trình duyệt khác sẽ hiện dấu sóng trên bản đồ và hết hạn
sau 24 giờ kể từ lúc gửi. Dữ liệu quan trắc và ghi nhận ngập lịch sử vẫn có nguồn riêng.

Mục **Nguy cơ ngập** có chỉ số thử nghiệm dựa trên độ trũng tương đối, lượng mưa mô hình
và lịch sử đã duyệt. Xem [nguồn dữ liệu, cách nhập địa hình và API ngập](docs/flood-model.md).

## Tech Stack

| Tầng | Công nghệ |
|---|---|
| Backend | Java 21, Spring Boot 3.x, PostGIS 3, Flyway |
| Frontend | React 18 + TypeScript + Vite, MapLibre GL JS |
| Routing | Valhalla (self-hosted, OSM Hà Nội) |
| CSDL | PostgreSQL 16 + PostGIS 3 |

## Bắt đầu nhanh

### Yêu cầu

- Docker & Docker Compose 2.20+
- Java 21 (cho backend dev)
- Node.js 20+ (cho frontend dev)

### 1. Cấu hình môi trường

```bash
cp .env.example .env
# Chỉnh sửa .env theo môi trường local
```

### 2. Khởi động hạ tầng

```bash
docker compose up -d db
# Valhalla cần build tiles trước — xem infra/valhalla/README.md
```

Sau khi đã build tiles, mỗi lần làm việc cần mở Docker Desktop và chạy:

```powershell
docker compose up -d db valhalla
docker compose --profile local-db ps
curl.exe http://localhost:8002/status
```

Chỉ chạy backend sẽ không tự khởi động Valhalla. Nếu gặp `Connection refused`
ở cổng 8002, kiểm tra Docker và service `valhalla` trước.

Backend chạy từ thư mục `backend` đọc `backend/.env`; sao chép `.env.example`
vào đó và đặt thông tin database đang dùng. File `.env` ở gốc phục vụ Compose.

### 3. Chạy backend

```bash
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
# Backend: http://localhost:8080
```

### 4. Chạy frontend

```bash
cd frontend
npm install
npm run dev
# Frontend: http://localhost:5173
```

## Cấu trúc dự án

```
an-cu-map/
├── CLAUDE.md          ← Hướng dẫn cho AI coding assistant
├── docker-compose.yml
├── .env.example
├── infra/
│   ├── valhalla/      ← Config + data routing
│   └── osm2pgsql/     ← Script nạp tiện ích OSM
├── backend/           ← Spring Boot (Java 21)
├── frontend/          ← React + Vite + TypeScript
├── data/
│   ├── flood_history/ ← CSV điểm ngập lịch sử
│   └── scripts/
└── docs/
```

## Chạy bản đóng gói Docker

Sau khi có tiles Valhalla và file `.env` tại gốc:

```powershell
docker compose --profile app --profile local-db up -d --build
docker compose --profile app --profile local-db ps
curl.exe http://localhost:8088/api/health
```

Mở http://localhost:8088. Nginx phục vụ frontend và chuyển `/api` tới backend.
Compose đợi database và Valhalla khỏe trước khi chạy ứng dụng.
`WEB_PORT` đổi cổng web (mặc định 8088); `WEB_BIND_ADDRESS` mặc định là `127.0.0.1`.
Khi mở pilot, đặt reverse proxy HTTPS trên host chuyển tiếp vào cổng localhost này.

Database trong Compose dùng volume `pgdata`, có thể khác database PostgreSQL
cài trực tiếp trên Windows. Bản đóng gói không tự sao chép dữ liệu từ database
Windows; cần nhập OSM và dữ liệu ngập vào database mà ứng dụng kết nối.
Database Compose chỉ chạy khi bật profile `local-db`; lệnh khởi động mặc định ở trên
bật profile này để dùng `APP_DB_HOST=db`.

Để dùng lại database Windows đang có dữ liệu, đặt trong `.env` ở gốc:

```dotenv
APP_DB_HOST=host.docker.internal
APP_DB_PORT=5432
```

Các biến `DB_NAME`, `DB_USER`, `DB_PASSWORD` phải trùng với thông tin kết nối
trong `backend/.env`. Đặt `APP_DB_HOST=db` để dùng database của Compose. Với database
Windows, chạy `docker compose --profile app up -d --build` mà không bật `local-db`;
backend sẽ kết nối tới host ngoài Compose.
Nếu volume Compose đã tồn tại, thay đổi `POSTGRES_PASSWORD` trong môi trường
container không tự đổi mật khẩu đã lưu trong PostgreSQL.

## Dữ liệu và kiểm tra MVP

- Tìm kiếm địa chỉ/địa điểm: Photon, cấu hình `PHOTON_BASE_URL`.
- Ngập: dữ liệu giả nằm tại `data/flood_history/demo/`, bị loại khỏi báo cáo thực.
  Bộ lịch sử có nguồn và cách nhập: [data/flood_history/README.md](data/flood_history/README.md).
- Không khí: trung bình 365 ngày của CAMS Global (~45 km), ghi rõ kỳ dữ liệu và
  độ phủ. Không gán nhãn AQI hiện tại cho giá trị trung bình năm.
- Kiểm tra tự động và luồng sử dụng: [docs/mvp-validation.md](docs/mvp-validation.md).
- Tiến độ và các giai đoạn tiếp theo: [docs/roadmap.md](docs/roadmap.md).
- Chuẩn bị backup/khôi phục và vận hành pilot: [docs/pilot-runbook.md](docs/pilot-runbook.md).

## Phạm vi

**MVP: chỉ Hà Nội.** Không mở rộng sang tỉnh khác trước khi MVP ổn định.

## Nguồn dữ liệu & Attribution

- Bản đồ nền: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
- Tiện ích: OpenStreetMap (Geofabrik)
- Chất lượng không khí: Open-Meteo (CAMS model), OpenAQ
- Routing: Valhalla + OpenStreetMap
- Tìm kiếm địa điểm: Photon + OpenStreetMap

## Lưu ý quan trọng

- ⚠️ Thời gian di chuyển **chưa tính kẹt xe**
- ⚠️ Nguy cơ ngập là **ước tính**, không phải dự báo chính xác
- 🔒 Không lưu vị trí chính xác người dùng lâu dài

