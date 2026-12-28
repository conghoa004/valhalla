import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Navigation,
  Route as RouteIcon,
} from 'lucide-react';
import { formatDuration, highlightJson } from '../utils/geo.js';

export default function ResponsePanel({
  endpoint,
  response,
  curlCommand,
  onCopy,
}) {
  const [view, setView] = useState('summary'); // 'summary' | 'json' | 'curl'

  const highlightedJson = useMemo(() => {
    if (!response?.data) return '';
    return highlightJson(response.data);
  }, [response]);

  const handleDownloadJson = () => {
    if (!response?.data) return;
    const blob = new Blob([JSON.stringify(response.data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `valhalla_${endpoint.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderSummary = () => {
    if (!response) {
      return (
        <div className="h-full flex flex-col items-center justify-center text-center py-12 gap-2.5 px-4">
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center border"
            style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
          >
            <RouteIcon className="w-5 h-5" style={{ color: 'var(--fg-subtle)' }} />
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--fg-muted)' }}>
            Chưa có kết quả. Chuyển sang tab <b>Cấu hình</b> và nhấn <b>Chạy Request</b> (hoặc <kbd className="font-mono text-[11px]">Ctrl+Enter</kbd>).
          </p>
        </div>
      );
    }

    if (response.error) {
      return (
        <div
          className="rounded-xl border p-3.5 text-xs flex items-start gap-2.5"
          style={{
            background: 'var(--danger-soft)',
            borderColor: 'var(--danger)',
            color: 'var(--danger)',
          }}
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-1 min-w-0">
            <div className="font-semibold">{response.statusLabel || 'Lỗi yêu cầu'}</div>
            <div className="break-words opacity-90">{response.error}</div>
          </div>
        </div>
      );
    }

    if (response.tileBlob) {
      return (
        <div
          className="rounded-xl border p-4 space-y-3 text-xs"
          style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center justify-between">
            <span className="font-semibold flex items-center gap-1.5" style={{ color: 'var(--success)' }}>
              <Check className="w-4 h-4" />
              Tải Vector Tile thành công
            </span>
            <span className="font-mono text-[11px]" style={{ color: 'var(--fg-subtle)' }}>
              {response.tileBlob.size.toLocaleString()} B
            </span>
          </div>
          <div className="text-[11px]" style={{ color: 'var(--fg-muted)' }}>
            Content-Type: <code>{response.contentType || 'unknown'}</code>
          </div>
          <a
            href={response.tileUrl}
            download={response.tileFilename}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-white text-xs font-medium"
            style={{ background: 'var(--accent)' }}
          >
            <Download className="w-3.5 h-3.5" />
            Tải {response.tileFilename}
          </a>
        </div>
      );
    }

    const data = response.data;
    if (!data) return null;

    if (endpoint.id === 'status') {
      const actions = data.available_actions || [];
      return (
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <div
              className="rounded-xl border p-3"
              style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
            >
              <div className="text-[11px]" style={{ color: 'var(--fg-subtle)' }}>
                Phiên bản
              </div>
              <div className="text-base font-bold font-mono mt-0.5" style={{ color: 'var(--success)' }}>
                v{data.version || '--'}
              </div>
            </div>
            <div
              className="rounded-xl border p-3"
              style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
            >
              <div className="text-[11px]" style={{ color: 'var(--fg-subtle)' }}>
                Cập nhật tiles
              </div>
              <div className="text-[11.5px] font-medium mt-1">
                {data.tileset_last_modified
                  ? new Date(data.tileset_last_modified * 1000).toLocaleString('vi-VN')
                  : '--'}
              </div>
            </div>
          </div>
          <div
            className="rounded-xl border p-3"
            style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
          >
            <div className="text-[11px] mb-2" style={{ color: 'var(--fg-subtle)' }}>
              Available Actions ({actions.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {actions.map((a) => (
                <span
                  key={a}
                  className="px-2 py-0.5 rounded-md font-mono text-[11px] border"
                  style={{
                    background: 'var(--accent-soft)',
                    color: 'var(--accent-fg)',
                    borderColor: 'var(--border)',
                  }}
                >
                  {a}
                </span>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (data.trip && Array.isArray(data.trip.legs)) {
      const s = data.trip.summary || {};
      const units = data.trip.units === 'miles' ? 'mi' : 'km';
      const maneuvers = data.trip.legs.flatMap((leg, li) =>
        (leg.maneuvers || []).map((m, mi) => ({ ...m, _key: `${li}-${mi}` }))
      );
      return (
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-2">
            <div
              className="rounded-xl border p-2.5"
              style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
            >
              <div className="text-[10.5px]" style={{ color: 'var(--fg-subtle)' }}>
                Quãng đường
              </div>
              <div className="text-sm font-bold tabular-nums mt-0.5">
                {(s.length ?? 0).toFixed(2)} {units}
              </div>
            </div>
            <div
              className="rounded-xl border p-2.5"
              style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
            >
              <div className="text-[10.5px]" style={{ color: 'var(--fg-subtle)' }}>
                Thời gian
              </div>
              <div
                className="text-sm font-bold tabular-nums mt-0.5"
                style={{ color: 'var(--success)' }}
              >
                {formatDuration(s.time)}
              </div>
            </div>
            <div
              className="rounded-xl border p-2.5"
              style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
            >
              <div className="text-[10.5px]" style={{ color: 'var(--fg-subtle)' }}>
                Chi phí
              </div>
              <div
                className="text-sm font-bold tabular-nums mt-0.5"
                style={{ color: 'var(--warning)' }}
              >
                {(s.cost ?? 0).toFixed(0)}
              </div>
            </div>
          </div>

          {(s.has_toll || s.has_ferry || s.has_highway) && (
            <div className="flex flex-wrap gap-1.5 text-[10.5px]">
              {s.has_highway && (
                <span
                  className="px-2 py-0.5 rounded-full font-medium"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                >
                  Có cao tốc
                </span>
              )}
              {s.has_toll && (
                <span
                  className="px-2 py-0.5 rounded-full font-medium"
                  style={{ background: 'rgba(245,158,11,0.14)', color: 'var(--warning)' }}
                >
                  Thu phí
                </span>
              )}
              {s.has_ferry && (
                <span
                  className="px-2 py-0.5 rounded-full font-medium"
                  style={{ background: 'rgba(14,165,233,0.14)', color: '#0284c7' }}
                >
                  Có phà
                </span>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            {maneuvers.map((m, i) => (
              <div
                key={m._key}
                className="flex items-start gap-2.5 rounded-xl border px-3 py-2"
                style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
              >
                <span
                  className="shrink-0 font-mono font-bold text-[10.5px] mt-0.5 w-5 text-center"
                  style={{ color: 'var(--accent)' }}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="leading-snug">{m.instruction}</div>
                  <div
                    className="text-[10.5px] font-mono mt-0.5 tabular-nums"
                    style={{ color: 'var(--fg-subtle)' }}
                  >
                    {(m.length ?? 0).toFixed(2)} {units} · {formatDuration(m.time)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (endpoint.id === 'isochrone' && data.type === 'FeatureCollection') {
      return (
        <div className="space-y-2 text-xs">
          {(data.features || []).map((f, idx) => {
            const p = f.properties || {};
            const col = p.fillColor || p.color || '#6366f1';
            return (
              <div
                key={idx}
                className="flex items-center justify-between rounded-xl border px-3 py-2.5"
                style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-3.5 h-3.5 rounded" style={{ background: col }} />
                  <span className="font-medium">
                    {p.contour ?? '--'} {p.metric === 'distance' ? 'km' : 'phút'}
                  </span>
                </div>
                <span className="font-mono text-[11px]" style={{ color: 'var(--fg-subtle)' }}>
                  {f.geometry?.type}
                </span>
              </div>
            );
          })}
        </div>
      );
    }

    if (endpoint.id === 'expansion' && data.type === 'FeatureCollection') {
      return (
        <div
          className="rounded-xl border p-3.5 text-xs space-y-1"
          style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
        >
          <div className="font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
            <Navigation className="w-4 h-4" />
            Đã duyệt {(data.features || []).length.toLocaleString()} cạnh đồ thị
          </div>
          <p className="text-[11px]" style={{ color: 'var(--fg-muted)' }}>
            Click lên từng cạnh xanh trên bản đồ để xem thuộc tính chi tiết.
          </p>
        </div>
      );
    }

    if (endpoint.id === 'sources_to_targets' && Array.isArray(data.sources_to_targets)) {
      const rows = data.sources_to_targets;
      const units = data.units === 'miles' ? 'mi' : 'km';
      const tgtCount = rows[0]?.length || 0;
      return (
        <div
          className="overflow-x-auto rounded-xl border"
          style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
        >
          <table className="w-full text-[11px] font-mono">
            <thead style={{ background: 'var(--surface-elevated)', color: 'var(--fg-muted)' }}>
              <tr>
                <th className="px-2.5 py-2 text-left">S \ T</th>
                {Array.from({ length: tgtCount }, (_, j) => (
                  <th key={j} className="px-2.5 py-2 text-right">
                    T{j + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} className="border-t" style={{ borderColor: 'var(--border)' }}>
                  <td className="px-2.5 py-2 font-bold" style={{ color: 'var(--accent)' }}>
                    S{i + 1}
                  </td>
                  {row.map((cell, j) => (
                    <td key={j} className="px-2.5 py-2 text-right whitespace-nowrap">
                      <div className="font-semibold">
                        {cell.distance != null ? `${cell.distance.toFixed(2)} ${units}` : '--'}
                      </div>
                      <div style={{ color: 'var(--fg-subtle)' }}>
                        {formatDuration(cell.time)}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (endpoint.id === 'locate' && Array.isArray(data)) {
      return (
        <div className="space-y-2 text-xs">
          {data.map((it, idx) => (
            <div
              key={idx}
              className="rounded-xl border p-3 space-y-1"
              style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
            >
              <div className="font-semibold">
                Điểm {idx + 1}: {(it.edges || []).length} edge · {(it.nodes || []).length} node
              </div>
              <div className="text-[11px] font-mono" style={{ color: 'var(--fg-subtle)' }}>
                {it.input_lat?.toFixed(6)}, {it.input_lon?.toFixed(6)}
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (endpoint.id === 'trace_attributes') {
      const edges = data.edges || [];
      return (
        <div className="space-y-2 text-xs">
          <div
            className="rounded-xl border px-3 py-2 font-semibold"
            style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
          >
            {edges.length} đoạn đường đã khớp
          </div>
          {edges.map((e, i) => (
            <div
              key={i}
              className="rounded-xl border px-3 py-2"
              style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
            >
              <div className="font-medium">
                {i + 1}. {(e.names || []).join(', ') || '(Không tên)'}
              </div>
              <div className="text-[11px] font-mono" style={{ color: 'var(--fg-subtle)' }}>
                {e.road_class || '--'} · {e.speed ?? '--'} km/h ·{' '}
                {((e.length ?? 0) * 1000).toFixed(0)} m
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (endpoint.id === 'centroid') {
      const c = data.centroid || data.location;
      return (
        <div
          className="rounded-xl border p-3.5 text-xs space-y-1"
          style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
        >
          <div className="font-semibold" style={{ color: 'var(--warning)' }}>
            Điểm hội tụ (Centroid)
          </div>
          <div className="font-mono text-[11px]" style={{ color: 'var(--fg-muted)' }}>
            {c ? `lat: ${c.lat}, lon: ${c.lon}` : 'Xem tab JSON.'}
          </div>
        </div>
      );
    }

    if (endpoint.id === 'height') {
      const heights = data.height || [];
      const range = data.range_height || [];
      const hasAny = heights.some((h) => h != null) || range.some((r) => r[1] != null);
      return (
        <div className="space-y-2 text-xs">
          {!hasAny && (
            <div
              className="rounded-xl border p-2.5 text-[11px]"
              style={{
                background: 'rgba(245,158,11,0.12)',
                borderColor: 'var(--warning)',
                color: 'var(--warning)',
              }}
            >
              Độ cao trả về <code>null</code> do <code>build_elevation=False</code>.
            </div>
          )}
          <div
            className="rounded-xl border overflow-hidden"
            style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
          >
            <table className="w-full text-[11px] font-mono">
              <thead style={{ background: 'var(--surface-elevated)', color: 'var(--fg-muted)' }}>
                <tr>
                  <th className="px-3 py-2 text-left">#</th>
                  <th className="px-3 py-2 text-right">Khoảng cách</th>
                  <th className="px-3 py-2 text-right">Độ cao</th>
                </tr>
              </thead>
              <tbody>
                {(range.length ? range : heights.map((h) => [null, h])).map((r, i) => (
                  <tr key={i} className="border-t" style={{ borderColor: 'var(--border)' }}>
                    <td className="px-3 py-1.5" style={{ color: 'var(--fg-subtle)' }}>
                      {i + 1}
                    </td>
                    <td className="px-3 py-1.5 text-right">{r[0] ?? '--'}</td>
                    <td className="px-3 py-1.5 text-right" style={{ color: 'var(--success)' }}>
                      {r[1] ?? 'null'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    if (endpoint.id === 'transit_available') {
      const arr = Array.isArray(data) ? data : [];
      return (
        <div className="space-y-2 text-xs">
          {arr.map((r, i) => (
            <div
              key={i}
              className="rounded-xl border px-3 py-2.5 flex items-center justify-between"
              style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
            >
              <span>Vị trí {i + 1}</span>
              <span
                className="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                style={{
                  background: r.istransit ? 'var(--success-soft)' : 'var(--surface-elevated)',
                  color: r.istransit ? 'var(--success)' : 'var(--fg-subtle)',
                }}
              >
                {r.istransit ? 'Có Transit' : 'Không có'}
              </span>
            </div>
          ))}
        </div>
      );
    }

    return (
      <div
        className="rounded-xl border p-3 text-xs"
        style={{ background: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--fg-muted)' }}
      >
        Đã nhận phản hồi. Chuyển sang tab <b>JSON</b> để xem đầy đủ.
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Sub-tabs + status metrics */}
      <div
        className="px-4 py-2 border-b flex items-center justify-between gap-2 shrink-0"
        style={{ borderColor: 'var(--border)' }}
      >
        <div
          className="flex items-center p-0.5 rounded-lg border"
          style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
        >
          {[
            { id: 'summary', label: 'Tóm tắt' },
            { id: 'json', label: 'JSON' },
            { id: 'curl', label: 'cURL' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setView(t.id)}
              className="px-2.5 py-0.5 text-[11px] font-medium rounded-md transition cursor-pointer"
              style={{
                background: view === t.id ? 'var(--surface)' : 'transparent',
                color: view === t.id ? 'var(--fg)' : 'var(--fg-subtle)',
                boxShadow: view === t.id ? '0 1px 2px rgba(0,0,0,0.12)' : 'none',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {response && (
          <div className="flex items-center gap-1.5 text-[10.5px] font-mono">
            <span
              className="px-1.5 py-0.5 rounded font-semibold"
              style={{
                background: response.ok ? 'var(--success-soft)' : 'var(--danger-soft)',
                color: response.ok ? 'var(--success)' : 'var(--danger)',
              }}
            >
              {response.statusLabel}
            </span>
            {response.ms != null && (
              <span style={{ color: 'var(--fg-subtle)' }}>{response.ms}ms</span>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4 min-h-0">
        {view === 'summary' && renderSummary()}

        {view === 'json' && (
          <div className="space-y-2">
            {response?.data && (
              <div className="flex justify-end gap-1.5">
                <button
                  onClick={handleDownloadJson}
                  className="px-2 py-1 text-[11px] rounded-lg border flex items-center gap-1 cursor-pointer"
                  style={{
                    background: 'var(--bg)',
                    borderColor: 'var(--border)',
                    color: 'var(--fg-muted)',
                  }}
                >
                  <Download className="w-3 h-3" />
                  Tải
                </button>
                <button
                  onClick={() =>
                    onCopy(JSON.stringify(response.data, null, 2), 'Đã copy JSON!')
                  }
                  className="px-2 py-1 text-[11px] rounded-lg border flex items-center gap-1 cursor-pointer"
                  style={{
                    background: 'var(--bg)',
                    borderColor: 'var(--border)',
                    color: 'var(--fg-muted)',
                  }}
                >
                  <Copy className="w-3 h-3" />
                  Copy
                </button>
              </div>
            )}
            {response?.data ? (
              <pre
                className="json-hl font-mono text-[11.5px] leading-relaxed whitespace-pre-wrap break-words rounded-xl border p-3"
                style={{
                  background: 'var(--bg)',
                  borderColor: 'var(--border)',
                  color: 'var(--fg)',
                }}
                dangerouslySetInnerHTML={{ __html: highlightedJson }}
              />
            ) : (
              <p className="text-xs" style={{ color: 'var(--fg-subtle)' }}>
                Chưa có dữ liệu JSON.
              </p>
            )}
          </div>
        )}

        {view === 'curl' && (
          <div className="space-y-2">
            <div className="flex justify-end">
              <button
                onClick={() => onCopy(curlCommand, 'Đã copy lệnh cURL!')}
                className="px-2 py-1 text-[11px] rounded-lg border flex items-center gap-1 cursor-pointer"
                style={{
                  background: 'var(--bg)',
                  borderColor: 'var(--border)',
                  color: 'var(--fg-muted)',
                }}
              >
                <Copy className="w-3 h-3" />
                Copy cURL
              </button>
            </div>
            <pre
              className="font-mono text-[11.5px] leading-relaxed whitespace-pre-wrap break-all rounded-xl border p-3"
              style={{
                background: 'var(--bg)',
                borderColor: 'var(--border)',
                color: 'var(--warning)',
              }}
            >
              {curlCommand}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
