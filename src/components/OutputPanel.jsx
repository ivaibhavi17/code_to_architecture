// src/components/OutputPanel.jsx
import { lazy, Suspense, useState } from 'react'
import {
  Network, Box, CircleDot, Database, GitBranch, ListTree, Sparkles, Code2,
  Copy, Check, Download, Brain, Share2,
} from 'lucide-react'
import InteractiveGraph from './InteractiveGraph'
import ComponentsView   from './ComponentsView'
import InsightsView     from './InsightsView'
import SourceView       from './SourceView'
import { buildShareSnapshotUrl } from '../utils/shareSnapshot'

const DiagramView    = lazy(() => import('./DiagramView'))
const MlInsightsView = lazy(() => import('./MlInsightsView'))

const TABS = [
  { id: 'graph',      label: 'Dependency Graph', Icon: Network },
  { id: 'ml',         label: 'AI / ML Lab',      Icon: Brain },
  { id: 'components', label: 'Connections',      Icon: ListTree },
  { id: 'insights',   label: 'Explain & Guide',  Icon: Sparkles },
  { id: 'class',      label: 'Class',            Icon: Box },
  { id: 'er',         label: 'ER',               Icon: Database },
  { id: 'usecase',    label: 'Use Case',         Icon: CircleDot },
  { id: 'activity',   label: 'Activity',         Icon: GitBranch },
  { id: 'source',     label: 'Export',           Icon: Code2 },
]

const SVG_TABS = ['class', 'usecase', 'er', 'activity']

export default function OutputPanel({
  results, loading, error, activeTab, setActiveTab,
  copySvg, downloadSvg, downloadPng, onOpenFile, onLoadSample,
  themeMode = 'dark',
}) {
  const [copyLabel, setCopyLabel] = useState(false)
  const [shareState, setShareState] = useState('') // '' | 'copied' | 'error'
  const [focusNodeIds, setFocusNodeIds] = useState(null)
  const [diagramTheme, setDiagramTheme] = useState(() => localStorage.getItem('diagram_theme') || 'indigo')

  function handleShare() {
    try {
      const url = buildShareSnapshotUrl(baseResult)
      if (!url) return
      navigator.clipboard.writeText(url).then(() => {
        setShareState('copied')
        setTimeout(() => setShareState(''), 2200)
      })
    } catch {
      setShareState('error')
      setTimeout(() => setShareState(''), 2600)
    }
  }

  const baseResult = results?.diagram || null
  const showContent = baseResult && baseResult.nodes?.length > 0 && !loading
  const isCustomSvg = baseResult?.source === 'svg'

  function handleThemeChange(t) {
    setDiagramTheme(t)
    localStorage.setItem('diagram_theme', t)
  }

  function handleCopy() {
    if (copySvg?.(activeTab, diagramTheme)) {
      setCopyLabel(true)
      setTimeout(() => setCopyLabel(false), 1800)
    }
  }

  function handleFocusNodes(ids) {
    setFocusNodeIds(ids)
    setActiveTab('graph')
  }

  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 14,
      display: 'flex',
      flexDirection: 'column',
      minHeight: 650,
      height: '100%',
      overflow: 'hidden',
    }}>
      {/* Tab Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        borderBottom: '1px solid var(--border)',
        padding: '0 8px',
        background: 'var(--bg-secondary)',
        flexShrink: 0,
        overflowX: 'auto',
        gap: 4,
      }}>
        <div style={{ display: 'flex', flex: 1 }}>
          {TABS.map(tab => {
            const Icon = tab.Icon
            const active = activeTab === tab.id
            const disabled = !baseResult && !loading
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                disabled={disabled}
                style={{
                  padding: '11px 11px',
                  fontSize: 11.5,
                  cursor: disabled ? 'not-allowed' : 'pointer',
                  fontWeight: active ? 700 : 500,
                  background: 'transparent',
                  border: 'none',
                  borderBottom: active ? '2px solid var(--accent-blue)' : '2px solid transparent',
                  color: active ? 'var(--accent-blue)' : disabled ? 'var(--text-muted)' : 'var(--text-secondary)',
                  opacity: disabled ? 0.5 : 1,
                  whiteSpace: 'nowrap',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  transition: 'color 0.15s',
                }}
              >
                <Icon size={13} />
                <span>{tab.label}</span>
                {tab.id === 'components' && baseResult?.edges?.length > 0 && (
                  <span style={{ fontSize: 9.5, padding: '1px 5px', borderRadius: 999, background: 'rgba(59,130,246,0.16)', color: 'var(--accent-blue)' }}>
                    {baseResult.edges.length}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {showContent && (
          <div style={{ display: 'flex', gap: 5, flexShrink: 0, paddingLeft: 6 }}>
            <button onClick={handleShare} className="tool-chip" title="Copy privacy-safe shareable graph link (no raw source code included)">
              {shareState === 'copied' ? <Check size={12} /> : <Share2 size={12} />}
              <span>{shareState === 'copied' ? 'Link Copied!' : shareState === 'error' ? 'Too Large' : 'Share'}</span>
            </button>
            {SVG_TABS.includes(activeTab) && (
              <>
                <button onClick={handleCopy} className="tool-chip">
                  {copyLabel ? <Check size={12} /> : <Copy size={12} />}
                  <span>{copyLabel ? 'Copied' : 'SVG'}</span>
                </button>
                <button onClick={() => downloadSvg?.(activeTab, diagramTheme)} className="tool-chip">
                  <Download size={12} /> SVG
                </button>
                <button onClick={() => downloadPng?.(activeTab, diagramTheme)} className="tool-chip">
                  <Download size={12} /> PNG
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, overflow: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {loading && <LoadingSkeleton />}
        {!loading && error && (
          <div style={{
            padding: 16, borderRadius: 10,
            background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.35)',
            color: '#fca5a5', fontSize: 13,
          }}>
            <strong>Error:</strong> {error}
          </div>
        )}

        {!loading && !baseResult && !error && <EmptyState onLoadSample={onLoadSample} />}

        {!loading && isCustomSvg && (
          <DiagramView
            result={baseResult}
            mode="arch"
            themeName={diagramTheme}
            onThemeChange={handleThemeChange}
          />
        )}

        {!loading && baseResult && !isCustomSvg && baseResult.nodes?.length === 0 && !error && (
          <EmptyState onLoadSample={onLoadSample} />
        )}

        {showContent && (
          <>
            {/* Compact header strip */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                {baseResult.title}
              </h2>
              {baseResult.language && <span className="badge badge-blue">{baseResult.language}</span>}
              <span className="badge badge-green">
                {baseResult.source === 'hybrid-ai' ? 'Static + AI' : 'Verified Graph'}
              </span>
              {baseResult.cycles?.length > 0 && (
                <span className="badge badge-amber">{baseResult.cycles.length} Cycle{baseResult.cycles.length > 1 ? 's' : ''}</span>
              )}
              <span style={{ fontSize: 11.5, color: 'var(--text-muted)', marginLeft: 'auto' }}>
                {baseResult.description}
              </span>
            </div>

            {activeTab === 'graph' && (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 530 }}>
                <InteractiveGraph
                  analysis={baseResult}
                  onOpenFile={onOpenFile}
                  focusNodeIds={focusNodeIds}
                  themeMode={themeMode}
                />
              </div>
            )}

            {SVG_TABS.includes(activeTab) && (
              <Suspense fallback={<LoadingSkeleton />}>
                <DiagramView
                  result={baseResult}
                  mode={activeTab}
                  onOpenFile={onOpenFile}
                  themeName={diagramTheme}
                  onThemeChange={handleThemeChange}
                />
              </Suspense>
            )}

            {activeTab === 'ml' && (
              <Suspense fallback={<LoadingSkeleton />}>
                <MlInsightsView
                  result={baseResult}
                  onFocusNodes={handleFocusNodes}
                  onOpenFile={onOpenFile}
                />
              </Suspense>
            )}

            {activeTab === 'components' && (
              <ComponentsView result={baseResult} onOpenFile={onOpenFile} />
            )}

            {activeTab === 'insights' && (
              <InsightsView result={baseResult} onFocusNodes={handleFocusNodes} />
            )}

            {activeTab === 'source' && (
              <SourceView result={baseResult} themeName={diagramTheme} />
            )}
          </>
        )}
      </div>
    </div>
  )
}

function EmptyState({ onLoadSample }) {
  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      textAlign: 'center',
      padding: '48px 24px',
      color: 'var(--text-muted)',
    }}>
      <div style={{
        width: 68, height: 68, borderRadius: 20, marginBottom: 18,
        background: 'linear-gradient(135deg, rgba(59,130,246,0.16), rgba(139,92,246,0.16))',
        border: '1px solid rgba(99,102,241,0.3)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Network size={30} style={{ color: '#818cf8' }} />
      </div>
      <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
        Your interactive architecture graph will appear here
      </h3>
      <p style={{ margin: '8px 0 22px', fontSize: 13, maxWidth: 420, lineHeight: 1.6 }}>
        Paste code directly, upload a <strong>.zip</strong>, <strong>.pdf</strong>, <strong>.docx</strong>, <strong>.doc</strong>, or source files — then click <strong>Generate Graph</strong>.
      </p>
      {onLoadSample && (
        <button onClick={onLoadSample} className="btn-primary">
          <Sparkles size={14} /> Try Full-Stack Demo Project
        </button>
      )}
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 20 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        {[120, 90, 110, 80].map((w, i) => (
          <div key={i} className="skeleton" style={{ height: 32, width: w, borderRadius: 8, background: 'var(--border)' }} />
        ))}
      </div>
      <div className="skeleton" style={{ height: 380, borderRadius: 12, background: 'var(--border)' }} />
      <p style={{ textAlign: 'center', fontSize: 12.5, color: 'var(--text-muted)', margin: 0 }}>
        Parsing files, imports, routes & dependencies…
      </p>
    </div>
  )
}
