// src/components/MlInsightsView.jsx
// Interactive AI / ML Lab: TF-IDF Semantic Search, Cosine Similarity Heatmap,
// K-Means Clustering, PageRank Centrality, Logistic Risk Model & Z-Score Anomalies.
import { useMemo, useState } from 'react'
import {
  Brain, Search, TrendingUp, Boxes, ShieldAlert, Grid3X3, Tag, ArrowRight, Info,
} from 'lucide-react'
import { runMlSuite, semanticSearchFiles } from '../utils/mlEngine'
import { LAYER_META } from '../utils/codeAnalyzer'

const RISK_STYLE = {
  Critical: { color: '#ef4444', bg: 'rgba(239,68,68,0.14)' },
  High:     { color: '#f97316', bg: 'rgba(249,115,22,0.14)' },
  Medium:   { color: '#fbbf24', bg: 'rgba(251,191,36,0.14)' },
  Low:      { color: '#34d399', bg: 'rgba(52,211,153,0.14)' },
}

export default function MlInsightsView({ result, onFocusNodes, onOpenFile }) {
  const [semanticQuery, setSemanticQuery] = useState('')
  const [expandedRiskId, setExpandedRiskId] = useState(null)

  const ml = useMemo(() => runMlSuite(result), [result])

  const searchHits = useMemo(() => {
    if (!ml || !semanticQuery.trim()) return []
    return semanticSearchFiles(semanticQuery, ml.tfidf, result?.nodes || [])
  }, [ml, semanticQuery, result?.nodes])

  if (!ml) {
    return (
      <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
        Analyze a codebase first to unlock the AI / ML Lab.
      </div>
    )
  }

  const healthColor = ml.healthScore >= 75 ? '#34d399' : ml.healthScore >= 50 ? '#fbbf24' : '#ef4444'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Top Overview Strip */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: 10,
      }}>
        <StatTile label="AI Health Score" value={`${ml.healthScore}/100`} sub="Composite modularity & risk" color={healthColor} />
        <StatTile label="TF-IDF Vocabulary" value={ml.vocabSize} sub="Unique code tokens indexed" color="#60a5fa" />
        <StatTile label="K-Means Clusters" value={ml.clusters.length} sub="Auto-grouped modules" color="#a78bfa" />
        <StatTile label="Z-Score Outliers" value={ml.anomalies.length} sub="Anomalous files flagged" color={ml.anomalies.length ? '#fbbf24' : '#34d399'} />
        <StatTile label="Avg Risk Score" value={`${ml.avgRisk}%`} sub="Logistic classifier output" color="#fb7185" />
      </div>

      {/* 1. Semantic Code Search (TF-IDF + Cosine Similarity) */}
      <section className="ml-card">
        <CardHeader
          Icon={Search}
          color="#38bdf8"
          title="Semantic Code Search (TF-IDF + Cosine Similarity)"
          formula="sim(q, d) = (q · d) / (‖q‖ · ‖d‖)"
        />
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            value={semanticQuery}
            onChange={e => setSemanticQuery(e.target.value)}
            placeholder="Try: authentication login token · database query · payment order checkout"
            className="input-field"
            style={{ paddingLeft: 34, fontSize: 12.5 }}
          />
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
          {['authentication token', 'database query', 'payment order', 'react header ui'].map(preset => (
            <button key={preset} onClick={() => setSemanticQuery(preset)} className="sample-pill">
              {preset}
            </button>
          ))}
        </div>

        {semanticQuery.trim() && (
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {searchHits.length === 0 ? (
              <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                No strong vector matches for "{semanticQuery}". Try broader domain keywords.
              </p>
            ) : (
              searchHits.slice(0, 5).map(hit => (
                <div key={hit.id} style={listRow}>
                  <button onClick={() => onOpenFile?.(hit.path)} className="link-mono">{hit.name}</button>
                  <div style={{ flex: 1, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {hit.matchedTerms.map(t => (
                      <span key={t} style={{ fontSize: 9.5, padding: '1px 6px', borderRadius: 4, background: 'rgba(56,189,248,0.12)', color: '#7dd3fc', fontFamily: 'JetBrains Mono, monospace' }}>
                        {t}
                      </span>
                    ))}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: '#38bdf8', fontFamily: 'JetBrains Mono, monospace' }}>
                      {(hit.score * 100).toFixed(0)}% match
                    </span>
                    {onFocusNodes && (
                      <button onClick={() => onFocusNodes([hit.id])} className="tool-chip" style={{ padding: '3px 8px' }}>
                        Graph <ArrowRight size={10} />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </section>

      {/* 2. Domain Topic Auto-Tagging (NLP) */}
      <section className="ml-card">
        <CardHeader
          Icon={Tag}
          color="#2dd4bf"
          title="NLP Domain Classification"
          formula="P(topic | tokens) ∝ Σ log(1 + count(w))"
        />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
          {ml.topics.slice(0, 6).map(t => (
            <div key={t.topic} style={{ padding: 10, borderRadius: 9, background: 'var(--bg-primary)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>
                <span>{t.topic}</span>
                <span style={{ color: '#2dd4bf', fontFamily: 'JetBrains Mono, monospace' }}>{t.confidence}%</span>
              </div>
              <div style={{ height: 5, borderRadius: 3, background: 'var(--border)', margin: '7px 0 6px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${Math.min(100, t.confidence * 2.2)}%`, background: 'linear-gradient(90deg, #14b8a6, #38bdf8)', borderRadius: 3 }} />
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>
                {t.matched.join(', ')}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. PageRank Centrality + K-Means Clustering side by side */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14 }}>
        <section className="ml-card">
          <CardHeader
            Icon={TrendingUp}
            color="#60a5fa"
            title="PageRank Influence Score"
            formula="PR(u) = (1-d)/N + d · Σ PR(v)/L(v)"
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {ml.pagerank.slice(0, 7).map((pr, idx) => (
              <div key={pr.id} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <button
                    onClick={() => onFocusNodes?.([pr.id])}
                    style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'var(--text-primary)', fontSize: 11.5, fontFamily: 'JetBrains Mono, monospace', fontWeight: 600 }}
                  >
                    #{idx + 1} {pr.name}
                  </button>
                  <span style={{ fontSize: 10.5, color: '#60a5fa', fontFamily: 'JetBrains Mono, monospace' }}>
                    {pr.score.toFixed(3)} ({pr.inDegree}↓)
                  </span>
                </div>
                <div style={{ height: 6, borderRadius: 3, background: 'var(--border)', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${pr.normalized}%`, background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)', borderRadius: 3 }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="ml-card">
          <CardHeader
            Icon={Boxes}
            color="#a78bfa"
            title="K-Means Module Clustering"
            formula="arg min Σ ‖xᵢ - μₖ‖² (cosine metric)"
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {ml.clusters.map(cl => (
              <div key={cl.id} style={{ padding: 10, borderRadius: 9, background: 'var(--bg-primary)', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 5 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#c4b5fd' }}>{cl.label}</span>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>
                    cohesion {cl.cohesion}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 6 }}>
                  {cl.keywords.map(kw => (
                    <span key={kw} style={{ fontSize: 9.5, padding: '1px 6px', borderRadius: 999, background: 'rgba(139,92,246,0.14)', color: '#a78bfa' }}>
                      {kw}
                    </span>
                  ))}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'JetBrains Mono, monospace' }}>
                  {cl.files.map(f => f.name).join(' · ')}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 4. Logistic Risk Classifier + Explainable AI (XAI) Breakdown */}
      <section className="ml-card">
        <CardHeader
          Icon={ShieldAlert}
          color="#fbbf24"
          title="Explainable Risk & Anomaly Scoring (Logistic Model + Z-Score)"
          formula="P(risk) = σ(w · x + b),  z = (x - μ) / σ"
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {ml.riskScores.slice(0, 8).map(item => {
            const st = RISK_STYLE[item.level] || RISK_STYLE.Low
            const expanded = expandedRiskId === item.id
            return (
              <div
                key={item.id}
                style={{
                  borderRadius: 9,
                  background: 'var(--bg-primary)',
                  border: `1px solid ${item.isAnomaly ? 'rgba(251,191,36,0.45)' : 'var(--border)'}`,
                  overflow: 'hidden',
                }}
              >
                <div
                  onClick={() => setExpandedRiskId(expanded ? null : item.id)}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', cursor: 'pointer', flexWrap: 'wrap' }}
                >
                  <span style={{ fontSize: 12, fontWeight: 700, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-primary)', minWidth: 130 }}>
                    {item.name}
                  </span>
                  <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: st.bg, color: st.color }}>
                    {item.level} · {item.riskPct}%
                  </span>
                  {item.isAnomaly && (
                    <span className="badge badge-amber" style={{ fontSize: 9.5 }}>Outlier z={item.zScore}</span>
                  )}
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', flex: 1 }}>
                    {item.reasons[0]}
                  </span>
                  <span style={{ fontSize: 10.5, color: 'var(--accent-blue)' }}>
                    {expanded ? 'Hide XAI ▲' : 'Why? ▼'}
                  </span>
                </div>

                {expanded && (
                  <div style={{ padding: '10px 12px 12px', borderTop: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8 }}>
                      {item.contributions.map(c => (
                        <div key={c.label}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: 'var(--text-secondary)' }}>
                            <span>{c.label}</span>
                            <span style={{ fontFamily: 'JetBrains Mono, monospace', color: c.value > 0.5 ? '#fbbf24' : 'var(--text-muted)' }}>
                              +{c.value.toFixed(2)}
                            </span>
                          </div>
                          <div style={{ height: 4, borderRadius: 2, background: 'var(--border)', marginTop: 3 }}>
                            <div style={{ height: '100%', width: `${Math.min(100, c.value * 45)}%`, background: c.value > 0.6 ? '#f97316' : '#60a5fa', borderRadius: 2 }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* 5. Cosine Similarity Matrix Heatmap */}
      <section className="ml-card">
        <CardHeader
          Icon={Grid3X3}
          color="#fb7185"
          title="Cosine Similarity Heatmap (Code Overlap & Duplicate Detector)"
          formula="High off-diagonal score → shared logic / refactoring candidate"
        />
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'separate', borderSpacing: 3, fontSize: 9.5, fontFamily: 'JetBrains Mono, monospace' }}>
            <thead>
              <tr>
                <th />
                {ml.matrixFiles.map(f => (
                  <th key={f.id} style={{ color: 'var(--text-muted)', fontWeight: 600, padding: '2px 4px', maxWidth: 68, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={f.path}>
                    {f.name.slice(0, 8)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ml.similarityMatrix.map((row, i) => (
                <tr key={ml.matrixFiles[i].id}>
                  <td style={{ color: 'var(--text-secondary)', fontWeight: 600, paddingRight: 6, whiteSpace: 'nowrap' }}>
                    {ml.matrixFiles[i].name.slice(0, 14)}
                  </td>
                  {row.map((val, j) => {
                    const alpha = i === j ? 0.14 : Math.max(0.06, Math.min(0.95, val * 1.1))
                    const bg = i === j
                      ? 'rgba(148,163,184,0.16)'
                      : `rgba(59,130,246,${alpha.toFixed(2)})`
                    return (
                      <td
                        key={j}
                        title={`${ml.matrixFiles[i].name} ↔ ${ml.matrixFiles[j].name}: ${Math.round(val * 100)}%`}
                        style={{
                          width: 40,
                          height: 28,
                          textAlign: 'center',
                          borderRadius: 5,
                          background: bg,
                          color: val >= 0.45 && i !== j ? '#fff' : 'var(--text-secondary)',
                          fontWeight: val >= 0.45 && i !== j ? 700 : 400,
                        }}
                      >
                        {val.toFixed(2)}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {ml.similarPairs.length > 0 && (
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Top Similar File Pairs
            </div>
            {ml.similarPairs.map((pair, idx) => (
              <div key={idx} style={listRow}>
                <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11.5, color: 'var(--text-primary)' }}>
                  {pair.a} ↔ {pair.b}
                </span>
                <span className={`badge ${pair.isDuplicateRisk ? 'badge-amber' : 'badge-blue'}`} style={{ marginLeft: 'auto' }}>
                  {pair.similarity}% cosine similarity {pair.isDuplicateRisk ? '· Refactor candidate' : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Interview Cheat Sheet Note */}
      <div style={{
        padding: '12px 14px', borderRadius: 10,
        background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.28)',
        display: 'flex', alignItems: 'flex-start', gap: 9, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5,
      }}>
        <Info size={15} style={{ color: '#60a5fa', flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong style={{ color: 'var(--text-primary)' }}>All 5 AI/ML pipelines run live in JavaScript</strong> — zero external API calls, zero latency, and mathematically transparent so you can explain TF-IDF vectorization, Cosine Similarity, K-Means clustering, PageRank centrality, and Logistic/Z-Score risk scoring directly from <code>src/utils/mlEngine.js</code>.
        </div>
      </div>
    </div>
  )
}

function CardHeader({ Icon, color, title, formula }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{
          width: 28, height: 28, borderRadius: 8,
          background: `${color}1f`, color, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon size={15} />
        </div>
        <h3 style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>{title}</h3>
      </div>
      <code style={{
        fontSize: 10, padding: '2px 8px', borderRadius: 6,
        background: 'var(--bg-primary)', border: '1px solid var(--border)', color: 'var(--text-muted)',
      }}>
        {formula}
      </code>
    </div>
  )
}

function StatTile({ label, value, sub, color }) {
  return (
    <div style={{ padding: '12px 14px', borderRadius: 11, background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
      <div style={{ fontSize: 20, fontWeight: 800, color, fontFamily: 'JetBrains Mono, monospace' }}>{value}</div>
      <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>{label}</div>
      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{sub}</div>
    </div>
  )
}

const listRow = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '8px 10px',
  borderRadius: 8,
  background: 'var(--bg-primary)',
  border: '1px solid var(--border)',
  flexWrap: 'wrap',
}
