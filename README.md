# Valhalla Routing Engine (Docker)

Triển khai [Valhalla](https://github.com/valhalla/valhalla) bằng `ghcr.io/valhalla/valhalla-scripted:3.9.3` với dữ liệu bản đồ Việt Nam (`vietnam-latest.osm.pbf`).

## Khởi chạy & quản lý

```powershell
# Khởi chạy
docker compose up -d

# Xem log build tiles / trạng thái
docker compose logs -f valhalla

# Dừng service
docker compose down
```

Dữ liệu tải về và tiles đã build được lưu bền vững tại `./custom_files`. Các lần khởi động sau sẽ dùng ngay `valhalla_tiles.tar` mà không cần tải hay build lại.

## Kiểm thử nhanh API

- Trạng thái server:
  ```powershell
  curl http://localhost:8002/status
  ```
- Chỉ đường mẫu (Hà Nội: Hồ Hoàn Kiếm → Lăng Bác):
  ```powershell
  curl -X POST http://localhost:8002/route -H "Content-Type: application/json" -d '{"locations":[{"lat":21.028511,"lon":105.854444},{"lat":21.036897,"lon":105.834667}],"costing":"auto"}'
  ```

## Giao diện Web UI kiểm thử API (React)

Thư mục `web/` chứa ứng dụng **Valhalla Studio** (React 19 + Vite + Tailwind CSS v4 + Leaflet + Lucide Icons) hỗ trợ kiểm thử trực quan toàn bộ **13 endpoint** của Valhalla.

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

Tính năng chính:
- **Form trực quan & JSON editor:** Chọn nhanh phương tiện (`costing`), ngôn ngữ, đơn vị, mốc `contours` (isochrone), `shape_match`, `action` (expansion), hoặc chuyển sang JSON thô đồng bộ hai chiều với bản đồ.
- **Bản đồ tương tác:** Click để thêm điểm, kéo thả pin (hỗ trợ nút **Auto** tự gọi lại API), tìm kiếm địa điểm ở Việt Nam (Nominatim), chuyển nhanh 5 thành phố và 4 kiểu nền bản đồ (`OSM`, `Dark`, `Light`, `Vệ tinh`).
- **Lịch sử & DevTools:** Lưu 20 request gần nhất (`localStorage`), xem **Tóm tắt**, **JSON** (tô màu cú pháp + tải file) và **cURL**; nhấn `Ctrl+Enter` để gửi nhanh.
