# Valhalla Routing Engine & Studio Web UI

**English** | [Tiếng Việt](README.vi.md)

Docker deployment of [Valhalla](https://github.com/valhalla/valhalla) (`ghcr.io/valhalla/valhalla-scripted:3.9.3`) preconfigured for **Vietnam** (`vietnam-latest.osm.pbf`), paired with **Valhalla Studio** — a modern React 19 + Vite + Tailwind CSS v4 + Leaflet Web UI for testing all 13 Valhalla API endpoints interactively.

## About

![Valhalla Studio Web UI](web/map.png)

This repository provides a ready-to-run local routing stack and interactive developer playground based on the open-source **Valhalla** routing engine. It supports:

- **Turn-by-turn navigation & multi-stop optimization:** Route planning and TSP waypoint reordering (`route`, `optimized_route`) across multiple travel modes (`auto`, `motorcycle`, `motor_scooter`, `bicycle`, `pedestrian`, `bus`, `truck`) with Vietnamese (`vi-VN`) and English (`en-US`) instructions.
- **Distance & time matrices:** Many-to-many travel time/distance tables (`sources_to_targets`) and optimal least-cost meeting points (`centroid`).
- **Reachability & spatial analysis:** Time/distance contour polygons (`isochrone`), road network lookup (`locate`), elevation profiling (`height`, when enabled), and GTFS transit availability checks (`transit_available`).
- **GPS map matching & graph debugging:** Snapping raw GPS traces to roads (`trace_route`, `trace_attributes`), inspecting visited graph edges (`expansion`), and downloading Mapbox Vector Tiles (`tile`).
- **Interactive testing UI:** Visually edit requests, drag waypoints, inspect responses, copy `cURL` commands, and browse request history directly in the browser.

## Features

- **Pinned Docker Deployment:** Uses `ghcr.io/valhalla/valhalla-scripted:3.9.3` with persistent storage under `./custom_files` (includes `admins.sqlite`, `timezones.sqlite`, and packaged `valhalla_tiles.tar` for fast restarts).
- **Valhalla Studio Web UI (`web/`):**
  - Full-bleed **map-first** workspace with a 56px icon rail, searchable 13-endpoint catalog drawer, and collapsible frosted-glass Inspector.
  - **Light / Dark theme** synced across UI chrome, code highlighting, and keyless map layers (`Dark`, `Light`, `OSM`, `Esri Satellite`).
  - **Vietnam sovereignty overlay** across all basemap styles affirming **Quần đảo Hoàng Sa** (Da Nang) and **Quần đảo Trường Sa** (Khanh Hoa) as Vietnamese territory, plus a quick-jump **`Việt Nam`** button.
  - **Form & JSON editor:** Visual costing cards with icons, waypoint management (drag-to-move pins, swap start/end, auto re-run), isochrone contour builder, matrix source/target toggle, syntax-highlighted JSON, cURL generator, and `localStorage` request history.

## Project Structure

```text
valhalla/
├── docker-compose.yml   # Valhalla 3.9.3 container configuration
├── custom_files/        # Downloaded OSM extract, SQLite DBs, valhalla.json & tiles (gitignored)
├── web/                 # Valhalla Studio (React + Vite + Tailwind CSS v4 + Leaflet)
├── README.md            # English documentation (main)
└── README.vi.md         # Vietnamese documentation
```

## Quick Start

### 1. Run Valhalla with Docker

```bash
docker compose up -d
docker compose logs -f valhalla
```

> On the first launch, Valhalla downloads `vietnam-latest.osm.pbf` from Geofabrik and builds the routing tiles (including admin boundaries, time zones, and `valhalla_tiles.tar`). Subsequent restarts reuse the existing tiles automatically because `use_tiles_ignore_pbf=True`.

Common management commands:

```bash
docker compose ps                 # Check container health
docker compose restart valhalla   # Restart after editing custom_files/valhalla.json
docker compose down               # Stop and remove container
```

### 2. Run the Web UI (`web/`)

```bash
cd web
npm install
npm run dev
```

Open `http://localhost:5173`. For a production build:

```bash
npm run build
npm run preview
```

## Quick API Examples

Check server status:

```bash
curl http://localhost:8002/status
```

Sample route (Hoan Kiem Lake → Ho Chi Minh Mausoleum, Hanoi):

```bash
curl -X POST http://localhost:8002/route \
  -H "Content-Type: application/json" \
  -d '{"locations":[{"lat":21.028511,"lon":105.854444},{"lat":21.036897,"lon":105.834667}],"costing":"auto","language":"vi-VN"}'
```

## Supported Endpoints (13)

| Group | Endpoints |
| :--- | :--- |
| **System & Lookup** | `GET /status`, `POST /locate`, `POST /height`, `POST /transit_available` |
| **Routing & Matrix** | `POST /route`, `POST /optimized_route`, `POST /sources_to_targets`, `POST /centroid` |
| **Spatial & Map Matching** | `POST /isochrone`, `POST /trace_route`, `POST /trace_attributes`, `POST /expansion` |
| **Vector Tiles** | `GET /tile/{z}/{x}/{y}.mvt` (supports `?verbose=true`) |

## Configuration Notes

- **Distance limits (`max_distance`):** Edit `service_limits.<costing>.max_distance` in `custom_files/valhalla.json` (in meters), then run `docker compose restart valhalla`. Default limits are `5,000,000 m` for `auto`/`bus`/`taxi`/`truck` and `500,000 m` for `motorcycle`/`motor_scooter`/`bicycle`.
- **Browser CORS:** Valhalla's built-in HTTP server returns `405 Method Not Allowed` for `OPTIONS` preflight requests. Valhalla Studio sends `POST` requests with `Content-Type: text/plain;charset=UTF-8` (a CORS-safelisted simple request) to avoid preflight failures while developing locally. For production, place a reverse proxy (e.g., Nginx) in front of Valhalla to handle `OPTIONS` requests.
- **Elevation (`/height`):** Returns `null` unless `build_elevation=True` is enabled in `docker-compose.yml` and tiles are rebuilt.
