// src/components/HistorySidebar.jsx
import { Clock, Trash2, Network } from 'lucide-react'

export default function HistorySidebar({ history, onLoad, onClear }) {
  return (
    <div className="card" style={{ padding: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>
          <Clock size={12} /> Recent Analyses ({history.length})
        </div>
        {onClear && history.length > 0 && (
          <button
            onClick={onClear}
            title="Clear history"
            className="icon-btn"
            style={{ color: 'var(--text-muted)' }}
          >
            <Trash2 size={12} />
          </button>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 190, overflowY: 'auto' }}>
        {history.map((item, i) => {
          const diag = item.results?.diagram
          const title = diag?.title || 'Untitled'
          const nodeCount = diag?.nodes?.length || 0
          const edgeCount = diag?.edges?.length || 0
          return (
            <button
              key={item.timestamp}
              onClick={() => onLoad(item)}
              style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px',
                borderRadius: 8, border: '1px solid transparent', background: i === 0 ? 'rgba(59,130,246,0.08)' : 'transparent',
                cursor: 'pointer', textAlign: 'left', width: '100%', transition: 'all 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-secondary)'; e.currentTarget.style.borderColor = 'var(--border)' }}
              onMouseLeave={e => { e.currentTarget.style.background = i === 0 ? 'rgba(59,130,246,0.08)' : 'transparent'; e.currentTarget.style.borderColor = 'transparent' }}
            >
              <Network size={13} style={{ color: i === 0 ? 'var(--accent-blue)' : 'var(--text-muted)', flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {title}
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                  {nodeCount} nodes · {edgeCount} edges · {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
