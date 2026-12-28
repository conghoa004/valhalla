import { Clock, RotateCcw, Trash2, X } from 'lucide-react';

export default function HistoryDrawer({ open, items, onClose, onReplay, onClear }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[2000] flex justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className="relative w-80 sm:w-96 studio-glass-strong border-l flex flex-col h-full"
        style={{ borderColor: 'var(--border-strong)' }}
      >
        <div
          className="px-4 py-3 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Clock className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            Lịch sử ({items.length})
          </div>
          <div className="flex items-center gap-1">
            {items.length > 0 && (
              <button
                onClick={onClear}
                title="Xóa lịch sử"
                className="p-1.5 rounded-lg cursor-pointer hover:text-rose-500"
                style={{ color: 'var(--fg-muted)' }}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg cursor-pointer hover:opacity-75"
              style={{ color: 'var(--fg-muted)' }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {items.length === 0 ? (
            <p className="text-xs text-center py-10" style={{ color: 'var(--fg-subtle)' }}>
              Chưa có request nào được lưu.
            </p>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  onReplay(item);
                  onClose();
                }}
                className="w-full text-left rounded-xl border p-3 space-y-1.5 transition cursor-pointer group hover:opacity-90"
                style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded"
                      style={{
                        background: item.ok ? 'var(--success-soft)' : 'var(--danger-soft)',
                        color: item.ok ? 'var(--success)' : 'var(--danger)',
                      }}
                    >
                      {item.statusCode || (item.ok ? 'OK' : 'ERR')}
                    </span>
                    <code className="text-xs font-semibold truncate">{item.endpointId}</code>
                  </div>
                  <RotateCcw
                    className="w-3 h-3 shrink-0 group-hover:scale-110 transition"
                    style={{ color: 'var(--fg-subtle)' }}
                  />
                </div>
                <div
                  className="flex items-center justify-between text-[10.5px] font-mono"
                  style={{ color: 'var(--fg-subtle)' }}
                >
                  <span>{new Date(item.ts).toLocaleTimeString('vi-VN')}</span>
                  <span>{item.ms != null ? `${item.ms} ms` : ''}</span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
