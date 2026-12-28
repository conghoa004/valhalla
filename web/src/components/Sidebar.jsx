import { useMemo, useState } from 'react';
import {
  Activity,
  Compass,
  Crosshair,
  GitBranch,
  Grid2x2,
  Map as MapIcon,
  Mountain,
  PanelLeft,
  Radio,
  Route,
  Search,
  Sparkles,
  TrainFront,
  Waypoints,
  X,
} from 'lucide-react';
import { ENDPOINT_GROUPS } from '../data/endpoints.js';

const ICON_MAP = {
  status: Activity,
  locate: Crosshair,
  height: Mountain,
  transit_available: TrainFront,
  route: Route,
  optimized_route: Sparkles,
  sources_to_targets: Grid2x2,
  centroid: Compass,
  isochrone: Radio,
  trace_route: Waypoints,
  trace_attributes: MapIcon,
  expansion: GitBranch,
  tile: MapIcon,
};

const QUICK_IDS = [
  'route',
  'optimized_route',
  'isochrone',
  'sources_to_targets',
  'trace_route',
  'expansion',
  'locate',
  'status',
];

export default function Sidebar({ activeId, onSelect }) {
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [query, setQuery] = useState('');

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ENDPOINT_GROUPS;
    return ENDPOINT_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter(
        (ep) =>
          ep.name.toLowerCase().includes(q) ||
          ep.desc.toLowerCase().includes(q) ||
          ep.path.toLowerCase().includes(q)
      ),
    })).filter((g) => g.items.length > 0);
  }, [query]);

  return (
    <>
      {/* Slim 56px Icon Rail */}
      <aside
        className="w-14 shrink-0 border-r flex flex-col items-center py-2.5 gap-1.5 z-30"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <button
          onClick={() => setCatalogOpen((v) => !v)}
          title="Tất cả 13 endpoints"
          className="w-10 h-10 rounded-xl flex items-center justify-center transition cursor-pointer mb-1 border"
          style={{
            background: catalogOpen ? 'var(--accent-soft)' : 'transparent',
            borderColor: catalogOpen ? 'var(--accent)' : 'transparent',
            color: catalogOpen ? 'var(--accent)' : 'var(--fg-muted)',
          }}
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        <div className="w-7 h-px my-0.5" style={{ background: 'var(--border)' }} />

        <div className="flex-1 flex flex-col items-center gap-1 overflow-y-auto w-full px-2">
          {QUICK_IDS.map((id) => {
            const Icon = ICON_MAP[id] || Route;
            const active = id === activeId;
            return (
              <button
                key={id}
                onClick={() => onSelect(id)}
                title={id}
                className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center transition cursor-pointer border relative"
                style={{
                  background: active ? 'var(--accent-soft)' : 'transparent',
                  borderColor: active ? 'var(--accent)' : 'transparent',
                  color: active ? 'var(--accent)' : 'var(--fg-muted)',
                }}
              >
                <Icon className="w-[17px] h-[17px]" />
              </button>
            );
          })}
        </div>
      </aside>

      {/* Expandable Endpoint Catalog Drawer */}
      {catalogOpen && (
        <div
          className="fixed top-13 bottom-0 left-14 w-72 z-[1500] studio-glass-strong border-r flex flex-col"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          <div
            className="p-3 border-b flex items-center justify-between gap-2"
            style={{ borderColor: 'var(--border)' }}
          >
            <span className="text-xs font-semibold">Danh sách API (13)</span>
            <button
              onClick={() => setCatalogOpen(false)}
              className="p-1 rounded-lg cursor-pointer hover:opacity-75"
              style={{ color: 'var(--fg-muted)' }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-2.5 border-b" style={{ borderColor: 'var(--border)' }}>
            <div
              className="flex items-center gap-2 rounded-xl border px-2.5 py-1.5"
              style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
            >
              <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--fg-subtle)' }} />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm endpoint..."
                className="bg-transparent text-xs w-full focus:outline-none"
                style={{ color: 'var(--fg)' }}
              />
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto p-2.5 space-y-4">
            {filteredGroups.map((group) => (
              <div key={group.label} className="space-y-1">
                <div
                  className="px-2 pb-0.5 text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--fg-subtle)' }}
                >
                  {group.label}
                </div>
                {group.items.map((ep) => {
                  const Icon = ICON_MAP[ep.id] || Route;
                  const active = ep.id === activeId;
                  const isGet = ep.method === 'GET';
                  return (
                    <button
                      key={ep.id}
                      onClick={() => {
                        onSelect(ep.id);
                        setCatalogOpen(false);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs border transition cursor-pointer"
                      style={{
                        background: active ? 'var(--accent-soft)' : 'transparent',
                        borderColor: active ? 'var(--accent)' : 'transparent',
                        color: active ? 'var(--fg)' : 'var(--fg-muted)',
                      }}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Icon
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: active ? 'var(--accent)' : 'var(--fg-subtle)' }}
                        />
                        <span className="truncate font-mono text-[11.5px] font-medium">
                          {ep.name}
                        </span>
                      </span>
                      <span
                        className="shrink-0 text-[9.5px] font-bold px-1.5 py-0.5 rounded font-mono"
                        style={{
                          background: isGet
                            ? 'rgba(14,165,233,0.14)'
                            : 'var(--success-soft)',
                          color: isGet ? '#0284c7' : 'var(--success)',
                        }}
                      >
                        {ep.method}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>
      )}
    </>
  );
}
