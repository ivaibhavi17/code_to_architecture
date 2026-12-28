// src/components/InteractiveGraph.jsx
// Pro-level interactive dependency graph using @xyflow/react + dagre auto-layout
import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  MarkerType,
  useNodesState,
  useEdgesState,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import dagre from 'dagre'
import { toPng } from 'html-to-image'
import {
  Search, Maximize2, Minimize2, ArrowRightLeft, ArrowUpDown,
  Package, Tag, Sparkles, Download, X, ArrowUpRight, ArrowDownLeft,
  AlertTriangle, Code2, Route, Layers,
} from 'lucide-react'
import { LAYER_META } from '../utils/codeAnalyzer'

/* ----------------------- Custom Node Components ----------------------- */

function FileNode({ data, selected }) {
  const meta = LAYER_META[data.layer] || LAYER_META.other
  const dimmed = data.dimmed
  const isUpstream = data.highlight === 'upstream'
  const isDownstream = data.highlight === 'downstream'
  const isCycle = data.inCycle

  const borderColor = selected
    ? meta.color
    : isUpstream
      ? '#fbbf24'
      : isDownstream
        ? '#38bdf8'
        : isCycle
          ? '#ef4444'
          : `${meta.color}66`

  const glow = selected
    ? `0 0 0 2px ${meta.color}55, 0 12px 28px rgba(0,0,0,0.45)`
    : isUpstream
      ? '0 0 0 2px rgba(251,191,36,0.45)'
      : isDownstream
        ? '0 0 0 2px rgba(56,189,248,0.45)'
        : '0 6px 20px rgba(0,0,0,0.28)'

  return (
    <div
      style={{
        width: 224,
        borderRadius: 12,
        background: 'var(--graph-node-bg, #111827)',
        border: `1.5px solid ${borderColor}`,
        boxShadow: glow,
        overflow: 'hidden',
        opacity: dimmed ? 0.22 : 1,
        transition: 'opacity 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease, transform 0.18s ease',
        transform: selected ? 'scale(1.03)' : 'scale(1)',
        cursor: 'pointer',
      }}
    >
      <Handle
        type="target"
        position={data.direction === 'TB' ? Position.Top : Position.Left}
        style={{ background: meta.color, width: 8, height: 8, border: '2px solid var(--graph-node-bg, #111827)' }}
      />

      {/* Colored top accent bar */}
      <div style={{ height: 3, background: `linear-gradient(90deg, ${meta.color}, ${meta.color}44)` }} />

      <div style={{ padding: '10px 12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 5 }}>
          <span
            style={{
              fontSize: 9.5,
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: meta.color,
              background: meta.bg,
              padding: '2px 7px',
              borderRadius: 999,
            }}
          >
            {meta.label}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {isCycle && (
              <span title="In circular dependency" style={{ color: '#ef4444', display: 'flex' }}>
                <AlertTriangle size={12} />
              </span>
            )}
            <span style={{ fontSize: 9.5, color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>
              {data.lines}L
            </span>
          </div>
        </div>

        <div
          style={{
            fontSize: 12.5,
            fontWeight: 700,
            color: 'var(--text-primary)',
            fontFamily: 'JetBrains Mono, monospace',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
          title={data.path}
        >
          {data.name}
        </div>

        <div
          style={{
            fontSize: 10,
            color: 'var(--text-muted)',
            marginTop: 2,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {data.folder === 'root' ? '/' : data.folder}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, paddingTop: 7, borderTop: '1px solid var(--border)' }}>
          <span style={{ fontSize: 9.5, color: 'var(--text-secondary)', fontWeight: 500 }}>
            {data.language}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}>
            <span title="Imported by" style={{ color: '#fbbf24', display: 'flex', alignItems: 'center', gap: 2 }}>
              <ArrowDownLeft size={10} />{data.inDegree}
            </span>
            <span title="Imports" style={{ color: '#38bdf8', display: 'flex', alignItems: 'center', gap: 2 }}>
              <ArrowUpRight size={10} />{data.outDegree}
            </span>
          </div>
        </div>
      </div>

      <Handle
        type="source"
        position={data.direction === 'TB' ? Position.Bottom : Position.Right}
        style={{ background: meta.color, width: 8, height: 8, border: '2px solid var(--graph-node-bg, #111827)' }}
      />
    </div>
  )
}

function ExternalNode({ data }) {
  return (
    <div
      style={{
        padding: '6px 12px',
        borderRadius: 999,
        background: 'rgba(251,113,133,0.1)',
        border: '1px dashed rgba(251,113,133,0.55)',
        color: '#fda4af',
        fontSize: 11,
        fontFamily: 'JetBrains Mono, monospace',
        fontWeight: 600,
        opacity: data.dimmed ? 0.2 : 1,
        transition: 'opacity 0.18s ease',
        display: 'flex',
        alignItems: 'center',
        gap: 6,
      }}
    >
      <Handle
        type="target"
        position={data.direction === 'TB' ? Position.Top : Position.Left}
        style={{ background: '#fb7185', width: 6, height: 6, border: 'none' }}
      />
      <Package size={11} />
      <span>{data.name}</span>
    </div>
  )
}

const nodeTypes = { fileNode: FileNode, externalNode: ExternalNode }

/* ----------------------- Dagre Auto-Layout Helper ----------------------- */

function getLayoutedElements(rawNodes, rawEdges, direction = 'LR') {
  const g = new dagre.graphlib.Graph()
  g.setDefaultEdgeLabel(() => ({}))
  g.setGraph({
    rankdir: direction,
    nodesep: direction === 'LR' ? 42 : 48,
    ranksep: direction === 'LR' ? 96 : 80,
    marginx: 40,
    marginy: 40,
  })

  rawNodes.forEach(node => {
    g.setNode(node.id, {
      width: node.type === 'externalNode' ? 140 : 224,
      height: node.type === 'externalNode' ? 36 : 114,
    })
  })

  rawEdges.forEach(edge => {
    if (g.hasNode(edge.source) && g.hasNode(edge.target)) {
      g.setEdge(edge.source, edge.target)
    }
  })

  dagre.layout(g)

  return rawNodes.map(node => {
    const pos = g.node(node.id)
    const w = node.type === 'externalNode' ? 140 : 224
    const h = node.type === 'externalNode' ? 36 : 114
    return {
      ...node,
      position: { x: pos.x - w / 2, y: pos.y - h / 2 },
    }
  })
}

/* ----------------------- Main Component ----------------------- */

export default function InteractiveGraph({
  analysis,
  onOpenFile,
  focusNodeIds = null,
  themeMode = 'dark',
}) {
  const graphWrapRef = useRef(null)
  const customPositionsRef = useRef(new Map())
  const isLight = themeMode === 'light'
  const [direction, setDirection] = useState('LR')
  const [showExternal, setShowExternal] = useState(false)
  const [showLabels, setShowLabels] = useState(true)
  const [animateEdges, setAnimateEdges] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [hiddenLayers, setHiddenLayers] = useState(new Set())
  const [fullscreen, setFullscreen] = useState(false)
  const [rfInstance, setRfInstance] = useState(null)
  const [exporting, setExporting] = useState(false)

  // Reset selected node & custom dragged positions when codebase or layout changes
  useEffect(() => {
    setSelectedId(null)
    setHiddenLayers(new Set())
    customPositionsRef.current.clear()
  }, [analysis?.title, analysis?.nodes?.length])

  useEffect(() => {
    customPositionsRef.current.clear()
  }, [direction, showExternal])

  // Escape key exits fullscreen or closes node inspector drawer
  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        if (fullscreen) setFullscreen(false)
        else if (selectedId) setSelectedId(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [fullscreen, selectedId])

  // Sync external focus request (e.g. from Walkthrough step click)
  useEffect(() => {
    if (focusNodeIds?.length) {
      setSelectedId(focusNodeIds[0])
    }
  }, [focusNodeIds])

  const cycleNodeSet = useMemo(() => {
    const s = new Set()
    ;(analysis?.cycles || []).forEach(cyc => cyc.forEach(id => s.add(id)))
    return s
  }, [analysis?.cycles])

  const availableLayers = useMemo(() => {
    const counts = {}
    ;(analysis?.nodes || []).forEach(n => {
      counts[n.layer] = (counts[n.layer] || 0) + 1
    })
    return Object.entries(counts)
  }, [analysis?.nodes])

  // Build neighborhood sets for selected node
  const neighborhood = useMemo(() => {
    const upstream = new Set()
    const downstream = new Set()
    const activeEdges = new Set()
    if (!selectedId) return { upstream, downstream, activeEdges }

    ;(analysis?.edges || []).forEach(e => {
      if (e.to === selectedId) {
        upstream.add(e.from)
        activeEdges.add(e.id)
      }
      if (e.from === selectedId) {
        downstream.add(e.to)
        activeEdges.add(e.id)
      }
    })
    return { upstream, downstream, activeEdges }
  }, [selectedId, analysis?.edges])

  // Construct React Flow nodes & edges with layout
  const { layoutNodes, layoutEdges } = useMemo(() => {
    if (!analysis?.nodes?.length) return { layoutNodes: [], layoutEdges: [] }

    const searchLower = search.trim().toLowerCase()
    const visibleFileNodes = analysis.nodes.filter(n => !hiddenLayers.has(n.layer))
    const visibleIds = new Set(visibleFileNodes.map(n => n.id))

    const rawNodes = visibleFileNodes.map(n => {
      const matchesSearch = !searchLower || n.name.toLowerCase().includes(searchLower) || n.path.toLowerCase().includes(searchLower)
      let highlight = null
      let dimmed = !matchesSearch

      if (selectedId) {
        if (n.id === selectedId) {
          dimmed = false
        } else if (neighborhood.upstream.has(n.id)) {
          highlight = 'upstream'
          dimmed = false
        } else if (neighborhood.downstream.has(n.id)) {
          highlight = 'downstream'
          dimmed = false
        } else {
          dimmed = true
        }
      }

      return {
        id: n.id,
        type: 'fileNode',
        selected: n.id === selectedId,
        data: {
          ...n,
          direction,
          dimmed,
          highlight,
          inCycle: cycleNodeSet.has(n.id),
        },
        position: { x: 0, y: 0 },
      }
    })

    const rawEdges = analysis.edges
      .filter(e => visibleIds.has(e.from) && visibleIds.has(e.to))
      .map(e => {
        const isActive = !selectedId || neighborhood.activeEdges.has(e.id)
        const isUp = selectedId && e.to === selectedId
        const isDown = selectedId && e.from === selectedId
        const baseColor = isUp
          ? '#fbbf24'
          : isDown
            ? '#38bdf8'
            : e.type === 'async'
              ? '#c084fc'
              : e.type === 'reads'
                ? '#2dd4bf'
                : '#60a5fa'

        return {
          id: e.id,
          source: e.from,
          target: e.to,
          type: 'smoothstep',
          animated: animateEdges && (isActive || e.type === 'async'),
          label: showLabels && isActive ? (e.label || '') : '',
          labelStyle: {
            fill: isLight ? '#0f172a' : '#cbd5e1',
            fontSize: 10,
            fontFamily: 'JetBrains Mono, monospace',
            fontWeight: 500,
          },
          labelBgStyle: {
            fill: isLight ? '#ffffff' : '#0f172a',
            fillOpacity: 0.92,
            rx: 4,
            ry: 4,
          },
          labelBgPadding: [5, 3],
          style: {
            stroke: baseColor,
            strokeWidth: isUp || isDown ? 2.4 : 1.5,
            opacity: selectedId ? (isActive ? 1 : 0.08) : 0.72,
            strokeDasharray: e.type === 'async' ? '6 3' : undefined,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: baseColor,
            width: 16,
            height: 16,
          },
        }
      })

    // Optional external packages — compute active packages for selected node cleanly
    if (showExternal) {
      const selectedExtSet = new Set(
        (visibleFileNodes.find(n => n.id === selectedId)?.externalImports || [])
      )
      const pkgMap = new Map()
      visibleFileNodes.forEach(n => {
        ;(n.externalImports || []).slice(0, 4).forEach(pkg => {
          const pkgId = `ext:${pkg}`
          if (!pkgMap.has(pkgId)) {
            pkgMap.set(pkgId, pkg)
            rawNodes.push({
              id: pkgId,
              type: 'externalNode',
              data: {
                name: pkg,
                direction,
                dimmed: Boolean(selectedId && !selectedExtSet.has(pkg)),
              },
              position: { x: 0, y: 0 },
            })
          }
          rawEdges.push({
            id: `${n.id}->${pkgId}`,
            source: n.id,
            target: pkgId,
            type: 'smoothstep',
            style: {
              stroke: '#fb7185',
              strokeWidth: 1,
              strokeDasharray: '4 4',
              opacity: selectedId ? (n.id === selectedId ? 0.85 : 0.08) : 0.4,
            },
          })
        })
      })
    }

    const positioned = getLayoutedElements(rawNodes, rawEdges, direction).map(node => {
      const savedPos = customPositionsRef.current.get(node.id)
      return savedPos ? { ...node, position: savedPos } : node
    })
    return { layoutNodes: positioned, layoutEdges: rawEdges }
  }, [analysis, direction, showExternal, showLabels, animateEdges, search, selectedId, hiddenLayers, neighborhood, cycleNodeSet, isLight])

  const [nodes, setNodes, onNodesChange] = useNodesState(layoutNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(layoutEdges)

  const handleNodesChange = useCallback((changes) => {
    changes.forEach(ch => {
      if (ch.type === 'position' && ch.position && ch.id) {
        customPositionsRef.current.set(ch.id, ch.position)
      }
    })
    onNodesChange(changes)
  }, [onNodesChange])

  useEffect(() => {
    setNodes(layoutNodes)
    setEdges(layoutEdges)
  }, [layoutNodes, layoutEdges, setNodes, setEdges])

  useEffect(() => {
    if (rfInstance && layoutNodes.length > 0) {
      const t = setTimeout(() => rfInstance.fitView({ padding: 0.18, duration: 350 }), 60)
      return () => clearTimeout(t)
    }
  }, [rfInstance, direction, showExternal, analysis?.title, fullscreen])

  const onNodeClick = useCallback((_, node) => {
    if (node.type === 'externalNode') return
    setSelectedId(prev => prev === node.id ? null : node.id)
  }, [])

  const onPaneClick = useCallback(() => setSelectedId(null), [])

  const toggleLayer = (layer) => {
    setHiddenLayers(prev => {
      const next = new Set(prev)
      if (next.has(layer)) next.delete(layer)
      else next.add(layer)
      return next
    })
  }

  const handleExportPng = async () => {
    if (!graphWrapRef.current) return
    setExporting(true)
    try {
      const dataUrl = await toPng(graphWrapRef.current, {
        backgroundColor: isLight ? '#f8fafc' : '#090d16',
        pixelRatio: 2,
      })
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = `${(analysis?.title || 'architecture-graph').toLowerCase().replace(/\s+/g, '-')}.png`
      document.body.appendChild(a)
      a.click()
      a.remove()
    } catch (e) {
      console.error('Export PNG failed:', e)
    } finally {
      setExporting(false)
    }
  }

  const selectedNode = useMemo(
    () => (analysis?.nodes || []).find(n => n.id === selectedId) || null,
    [selectedId, analysis?.nodes]
  )

  const selectedConnections = useMemo(() => {
    if (!selectedNode) return { incoming: [], outgoing: [] }
    const incoming = (analysis?.edges || []).filter(e => e.to === selectedNode.id)
    const outgoing = (analysis?.edges || []).filter(e => e.from === selectedNode.id)
    return { incoming, outgoing }
  }, [selectedNode, analysis?.edges])

  const wrapStyle = fullscreen
    ? {
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        background: 'var(--bg-primary)',
        display: 'flex',
        flexDirection: 'column',
        padding: 16,
      }
    : {
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        height: '100%',
        minHeight: 540,
      }

  return (
    <div style={wrapStyle}>
      {/* Toolbar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 180px', maxWidth: 260 }}>
          <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Find file in graph..."
            className="input-field"
            style={{ padding: '6px 10px 6px 30px', fontSize: 12 }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
          <button
            onClick={() => setDirection(d => d === 'LR' ? 'TB' : 'LR')}
            className="tool-chip"
            title="Switch graph layout direction"
          >
            {direction === 'LR' ? <ArrowRightLeft size={12} /> : <ArrowUpDown size={12} />}
            <span>{direction === 'LR' ? 'Horizontal' : 'Vertical'}</span>
          </button>

          <button
            onClick={() => setShowLabels(v => !v)}
            className={`tool-chip ${showLabels ? 'tool-chip-active' : ''}`}
            title="Toggle import labels on arrows"
          >
            <Tag size={12} />
            <span>Labels</span>
          </button>

          <button
            onClick={() => setAnimateEdges(v => !v)}
            className={`tool-chip ${animateEdges ? 'tool-chip-active' : ''}`}
            title="Animate flow along arrows"
          >
            <Sparkles size={12} />
            <span>Flow</span>
          </button>

          <button
            onClick={() => setShowExternal(v => !v)}
            className={`tool-chip ${showExternal ? 'tool-chip-active' : ''}`}
            title="Show external npm/pip packages"
          >
            <Package size={12} />
            <span>Packages</span>
          </button>

          <button
            onClick={handleExportPng}
            disabled={exporting}
            className="tool-chip"
            title="Export live graph as HD PNG"
          >
            <Download size={12} />
            <span>{exporting ? 'Saving…' : 'PNG'}</span>
          </button>

          <button
            onClick={() => setFullscreen(f => !f)}
            className="tool-chip"
            title={fullscreen ? 'Exit fullscreen' : 'Fullscreen presentation mode'}
          >
            {fullscreen ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
            <span>{fullscreen ? 'Exit' : 'Present'}</span>
          </button>
        </div>
      </div>

      {/* Layer filter pills */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 10.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, marginRight: 2 }}>
          <Layers size={11} /> Layers:
        </span>
        {availableLayers.map(([layer, count]) => {
          const meta = LAYER_META[layer] || LAYER_META.other
          const hidden = hiddenLayers.has(layer)
          return (
            <button
              key={layer}
              onClick={() => toggleLayer(layer)}
              style={{
                fontSize: 10.5,
                padding: '3px 9px',
                borderRadius: 999,
                cursor: 'pointer',
                border: `1px solid ${hidden ? 'var(--border)' : meta.color + '66'}`,
                background: hidden ? 'transparent' : meta.bg,
                color: hidden ? 'var(--text-muted)' : meta.color,
                opacity: hidden ? 0.55 : 1,
                fontWeight: 600,
                transition: 'all 0.15s',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: hidden ? 'var(--text-muted)' : meta.color }} />
              {meta.label} <span style={{ opacity: 0.7 }}>{count}</span>
            </button>
          )
        })}

        {selectedId && (
          <button
            onClick={() => setSelectedId(null)}
            style={{
              marginLeft: 'auto',
              fontSize: 10.5,
              padding: '3px 10px',
              borderRadius: 999,
              border: '1px solid var(--border)',
              background: 'var(--bg-secondary)',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            ✕ Clear focus
          </button>
        )}
      </div>

      {/* Main Canvas + Inspector */}
      <div style={{ display: 'flex', flex: 1, minHeight: fullscreen ? 0 : 470, gap: 12, position: 'relative' }}>
        <div
          ref={graphWrapRef}
          style={{
            flex: 1,
            borderRadius: 12,
            border: '1px solid var(--border)',
            overflow: 'hidden',
            background: 'var(--graph-canvas-bg, #070b14)',
            position: 'relative',
          }}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={handleNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={onNodeClick}
            onPaneClick={onPaneClick}
            onInit={setRfInstance}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.18 }}
            minZoom={0.2}
            maxZoom={2.2}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="var(--graph-grid, rgba(148,163,184,0.14))" gap={22} size={1.2} />
            <Controls showInteractive={false} />
            <MiniMap
              nodeColor={n => {
                if (n.type === 'externalNode') return '#fb7185'
                return (LAYER_META[n.data?.layer] || LAYER_META.other).color
              }}
              maskColor={isLight ? 'rgba(241,245,249,0.72)' : 'rgba(7,11,20,0.68)'}
              style={{ borderRadius: 8, overflow: 'hidden' }}
            />
          </ReactFlow>

          {/* Subtle legend badge */}
          <div
            style={{
              position: 'absolute',
              left: 12,
              bottom: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '6px 11px',
              borderRadius: 8,
              background: isLight ? 'rgba(255,255,255,0.92)' : 'rgba(15,23,42,0.86)',
              backdropFilter: 'blur(8px)',
              border: `1px solid ${isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.08)'}`,
              fontSize: 10,
              color: isLight ? '#334155' : '#cbd5e1',
              pointerEvents: 'none',
            }}
          >
            <span>Click a file to trace connections</span>
            <span style={{ color: '#fbbf24' }}>● Imported by</span>
            <span style={{ color: '#38bdf8' }}>● Depends on</span>
            <span style={{ color: '#c084fc' }}>┄ Async/HTTP</span>
          </div>
        </div>

        {/* Node Inspector Drawer (responsive overlay on mobile) */}
        {selectedNode && (
          <div className="graph-inspector-drawer">
            <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: (LAYER_META[selectedNode.layer] || LAYER_META.other).color }}>
                  {(LAYER_META[selectedNode.layer] || LAYER_META.other).label}
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {selectedNode.name}
                </div>
              </div>
              <button onClick={() => setSelectedId(null)} className="icon-btn" title="Close">
                <X size={14} />
              </button>
            </div>

            <div style={{ padding: '12px 14px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14, flex: 1 }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace', wordBreak: 'break-all' }}>
                {selectedNode.path}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                <MiniStat label="Lines" value={selectedNode.lines} />
                <MiniStat label="In" value={selectedNode.inDegree} color="#fbbf24" />
                <MiniStat label="Out" value={selectedNode.outDegree} color="#38bdf8" />
              </div>

              {onOpenFile && (
                <button
                  onClick={() => onOpenFile(selectedNode.path)}
                  className="btn-primary"
                  style={{ width: '100%', justifyContent: 'center', padding: '7px 12px', fontSize: 11.5 }}
                >
                  <Code2 size={13} /> Open Source in Editor
                </button>
              )}

              {/* Imported By (Upstream) */}
              <div>
                <div style={drawerTitleStyle}>
                  <ArrowDownLeft size={12} style={{ color: '#fbbf24' }} />
                  Imported By ({selectedConnections.incoming.length})
                </div>
                {selectedConnections.incoming.length === 0 ? (
                  <p style={mutedNoteStyle}>Entry point or standalone — nothing imports this file.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {selectedConnections.incoming.map(e => (
                      <button
                        key={e.id}
                        onClick={() => setSelectedId(e.from)}
                        className="conn-chip"
                        style={{ borderColor: 'rgba(251,191,36,0.35)' }}
                      >
                        <span>{e.from.split('/').pop()}</span>
                        {e.label && <span style={{ fontSize: 9.5, opacity: 0.7 }}>{e.label}</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Depends On (Downstream) */}
              <div>
                <div style={drawerTitleStyle}>
                  <ArrowUpRight size={12} style={{ color: '#38bdf8' }} />
                  Depends On ({selectedConnections.outgoing.length})
                </div>
                {selectedConnections.outgoing.length === 0 ? (
                  <p style={mutedNoteStyle}>Leaf module — no internal dependencies.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {selectedConnections.outgoing.map(e => (
                      <button
                        key={e.id}
                        onClick={() => setSelectedId(e.to)}
                        className="conn-chip"
                        style={{ borderColor: 'rgba(56,189,248,0.35)' }}
                      >
                        <span>{e.to.split('/').pop()}</span>
                        {e.label && <span style={{ fontSize: 9.5, opacity: 0.7 }}>{e.label}</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Routes */}
              {selectedNode.symbols?.routes?.length > 0 && (
                <div>
                  <div style={drawerTitleStyle}>
                    <Route size={12} style={{ color: '#c084fc' }} /> API Routes
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {selectedNode.symbols.routes.map(r => (
                      <span key={r} className="badge badge-purple" style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 9.5 }}>{r}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Functions & Classes */}
              {(selectedNode.symbols?.classes?.length > 0 || selectedNode.symbols?.functions?.length > 0) && (
                <div>
                  <div style={drawerTitleStyle}>Symbols</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {selectedNode.symbols.classes.map(c => (
                      <span key={c.name} className="badge badge-blue" style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 9.5 }}>class {c.name}</span>
                    ))}
                    {selectedNode.symbols.functions.slice(0, 8).map(f => (
                      <span key={f} className="badge badge-gray" style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 9.5 }}>{f}()</span>
                    ))}
                  </div>
                </div>
              )}

              {/* External Packages */}
              {selectedNode.externalImports?.length > 0 && (
                <div>
                  <div style={drawerTitleStyle}>
                    <Package size={12} style={{ color: '#fb7185' }} /> External Packages
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {selectedNode.externalImports.map(p => (
                      <span key={p} style={{ fontSize: 9.5, padding: '2px 7px', borderRadius: 6, background: 'rgba(251,113,133,0.12)', color: '#fda4af', fontFamily: 'JetBrains Mono, monospace' }}>
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function MiniStat({ label, value, color }) {
  return (
    <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: 8, padding: '6px 8px', textAlign: 'center' }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: color || 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace' }}>{value}</div>
      <div style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>{label}</div>
    </div>
  )
}

const drawerTitleStyle = {
  fontSize: 10.5,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  color: 'var(--text-secondary)',
  display: 'flex',
  alignItems: 'center',
  gap: 5,
  marginBottom: 6,
}

const mutedNoteStyle = {
  fontSize: 11,
  color: 'var(--text-muted)',
  margin: 0,
  lineHeight: 1.45,
}
