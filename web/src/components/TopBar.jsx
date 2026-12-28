import { Activity, Clock, Moon, RefreshCw, Server, Sun } from 'lucide-react';
import { CITIES } from '../data/endpoints.js';

export default function TopBar({
  baseUrl,
  onBaseUrlChange,
  health,
  onPing,
  onJumpCity,
  historyCount,
  onOpenHistory,
  theme,
  onToggleTheme,
}) {
  const dotStyle =
    health.state === 'online'
      ? { background: 'var(--success)', boxShadow: '0 0 8px var(--success)' }
      : health.state === 'checking'
      ? { background: 'var(--warning)' }
      : health.state === 'offline'
      ? { background: 'var(--danger)' }
      : { background: 'var(--fg-subtle)' };

  return (
    <header
      className="h-13 shrink-0 px-3 sm:px-4 flex items-center justify-between gap-3 z-30 border-b"
      style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
    >
      {/* Brand */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs text-white shadow-sm shrink-0"
          style={{
            background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
          }}
        >
          V
        </div>
        <div className="leading-tight min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-[13.5px] font-semibold tracking-tight truncate">
              Valhalla Studio
            </h1>
            <button
              onClick={onPing}
              title="Kiểm tra kết nối GET /status"
              className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border transition cursor-pointer hover:opacity-85"
              style={{
                background:
                  health.state === 'online'
                    ? 'var(--success-soft)'
                    : health.state === 'offline'
                    ? 'var(--danger-soft)'
                    : 'var(--surface-elevated)',
                borderColor: 'var(--border)',
                color:
                  health.state === 'online'
                    ? 'var(--success)'
                    : health.state === 'offline'
                    ? 'var(--danger)'
                    : 'var(--fg-muted)',
              }}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  health.state === 'checking' ? 'animate-pulse' : ''
                }`}
                style={dotStyle}
              />
              {health.label}
              {health.state === 'checking' && (
                <RefreshCw className="w-2.5 h-2.5 animate-spin" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* City segmented pills */}
      <div
        className="hidden lg:flex items-center gap-0.5 p-1 rounded-xl border"
        style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
      >
        {CITIES.map((city) => (
          <button
            key={city.id}
            onClick={() => onJumpCity(city)}
            className="px-2.5 py-1 text-[11.5px] font-medium rounded-lg transition cursor-pointer hover:opacity-100"
            style={{ color: 'var(--fg-muted)' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--surface)';
              e.currentTarget.style.color = 'var(--fg)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = 'var(--fg-muted)';
            }}
          >
            {city.name}
          </button>
        ))}
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <label
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border transition focus-within:ring-2 focus-within:ring-indigo-500/30"
          style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
        >
          <Server className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--fg-subtle)' }} />
          <input
            type="text"
            value={baseUrl}
            onChange={(e) => onBaseUrlChange(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onPing()}
            placeholder="http://localhost:8002"
            className="bg-transparent text-xs font-mono w-40 focus:outline-none"
            style={{ color: 'var(--fg)' }}
          />
        </label>

        {/* Mobile ping */}
        <button
          onClick={onPing}
          title="Kiểm tra kết nối"
          className="sm:hidden p-2 rounded-xl border cursor-pointer"
          style={{ background: 'var(--surface-elevated)', borderColor: 'var(--border)' }}
        >
          <Activity className="w-3.5 h-3.5" style={{ color: 'var(--fg-muted)' }} />
        </button>

        {/* Theme toggle */}
        <button
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
          className="p-2 rounded-xl border transition cursor-pointer hover:opacity-85"
          style={{
            background: 'var(--surface-elevated)',
            borderColor: 'var(--border)',
            color: 'var(--fg-muted)',
          }}
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        {/* History */}
        <button
          onClick={onOpenHistory}
          title="Lịch sử request"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition cursor-pointer hover:opacity-85"
          style={{
            background: 'var(--surface-elevated)',
            borderColor: 'var(--border)',
            color: 'var(--fg)',
          }}
        >
          <Clock className="w-3.5 h-3.5" style={{ color: 'var(--fg-muted)' }} />
          <span className="hidden sm:inline">Lịch sử</span>
          {historyCount > 0 && (
            <span
              className="px-1.5 rounded-full text-[10px] font-mono font-semibold"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-fg)' }}
            >
              {historyCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
