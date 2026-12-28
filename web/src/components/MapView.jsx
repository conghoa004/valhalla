import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Maximize2,
  Search,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { CITIES, MAP_STYLES, VIETNAM_SOVEREIGNTY } from '../data/endpoints.js';
import {
  decodePolyline6,
  escapeHtml,
  latLonToTile,
  roundCoord,
  tileBounds,
} from '../utils/geo.js';

function createPin(label, variant = 'default') {
  return L.divIcon({
    className: '',
    html: `<div class="v-pin v-pin-${variant}">${escapeHtml(label)}</div>`,
    iconSize: variant === 'centroid' ? [34, 34] : [28, 28],
    iconAnchor: variant === 'centroid' ? [17, 17] : [14, 14],
  });
}

export default function MapView({
  theme,
  endpoint,
  parsedObj,
  tile,
  response,
  flyTarget,
  inspectorOpen,
  onMapClick,
  onMovePoint,
  onUndoPoint,
  onClearPoints,
  onClearResults,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const inputLayerRef = useRef(null);
  const resultLayerRef = useRef(null);
  const onMapClickRef = useRef(onMapClick);
  const onMovePointRef = useRef(onMovePoint);
  const tileRef = useRef(tile);

  const [styleId, setStyleId] = useState(theme === 'dark' ? 'dark' : 'voyager');
  const [userPickedStyle, setUserPickedStyle] = useState(false);
  const [cursor, setCursor] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  onMapClickRef.current = onMapClick;
  onMovePointRef.current = onMovePoint;
  tileRef.current = tile;

  // Sync map base style with theme unless manually overridden
  useEffect(() => {
    if (!userPickedStyle) {
      setStyleId(theme === 'dark' ? 'dark' : 'voyager');
    }
  }, [theme, userPickedStyle]);

  // Init Leaflet once
  useEffect(() => {
    const map = L.map(containerRef.current, { zoomControl: false }).setView(
      [21.028511, 105.8445],
      13
    );
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const initialStyle =
      MAP_STYLES.find((s) => s.id === (theme === 'dark' ? 'dark' : 'voyager')) ||
      MAP_STYLES[0];
    tileLayerRef.current = L.tileLayer(initialStyle.url, {
      attribution: initialStyle.attribution,
      maxZoom: initialStyle.maxZoom,
      className: initialStyle.className || '',
    }).addTo(map);

    // Vietnam sovereignty overlay pane (Hoàng Sa & Trường Sa)
    map.createPane('sovereigntyPane');
    map.getPane('sovereigntyPane').style.zIndex = 350;
    const sovereigntyLayer = L.layerGroup().addTo(map);
    const islandDetailLayer = L.layerGroup().addTo(map);

    VIETNAM_SOVEREIGNTY.forEach((area) => {
      L.rectangle(area.bounds, {
        pane: 'sovereigntyPane',
        color: '#da251d',
        weight: 1.25,
        dashArray: '6,5',
        fillColor: '#da251d',
        fillOpacity: 0.05,
        interactive: false,
      }).addTo(sovereigntyLayer);

      L.marker(area.center, {
        pane: 'sovereigntyPane',
        zIndexOffset: 200,
        icon: L.divIcon({
          className: '',
          html: `<div class="vn-archipelago-label">
            <div class="vn-archipelago-title">
              <span class="vn-archipelago-star">★</span>
              <span>${escapeHtml(area.name)}</span>
            </div>
            <div class="vn-archipelago-sub">${escapeHtml(area.admin)}</div>
          </div>`,
          iconSize: [0, 0],
        }),
      })
        .bindPopup(
          `<b>${escapeHtml(area.name)}</b><br><span style="font-size:11.5px">${escapeHtml(area.admin)}</span>`
        )
        .addTo(sovereigntyLayer);

      area.islands.forEach((isl) => {
        L.marker(isl.coords, {
          pane: 'sovereigntyPane',
          icon: L.divIcon({
            className: '',
            html: `<div class="vn-island-chip"><span style="color:#da251d">●</span>${escapeHtml(isl.name)}</div>`,
            iconSize: [0, 0],
            iconAnchor: [-6, 10],
          }),
        })
          .bindPopup(`<b>${escapeHtml(isl.name)}</b><br>${escapeHtml(area.admin)}`)
          .addTo(islandDetailLayer);
      });
    });

    const syncIslandDetail = () => {
      const z = map.getZoom();
      if (z >= 7) {
        if (!map.hasLayer(islandDetailLayer)) map.addLayer(islandDetailLayer);
      } else if (map.hasLayer(islandDetailLayer)) {
        map.removeLayer(islandDetailLayer);
      }
      if (z <= 10) {
        if (!map.hasLayer(sovereigntyLayer)) map.addLayer(sovereigntyLayer);
      } else if (map.hasLayer(sovereigntyLayer)) {
        map.removeLayer(sovereigntyLayer);
      }
    };
    syncIslandDetail();
    map.on('zoomend', syncIslandDetail);

    inputLayerRef.current = L.layerGroup().addTo(map);
    resultLayerRef.current = L.layerGroup().addTo(map);

    map.on('mousemove', (e) => {
      setCursor({ lat: e.latlng.lat, lon: e.latlng.lng });
    });
    map.on('click', (e) => {
      onMapClickRef.current?.(roundCoord(e.latlng.lat), roundCoord(e.latlng.lng));
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Switch tile layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const style = MAP_STYLES.find((s) => s.id === styleId) || MAP_STYLES[0];
    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);
    tileLayerRef.current = L.tileLayer(style.url, {
      attribution: style.attribution,
      maxZoom: style.maxZoom,
      className: style.className || '',
    }).addTo(map);
  }, [styleId]);

  // Fly to city/search
  useEffect(() => {
    if (!flyTarget || !mapRef.current) return;
    mapRef.current.flyTo(flyTarget.center, flyTarget.zoom || 13, { duration: 0.7 });
  }, [flyTarget]);

  const fitAll = () => {
    const map = mapRef.current;
    if (!map) return;
    const fg = L.featureGroup();
    inputLayerRef.current?.eachLayer((l) => fg.addLayer(l));
    resultLayerRef.current?.eachLayer((l) => fg.addLayer(l));
    const bounds = fg.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, {
        paddingTopLeft: inspectorOpen && window.innerWidth >= 640 ? [440, 60] : [48, 60],
        paddingBottomRight: [48, 60],
      });
    }
  };

  // Input markers / tile rectangle
  useEffect(() => {
    const layer = inputLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    if (endpoint.id === 'tile') {
      const bounds = tileBounds(tile.z, tile.x, tile.y);
      L.rectangle(bounds, {
        color: '#6366f1',
        weight: 2,
        fillColor: '#6366f1',
        fillOpacity: 0.16,
      })
        .bindPopup(`Tile z=${tile.z}, x=${tile.x}, y=${tile.y}`)
        .addTo(layer);
      return;
    }

    if (endpoint.mapMode === 'none' || !parsedObj) return;

    const addDraggablePin = (key, idx, pt, label, variant, title) => {
      if (typeof pt.lat !== 'number' || typeof pt.lon !== 'number') return;
      const marker = L.marker([pt.lat, pt.lon], {
        icon: createPin(label, variant),
        draggable: true,
      })
        .bindPopup(
          `<b>${escapeHtml(title)}</b><br><span style="font-family:monospace;font-size:11px">${pt.lat.toFixed(6)}, ${pt.lon.toFixed(6)}</span>`
        )
        .addTo(layer);
      marker.on('dragend', (e) => {
        const ll = e.target.getLatLng();
        onMovePointRef.current?.(key, idx, roundCoord(ll.lat), roundCoord(ll.lng));
      });
    };

    if (endpoint.mapMode === 'matrix') {
      (parsedObj.sources || []).forEach((p, i) =>
        addDraggablePin('sources', i, p, `S${i + 1}`, 'default', `Source ${i + 1}`)
      );
      (parsedObj.targets || []).forEach((p, i) =>
        addDraggablePin('targets', i, p, `T${i + 1}`, 'target', `Target ${i + 1}`)
      );
    } else if (endpoint.mapMode === 'shape') {
      const pts = parsedObj.shape || [];
      const coords = [];
      pts.forEach((p, i) => {
        if (typeof p.lat === 'number' && typeof p.lon === 'number') {
          coords.push([p.lat, p.lon]);
          const variant = i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'default';
          addDraggablePin('shape', i, p, String(i + 1), variant, `Điểm GPS ${i + 1}`);
        }
      });
      if (coords.length >= 2) {
        L.polyline(coords, { color: '#94a3b8', weight: 2, dashArray: '5,6' }).addTo(layer);
      }
    } else if (endpoint.mapMode === 'locations') {
      const pts = parsedObj.locations || [];
      pts.forEach((p, i) => {
        const variant =
          pts.length >= 2 && i === 0
            ? 'start'
            : pts.length >= 2 && i === pts.length - 1
            ? 'end'
            : 'default';
        addDraggablePin('locations', i, p, String(i + 1), variant, `Điểm ${i + 1}`);
      });
    }
  }, [endpoint, parsedObj, tile]);

  // Response layers
  useEffect(() => {
    const layer = resultLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!response || !response.ok || !response.data) return;

    const data = response.data;
    const reqObj = response.reqObj;
    const legColors = ['#6366f1', '#10b981', '#f59e0b', '#ec4899'];

    if (data.trip && Array.isArray(data.trip.legs)) {
      data.trip.legs.forEach((leg, li) => {
        if (leg.shape) {
          const pts = decodePolyline6(leg.shape);
          L.polyline(pts, {
            color: legColors[li % legColors.length],
            weight: 10,
            opacity: 0.22,
          }).addTo(layer);
          L.polyline(pts, {
            color: legColors[li % legColors.length],
            weight: 4.5,
            opacity: 0.96,
          }).addTo(layer);
        }
      });
      fitAll();
    } else if (endpoint.id === 'isochrone' && data.type === 'FeatureCollection') {
      L.geoJSON(data, {
        style: (feature) => {
          const p = feature.properties || {};
          const col = p.fillColor || p.fill || p.color || '#6366f1';
          return {
            color: col,
            weight: 2,
            fillColor: col,
            fillOpacity: p.fillOpacity ?? 0.26,
          };
        },
        onEachFeature: (feature, l) => {
          const p = feature.properties || {};
          l.bindPopup(
            `Mốc: <b>${p.contour ?? '--'} ${p.metric === 'distance' ? 'km' : 'phút'}</b>`
          );
        },
      }).addTo(layer);
      fitAll();
    } else if (endpoint.id === 'expansion' && data.type === 'FeatureCollection') {
      L.geoJSON(data, {
        style: () => ({ color: '#38bdf8', weight: 2, opacity: 0.8 }),
        onEachFeature: (f, l) => {
          l.bindPopup(
            `<pre style="font-size:11px;margin:0">${escapeHtml(JSON.stringify(f.properties || {}, null, 2))}</pre>`
          );
        },
      }).addTo(layer);
      fitAll();
    } else if (
      endpoint.id === 'sources_to_targets' &&
      Array.isArray(data.sources_to_targets)
    ) {
      const sources = data.sources || reqObj?.sources || [];
      const targets = data.targets || reqObj?.targets || [];
      sources.forEach((s) => {
        targets.forEach((t) => {
          if (typeof s.lat === 'number' && typeof t.lat === 'number') {
            L.polyline(
              [
                [s.lat, s.lon],
                [t.lat, t.lon],
              ],
              { color: '#14b8a6', weight: 1.5, opacity: 0.6, dashArray: '4,5' }
            ).addTo(layer);
          }
        });
      });
      fitAll();
    } else if (endpoint.id === 'locate' && Array.isArray(data)) {
      data.forEach((item, idx) => {
        (item.edges || []).forEach((ed) => {
          if (typeof ed.correlated_lat === 'number' && typeof ed.correlated_lon === 'number') {
            L.circleMarker([ed.correlated_lat, ed.correlated_lon], {
              radius: 6,
              color: '#f59e0b',
              fillColor: '#fbbf24',
              fillOpacity: 0.9,
            })
              .bindPopup(
                `<b>Điểm ${idx + 1} · Edge</b><br>way_id: ${ed.way_id ?? '--'}<br>side: ${ed.side_of_street ?? '--'}`
              )
              .addTo(layer);
          }
        });
      });
      fitAll();
    } else if (endpoint.id === 'trace_attributes' && data.shape) {
      const pts = decodePolyline6(data.shape);
      L.polyline(pts, { color: '#10b981', weight: 5, opacity: 0.92 }).addTo(layer);
      fitAll();
    } else if (endpoint.id === 'centroid') {
      const c = data.centroid || data.location;
      if (c && typeof c.lat === 'number' && typeof c.lon === 'number') {
        L.marker([c.lat, c.lon], { icon: createPin('C', 'centroid') })
          .bindPopup(`<b>Điểm hội tụ</b><br>${c.lat.toFixed(6)}, ${c.lon.toFixed(6)}`)
          .addTo(layer);
        (reqObj?.locations || []).forEach((p) => {
          L.polyline(
            [
              [p.lat, p.lon],
              [c.lat, c.lon],
            ],
            { color: '#f59e0b', weight: 2, dashArray: '5,5' }
          ).addTo(layer);
        });
        fitAll();
      }
    }
  }, [response, endpoint.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Nominatim search
  const handleSearch = async (e) => {
    e.preventDefault();
    const q = searchText.trim();
    if (!q) return;
    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=vn&q=${encodeURIComponent(q)}`
      );
      const data = await res.json();
      setSearchResults(Array.isArray(data) ? data : []);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const selectSearchResult = (item) => {
    const lat = parseFloat(item.lat);
    const lon = parseFloat(item.lon);
    mapRef.current?.flyTo([lat, lon], 15, { duration: 0.7 });
    if (endpoint.id === 'tile') {
      latLonToTile(lat, lon, tileRef.current.z);
      onMapClickRef.current?.(roundCoord(lat), roundCoord(lon));
    }
    setSearchResults([]);
  };

  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="w-full h-full" />

      {/* Top-right floating search + toolbar + map styles */}
      <div className="absolute top-3.5 right-3.5 z-[1000] flex flex-col items-end gap-2 max-w-[calc(100vw-80px)]">
        <div className="flex flex-wrap items-center justify-end gap-2">
          {/* Place search */}
          <div className="relative hidden sm:block w-60">
            <form
              onSubmit={handleSearch}
              className="studio-glass flex items-center gap-2 rounded-xl border px-3 py-1.5"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--fg-subtle)' }} />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Tìm địa điểm..."
                className="bg-transparent text-xs w-full focus:outline-none"
                style={{ color: 'var(--fg)' }}
              />
              {searchText && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchText('');
                    setSearchResults([]);
                  }}
                  className="cursor-pointer"
                  style={{ color: 'var(--fg-subtle)' }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>
            {(searching || searchResults.length > 0) && (
              <div
                className="absolute right-0 mt-1.5 w-72 studio-glass-strong rounded-xl border overflow-hidden text-xs"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                {searching ? (
                  <div className="px-3 py-2" style={{ color: 'var(--fg-muted)' }}>
                    Đang tìm...
                  </div>
                ) : (
                  searchResults.map((r) => (
                    <button
                      key={r.place_id}
                      onClick={() => selectSearchResult(r)}
                      className="w-full text-left px-3 py-2 border-b last:border-0 line-clamp-2 cursor-pointer transition hover:opacity-80"
                      style={{ borderColor: 'var(--border)', color: 'var(--fg)' }}
                    >
                      {r.display_name}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Map style switcher */}
          <div
            className="studio-glass flex items-center p-1 rounded-xl border gap-0.5"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            {MAP_STYLES.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setUserPickedStyle(true);
                  setStyleId(s.id);
                }}
                className="px-2 py-1 text-[11px] font-medium rounded-lg transition cursor-pointer"
                style={{
                  background: styleId === s.id ? 'var(--accent)' : 'transparent',
                  color: styleId === s.id ? '#ffffff' : 'var(--fg-muted)',
                }}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>

        {/* Action pills */}
        <div
          className="studio-glass flex items-center gap-0.5 p-1 rounded-xl border"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          <button
            onClick={onUndoPoint}
            title="Hoàn tác điểm cuối"
            className="p-1.5 rounded-lg transition cursor-pointer hover:opacity-75"
            style={{ color: 'var(--fg-muted)' }}
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onClearPoints}
            title="Xóa tất cả điểm"
            className="p-1.5 rounded-lg transition cursor-pointer hover:text-rose-500"
            style={{ color: 'var(--fg-muted)' }}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onClearResults}
            className="px-2 py-1 text-[11px] font-medium rounded-lg transition cursor-pointer hover:opacity-75"
            style={{ color: 'var(--fg-muted)' }}
          >
            Ẩn kq
          </button>
          <button
            onClick={fitAll}
            title="Căn vừa bản đồ"
            className="p-1.5 rounded-lg text-white transition cursor-pointer"
            style={{ background: 'var(--accent)' }}
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Coordinate readout pill */}
        <div
          className="studio-glass hidden sm:block px-2.5 py-1 rounded-lg border text-[10.5px] font-mono tabular-nums"
          style={{ borderColor: 'var(--border)', color: 'var(--fg-muted)' }}
        >
          {cursor ? `${cursor.lat.toFixed(5)}, ${cursor.lon.toFixed(5)}` : endpoint.mapHint}
        </div>
      </div>
    </div>
  );
}
