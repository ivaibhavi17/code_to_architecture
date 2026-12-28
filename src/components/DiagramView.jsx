// src/components/DiagramView.jsx
// Interactive zoom/pan/theme SVG viewer for UML diagrams (Class, Use Case, ER, Activity)
import { useRef, useState, useEffect } from 'react'
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react'
import { generateDiagramSvg } from '../utils/codeAnalyzer'
import { sanitizeSvg } from '../utils/sanitizeSvg'

export default function DiagramView({ result, mode = 'class', onOpenFile, themeName, onThemeChange }) {
  const containerRef = useRef(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const dragStart = useRef(null)

  const rawSvg = result?.nodes?.length
    ? generateDiagramSvg(result, mode, themeName)
    : (result?.svg || '')
  const svg = sanitizeSvg(rawSvg)

  useEffect(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [result?.title, mode])

  function onWheel(e) {
    e.preventDefault()
    setZoom(z => Math.min(3, Math.max(0.35, z - e.deltaY * 0.001)))
  }

  function onMouseDown(e) {
    if (e.button !== 0) return
    setDragging(true)
    dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y }
  }

  function onMouseMove(e) {
    if (!dragging || !dragStart.current) return
    setPan({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y })
  }

  function onMouseUp() { setDragging(false) }

  function handleSvgClick(e) {
    if (!onOpenFile) return
    let el = e.target
    while (el && el !== containerRef.current) {
      const fn = el.getAttribute?.('data-filename')
      if (fn) {
        onOpenFile(fn)
        return
      }
      el = el.parentNode
    }
  }

  const MODE_BADGE = {
    arch:     { label: 'Dependency SVG', color: '#3b82f6' },
    class:    { label: 'Class Diagram',  color: '#60a5fa' },
    usecase:  { label: 'Use Case',       color: '#a78bfa' },
    er:       { label: 'ER Diagram',     color: '#2dd4bf' },
    activity: { label: 'Activity Flow',  color: '#fbbf24' },
  }
  const badge = MODE_BADGE[mode] || MODE_BADGE.arch

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%' }}>
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span style={{
          fontSize: 11, padding: '2px 9px', borderRadius: 999, fontWeight: 700,
          background: badge.color + '20', color: badge.color, border: `1px solid ${badge.color}44`,
        }}>
          {badge.label}
        </span>
        {result.language && (
          <span className="badge badge-blue">{result.language}</span>
        )}
        <span style={{ fontSize: 11.5, color: 'var(--text-muted)', marginLeft: 'auto' }}>
          Click any diagram box to jump to its source file
        </span>
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <button onClick={() => setZoom(z => Math.min(3, z + 0.15))} className="tool-chip" title="Zoom in">
            <ZoomIn size={12} />
          </button>
          <button onClick={() => setZoom(z => Math.max(0.35, z - 0.15))} className="tool-chip" title="Zoom out">
            <ZoomOut size={12} />
          </button>
          <button onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }) }} className="tool-chip" title="Reset view">
            <RotateCcw size={12} /> <span>Reset</span>
          </button>
          <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 4 }}>
            {Math.round(zoom * 100)}%
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Diagram Theme:</span>
          <select
            value={themeName}
            onChange={e => onThemeChange?.(e.target.value)}
            className="input-field"
            style={{ width: 'auto', padding: '4px 10px', fontSize: 11 }}
          >
            <option value="coastal">Coastal Navy &amp; Coral</option>
            <option value="indigo">Deep Indigo</option>
            <option value="cyberpunk">Cyberpunk Neon</option>
            <option value="emerald">Emerald Mint</option>
            <option value="solar">Solar Amber</option>
            <option value="light">Clean Light</option>
          </select>
        </div>
      </div>

      {/* Canvas */}
      <div
        ref={containerRef}
        onWheel={onWheel}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onClick={handleSvgClick}
        style={{
          border: '1px solid var(--border)',
          background: (themeName === 'light' || themeName === 'coastal') ? '#EBF8FB' : '#0a0e1a',
          borderRadius: 12,
          overflow: 'hidden',
          cursor: dragging ? 'grabbing' : 'grab',
          flex: 1,
          minHeight: 420,
          position: 'relative',
          userSelect: 'none',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
        }}
      >
        <div style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: 'top center',
          transition: dragging ? 'none' : 'transform 0.1s ease',
          padding: 16,
          width: '100%',
        }}>
          {svg ? (
            <div className="svg-fit" dangerouslySetInnerHTML={{ __html: svg }} />
          ) : (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', marginTop: 40 }}>No diagram.</p>
          )}
        </div>
      </div>
    </div>
  )
}
