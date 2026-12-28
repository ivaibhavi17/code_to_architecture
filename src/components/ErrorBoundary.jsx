// src/components/ErrorBoundary.jsx
import React from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'

function isChunkLoadError(err) {
  const msg = String(err?.message || '')
  return (
    msg.includes('Unable to preload CSS') ||
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    err?.name === 'ChunkLoadError'
  )
}

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '', isStaleChunk: false }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error.',
      isStaleChunk: isChunkLoadError(error),
    }
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info)
    // Auto-reload once if a fresh deployment invalidated an older cached chunk
    if (isChunkLoadError(error)) {
      const key = 'cg_chunk_reload_once'
      try {
        if (!sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1')
          window.location.reload()
        }
      } catch { /* ignore */ }
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '60vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}>
          <div className="card" style={{ maxWidth: 460, padding: 28, textAlign: 'center' }}>
            <AlertTriangle size={34} style={{ color: '#EC6E3A', margin: '0 auto 12px' }} />
            <h2 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
              {this.state.isStaleChunk ? 'New version available' : 'Something went wrong'}
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '0 0 18px', lineHeight: 1.55 }}>
              {this.state.isStaleChunk
                ? 'A newer build was deployed. Reload to fetch the latest styles and scripts.'
                : this.state.message}
            </p>
            <button
              className="btn-primary"
              onClick={() => {
                try { sessionStorage.removeItem('cg_chunk_reload_once') } catch { /* ignore */ }
                window.location.reload()
              }}
            >
              <RotateCcw size={14} /> Reload Workspace
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
