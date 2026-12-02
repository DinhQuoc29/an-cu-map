# Runbook vận hành pilot

Tài liệu này áp dụng cho bản đóng gói trong `docker-compose.yml`. Compose cung cấp health check cho PostgreSQL (profile `local-db`), Valhalla, backend và web; mọi cổng được publish bind vào `127.0.0.1` mặc định. Backend gọi Valhalla qua mạng nội bộ Docker. Database backend dùng các giá trị `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` đã phân giải trong Compose; có thể trỏ tới service `db` hoặc database ngoài. Chưa cấu hình TLS, lịch sao lưu hoặc kho lưu trữ archive bên ngoài máy chạy ứng dụng.

## Trước khi mở pilot

- Dùng Docker Compose 2.20 trở lên để hỗ trợ dependency tùy chọn cho database profile.
- Tạo `.env` từ `.env.example`; thay `DB_PASSWORD=changeme` bằng mật khẩu riêng, đủ mạnh. Không commit `.env` hoặc archive database.
- Đặt HTTPS ở reverse proxy/ingress trước khi chia sẻ ứng dụng ra Internet. Giữ `WEB_BIND_ADDRESS=127.0.0.1` để proxy trên host chuyển tiếp vào web mà không mở HTTP trực tiếp ra mạng.
- PostgreSQL Compose chỉ bind loopback ở `DB_PUBLISHED_PORT` (mặc định `5434`); Valhalla bind loopback ở `VALHALLA_BIND_ADDRESS=127.0.0.1`. Backend gọi Valhalla bằng tên dịch vụ `valhalla` trong Docker. Backend vào PostgreSQL qua `APP_DB_HOST`/`APP_DB_PORT`; khi host là `db`, kết nối đi qua mạng Compose, không cần publish cổng DB cho máy host.
- Nếu dùng PostgreSQL Compose, đặt `APP_DB_HOST=db` để backend kết nối qua mạng nội bộ. Nếu dùng database ngoài, xác nhận rõ host đó là nguồn dữ liệu đang chạy và backup phải trỏ đúng cùng nguồn.
- Khi dùng PostgreSQL Compose, bật cả hai profile bằng `docker compose --profile app --profile local-db up -d --build`. Khi dùng database ngoài, đặt `APP_DB_HOST`/`APP_DB_PORT` phù hợp rồi chỉ bật `--profile app`; Compose sẽ không khởi động database local.
- Chọn nơi lưu backup tách khỏi máy/container database, giới hạn quyền đọc và bật mã hóa ở ổ đĩa hoặc kho lưu trữ.
- Đặt lịch chạy backup ngoài Compose (ví dụ Windows Task Scheduler hoặc cron) và theo dõi kết quả. Mục tiêu khởi đầu: một bản mỗi ngày, giữ 14 bản ngày và 4 bản tuần theo chính sách lưu trữ của đơn vị vận hành.
- Ghi nhận người trực, kênh báo sự cố, thời điểm backup gần nhất và cách khôi phục trước khi mời người dùng.

## Tạo backup

Chạy ở thư mục gốc dự án, nơi có `docker-compose.yml` và `.env`:

```powershell
./infra/backup/postgres-backup.ps1 -BackupDirectory D:\AnCuBackups
```

Script đọc cấu hình database của backend sau khi Compose phân giải `.env`, chạy client PostgreSQL trong cùng mạng với backend, tạo custom archive bằng `pg_dump` và kiểm tra bằng `pg_restore --list`. Mặc định dùng image `postgis/postgis:18-3.7`, tương thích với PostgreSQL 18.6 đang được môi trường phát triển sử dụng; truyền `-ClientImage` nếu máy chủ database dùng major version khác. File có tên kèm thời gian và hậu tố duy nhất; script không xóa archive cũ. Thư mục mặc định `backups/` trong repo đã được Git bỏ qua, nhưng nên chọn ổ lưu trữ riêng có quyền truy cập giới hạn cho pilot.

Archive chỉ chứa database mà backend đang cấu hình để dùng. Nó không chứa `.env`, file PBF/tiles Valhalla hoặc dữ liệu của database khác. Không gửi mật khẩu qua tham số lệnh; script truyền nó qua môi trường tiến trình/container.

## Lập lịch backup trên Windows

Task dùng thông tin đăng nhập tương tác của người chạy, nên người đó cần đăng nhập và Docker Desktop cùng backend Compose phải đang chạy lúc tác vụ bắt đầu. Từ thư mục gốc dự án, xem trước cấu hình:

```powershell
./infra/backup/register-postgres-backup-task.ps1 -BackupDirectory D:\AnCuBackups -StartTime 02:00 -WhatIf
```

Đăng ký task hằng ngày sau khi kiểm tra phần xem trước:

```powershell
./infra/backup/register-postgres-backup-task.ps1 -BackupDirectory D:\AnCuBackups -StartTime 02:00
```

Task mặc định có tên `AnCuMap PostgreSQL daily backup`, bắt đầu ở lần 02:00 kế tiếp, chạy bù nếu máy lỡ lịch và thử lại mỗi 10 phút tối đa 3 lần. Muốn thay lịch đã tồn tại, truyền `-ReplaceExisting`. Gỡ lịch bằng `./infra/backup/register-postgres-backup-task.ps1 -Remove`; thao tác này giữ nguyên archive.

Sau lần chạy đầu, kiểm tra **Last Run Result** là `0x0` và archive mới xuất hiện trong thư mục đích với kích thước khác 0. Script backup tự kiểm tra cấu trúc archive bằng `pg_restore --list`; xem tab **History** khi task thất bại.

Thư mục backup cần quyền đọc giới hạn. Lịch task chỉ tạo archive trên đường dẫn đã chọn; pilot vẫn cần đồng bộ/copy archive sang kho lưu trữ tách khỏi máy ứng dụng, đặt retention theo chính sách và diễn tập khôi phục định kỳ. Không bật xóa archive tự động cho tới khi retention và bản sao độc lập đã được xác nhận.

## Kiểm tra trạng thái dịch vụ

```powershell
docker compose --profile app --profile local-db ps
curl.exe http://localhost:8088/api/health
```

Endpoint trả `200` khi database backend đang cấu hình và Valhalla đều sẵn sàng; trả `503` khi một trong hai phụ thuộc không sẵn sàng. Đọc các trường `database` và `routing` trong JSON để xác định nhánh cần kiểm tra. Với profile `local-db`, xem log bằng `docker compose --profile app --profile local-db logs --tail 200 db valhalla backend web`; khi dùng database ngoài, bỏ `db` và profile `local-db` khỏi lệnh.

Ảnh chụp trạng thái ngày 02/12/2026 ghi nhận health endpoint trả `UP` cho database và routing. Web bind `127.0.0.1:8088`, Valhalla bind `127.0.0.1:8002`, PostgreSQL Compose bind `127.0.0.1:5434`. Backend khi đó kết nối PostgreSQL 18.6 qua `host.docker.internal:5432`; service `db` trong Compose là PostgreSQL 16 và không có client đang kết nối. Với profile mới, service `db` chỉ khởi động khi bật `local-db`. PostgreSQL trên Windows vẫn listen `0.0.0.0:5432`; cần giới hạn listener này sau khi xác nhận các ứng dụng khác không phụ thuộc. Web, backend, Valhalla và database staging đều healthy; nếu đặt web sau reverse proxy HTTPS, cần cấu hình `TRUSTED_PROXY_CIDRS` bằng CIDR hẹp của proxy. Backend chưa chuyển sang database staging.

Frontend production tải `MapCanvas` bất đồng bộ và Nginx bật gzip cho JavaScript, CSS, SVG. Đo trực tiếp tài nguyên MapLibre ngày 02/12/2026: 803.415 byte không nén, 219.503 byte khi client nhận gzip. Đây là số byte truyền của tài nguyên, chưa phải phép đo thời gian tải hoàn chỉnh trên điện thoại.

Kiểm tra sâu cùng ngày xác nhận backend dùng PostgreSQL 18.6 tại `C:\Program Files\PostgreSQL\18\data`; `listen_addresses` đang là `*`, còn các dòng TCP trong `pg_hba.conf` chỉ cho `127.0.0.1/32` và `::1/128`. Kết nối JDBC của backend được server nhìn thấy từ `127.0.0.1`. PostgreSQL chạy dưới service `postgresql-x64-18`; thay `listen_addresses` cần restart service. Tài khoản hiện tại không có quyền điều khiển service, nên cấu hình vẫn để `*`.

Volume Compose `an-cu-map_pgdata` chứa cụm PostgreSQL 16 đã khởi tạo từ cấu hình cũ với database/role `ancu`; cấu hình Compose hiện phân giải thành database `an_cu_map` và role `postgres`. Health check `pg_isready` chỉ xác nhận server nhận kết nối, không xác nhận role/database ứng dụng. Không xóa hay ghi đè volume này khi chuẩn bị cutover.

Đích staging PostgreSQL 18 được khai báo bằng profile `database-migration`, dùng volume riêng `pgdata18_stage` và không publish cổng host. Khởi động bằng:

```powershell
docker compose --profile database-migration up -d db18-stage
```

Volume staging hiện đã nhận archive backend và được xác nhận PostgreSQL 18.7/PostGIS 3.7, Flyway phiên bản 7 và 59 điểm ngập lịch sử đã duyệt. Đối chiếu chỉ đọc với database nguồn cho thấy số dòng khớp ở cả 10 bảng:

| Bảng | Số dòng |
| --- | ---: |
| `air_measurement` | 0 |
| `air_station` | 0 |
| `amenity` | 4.982 |
| `flood_point` | 119 (60 demo, 59 lịch sử) |
| `flood_rain_grid` | 48 |
| `flood_report` | 0 |
| `flood_report_confirmation` | 0 |
| `flood_terrain_grid` | 4.235 |
| `flyway_schema_history` | 7 |
| `route_cache` | 23 |

Đây là số liệu tại thời điểm đối chiếu; route cache có thể đổi khi ứng dụng tiếp tục chạy. Staging dùng volume riêng và không publish cổng host; backend production vẫn dùng PostgreSQL trên Windows. Trước cutover, cần chốt thời điểm và người phụ trách, tạo backup mới, xác nhận kết nối ứng dụng/Flyway tới staging, chuyển cấu hình backend, rồi kiểm tra health và số liệu sau khi chuyển. Giữ nguyên nguồn Windows và các volume cũ cho tới khi nghiệm thu xong. Chỉ đổi listener PostgreSQL Windows sau khi xác nhận ứng dụng phụ thuộc và có tài khoản được phép restart service.

## Diễn tập khôi phục

Thực hiện trước pilot và định kỳ. Script khởi tạo một container PostgreSQL/PostGIS tạm, cô lập mạng và không publish cổng; archive được khôi phục vào database thử nghiệm trong container này, không đụng tới database đang phục vụ người dùng. Mặc định dùng PostgreSQL 18/PostGIS 3.7; truyền `-RestoreImage` nếu cần kiểm tra với image khác. Chạy lệnh từ thư mục gốc dự án.

1. Chọn archive đã sao chép ra khỏi máy ứng dụng và kiểm tra kích thước/tên file.
2. Chạy script diễn tập. Script kiểm tra archive bằng `pg_restore --list`, tạo database có tên ngẫu nhiên, khôi phục dữ liệu, rồi đọc phiên bản Flyway và số điểm ngập lịch sử đã duyệt:

   ```powershell
   ./infra/backup/postgres-restore-check.ps1 -ArchivePath D:\AnCuBackups\archive.dump
   ```

   Mặc định script xóa container tạm và volume của nó; archive gốc được giữ nguyên. Truyền `-KeepDatabase` nếu cần kiểm tra thủ công sau khi khôi phục thành công, rồi xóa container theo lệnh script in ra. Nếu khôi phục hoặc bước kiểm tra thất bại, script vẫn cố gắng xóa container dở dang.

3. Xác nhận phiên bản migration và số bản ghi hợp lý so với thời điểm backup; ghi lại thời gian khôi phục và kết quả.

Lần backup và restore staging mới nhất ngày 02/12/2026 thành công: archive từ PostgreSQL 18.6 có kích thước 264,310 byte tại `D:\AnCuBackups\ancu-20261202-141352-d6daf683.dump`; archive được khôi phục vào service staging PostgreSQL 18.7/PostGIS 3.7. Xác minh cho thấy Flyway ở phiên bản 7 (7 migration rows) và có 59 điểm ngập lịch sử đã duyệt. Archive được giữ ngoài repo.

Nếu khôi phục thất bại, giữ nguyên database đang chạy, lưu log lỗi và thử với một database thử nghiệm mới. Chỉ lập kế hoạch chuyển đổi sau khi đã có bản sao lưu độc lập và người phụ trách xác nhận dữ liệu cần phục hồi.

## Giới hạn báo cáo ngập cộng đồng

Backend hiện giới hạn mỗi địa chỉ IP ở mức 5 báo cáo mới và 20 lượt xác nhận trong một giờ. Bộ đếm Caffeine nằm trong bộ nhớ của từng backend; khởi động lại sẽ xóa bộ đếm và nhiều replica sẽ không chia sẻ giới hạn. Đây là biện pháp giảm spam cho pilot một replica, không phải xác thực danh tính.

Compose bật `FLOOD_TRUST_PROXY=true`; Nginx chỉ dùng `X-Forwarded-For` để đổi IP khi địa chỉ kết nối trực tiếp nằm trong `TRUSTED_PROXY_CIDRS`. Đặt biến này thành CIDR hẹp của reverse proxy HTTPS nhìn từ web container, phân cách nhiều dải bằng dấu phẩy; để trống nếu không có proxy. Nginx chuyển IP đã xác minh qua `X-Real-IP` và backend không đọc header do client tự gửi. Nếu bỏ trống khi chạy sau proxy, mọi người dùng có thể bị tính chung theo IP của proxy. Khi mở rộng nhiều backend, chuyển giới hạn sang kho dùng chung.

## Ghi nhận sự cố

- **Database DOWN:** nếu dùng database Compose, kiểm tra `docker compose --profile local-db logs db`, trạng thái volume và dung lượng ổ đĩa; không xóa volume `pgdata` để thử khắc phục.
- **Routing DOWN:** kiểm tra `docker compose logs valhalla` và `/status`; báo cáo vị trí vẫn có thể thiếu phần tuyến đường.
- **Backend/web DOWN:** kiểm tra health check và log service tương ứng; ghi thời điểm bắt đầu, phạm vi ảnh hưởng và bản triển khai gần nhất.
- **Nguồn dữ liệu ngoài lỗi:** xác nhận thẻ liên quan báo thiếu dữ liệu thay vì kết luận vị trí an toàn; ghi lại nguồn và thời điểm lỗi.
- **Khôi phục database:** dùng diễn tập ở trên, xác định rõ backup được chọn và khoảng dữ liệu có thể mất trước khi đổi lưu lượng.
