import { useState } from 'react';
import {
  ArrowUpDown,
  Bike,
  Bus,
  Car,
  Code2,
  Copy,
  Footprints,
  FormInput,
  Gauge,
  Loader2,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Truck,
  Zap,
} from 'lucide-react';
import { COSTING_OPTIONS } from '../data/endpoints.js';
import { buildTileUrl } from '../utils/geo.js';

const VEHICLE_ICONS = {
  auto: Car,
  motor_scooter: Zap,
  motorcycle: Gauge,
  bicycle: Bike,
  pedestrian: Footprints,
  bus: Bus,
  truck: Truck,
};

export default function RequestPanel({
  endpoint,
  baseUrl,
  rawJson,
  jsonError,
  parsedObj,
  tile,
  matrixClickMode,
  onMatrixClickModeChange,
  onRawJsonChange,
  onUpdateJson,
  onTileChange,
  onFormatJson,
  onReset,
  onSend,
  onCopyCurl,
  loading,
  autoRerun,
  onToggleAutoRerun,
}) {
  const [editorMode, setEditorMode] = useState('form');

  const isTile = endpoint.id === 'tile';
  const isStatus = endpoint.id === 'status';
  const showVisual = !isTile && !isStatus && editorMode === 'form' && parsedObj;

  const updateCosting = (val) => onUpdateJson((prev) => ({ ...prev, costing: val }));
  const updateLanguage = (val) => onUpdateJson((prev) => ({ ...prev, language: val }));
  const updateUnits = (val) =>
    onUpdateJson((prev) =>
      endpoint.id === 'route'
        ? {
            ...prev,
            directions_options: { ...(prev.directions_options || {}), units: val },
          }
        : { ...prev, units: val }
    );

  const getPointsKey = () => {
    if (endpoint.mapMode === 'shape') return 'shape';
    if (endpoint.mapMode === 'matrix') return matrixClickMode;
    return 'locations';
  };

  const removePoint = (key, idx) =>
    onUpdateJson((prev) => ({
      ...prev,
      [key]: (prev[key] || []).filter((_, i) => i !== idx),
    }));

  const swapFirstLast = (key) =>
    onUpdateJson((prev) => {
      const list = [...(prev[key] || [])];
      if (list.length < 2) return prev;
      [list[0], list[list.length - 1]] = [list[list.length - 1], list[0]];
      return { ...prev, [key]: list };
    });

  const updateContour = (idx, field, value) =>
    onUpdateJson((prev) => {
      const contours = [...(prev.contours || [])];
      contours[idx] = { ...contours[idx], [field]: value };
      return { ...prev, contours };
    });

  const addContour = () =>
    onUpdateJson((prev) => {
      const contours = [...(prev.contours || [])];
      const palette = ['10b981', 'f59e0b', 'ef4444', '6366f1', '06b6d4'];
      const lastTime = contours[contours.length - 1]?.time || 0;
      contours.push({
        time: lastTime + 5,
        color: palette[contours.length % palette.length],
      });
      return { ...prev, contours };
    });

  const removeContour = (idx) =>
    onUpdateJson((prev) => ({
      ...prev,
      contours: (prev.contours || []).filter((_, i) => i !== idx),
    }));

  const renderPointsList = (key, label, badgePrefix) => {
    const pts = Array.isArray(parsedObj?.[key]) ? parsedObj[key] : [];
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium" style={{ color: 'var(--fg-muted)' }}>
            {label} · {pts.length}
          </span>
          {pts.length >= 2 && key !== 'shape' && (
            <button
              onClick={() => swapFirstLast(key)}
              className="flex items-center gap-1 text-[11px] font-medium cursor-pointer hover:opacity-80"
              style={{ color: 'var(--accent)' }}
            >
              <ArrowUpDown className="w-3 h-3" />
              Đảo chiều
            </button>
          )}
        </div>
        {pts.length === 0 ? (
          <div
            className="rounded-xl border border-dashed px-3 py-3 text-[11px] text-center"
            style={{ borderColor: 'var(--border-strong)', color: 'var(--fg-subtle)' }}
          >
            Click trực tiếp lên bản đồ để thêm điểm.
          </div>
        ) : (
          <div className="space-y-1.5">
            {pts.map((p, idx) => {
              const isStart = pts.length >= 2 && idx === 0 && !badgePrefix;
              const isEnd = pts.length >= 2 && idx === pts.length - 1 && !badgePrefix;
              const pinBg =
                badgePrefix === 'T'
                  ? '#14b8a6'
                  : isStart
                  ? '#10b981'
                  : isEnd
                  ? '#f43f5e'
                  : 'var(--accent)';
              return (
                <div
                  key={`${key}-${idx}`}
                  className="flex items-center gap-2.5 rounded-xl border px-2.5 py-2 text-xs group transition"
                  style={{
                    background: 'var(--bg)',
                    borderColor: 'var(--border)',
                  }}
                >
                  <span
                    className="w-5 h-5 shrink-0 rounded-full text-white font-bold text-[10px] flex items-center justify-center shadow-sm"
                    style={{ background: pinBg }}
                  >
                    {badgePrefix ? `${badgePrefix}${idx + 1}` : idx + 1}
                  </span>
                  <span
                    className="font-mono text-[11.5px] flex-1 truncate tabular-nums"
                    style={{ color: 'var(--fg)' }}
                  >
                    {typeof p.lat === 'number' ? p.lat.toFixed(6) : '--'},{' '}
                    {typeof p.lon === 'number' ? p.lon.toFixed(6) : '--'}
                  </span>
                  <button
                    onClick={() => removePoint(key, idx)}
                    title="Xóa điểm"
                    className="opacity-50 group-hover:opacity-100 transition cursor-pointer hover:text-rose-500"
                    style={{ color: 'var(--fg-subtle)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const currentUnits =
    endpoint.id === 'route'
      ? parsedObj?.directions_options?.units || 'kilometers'
      : parsedObj?.units || 'kilometers';

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Sub-toolbar */}
      <div
        className="px-4 py-2.5 flex items-center justify-between gap-2 border-b shrink-0"
        style={{ borderColor: 'var(--border)' }}
      >
        <p className="text-[11.5px] leading-snug line-clamp-2 flex-1" style={{ color: 'var(--fg-muted)' }}>
          {endpoint.desc}
        </p>
        <div className="flex items-center gap-1 shrink-0">
          {!isTile && !isStatus && (
            <div
              className="flex items-center p-0.5 rounded-lg border"
              style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
            >
              <button
                onClick={() => setEditorMode('form')}
                className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium transition cursor-pointer"
                style={{
                  background: editorMode === 'form' ? 'var(--surface)' : 'transparent',
                  color: editorMode === 'form' ? 'var(--fg)' : 'var(--fg-subtle)',
                  boxShadow: editorMode === 'form' ? '0 1px 2px rgba(0,0,0,0.12)' : 'none',
                }}
              >
                <FormInput className="w-3 h-3" />
                Form
              </button>
              <button
                onClick={() => setEditorMode('json')}
                className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium transition cursor-pointer"
                style={{
                  background: editorMode === 'json' ? 'var(--surface)' : 'transparent',
                  color: editorMode === 'json' ? 'var(--fg)' : 'var(--fg-subtle)',
                  boxShadow: editorMode === 'json' ? '0 1px 2px rgba(0,0,0,0.12)' : 'none',
                }}
              >
                <Code2 className="w-3 h-3" />
                JSON
              </button>
            </div>
          )}
          <button
            onClick={onReset}
            title="Mẫu mặc định"
            className="p-1.5 rounded-lg border transition cursor-pointer hover:opacity-80"
            style={{
              background: 'var(--bg)',
              borderColor: 'var(--border)',
              color: 'var(--fg-muted)',
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {isTile ? (
          <div className="p-4 space-y-3 text-xs">
            <div className="grid grid-cols-3 gap-2">
              {['z', 'x', 'y'].map((field) => (
                <label key={field} className="space-y-1">
                  <span className="text-[11px] font-medium" style={{ color: 'var(--fg-muted)' }}>
                    {field === 'z' ? 'Zoom (z)' : `Tile ${field.toUpperCase()}`}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={field === 'z' ? 18 : undefined}
                    value={tile[field]}
                    onChange={(e) =>
                      onTileChange({
                        ...tile,
                        [field]: Math.max(0, parseInt(e.target.value, 10) || 0),
                      })
                    }
                    className="w-full border rounded-xl px-2.5 py-2 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    style={{
                      background: 'var(--bg)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--fg)',
                    }}
                  />
                </label>
              ))}
            </div>
            <label className="flex items-center gap-2 cursor-pointer" style={{ color: 'var(--fg-muted)' }}>
              <input
                type="checkbox"
                checked={tile.verbose}
                onChange={(e) => onTileChange({ ...tile, verbose: e.target.checked })}
                className="accent-indigo-500"
              />
              <span>
                Kèm <code style={{ color: 'var(--accent)' }}>?verbose=true</code>
              </span>
            </label>
            <div
              className="rounded-xl border p-3 space-y-1"
              style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
            >
              <div className="text-[10.5px]" style={{ color: 'var(--fg-subtle)' }}>
                URL xem trước:
              </div>
              <code className="block text-[11px] break-all" style={{ color: 'var(--success)' }}>
                {buildTileUrl(baseUrl, tile)}
              </code>
            </div>
          </div>
        ) : isStatus ? (
          <div className="p-4 text-xs">
            <div
              className="rounded-xl border p-3.5 leading-relaxed"
              style={{
                background: 'var(--bg)',
                borderColor: 'var(--border)',
                color: 'var(--fg-muted)',
              }}
            >
              Request <code className="font-semibold" style={{ color: 'var(--accent)' }}>GET /status</code> không cần tham số đầu vào. Nhấn <b>Chạy Request</b> để kiểm tra phiên bản, thời điểm build tiles và danh sách action.
            </div>
          </div>
        ) : showVisual ? (
          <div className="p-4 space-y-4 text-xs">
            {/* Costing cards with icons */}
            {endpoint.hasCosting && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium" style={{ color: 'var(--fg-muted)' }}>
                    Phương tiện
                  </span>
                  <span className="font-mono text-[10.5px]" style={{ color: 'var(--accent)' }}>
                    {parsedObj.costing}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {COSTING_OPTIONS.map((opt) => {
                    const Icon = VEHICLE_ICONS[opt.value] || Car;
                    const active = parsedObj.costing === opt.value;
                    return (
                      <button
                        key={opt.value}
                        onClick={() => updateCosting(opt.value)}
                        title={opt.desc}
                        className="flex flex-col items-center gap-1 py-2 px-1 rounded-xl border text-[10.5px] font-medium transition cursor-pointer"
                        style={{
                          background: active ? 'var(--accent-soft)' : 'var(--bg)',
                          borderColor: active ? 'var(--accent)' : 'var(--border)',
                          color: active ? 'var(--accent)' : 'var(--fg-muted)',
                        }}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="truncate w-full text-center">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Matrix mode toggle */}
            {endpoint.mapMode === 'matrix' && (
              <div
                className="flex items-center gap-1 p-1 rounded-xl border"
                style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
              >
                <button
                  onClick={() => onMatrixClickModeChange('sources')}
                  className="flex-1 py-1.5 rounded-lg text-[11px] font-medium transition cursor-pointer"
                  style={{
                    background: matrixClickMode === 'sources' ? 'var(--accent)' : 'transparent',
                    color: matrixClickMode === 'sources' ? '#fff' : 'var(--fg-muted)',
                  }}
                >
                  Click → Source (S)
                </button>
                <button
                  onClick={() => onMatrixClickModeChange('targets')}
                  className="flex-1 py-1.5 rounded-lg text-[11px] font-medium transition cursor-pointer"
                  style={{
                    background: matrixClickMode === 'targets' ? '#0d9488' : 'transparent',
                    color: matrixClickMode === 'targets' ? '#fff' : 'var(--fg-muted)',
                  }}
                >
                  Click → Target (T)
                </button>
              </div>
            )}

            {/* Endpoint-specific options */}
            {(endpoint.hasLanguage ||
              endpoint.hasUnits ||
              endpoint.id === 'locate' ||
              endpoint.id === 'height' ||
              endpoint.id === 'expansion' ||
              endpoint.id.startsWith('trace_')) && (
              <div className="flex flex-wrap items-center gap-2">
                {endpoint.hasLanguage && (
                  <label className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--fg-muted)' }}>
                    Ngôn ngữ
                    <select
                      value={parsedObj.language || 'vi-VN'}
                      onChange={(e) => updateLanguage(e.target.value)}
                      className="rounded-lg border px-2 py-1 text-[11px] focus:outline-none"
                      style={{
                        background: 'var(--bg)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--fg)',
                      }}
                    >
                      <option value="vi-VN">vi-VN</option>
                      <option value="en-US">en-US</option>
                    </select>
                  </label>
                )}
                {endpoint.hasUnits && (
                  <label className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--fg-muted)' }}>
                    Đơn vị
                    <select
                      value={currentUnits}
                      onChange={(e) => updateUnits(e.target.value)}
                      className="rounded-lg border px-2 py-1 text-[11px] focus:outline-none"
                      style={{
                        background: 'var(--bg)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--fg)',
                      }}
                    >
                      <option value="kilometers">km</option>
                      <option value="miles">mi</option>
                    </select>
                  </label>
                )}
                {endpoint.id === 'locate' && (
                  <label className="flex items-center gap-1.5 text-[11px] cursor-pointer" style={{ color: 'var(--fg-muted)' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(parsedObj.verbose)}
                      onChange={(e) =>
                        onUpdateJson((prev) => ({ ...prev, verbose: e.target.checked }))
                      }
                      className="accent-indigo-500"
                    />
                    verbose
                  </label>
                )}
                {endpoint.id === 'height' && (
                  <label className="flex items-center gap-1.5 text-[11px] cursor-pointer" style={{ color: 'var(--fg-muted)' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(parsedObj.range)}
                      onChange={(e) =>
                        onUpdateJson((prev) => ({ ...prev, range: e.target.checked }))
                      }
                      className="accent-indigo-500"
                    />
                    Kèm khoảng cách (range)
                  </label>
                )}
                {endpoint.id === 'expansion' && (
                  <label className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--fg-muted)' }}>
                    Action
                    <select
                      value={parsedObj.action || 'route'}
                      onChange={(e) =>
                        onUpdateJson((prev) => ({ ...prev, action: e.target.value }))
                      }
                      className="rounded-lg border px-2 py-1 text-[11px] focus:outline-none"
                      style={{
                        background: 'var(--bg)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--fg)',
                      }}
                    >
                      <option value="route">route</option>
                      <option value="isochrone">isochrone</option>
                      <option value="sources_to_targets">sources_to_targets</option>
                    </select>
                  </label>
                )}
                {endpoint.id.startsWith('trace_') && (
                  <label className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--fg-muted)' }}>
                    shape_match
                    <select
                      value={parsedObj.shape_match || 'map_snap'}
                      onChange={(e) =>
                        onUpdateJson((prev) => ({ ...prev, shape_match: e.target.value }))
                      }
                      className="rounded-lg border px-2 py-1 text-[11px] focus:outline-none"
                      style={{
                        background: 'var(--bg)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--fg)',
                      }}
                    >
                      <option value="map_snap">map_snap</option>
                      <option value="walk_or_snap">walk_or_snap</option>
                      <option value="edge_walk">edge_walk</option>
                    </select>
                  </label>
                )}
              </div>
            )}

            {/* Isochrone contours */}
            {endpoint.id === 'isochrone' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium" style={{ color: 'var(--fg-muted)' }}>
                    Mốc thời gian (contours)
                  </span>
                  <button
                    onClick={addContour}
                    className="flex items-center gap-1 text-[11px] font-medium cursor-pointer"
                    style={{ color: 'var(--accent)' }}
                  >
                    <Plus className="w-3 h-3" />
                    Thêm
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(parsedObj.contours || []).map((c, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-1.5 border rounded-xl px-2 py-1"
                      style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
                    >
                      <input
                        type="color"
                        value={`#${(c.color || '6366f1').replace('#', '')}`}
                        onChange={(e) =>
                          updateContour(idx, 'color', e.target.value.replace('#', ''))
                        }
                        className="w-4 h-4 rounded bg-transparent border-0 cursor-pointer"
                      />
                      <input
                        type="number"
                        min={1}
                        max={120}
                        value={c.time ?? 5}
                        onChange={(e) =>
                          updateContour(
                            idx,
                            'time',
                            Math.max(1, parseInt(e.target.value, 10) || 1)
                          )
                        }
                        className="w-9 bg-transparent text-xs font-mono text-right focus:outline-none"
                        style={{ color: 'var(--fg)' }}
                      />
                      <span className="text-[10.5px]" style={{ color: 'var(--fg-subtle)' }}>
                        p
                      </span>
                      {(parsedObj.contours || []).length > 1 && (
                        <button
                          onClick={() => removeContour(idx)}
                          className="cursor-pointer hover:text-rose-500"
                          style={{ color: 'var(--fg-subtle)' }}
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Waypoints */}
            {endpoint.mapMode === 'matrix' ? (
              <div className="space-y-3">
                {renderPointsList('sources', 'Sources (Điểm đi)', 'S')}
                {renderPointsList('targets', 'Targets (Điểm đến)', 'T')}
              </div>
            ) : (
              renderPointsList(
                getPointsKey(),
                endpoint.mapMode === 'shape' ? 'Chuỗi GPS (shape)' : 'Tọa độ (locations)'
              )
            )}
          </div>
        ) : (
          <div className="h-full flex flex-col">
            <div
              className="px-4 py-1.5 border-b flex items-center justify-between text-[11px]"
              style={{ borderColor: 'var(--border)' }}
            >
              <span
                className={jsonError ? 'font-medium' : ''}
                style={{ color: jsonError ? 'var(--danger)' : 'var(--fg-subtle)' }}
              >
                {jsonError ? `Lỗi JSON: ${jsonError}` : 'Request Body (JSON)'}
              </span>
              <button
                onClick={onFormatJson}
                className="font-medium cursor-pointer"
                style={{ color: 'var(--accent)' }}
              >
                Format
              </button>
            </div>
            <textarea
              value={rawJson}
              onChange={(e) => onRawJsonChange(e.target.value)}
              spellCheck={false}
              className="flex-1 w-full bg-transparent font-mono text-xs leading-relaxed p-4 focus:outline-none resize-none"
              style={{ color: 'var(--fg)' }}
            />
          </div>
        )}
      </div>

      {/* Bottom Action Bar */}
      <div
        className="px-4 py-3 border-t flex items-center gap-2 shrink-0"
        style={{ borderColor: 'var(--border)' }}
      >
        <button
          onClick={onSend}
          disabled={loading}
          className="flex-1 text-white text-xs font-semibold py-2.5 px-4 rounded-xl shadow-lg flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60 hover:opacity-95 active:scale-[0.99]"
          style={{
            background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
          }}
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Đang tính...
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              Chạy Request
            </>
          )}
        </button>

        {endpoint.mapMode !== 'none' && !isTile && (
          <button
            onClick={onToggleAutoRerun}
            title="Tự chạy lại API khi kéo pin trên bản đồ"
            className="p-2.5 rounded-xl border transition cursor-pointer"
            style={{
              background: autoRerun ? 'var(--success-soft)' : 'var(--bg)',
              borderColor: autoRerun ? 'var(--success)' : 'var(--border)',
              color: autoRerun ? 'var(--success)' : 'var(--fg-muted)',
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          onClick={onCopyCurl}
          title="Copy lệnh cURL"
          className="p-2.5 rounded-xl border transition cursor-pointer hover:opacity-80"
          style={{
            background: 'var(--bg)',
            borderColor: 'var(--border)',
            color: 'var(--fg-muted)',
          }}
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
