// src/components/SourceView.jsx
// Export hub: Mermaid diagram syntax, SVG source, and JSON graph export
import { useState } from 'react'
import { Copy, Check, Download } from 'lucide-react'
import { generateMermaid, generateDiagramSvg } from '../utils/codeAnalyzer'

export default function SourceView({ result, themeName = 'indigo' }) {
  const [format, setFormat] = useState('mermaid')
  const [copied, setCopied] = useState(false)

  const content = format === 'mermaid'
    ? generateMermaid(result, 'diagram')
    : format === 'class-mermaid'
      ? generateMermaid(result, 'class')
      : format === 'json'
        ? JSON.stringify({
            title: result?.title,
            language: result?.language,
            files: (result?.nodes || []).map(n => ({ path: n.path, layer: n.layer, lines: n.lines, inDegree: n.inDegree, outDegree: n.outDegree })),
            connections: (result?.edges || []).map(e => ({ from: e.from, to: e.to, label: e.label, type: e.type })),
            cycles: result?.cycles || [],
          }, null, 2)
        : generateDiagramSvg(result, 'arch', themeName)

  function handleCopy() {
    navigator.clipboard.writeText(content).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    })
  }

  function handleDownload() {
    const extMap = { mermaid: 'mmd', 'class-mermaid': 'mmd', json: 'json', svg: 'svg' }
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `architecture.${extMap[format]}`
    document.body.appendChild(a)
    a.click()
    setTimeout(() => { URL.revokeObjectURL(url); a.remove() }, 100)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          {[
            { id: 'mermaid', label: 'Mermaid Flow' },
            { id: 'class-mermaid', label: 'Mermaid Class' },
            { id: 'svg', label: 'SVG Source' },
            { id: 'json', label: 'Graph JSON' },
          ].map(f => (
            <button
              key={f.id}
              onClick={() => setFormat(f.id)}
              className={`tool-chip ${format === f.id ? 'tool-chip-active' : ''}`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button className="tool-chip" onClick={handleCopy}>
            {copied ? <Check size={12} /> : <Copy size={12} />}
            <span>{copied ? 'Copied!' : 'Copy'}</span>
          </button>
          <button className="tool-chip" onClick={handleDownload}>
            <Download size={12} />
            <span>Download</span>
          </button>
        </div>
      </div>

      <pre
        style={{
          fontFamily: "'JetBrains Mono', monospace",
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border)',
          color: 'var(--text-secondary)',
          borderRadius: 10,
          padding: 16,
          fontSize: 11.5,
          lineHeight: 1.55,
          maxHeight: 460,
          overflow: 'auto',
          margin: 0,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        }}
      >
        {content}
      </pre>

      <p style={{ fontSize: 11.5, color: 'var(--text-muted)', margin: 0 }}>
        Tip: Paste Mermaid output directly into GitHub README.md, Notion, or Obsidian to render live architecture diagrams.
      </p>
    </div>
  )
}
