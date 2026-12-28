export const CITIES = [
  { id: 'vn', name: 'Việt Nam', center: [14.2, 110.2], zoom: 5 },
  { id: 'hanoi', name: 'Hà Nội', center: [21.028511, 105.8445], zoom: 13 },
  { id: 'hcm', name: 'TP.HCM', center: [10.776889, 106.700806], zoom: 13 },
  { id: 'danang', name: 'Đà Nẵng', center: [16.054407, 108.202167], zoom: 13 },
  { id: 'hue', name: 'Huế', center: [16.463713, 107.590866], zoom: 13 },
  { id: 'cantho', name: 'Cần Thơ', center: [10.045162, 105.746857], zoom: 13 },
];

export const VIETNAM_SOVEREIGNTY = [
  {
    id: 'hoang-sa',
    name: 'Quần đảo Hoàng Sa',
    admin: 'TP. Đà Nẵng · Việt Nam',
    center: [16.52, 112.0],
    // 15°45′B–17°15′B, 111°00′Đ–113°00′Đ
    bounds: [
      [15.75, 111.0],
      [17.25, 113.0],
    ],
    islands: [
      { name: 'Đảo Phú Lâm (Hoàng Sa)', coords: [16.835, 112.338] },
      { name: 'Đảo Tri Tôn (Hoàng Sa)', coords: [15.784, 111.185] },
    ],
  },
  {
    id: 'truong-sa',
    name: 'Quần đảo Trường Sa',
    admin: 'Tỉnh Khánh Hòa · Việt Nam',
    center: [9.65, 114.25],
    // 6°30′B–12°00′B, 111°30′Đ–117°20′Đ
    bounds: [
      [6.5, 111.5],
      [12.0, 117.33],
    ],
    islands: [
      { name: 'Đảo Trường Sa Lớn', coords: [8.645, 111.92] },
      { name: 'Đảo Song Tử Tây', coords: [11.429, 114.332] },
    ],
  },
];

export const COSTING_OPTIONS = [
  { value: 'auto', label: 'Ô tô', desc: 'auto' },
  { value: 'motor_scooter', label: 'Xe ga', desc: 'motor_scooter' },
  { value: 'motorcycle', label: 'Mô tô', desc: 'motorcycle' },
  { value: 'bicycle', label: 'Xe đạp', desc: 'bicycle' },
  { value: 'pedestrian', label: 'Đi bộ', desc: 'pedestrian' },
  { value: 'bus', label: 'Xe buýt', desc: 'bus' },
  { value: 'truck', label: 'Xe tải', desc: 'truck' },
];

export const MAP_STYLES = [
  {
    id: 'dark',
    name: 'Dark',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
    className: 'map-tiles-dark',
  },
  {
    id: 'osm',
    name: 'OSM',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
    className: '',
  },
  {
    id: 'voyager',
    name: 'Light',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
    className: 'map-tiles-light',
  },
  {
    id: 'satellite',
    name: 'Vệ tinh',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
    maxZoom: 19,
    className: '',
  },
];

export const ENDPOINT_GROUPS = [
  {
    label: 'Hệ thống & Tra cứu',
    items: [
      {
        id: 'status',
        name: 'status',
        method: 'GET',
        path: '/status',
        desc: 'Kiểm tra trạng thái máy chủ, phiên bản Valhalla, thời điểm build tiles và danh sách action.',
        mapMode: 'none',
        mapHint: 'Endpoint này không cần chọn tọa độ.',
        preset: () => null,
      },
      {
        id: 'locate',
        name: 'locate',
        method: 'POST',
        path: '/locate',
        desc: 'Tìm cạnh đường và nút đồ thị (edges & nodes) gần nhất với tọa độ chỉ định.',
        mapMode: 'locations',
        mapHint: 'Click bản đồ để thêm điểm · Kéo pin để di chuyển.',
        hasCosting: true,
        preset: () => ({
          locations: [{ lat: 21.028511, lon: 105.854444 }],
          costing: 'auto',
          verbose: false,
        }),
      },
      {
        id: 'height',
        name: 'height',
        method: 'POST',
        path: '/height',
        desc: 'Lấy độ cao địa hình theo chuỗi tọa độ shape (cần build_elevation=True để có dữ liệu thực).',
        mapMode: 'shape',
        mapHint: 'Click bản đồ để thêm điểm đo độ cao · Kéo pin để dời.',
        preset: () => ({
          range: true,
          shape: [
            { lat: 21.028511, lon: 105.854444 },
            { lat: 21.036897, lon: 105.834667 },
          ],
        }),
      },
      {
        id: 'transit_available',
        name: 'transit_available',
        method: 'POST',
        path: '/transit_available',
        desc: 'Kiểm tra quanh tọa độ có dữ liệu giao thông công cộng (GTFS) hay không.',
        mapMode: 'locations',
        mapHint: 'Click bản đồ để thêm điểm kiểm tra transit.',
        preset: () => ({
          locations: [{ lat: 21.028511, lon: 105.854444, radius: 500 }],
        }),
      },
    ],
  },
  {
    label: 'Chỉ đường & Ma trận',
    items: [
      {
        id: 'route',
        name: 'route',
        method: 'POST',
        path: '/route',
        desc: 'Tính lộ trình chi tiết giữa 2 hoặc nhiều điểm kèm hướng dẫn rẽ từng bước.',
        mapMode: 'locations',
        mapHint: 'Click bản đồ để thêm điểm đi / qua / đến · Kéo pin để đổi lộ trình.',
        hasCosting: true,
        hasLanguage: true,
        hasUnits: true,
        preset: () => ({
          locations: [
            { lat: 21.028511, lon: 105.854444 },
            { lat: 21.036897, lon: 105.834667 },
          ],
          costing: 'auto',
          language: 'vi-VN',
          directions_options: { units: 'kilometers' },
        }),
      },
      {
        id: 'optimized_route',
        name: 'optimized_route',
        method: 'POST',
        path: '/optimized_route',
        desc: 'Tối ưu thứ tự ghé thăm nhiều điểm (TSP, giữ cố định điểm đầu và cuối).',
        mapMode: 'locations',
        mapHint: 'Thêm ≥ 3 điểm trên bản đồ để tối ưu thứ tự ghé.',
        hasCosting: true,
        hasLanguage: true,
        preset: () => ({
          locations: [
            { lat: 21.028511, lon: 105.854444 },
            { lat: 21.011056, lon: 105.847302 },
            { lat: 21.036897, lon: 105.834667 },
            { lat: 21.003118, lon: 105.820141 },
          ],
          costing: 'auto',
          language: 'vi-VN',
        }),
      },
      {
        id: 'sources_to_targets',
        name: 'sources_to_targets',
        method: 'POST',
        path: '/sources_to_targets',
        desc: 'Tính ma trận khoảng cách và thời gian giữa tập điểm đi (sources) và điểm đến (targets).',
        mapMode: 'matrix',
        mapHint: 'Chọn chế độ Click → Source hoặc Target rồi click bản đồ.',
        hasCosting: true,
        hasUnits: true,
        preset: () => ({
          sources: [
            { lat: 21.028511, lon: 105.854444 },
            { lat: 21.036897, lon: 105.834667 },
          ],
          targets: [
            { lat: 21.011056, lon: 105.847302 },
            { lat: 21.003118, lon: 105.820141 },
            { lat: 21.045708, lon: 105.814502 },
          ],
          costing: 'auto',
          units: 'kilometers',
        }),
      },
      {
        id: 'centroid',
        name: 'centroid',
        method: 'POST',
        path: '/centroid',
        desc: 'Tìm điểm hội tụ trung tâm tối ưu (tổng chi phí thấp nhất) từ nhiều vị trí.',
        mapMode: 'locations',
        mapHint: 'Thêm ≥ 3 điểm để tính điểm gặp mặt tối ưu.',
        hasCosting: true,
        hasUnits: true,
        preset: () => ({
          locations: [
            { lat: 21.028511, lon: 105.854444 },
            { lat: 21.036897, lon: 105.834667 },
            { lat: 21.003118, lon: 105.820141 },
          ],
          costing: 'auto',
          units: 'kilometers',
        }),
      },
    ],
  },
  {
    label: 'Không gian & Map Matching',
    items: [
      {
        id: 'isochrone',
        name: 'isochrone',
        method: 'POST',
        path: '/isochrone',
        desc: 'Tính vùng có thể đi tới trong các mốc thời gian (phút) hoặc khoảng cách (km).',
        mapMode: 'locations',
        mapHint: 'Click hoặc kéo pin để chọn tâm vùng phủ isochrone.',
        hasCosting: true,
        preset: () => ({
          locations: [{ lat: 21.028511, lon: 105.854444 }],
          costing: 'auto',
          contours: [
            { time: 5, color: '10b981' },
            { time: 10, color: 'f59e0b' },
            { time: 15, color: 'ef4444' },
          ],
          polygons: true,
        }),
      },
      {
        id: 'trace_route',
        name: 'trace_route',
        method: 'POST',
        path: '/trace_route',
        desc: 'Khớp chuỗi điểm GPS (map matching) lên đường thực tế kèm chỉ dẫn.',
        mapMode: 'shape',
        mapHint: 'Click bản đồ để vẽ chuỗi điểm GPS (shape).',
        hasCosting: true,
        hasLanguage: true,
        preset: () => ({
          shape: [
            { lat: 21.028511, lon: 105.854444 },
            { lat: 21.031523, lon: 105.851196 },
            { lat: 21.033821, lon: 105.845274 },
            { lat: 21.036897, lon: 105.834667 },
          ],
          costing: 'auto',
          shape_match: 'map_snap',
          language: 'vi-VN',
        }),
      },
      {
        id: 'trace_attributes',
        name: 'trace_attributes',
        method: 'POST',
        path: '/trace_attributes',
        desc: 'Khớp GPS và trích xuất chi tiết thuộc tính từng đoạn đường (tên, tốc độ, hạng đường, ...).',
        mapMode: 'shape',
        mapHint: 'Click bản đồ để vẽ chuỗi điểm GPS (shape).',
        hasCosting: true,
        preset: () => ({
          shape: [
            { lat: 21.028511, lon: 105.854444 },
            { lat: 21.031523, lon: 105.851196 },
            { lat: 21.033821, lon: 105.845274 },
            { lat: 21.036897, lon: 105.834667 },
          ],
          costing: 'auto',
          shape_match: 'map_snap',
          filters: {
            attributes: [
              'edge.names',
              'edge.speed',
              'edge.length',
              'edge.road_class',
              'edge.surface',
              'shape',
            ],
            action: 'include',
          },
        }),
      },
      {
        id: 'expansion',
        name: 'expansion',
        method: 'POST',
        path: '/expansion',
        desc: 'Xuất GeoJSON các cạnh đồ thị mà thuật toán duyệt qua (debug route / isochrone).',
        mapMode: 'locations',
        mapHint: 'Click bản đồ để thêm điểm kiểm tra vùng duyệt đồ thị.',
        hasCosting: true,
        preset: () => ({
          action: 'route',
          locations: [
            { lat: 21.028511, lon: 105.854444 },
            { lat: 21.033821, lon: 105.845274 },
          ],
          costing: 'auto',
          skip_opposites: true,
          dedupe: true,
          expansion_properties: ['duration', 'distance'],
        }),
      },
    ],
  },
  {
    label: 'Vector Tiles',
    items: [
      {
        id: 'tile',
        name: 'tile',
        method: 'GET',
        path: '/tile/{z}/{x}/{y}.mvt',
        desc: 'Tải Mapbox Vector Tile (.mvt) của đồ thị định tuyến tại tọa độ (z, x, y).',
        mapMode: 'tile',
        mapHint: 'Click bản đồ để tự động tính chỉ số ô tile (z, x, y).',
        preset: () => null,
      },
    ],
  },
];

export const ENDPOINTS = ENDPOINT_GROUPS.flatMap((g) => g.items);

export const DEFAULT_TILE = { z: 14, x: 13009, y: 7212, verbose: false };
