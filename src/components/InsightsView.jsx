// src/components/InsightsView.jsx
// Architectural insights + Interview Walkthrough talking points
import { CheckCircle2, Layers, Lightbulb, AlertTriangle, Mic, ArrowRight, Copy, Check, ShieldCheck, XCircle, Download } from 'lucide-react'
import { useState, useMemo } from 'react'
import { evaluateFitnessRules, generateTechSpecMarkdown } from '../utils/fitnessRules'

const CATEGORY_STYLES = {
  strength:   { icon: CheckCircle2, color: '#34d399', label: 'Strengths',   bg: 'rgba(52,211,153,0.08)' },
  pattern:    { icon: Layers,       color: '#60a5fa', label: 'Patterns',    bg: 'rgba(96,165,250,0.08)' },
  suggestion: { icon: Lightbulb,    color: '#a78bfa', label: 'Suggestions', bg: 'rgba(167,139,250,0.08)' },
  concern:    { icon: AlertTriangle,color: '#fbbf24', label: 'Concerns',    bg: 'rgba(251,191,36,0.08)' },
}

export default function InsightsView({ result, onFocusNodes }) {
  const [copiedScript, setCopiedScript] = useState(false)
  const insights = result?.insights || []
  const walkthrough = result?.walkthrough || []
  const fitness = useMemo(() => evaluateFitnessRules(result), [result])

  function downloadTechSpec() {
    const md = generateTechSpecMarkdown(result, fitness)
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(result?.title || 'architecture').toLowerCase().replace(/\s+/g, '-')}-spec.md`
    document.body.appendChild(a)
    a.click()
    setTimeout(() => { URL.revokeObjectURL(url); a.remove() }, 100)
  }

  const grouped = insights.reduce((acc, ins) => {
    const cat = ins.category || 'pattern'
    ;(acc[cat] ??= []).push(ins)
    return acc
  }, {})

  const order = ['strength', 'pattern', 'suggestion', 'concern']

  function copyWalkthrough() {
    const text = walkthrough.map(w => `${w.step}. ${w.title}\n   ${w.body}`).join('\n\n')
    navigator.clipboard.writeText(text).then(() => {
      setCopiedScript(true)
      setTimeout(() => setCopiedScript(false), 2000)
    })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Interview Walkthrough Script */}
      {walkthrough.length > 0 && (
        <div style={{
          padding: 16,
          borderRadius: 12,
          background: 'linear-gradient(135deg, rgba(59,130,246,0.1), rgba(139,92,246,0.1))',
          border: '1px solid rgba(99,102,241,0.35)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Mic size={16} style={{ color: '#a78bfa' }} />
              <div>
                <h3 style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                  How to Explain This Code (Interview Guide)
                </h3>
                <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)' }}>
                  Follow these steps to walk an interviewer cleanly through the architecture
                </p>
              </div>
            </div>
            <button onClick={copyWalkthrough} className="tool-chip">
              {copiedScript ? <Check size={12} /> : <Copy size={12} />}
              <span>{copiedScript ? 'Copied' : 'Copy Notes'}</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {walkthrough.map(item => (
              <div
                key={item.step}
                style={{
                  display: 'flex',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 9,
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border)',
                  alignItems: 'flex-start',
                }}
              >
                <span style={{
                  width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
                  background: 'rgba(99,102,241,0.22)', color: '#a5b4fc',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 11, fontWeight: 700,
                }}>
                  {item.step}
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)' }}>{item.title}</div>
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '3px 0 0', lineHeight: 1.5 }}>{item.body}</p>
                </div>
                {item.focusIds?.length > 0 && onFocusNodes && (
                  <button
                    onClick={() => onFocusNodes(item.focusIds)}
                    className="tool-chip"
                    style={{ flexShrink: 0 }}
                  >
                    <span>Show</span> <ArrowRight size={11} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Architecture Fitness Rules Scorecard */}
      {fitness.rules.length > 0 && (
        <div className="ml-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={16} style={{ color: fitness.failed > 0 ? '#ef4444' : fitness.warned > 0 ? '#fbbf24' : '#34d399' }} />
              <div>
                <h3 style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                  Architecture Fitness Scorecard — {fitness.score}/100
                </h3>
                <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)' }}>
                  {fitness.passed} passed · {fitness.warned} warning · {fitness.failed} failed (CI-ready rules)
                </p>
              </div>
            </div>
            <button onClick={downloadTechSpec} className="tool-chip">
              <Download size={12} /> Download Spec (.md)
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 8 }}>
            {fitness.rules.map(rule => {
              const color = rule.status === 'pass' ? '#34d399' : rule.status === 'warn' ? '#fbbf24' : '#ef4444'
              const StatusIcon = rule.status === 'pass' ? CheckCircle2 : rule.status === 'warn' ? AlertTriangle : XCircle
              return (
                <div key={rule.id} style={{
                  padding: '10px 12px', borderRadius: 9,
                  background: 'var(--bg-primary)', border: `1px solid ${color}38`,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <StatusIcon size={13} style={{ color, flexShrink: 0 }} />
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{rule.name}</span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.4 }}>{rule.summary}</div>
                  {rule.violations.length > 0 && (
                    <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {rule.violations.slice(0, 3).map((v, i) => (
                        <code key={i} style={{ fontSize: 10, color, wordBreak: 'break-word' }}>• {v}</code>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Key Metrics Summary */}
      {result?.nodes?.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8 }}>
          <MetricBox label="Files / Nodes" value={result.nodes.length} color="#60a5fa" />
          <MetricBox label="Connections" value={result.edges?.length || 0} color="#a78bfa" />
          <MetricBox label="Entry Points" value={result.entryPoints?.length || 0} color="#34d399" />
          <MetricBox label="Circular Deps" value={result.cycles?.length || 0} color={result.cycles?.length ? '#ef4444' : '#34d399'} />
          <MetricBox label="Packages" value={result.externalPackages?.length || 0} color="#fb7185" />
        </div>
      )}

      {/* Architectural Insights */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {insights.length === 0 && (
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No insights generated yet.</p>
        )}

        {order.map(cat => {
          const items = grouped[cat]
          if (!items?.length) return null
          const style = CATEGORY_STYLES[cat] || CATEGORY_STYLES.pattern
          const Icon = style.icon
          return (
            <div key={cat}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <Icon size={14} style={{ color: style.color }} />
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: style.color }}>
                  {style.label}
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>({items.length})</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {items.map((ins, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex', gap: 10, padding: '10px 13px', borderRadius: 9,
                      background: style.bg, border: `1px solid ${style.color}2e`,
                    }}
                  >
                    <Icon size={15} style={{ color: style.color, flexShrink: 0, marginTop: 2 }} />
                    <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
                      {ins.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function MetricBox({ label, value, color }) {
  return (
    <div style={{
      padding: '10px 12px', borderRadius: 10,
      background: 'var(--bg-secondary)', border: '1px solid var(--border)',
    }}>
      <div style={{ fontSize: 18, fontWeight: 800, color, fontFamily: 'JetBrains Mono, monospace' }}>{value}</div>
      <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{label}</div>
    </div>
  )
}
