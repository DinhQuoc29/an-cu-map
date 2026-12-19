# An Cư Map

> **"Xem trước nơi ở tại Hà Nội"**

Web bản đồ giúp người thuê nhà / người mua nhà tại Hà Nội đánh giá nhanh một vị trí trước khi quyết định.

## Tính năng

Bấm vào một điểm trên bản đồ và nhận **báo cáo vị trí** gồm:

1. 🌊 **Thông tin ngập** (ghi nhận lịch sử và cảnh báo mưa)
2. 💨 **Chất lượng không khí** (US AQI và PM10 hiện tại, PM2.5 trung bình 365 ngày)
3. 🛵 **Thời gian di chuyển** đến nơi làm/học (xe máy, ô tô, xe đạp, đi bộ)
4. 🏥 **Khoảng cách đến tiện ích**: bệnh viện, trường học, chợ, siêu thị
5. ⛽ **Cây xăng gần nhất**: tối đa ba điểm trong bán kính 2 km từ dữ liệu OSM.

Báo cáo hiển thị bên trái trên máy tính và ở đáy trên điện thoại. Bạn có thể tiếp tục kéo,
phóng to và chọn điểm trên bản đồ khi bảng mở. Điểm ngập lịch sử có dấu `◷` màu hổ phách.
Bấm biểu tượng để xem nguồn và chi tiết.

Sau khi cập nhật từ phiên bản chưa có cây xăng, nạp riêng nhóm này vào database ứng dụng:

```powershell
python data/scripts/import_osm_amenities.py --pbf infra/valhalla/data/hanoi.osm.pbf --category fuel
```

Khởi động lại backend để áp dụng API mới và xóa cache cũ. Điểm tiếp cận tiện ích tính trung bình
sáu nhóm, bao gồm cây xăng; điểm so sánh có thể thay đổi so với công thức năm nhóm trước đây.

Trong báo cáo vị trí, chọn **Xem vùng di chuyển** để xem bản đồ vùng 15 và 30 phút
theo phương tiện. Trong **Nhà đã lưu**, chọn hai hoặc ba địa điểm để đối chiếu
tiện ích, PM2.5, ghi nhận ngập lịch sử và thời gian đi tới cùng điểm đến.
Mở **Điểm tiếp cận tiện ích** để xem cách tính, số lượng và khoảng cách gần nhất
theo từng nhóm dựa trên OpenStreetMap.

Mở **Nhà đã lưu** từ bản đồ để xem danh sách nhà đang cân nhắc. Trong báo cáo vị trí,
chọn **Lưu vị trí** để lưu ngay; sau đó mở **Nhà đã lưu** để sửa tên, giá thuê hoặc
giá bán, ghi chú và trạng thái. Từ danh sách, bạn có thể mở lại báo cáo, sửa hoặc xóa
từng nhà và chọn hai hoặc ba nhà để so sánh. Danh sách được lưu trên trình duyệt này,
kể cả sau khi tải lại trang.

Mục **Thông tin ngập** hiển thị ghi nhận lịch sử và cảnh báo theo ngưỡng mưa.
Xem [nguồn dữ liệu và API ngập](docs/flood-model.md).

### Nhà cho thuê

Chọn **Nhà cho thuê** từ bản đồ để xem tin tại Hà Nội, tìm theo tiêu đề hoặc địa chỉ và lọc theo loại nhà.
Bản đồ gom các ghim gần nhau trên toàn bộ kết quả. Bấm vào cụm để phóng to, bấm vào giá để mở tin.
Danh sách hiển thị 30 tin mỗi trang. Trên điện thoại, kéo thanh ở đầu bảng xuống để xem bản đồ.
Mở tin để xem ảnh, gọi người đăng, mở báo cáo hoặc lưu vị trí và giá hiện tại vào **Nhà đã lưu** trên trình duyệt.

Chọn **Đăng tin cho thuê** để đăng ký hoặc đăng nhập. Chủ nhà và đơn vị quản lý tự khai vai trò và tên công khai.
Người đăng chọn ghim trên bản đồ, nhập địa chỉ, giá thuê theo tháng, diện tích, số điện thoại và có thể thêm tối đa 5 ảnh.
Tin hiện ngay khi đăng. Trong **Tin của tôi**, chủ tài khoản có thể sửa, đánh dấu **Đã cho thuê** để ẩn tin và ảnh,
đăng lại hoặc xóa. Danh sách đang mở cập nhật mỗi phút. Khi đổi thiết bị, dùng cùng tài khoản để quản lý tin.

Backend tự áp dụng Flyway V9 và lưu tài khoản, tin, ảnh JPEG trong PostgreSQL. Sao lưu cả cơ sở dữ liệu để giữ ảnh.
Phiên đăng nhập lưu trong bộ nhớ máy chủ. Sau khi khởi động lại backend cần đăng nhập lại.
Khi chạy sau HTTPS, đặt `SESSION_COOKIE_SECURE=true`. Khi phát triển có thể đặt `ANCU_API_URL` để Vite chuyển tiếp
API đến một backend khác cổng 8080.

#### Tin cho thuê mẫu tại Hà Nội

Sau khi backend đã chạy Flyway V10, có thể nạp 300 tin mẫu vào database cấu hình trong `backend/.env`.
Chạy từ thư mục gốc với tệp `infra/valhalla/data/hanoi.osm.pbf` của dự án. Tệp cần có ranh giới 15 phường
trong [script tạo tin](data/scripts/seed_rentals.py). Tọa độ minh họa lấy theo đường phố từ
[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Giá, diện tích và mô tả đều giả lập.

```powershell
python -m pip install osmium psycopg2-binary python-dotenv
python data/scripts/seed_rentals.py
```

Chạy lại sẽ bỏ qua mã mẫu đã có. **Nhà cho thuê** hiển thị cả 300 địa điểm demo
và các tin người dùng đăng. Flyway V11 thêm tên chủ nhà và số liên hệ giả cho bộ demo.
Số demo có đầu `000`, chỉ hiển thị dưới dạng văn bản và không thể bấm gọi.
API có thể lọc riêng tin người dùng đăng bằng `includeGenerated=false`.
Để gỡ riêng bộ dữ liệu mẫu, chạy `python data/scripts/seed_rentals.py --remove`. Có thể thêm
`--dry-run` vào lệnh nạp hoặc gỡ để kiểm tra rồi hoàn tác.

### An Cư AI

Mở **Nhà cho thuê → An Cư AI**. Thử “Phòng trọ dưới 4,5 triệu” rồi gửi
“Thêm ban công và trên 25 m²”. Mỗi lượt có thể thay đổi các tiêu chí trước.
Chọn địa điểm, bỏ thẻ lọc hoặc xem thêm sử dụng lại tiêu chí, không cần gọi lại mô hình.
Tin mô phỏng có nhãn trong kết quả. Điểm phù hợp là điểm tương đối giữa các tin
đang xét. Thời gian đi là ước tính của Valhalla chưa tính kẹt xe. Ghi nhận ngập
đã duyệt trong 500 m và cảnh báo được hiển thị riêng, không ảnh hưởng đến điểm.

Khi chạy Maven, cấu hình trong `backend/.env`. Với Docker Compose, dùng `.env`
tại gốc dự án và tạo lại dịch vụ backend sau khi thay đổi.

| Biến | Mặc định | Tác dụng |
|---|---|---|
| `AI_ENABLED` | `true` | Đặt `false` để ẩn tab và tắt API trò chuyện, tìm theo tiêu chí |
| `OLLAMA_URL` | `http://127.0.0.1:11434` | Dịch vụ Ollama trên máy |
| `OLLAMA_MODEL` | `qwen3:1.7b` | Mô hình nhỏ chạy cục bộ, không cần API key |
| `AI_INCLUDE_GENERATED` | `true` | Đặt `false` để trợ lý chỉ tìm tin người dùng đăng |

An Cư AI dùng **Ollama cục bộ**, không gọi dịch vụ AI tính phí, không cần tài khoản
hay API key. Mặc định dùng Qwen3 1.7B. Đây là mô hình nhỏ, cần kiểm tra lại
các thẻ điều kiện AI đã hiểu, nhất là với yêu cầu nhiều ràng buộc.
Khi mô hình không sẵn sàng, phản hồi hiển thị **Tìm cơ bản** và dùng bộ nhận
diện từ khóa. Hệ thống không tự chuyển sang nhà cung cấp có tính phí.

Chạy trên Windows từ thư mục gốc dự án.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-local-ai.ps1
```

Lần đầu script tải Ollama portable đã cố định phiên bản và kiểm tra SHA-256,
sau đó tải mô hình khoảng 1,4 GB. Tệp thực thi, mô hình và tệp tạm nằm trong
`.local/ollama` cùng ổ đĩa với dự án, được bỏ qua bởi Git. Script không cần
quyền quản trị, không đổi PATH hoặc biến môi trường toàn máy. Ollama nghe
tại `127.0.0.1:11434`, tắt cloud bằng `OLLAMA_NO_CLOUD=1`, giới hạn một
mô hình và một lượt suy luận đồng thời. Chạy lại script sau khi khởi động máy.

Backend chỉ chấp nhận địa chỉ Ollama cục bộ và từ chối tên mô hình cloud.
Cấu hình `OPENAI_API_KEY` cũ không được sử dụng. Máy vẫn tiêu thụ điện, RAM,
GPU và dung lượng đĩa. Sau lần tải đầu, việc hiểu câu hỏi không cần Internet.
Bản đồ và tra địa chỉ trực tuyến vẫn cần kết nối Internet.

Hội thoại nằm trong bộ nhớ trang đến khi tải lại hoặc chọn **Trò chuyện mới**.
Địa điểm chủ động lưu vẫn nằm trong **Nhà đã lưu**.
Với backend trong Docker, dùng dịch vụ Ollama thuộc profile `local-ai`.
Dịch vụ này không công bố cổng ra ngoài mạng Compose, chạy trên CPU theo mặc định
và chia sẻ thư mục mô hình `.local/ollama/models` với bản Windows.

```powershell
docker compose --profile app --profile local-ai up -d
docker compose --profile local-ai exec ollama ollama pull qwen3:1.7b
```

Backend Docker mặc định dùng `OLLAMA_DOCKER_URL=http://ollama:11434`.
Tên này được tách khỏi `OLLAMA_URL` dùng cho Maven để tránh localhost trỏ nhầm container.
Thời gian chờ proxy là 75 giây để hỗ trợ lần nạp mô hình đầu tiên.
[Ollama trên Windows](https://docs.ollama.com/windows) và
[đầu ra JSON theo schema](https://docs.ollama.com/capabilities/structured-outputs).

Các đường dẫn dưới `/api/rentals` gồm `GET /assistant/status`, `POST /assistant/chat`
(`message`, `previous`, `target`), `POST /assistant/search` (`criteria`, `target`, `offset`)
và `GET /{id}` để kiểm tra lại tin đang hiển thị. Gửi `X-AnCu-Request: 1` với POST.
Giới hạn mỗi IP trong 5 phút là 20 lượt chat và 100 lượt tìm lại.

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
curl.exe http://127.0.0.1:8002/status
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
- Không khí: thẻ hiển thị US AQI và nồng độ PM10 (µg/m³) tại mốc dữ liệu
  hiện tại theo giờ Việt Nam, cùng PM2.5 trung bình 365 ngày.
  Nhiệt độ hiện tại được hiển thị cạnh PM2.5, lấy riêng từ Open-Meteo Forecast
  qua `GET /api/weather/current?lat=&lng=`; thiếu nhiệt độ không ảnh hưởng PM2.5.
  Nguồn là mô hình CAMS Global (~45 km). API `GET /api/air-quality/current?lat=&lng=`
  trả các trường AQI ở cấp ngoài khi có và trường `pm10` kèm đơn vị và mốc dữ liệu.
  API trả HTTP 204 khi thiếu cả AQI lẫn PM10.
- Kiểm tra tự động và luồng sử dụng: [docs/mvp-validation.md](docs/mvp-validation.md).
- Tiến độ và các giai đoạn tiếp theo: [docs/roadmap.md](docs/roadmap.md).
- Chuẩn bị backup/khôi phục và vận hành pilot: [docs/pilot-runbook.md](docs/pilot-runbook.md).

## Phạm vi

**MVP: chỉ Hà Nội.** Không mở rộng sang tỉnh khác trước khi MVP ổn định.

## Nguồn dữ liệu & Attribution

- Bản đồ nền: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
- Tiện ích: OpenStreetMap (Geofabrik)
- Chất lượng không khí: Open-Meteo (mô hình CAMS Global)
- Nhiệt độ hiện tại: Open-Meteo Forecast (mô hình thời tiết)
- Routing: Valhalla + OpenStreetMap
- Tìm kiếm địa điểm: Photon + OpenStreetMap

## Lưu ý quan trọng

- ⚠️ Thời gian di chuyển **chưa tính kẹt xe**
- ⚠️ Cảnh báo mưa dựa trên dữ liệu mô hình theo ô lưới
- 🔒 Tọa độ nhà do người dùng chủ động lưu nằm trên trình duyệt và có thể xóa trong Nhà đã lưu

