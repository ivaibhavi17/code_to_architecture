// src/components/ComponentsView.jsx
// Clean directory of all detected files/modules and real file-to-file connections
import { useState } from 'react'
import { Search, ArrowRight, FileCode2, ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { LAYER_META } from '../utils/codeAnalyzer'

const CONN_TYPE_STYLES = {
  sync:   { color: '#60a5fa', label: 'Imports' },
  async:  { color: '#c084fc', label: 'Async / HTTP' },
  reads:  { color: '#2dd4bf', label: 'Reads / DB' },
  writes: { color: '#fb7185', label: 'Writes' },
}

export default function ComponentsView({ result, onOpenFile }) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()

  const components = (result?.components || []).filter(c =>
    !q || c.name?.toLowerCase().includes(q) || c.path?.toLowerCase().includes(q) || c.layer?.toLowerCase().includes(q)
  )
  const connections = (result?.connections || []).filter(conn => {
    const from = conn.from || ''
    const to = conn.to || ''
    return !q || from.toLowerCase().includes(q) || to.toLowerCase().includes(q) || (conn.label || '').toLowerCase().includes(q)
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Search bar */}
      <div style={{ position: 'relative', maxWidth: 340 }}>
        <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
        <input
          className="input-field"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Filter files or connections..."
          style={{ paddingLeft: 32, paddingTop: 7, paddingBottom: 7, fontSize: 12 }}
        />
      </div>

      {/* File-to-File Connections */}
      <div>
        <h3 style={sectionHeader}>
          Direct Connections ({connections.length})
        </h3>
        {connections.length === 0 ? (
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
            No internal file-to-file connections matched. Try adding multiple linked files or loading the Full-Stack sample.
          </p>
        ) : (
          <div style={{ display: 'grid', gap: 6 }}>
            {connections.map((conn, i) => {
              const st = CONN_TYPE_STYLES[conn.type] || CONN_TYPE_STYLES.sync
              const fromName = (conn.from || '').split('/').pop()
              const toName = (conn.to || '').split('/').pop()
              return (
                <div
                  key={conn.id || i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '9px 12px',
                    borderRadius: 9,
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border)',
                    flexWrap: 'wrap',
                  }}
                >
                  <button
                    onClick={() => onOpenFile?.(conn.from)}
                    className="link-mono"
                    title={conn.from}
                  >
                    {fromName}
                  </button>
                  <ArrowRight size={13} style={{ color: st.color, flexShrink: 0 }} />
                  <button
                    onClick={() => onOpenFile?.(conn.to)}
                    className="link-mono"
                    title={conn.to}
                  >
                    {toName}
                  </button>
                  {conn.label && (
                    <span style={{ fontSize: 10.5, color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>
                      ({conn.label})
                    </span>
                  )}
                  <span style={{
                    marginLeft: 'auto',
                    fontSize: 10,
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: `${st.color}1c`,
                    color: st.color,
                    fontWeight: 600,
                  }}>
                    {st.label}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Components List */}
      <div>
        <h3 style={sectionHeader}>
          Modules & Files ({components.length})
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
          {components.map((c, i) => {
            const lm = LAYER_META[c.layer] || LAYER_META.other
            return (
              <div
                key={c.id || i}
                onClick={() => onOpenFile?.(c.path)}
                style={{
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border)',
                  cursor: onOpenFile ? 'pointer' : 'default',
                  transition: 'border-color 0.15s',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <FileCode2 size={14} style={{ color: lm.color, flexShrink: 0 }} />
                  <span style={{
                    fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)',
                    fontFamily: 'JetBrains Mono, monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {c.name}
                  </span>
                  <span style={{
                    marginLeft: 'auto', fontSize: 9.5, fontWeight: 700, color: lm.color,
                    background: lm.bg, padding: '2px 7px', borderRadius: 999, flexShrink: 0,
                  }}>
                    {lm.label}
                  </span>
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {c.path}
                </div>
                <p style={{ fontSize: 11.5, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.45 }}>
                  {c.description}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 'auto', paddingTop: 6, borderTop: '1px solid var(--border)', fontSize: 10.5, fontFamily: 'JetBrains Mono, monospace' }}>
                  <span style={{ color: 'var(--text-muted)' }}>{c.lines || 0} lines</span>
                  <span style={{ color: '#fbbf24', display: 'flex', alignItems: 'center', gap: 2 }}>
                    <ArrowDownLeft size={10} /> {c.inDegree || 0}
                  </span>
                  <span style={{ color: '#38bdf8', display: 'flex', alignItems: 'center', gap: 2 }}>
                    <ArrowUpRight size={10} /> {c.outDegree || 0}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

const sectionHeader = {
  fontSize: 11,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.07em',
  color: 'var(--text-muted)',
  margin: '0 0 10px 0',
}
