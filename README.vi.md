# Valhalla Routing Engine & Studio Web UI

[English](README.md) | **Tiếng Việt**

Triển khai [Valhalla](https://github.com/valhalla/valhalla) bằng Docker (`ghcr.io/valhalla/valhalla-scripted:3.9.3`) cấu hình sẵn cho bản đồ **Việt Nam** (`vietnam-latest.osm.pbf`), kèm theo **Valhalla Studio** — giao diện Web UI hiện đại viết bằng React 19 + Vite + Tailwind CSS v4 + Leaflet để kiểm thử trực quan cả 13 endpoint API của Valhalla.

## Giới thiệu

![Valhalla Studio Web UI](web/map.png)

Repository này cung cấp sẵn môi trường chạy cục bộ và giao diện kiểm thử trực quan cho **Valhalla** (routing engine mã nguồn mở), hỗ trợ:

- **Chỉ đường & tối ưu lộ trình:** Dẫn đường từng bước và sắp xếp thứ tự ghé thăm nhiều điểm (`route`, `optimized_route`) cho nhiều loại phương tiện (`auto`, `motorcycle`, `motor_scooter`, `bicycle`, `pedestrian`, `bus`, `truck`), hỗ trợ tiếng Việt (`vi-VN`) và tiếng Anh (`en-US`).
- **Ma trận khoảng cách & điểm hội tụ:** Tính bảng khoảng cách/thời gian giữa nhiều điểm đi – điểm đến (`sources_to_targets`) và tìm điểm gặp mặt tối ưu (`centroid`).
- **Phân tích vùng tiếp cận & tra cứu dữ liệu:** Tính vùng đẳng thời/đẳng cự (`isochrone`), tìm cạnh/nút đường gần nhất (`locate`), lấy độ cao địa hình (`height`, khi bật) và kiểm tra dữ liệu giao thông công cộng GTFS (`transit_available`).
- **Khớp GPS & debug đồ thị:** Map matching chuỗi tọa độ GPS (`trace_route`, `trace_attributes`), xuất GeoJSON các cạnh thuật toán đã duyệt (`expansion`) và tải Mapbox Vector Tile (`tile`).
- **Kiểm thử trực quan trên trình duyệt:** Chỉnh sửa Form/JSON, kéo thả pin trên bản đồ, xem tóm tắt kết quả, copy lệnh `cURL` và xem lại lịch sử request.

## Tính năng nổi bật

- **Triển khai Docker cố định phiên bản:** Sử dụng `ghcr.io/valhalla/valhalla-scripted:3.9.3`, lưu dữ liệu bền vững tại `./custom_files` (kèm `admins.sqlite`, `timezones.sqlite` và `valhalla_tiles.tar` để khởi động lại nhanh).
- **Valhalla Studio Web UI (`web/`):**
  - Bố cục **map-first** toàn màn hình với thanh icon rail 56px, ngăn kéo tìm kiếm 13 API và panel Inspector kính mờ có thể thu gọn.
  - **Giao diện Sáng / Tối** đồng bộ với 4 kiểu nền bản đồ miễn phí không cần API key (`Dark`, `Light`, `OSM`, `Esri Satellite`).
  - **Lớp phủ chủ quyền biển đảo Việt Nam** trên cả 4 chế độ nền bản đồ: hiển thị **Quần đảo Hoàng Sa** (TP. Đà Nẵng) và **Quần đảo Trường Sa** (Tỉnh Khánh Hòa), kèm nút **`Việt Nam`** để xem toàn cảnh.
  - **Form & JSON editor:** Chọn phương tiện (`costing`) có icon, kéo thả pin trên bản đồ (hỗ trợ **Auto** tự gọi lại API), đảo chiều điểm, chỉnh `contours` cho `isochrone`, chế độ Source/Target cho `sources_to_targets`, syntax highlight JSON, xuất lệnh cURL và lưu lịch sử request (`localStorage`).

## Cấu trúc thư mục

```text
valhalla/
├── docker-compose.yml   # Cấu hình container Valhalla 3.9.3
├── custom_files/        # File .osm.pbf, SQLite, valhalla.json & tiles đã build (gitignore)
├── web/                 # Valhalla Studio (React + Vite + Tailwind CSS v4 + Leaflet)
├── README.md            # Tài liệu tiếng Anh (bản chính)
└── README.vi.md         # Tài liệu tiếng Việt
```

## Khởi chạy nhanh

### 1. Chạy Valhalla bằng Docker

```powershell
docker compose up -d
docker compose logs -f valhalla
```

> Ở lần chạy đầu tiên, Valhalla sẽ tự tải `vietnam-latest.osm.pbf` từ Geofabrik và build tiles (gồm ranh giới hành chính, múi giờ và `valhalla_tiles.tar`). Các lần khởi động sau sẽ dùng ngay tiles đã build nhờ `use_tiles_ignore_pbf=True`.

Các lệnh quản lý thường dùng:

```powershell
docker compose ps                 # Kiểm tra trạng thái container
docker compose restart valhalla   # Khởi động lại sau khi sửa custom_files/valhalla.json
docker compose down               # Dừng và gỡ container
```

### 2. Chạy Web UI (`web/`)

```powershell
cd web
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`. Để build bản production:

```powershell
npm run build
npm run preview
```

## Kiểm thử nhanh API

Kiểm tra trạng thái server:

```powershell
curl http://localhost:8002/status
```

Chỉ đường mẫu (Hà Nội: Hồ Hoàn Kiếm → Lăng Bác):

```powershell
curl -X POST http://localhost:8002/route -H "Content-Type: application/json" -d '{"locations":[{"lat":21.028511,"lon":105.854444},{"lat":21.036897,"lon":105.834667}],"costing":"auto","language":"vi-VN"}'
```

## Danh sách 13 Endpoint hỗ trợ

| Nhóm | Endpoint |
| :--- | :--- |
| **Hệ thống & Tra cứu** | `GET /status`, `POST /locate`, `POST /height`, `POST /transit_available` |
| **Chỉ đường & Ma trận** | `POST /route`, `POST /optimized_route`, `POST /sources_to_targets`, `POST /centroid` |
| **Không gian & Map Matching** | `POST /isochrone`, `POST /trace_route`, `POST /trace_attributes`, `POST /expansion` |
| **Vector Tiles** | `GET /tile/{z}/{x}/{y}.mvt` (hỗ trợ `?verbose=true`) |

## Lưu ý cấu hình

- **Giới hạn khoảng cách (`max_distance`):** Chỉnh `service_limits.<costing>.max_distance` trong `custom_files/valhalla.json` (đơn vị mét), sau đó chạy `docker compose restart valhalla`. Mặc định: `5.000.000 m` cho `auto`/`bus`/`taxi`/`truck` và `500.000 m` cho `motorcycle`/`motor_scooter`/`bicycle`.
- **CORS trên trình duyệt:** HTTP server mặc định của Valhalla trả `405 Method Not Allowed` cho preflight `OPTIONS`. Web UI sử dụng `Content-Type: text/plain;charset=UTF-8` (simple request) để tránh bị trình duyệt chặn khi test cục bộ; khi triển khai production nên đặt Nginx/reverse proxy phía trước để xử lý `OPTIONS`.
- **Độ cao (`/height`):** Trả về `null` nếu `build_elevation=False` trong `docker-compose.yml`.
