import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import TopBar from './components/TopBar.jsx';
import Sidebar from './components/Sidebar.jsx';
import RequestPanel from './components/RequestPanel.jsx';
import ResponsePanel from './components/ResponsePanel.jsx';
import MapView from './components/MapView.jsx';
import HistoryDrawer from './components/HistoryDrawer.jsx';
import { DEFAULT_TILE, ENDPOINTS } from './data/endpoints.js';
import { buildCurl, buildTileUrl, latLonToTile } from './utils/geo.js';

const HISTORY_KEY = 'valhalla_studio_history_v1';
const THEME_KEY = 'valhalla_studio_theme_v1';

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || 'dark');
  const [baseUrl, setBaseUrl] = useState('http://localhost:8002');
  const [endpointId, setEndpointId] = useState('route');
  const [rawJson, setRawJson] = useState(() =>
    JSON.stringify(ENDPOINTS.find((e) => e.id === 'route').preset(), null, 2)
  );
  const [tile, setTile] = useState(DEFAULT_TILE);
  const [matrixClickMode, setMatrixClickMode] = useState('sources');
  const [inspectorTab, setInspectorTab] = useState('config'); // 'config' | 'result'
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [autoRerun, setAutoRerun] = useState(true);
  const [health, setHealth] = useState({ state: 'idle', label: 'Kiểm tra' });
  const [flyTarget, setFlyTarget] = useState(null);
  const [toast, setToast] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const lastTileUrlRef = useRef(null);
  const toastTimerRef = useRef(null);

  // Sync theme attribute on root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const endpoint = useMemo(
    () => ENDPOINTS.find((e) => e.id === endpointId) || ENDPOINTS[0],
    [endpointId]
  );

  const { parsedObj, jsonError } = useMemo(() => {
    if (endpoint.method === 'GET') return { parsedObj: null, jsonError: null };
    try {
      return { parsedObj: JSON.parse(rawJson.trim() || '{}'), jsonError: null };
    } catch (err) {
      return { parsedObj: null, jsonError: err.message };
    }
  }, [rawJson, endpoint.method]);

  const curlCommand = useMemo(
    () => buildCurl(baseUrl, endpoint, rawJson, tile),
    [baseUrl, endpoint, rawJson, tile]
  );

  const showToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2200);
  }, []);

  const copyText = useCallback(
    async (text, label = 'Đã copy!') => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(label);
      } catch {
        showToast('Không thể copy tự động.');
      }
    },
    [showToast]
  );

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 20)));
    } catch {
      // ignore
    }
  }, [history]);

  const pingServer = useCallback(async () => {
    const clean = baseUrl.trim().replace(/\/+$/, '');
    setHealth({ state: 'checking', label: 'Đang kiểm tra...' });
    try {
      const res = await fetch(`${clean}/status`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setHealth({ state: 'online', label: `Online · v${data.version || '?'}` });
    } catch {
      setHealth({ state: 'offline', label: 'Offline' });
    }
  }, [baseUrl]);

  useEffect(() => {
    pingServer();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const selectEndpoint = useCallback((id) => {
    const ep = ENDPOINTS.find((e) => e.id === id);
    if (!ep) return;
    setEndpointId(id);
    const preset = ep.preset();
    setRawJson(preset ? JSON.stringify(preset, null, 2) : '');
    setResponse(null);
    setInspectorTab('config');
    setInspectorOpen(true);
  }, []);

  const updateJsonObj = useCallback(
    (updater) => {
      try {
        const cur = JSON.parse(rawJson.trim() || '{}');
        const next = updater(cur);
        setRawJson(JSON.stringify(next, null, 2));
        return next;
      } catch {
        showToast('JSON hiện không hợp lệ.');
        return null;
      }
    },
    [rawJson, showToast]
  );

  const executeRequest = useCallback(
    async (overrideEndpoint, overrideRawJson, overrideTile, switchToResult = true) => {
      const ep = overrideEndpoint || endpoint;
      const bodyStr = overrideRawJson !== undefined ? overrideRawJson : rawJson;
      const tileCfg = overrideTile || tile;
      const cleanBase = baseUrl.trim().replace(/\/+$/, '');

      setLoading(true);
      const t0 = performance.now();

      try {
        if (ep.id === 'tile') {
          const url = buildTileUrl(cleanBase, tileCfg);
          const res = await fetch(url);
          const ms = Math.round(performance.now() - t0);
          const buf = await res.arrayBuffer();
          const sizeKB = (buf.byteLength / 1024).toFixed(2);
          if (lastTileUrlRef.current) URL.revokeObjectURL(lastTileUrlRef.current);

          if (res.ok) {
            const blob = new Blob([buf], { type: 'application/vnd.mapbox-vector-tile' });
            const objUrl = URL.createObjectURL(blob);
            lastTileUrlRef.current = objUrl;
            setResponse({
              ok: true,
              statusLabel: `${res.status} OK`,
              ms,
              sizeKB,
              tileBlob: blob,
              tileUrl: objUrl,
              tileFilename: `tile_${tileCfg.z}_${tileCfg.x}_${tileCfg.y}.mvt`,
              contentType: res.headers.get('content-type'),
            });
          } else {
            const errTxt = new TextDecoder().decode(buf);
            setResponse({
              ok: false,
              statusLabel: `${res.status} ${res.statusText}`,
              ms,
              sizeKB,
              error: errTxt || 'Không tải được vector tile.',
            });
          }
          setHistory((prev) => [
            {
              id: `${Date.now()}-${Math.random()}`,
              ts: Date.now(),
              endpointId: ep.id,
              tile: tileCfg,
              ok: res.ok,
              statusCode: res.status,
              ms,
            },
            ...prev.slice(0, 19),
          ]);
          if (switchToResult) setInspectorTab('result');
          return;
        }

        let reqObj = null;
        const opts = { method: ep.method };
        if (ep.method === 'POST') {
          try {
            reqObj = JSON.parse(bodyStr.trim() || '{}');
          } catch (err) {
            showToast(`JSON không hợp lệ: ${err.message}`);
            return;
          }
          // Dùng text/plain (simple request) để tránh OPTIONS preflight 405 từ Valhalla
          opts.headers = { 'Content-Type': 'text/plain;charset=UTF-8' };
          opts.body = JSON.stringify(reqObj);
        }

        const res = await fetch(`${cleanBase}${ep.path}`, opts);
        const ms = Math.round(performance.now() - t0);
        const text = await res.text();
        const sizeKB = (new Blob([text]).size / 1024).toFixed(2);
        let data;
        try {
          data = JSON.parse(text);
        } catch {
          data = { raw: text };
        }

        setResponse({
          ok: res.ok,
          statusLabel: res.ok ? `${res.status} OK` : `${res.status} ${res.statusText}`,
          ms,
          sizeKB,
          data,
          reqObj,
          error: res.ok ? null : data.error || data.status || text || `Lỗi HTTP ${res.status}`,
        });

        setHistory((prev) => [
          {
            id: `${Date.now()}-${Math.random()}`,
            ts: Date.now(),
            endpointId: ep.id,
            rawJson: bodyStr,
            ok: res.ok,
            statusCode: res.status,
            ms,
          },
          ...prev.slice(0, 19),
        ]);
        if (switchToResult) setInspectorTab('result');
      } catch (err) {
        setResponse({
          ok: false,
          statusLabel: 'Lỗi kết nối',
          error: `Không kết nối được tới ${cleanBase} (${err.message}).`,
        });
        if (switchToResult) setInspectorTab('result');
      } finally {
        setLoading(false);
      }
    },
    [endpoint, rawJson, tile, baseUrl, showToast]
  );

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        executeRequest();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [executeRequest]);

  const handleMapClick = useCallback(
    (lat, lon) => {
      if (endpoint.id === 'tile') {
        const { x, y } = latLonToTile(lat, lon, tile.z);
        setTile((prev) => ({ ...prev, x, y }));
        return;
      }
      if (endpoint.mapMode === 'none') return;

      const key =
        endpoint.mapMode === 'matrix'
          ? matrixClickMode
          : endpoint.mapMode === 'shape'
          ? 'shape'
          : 'locations';

      updateJsonObj((prev) => {
        const list = [...(prev[key] || [])];
        const pt = { lat, lon };
        if (endpoint.id === 'transit_available') pt.radius = 500;
        list.push(pt);
        return { ...prev, [key]: list };
      });
    },
    [endpoint, matrixClickMode, tile.z, updateJsonObj]
  );

  const handleMovePoint = useCallback(
    (key, idx, lat, lon) => {
      const next = updateJsonObj((prev) => {
        const list = [...(prev[key] || [])];
        if (!list[idx]) return prev;
        list[idx] = { ...list[idx], lat, lon };
        return { ...prev, [key]: list };
      });
      if (next && autoRerun && endpoint.method === 'POST') {
        executeRequest(endpoint, JSON.stringify(next, null, 2), undefined, false);
      }
    },
    [updateJsonObj, autoRerun, endpoint, executeRequest]
  );

  const handleUndoPoint = useCallback(() => {
    if (endpoint.mapMode === 'none' || endpoint.id === 'tile') return;
    const key =
      endpoint.mapMode === 'matrix'
        ? matrixClickMode
        : endpoint.mapMode === 'shape'
        ? 'shape'
        : 'locations';
    updateJsonObj((prev) => ({
      ...prev,
      [key]: (prev[key] || []).slice(0, -1),
    }));
  }, [endpoint, matrixClickMode, updateJsonObj]);

  const handleClearPoints = useCallback(() => {
    if (endpoint.mapMode === 'none' || endpoint.id === 'tile') return;
    updateJsonObj((prev) => {
      if (endpoint.mapMode === 'matrix') return { ...prev, sources: [], targets: [] };
      if (endpoint.mapMode === 'shape') return { ...prev, shape: [] };
      return { ...prev, locations: [] };
    });
    setResponse(null);
  }, [endpoint, updateJsonObj]);

  const handleFormatJson = useCallback(() => {
    try {
      setRawJson(JSON.stringify(JSON.parse(rawJson.trim() || '{}'), null, 2));
    } catch (err) {
      showToast(`JSON lỗi: ${err.message}`);
    }
  }, [rawJson, showToast]);

  const handleReset = useCallback(() => {
    if (endpoint.id === 'tile') {
      setTile(DEFAULT_TILE);
    } else {
      const preset = endpoint.preset();
      setRawJson(preset ? JSON.stringify(preset, null, 2) : '');
    }
    setResponse(null);
    setInspectorTab('config');
  }, [endpoint]);

  const handleReplayHistory = useCallback(
    (item) => {
      const ep = ENDPOINTS.find((e) => e.id === item.endpointId);
      if (!ep) return;
      setEndpointId(ep.id);
      setInspectorOpen(true);
      if (ep.id === 'tile' && item.tile) {
        setTile(item.tile);
        executeRequest(ep, '', item.tile, true);
      } else {
        setRawJson(item.rawJson || '');
        executeRequest(ep, item.rawJson || '', undefined, true);
      }
    },
    [executeRequest]
  );

  return (
    <div
      className="h-screen w-screen flex flex-col overflow-hidden"
      style={{ background: 'var(--bg)', color: 'var(--fg)' }}
    >
      <TopBar
        baseUrl={baseUrl}
        onBaseUrlChange={setBaseUrl}
        health={health}
        onPing={pingServer}
        onJumpCity={(city) => setFlyTarget({ center: city.center, zoom: city.zoom, ts: Date.now() })}
        historyCount={history.length}
        onOpenHistory={() => setHistoryOpen(true)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        <Sidebar activeId={endpointId} onSelect={selectEndpoint} />

        {/* Full-bleed Map Workspace */}
        <main className="flex-1 relative min-w-0 min-h-0 overflow-hidden">
          <MapView
            theme={theme}
            endpoint={endpoint}
            parsedObj={parsedObj}
            tile={tile}
            response={response}
            flyTarget={flyTarget}
            inspectorOpen={inspectorOpen}
            onMapClick={handleMapClick}
            onMovePoint={handleMovePoint}
            onUndoPoint={handleUndoPoint}
            onClearPoints={handleClearPoints}
            onClearResults={() => setResponse(null)}
          />

          {/* Floating Frosted-Glass Inspector */}
          <div
            className={`absolute top-3.5 bottom-3.5 left-3.5 z-[1100] flex items-start gap-2 transition-transform duration-300 ease-out max-w-[calc(100%-28px)] ${
              inspectorOpen ? 'translate-x-0' : '-translate-x-[calc(100%-36px)]'
            }`}
          >
            <div
              className="studio-glass h-full w-[calc(100vw-110px)] sm:w-[396px] rounded-2xl border flex flex-col overflow-hidden"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              {/* Inspector Header */}
              <div
                className="px-4 py-3 border-b flex items-center justify-between gap-2 shrink-0"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="px-2 py-0.5 rounded-md text-[10px] font-bold font-mono shrink-0"
                    style={{
                      background:
                        endpoint.method === 'GET'
                          ? 'rgba(14,165,233,0.15)'
                          : 'var(--success-soft)',
                      color: endpoint.method === 'GET' ? '#0284c7' : 'var(--success)',
                    }}
                  >
                    {endpoint.method}
                  </span>
                  <code className="text-sm font-semibold truncate">{endpoint.path}</code>
                </div>

                {/* Config / Result Segmented Switch */}
                <div
                  className="flex items-center p-0.5 rounded-xl border shrink-0"
                  style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
                >
                  <button
                    onClick={() => setInspectorTab('config')}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                    style={{
                      background: inspectorTab === 'config' ? 'var(--surface)' : 'transparent',
                      color: inspectorTab === 'config' ? 'var(--fg)' : 'var(--fg-subtle)',
                      boxShadow: inspectorTab === 'config' ? '0 1px 3px rgba(0,0,0,0.16)' : 'none',
                    }}
                  >
                    Cấu hình
                  </button>
                  <button
                    onClick={() => setInspectorTab('result')}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer flex items-center gap-1"
                    style={{
                      background: inspectorTab === 'result' ? 'var(--surface)' : 'transparent',
                      color: inspectorTab === 'result' ? 'var(--fg)' : 'var(--fg-subtle)',
                      boxShadow: inspectorTab === 'result' ? '0 1px 3px rgba(0,0,0,0.16)' : 'none',
                    }}
                  >
                    Kết quả
                    {response && (
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{
                          background: response.ok ? 'var(--success)' : 'var(--danger)',
                        }}
                      />
                    )}
                  </button>
                </div>
              </div>

              {/* Active Panel */}
              <div className="flex-1 min-h-0 flex flex-col">
                {inspectorTab === 'config' ? (
                  <RequestPanel
                    endpoint={endpoint}
                    baseUrl={baseUrl}
                    rawJson={rawJson}
                    jsonError={jsonError}
                    parsedObj={parsedObj}
                    tile={tile}
                    matrixClickMode={matrixClickMode}
                    onMatrixClickModeChange={setMatrixClickMode}
                    onRawJsonChange={setRawJson}
                    onUpdateJson={updateJsonObj}
                    onTileChange={setTile}
                    onFormatJson={handleFormatJson}
                    onReset={handleReset}
                    onSend={() => executeRequest()}
                    onCopyCurl={() => copyText(curlCommand, 'Đã copy lệnh cURL!')}
                    loading={loading}
                    autoRerun={autoRerun}
                    onToggleAutoRerun={() => setAutoRerun((v) => !v)}
                  />
                ) : (
                  <ResponsePanel
                    endpoint={endpoint}
                    response={response}
                    curlCommand={curlCommand}
                    onCopy={copyText}
                  />
                )}
              </div>
            </div>

            {/* Collapse / Expand Handle */}
            <button
              onClick={() => setInspectorOpen((v) => !v)}
              title={inspectorOpen ? 'Thu gọn Inspector' : 'Mở Inspector'}
              className="studio-glass mt-2 p-2 rounded-xl border cursor-pointer transition hover:opacity-90 shrink-0"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--fg)' }}
            >
              {inspectorOpen ? (
                <ChevronLeft className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>
          </div>
        </main>
      </div>

      <HistoryDrawer
        open={historyOpen}
        items={history}
        onClose={() => setHistoryOpen(false)}
        onReplay={handleReplayHistory}
        onClear={() => setHistory([])}
      />

      {toast && (
        <div
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[3000] px-4 py-2 rounded-full studio-glass-strong border text-xs font-medium"
          style={{ borderColor: 'var(--border-strong)', color: 'var(--fg)' }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
