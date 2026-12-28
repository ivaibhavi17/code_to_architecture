// src/components/ErrorBoundary.jsx
import React from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' }
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info)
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
            <AlertTriangle size={34} style={{ color: '#fbbf24', margin: '0 auto 12px' }} />
            <h2 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 800, color: 'var(--text-primary)' }}>
              Something went wrong
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '0 0 18px', lineHeight: 1.55 }}>
              {this.state.message}
            </p>
            <button
              className="btn-primary"
              onClick={() => { this.setState({ hasError: false, message: '' }); window.location.reload() }}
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
