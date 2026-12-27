// src/pages/Home.jsx
import {
  Network, FileUp, GitBranch, Mic, Download, Sparkles, ArrowRight,
  Code2, Layers, ShieldCheck, Box, Brain,
} from 'lucide-react'
import { SAMPLE_PROJECTS } from '../utils/sampleProjects'

const FEATURES = [
  {
    Icon: Network,
    color: '#60a5fa',
    title: 'Real Dependency Graph',
    desc: 'Automatically parses imports, requires, Python modules, HTTP API calls & call-graphs to show exactly which file connects to which.',
  },
  {
    Icon: FileUp,
    color: '#34d399',
    title: 'ZIP, PDF, DOCX & Code Upload',
    desc: 'Drop an entire .zip project, a .pdf/.docx code document, multiple source files, or simply paste raw code directly.',
  },
  {
    Icon: GitBranch,
    color: '#a78bfa',
    title: 'Trace Upstream & Downstream',
    desc: 'Click any file node to highlight what imports it and what it depends on — plus detect circular dependencies and hub modules.',
  },
  {
    Icon: Mic,
    color: '#fbbf24',
    title: 'Interview Walkthrough Guide',
    desc: 'Auto-generates step-by-step talking points so anyone can clearly explain an unfamiliar codebase during interviews or code reviews.',
  },
  {
    Icon: Box,
    color: '#2dd4bf',
    title: 'UML Diagrams Included',
    desc: 'Instantly switch between Interactive Graph, Class, ER, Use Case, and Activity Flow diagrams derived straight from your code.',
  },
  {
    Icon: Download,
    color: '#fb7185',
    title: 'Export Anywhere',
    desc: 'Download HD PNG images, standalone SVGs, Graph JSON, or copy ready-to-paste Mermaid code for GitHub READMEs and Notion.',
  },
]

const FORMATS = [
  'Paste Code', '.ZIP Archive', '.PDF Docs', '.DOCX / .DOC',
  'JavaScript / JSX', 'TypeScript / TSX', 'Python', 'Java', 'C / C++', 'Go / Rust', 'SQL',
]

export default function Home({ setActiveTab, onLaunchDemo }) {
  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 56 }}>
      {/* Hero Section */}
      <section style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: 36,
        alignItems: 'center',
        paddingTop: 28,
      }}>
        <div>
          <span className="badge badge-blue" style={{ marginBottom: 16 }}>
            <Sparkles size={11} /> 100% Client-Side Graph Engine · Zero Setup
          </span>

          <h1 style={{
            fontSize: 'clamp(30px, 4.4vw, 48px)',
            fontWeight: 800,
            lineHeight: 1.08,
            letterSpacing: '-0.03em',
            margin: 0,
            color: 'var(--text-primary)',
          }}>
            Turn any codebase into an{' '}
            <span style={{
              background: 'linear-gradient(135deg, #60a5fa, #a78bfa, #34d399)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
              interactive architecture graph
            </span>
          </h1>

          <p style={{ fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.65, margin: '18px 0 26px', maxWidth: 520 }}>
            Paste code or upload a <strong>ZIP, PDF, DOCX, or DOC</strong> file. CodeGraph Studio instantly maps every file connection, detects architecture layers, and generates an explanation guide so you can present any project clearly.
          </p>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button onClick={() => setActiveTab('workspace')} className="btn-primary" style={{ padding: '12px 24px', fontSize: 13.5 }}>
              <Code2 size={15} /> Open Workspace <ArrowRight size={15} />
            </button>
            <button onClick={() => onLaunchDemo('ecommerce')} className="btn-ghost" style={{ padding: '12px 20px', fontSize: 13 }}>
              <Network size={15} /> Try Full-Stack Demo
            </button>
          </div>

          <div style={{ display: 'flex', gap: 18, marginTop: 24, flexWrap: 'wrap', fontSize: 12, color: 'var(--text-muted)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <ShieldCheck size={14} style={{ color: '#34d399' }} /> Works offline & securely
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Layers size={14} style={{ color: '#60a5fa' }} /> Multi-layer auto layout
            </span>
          </div>
        </div>

        {/* Live Animated Preview Graphic */}
        <div className="card" style={{ padding: 18, position: 'relative', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <div style={{ display: 'flex', gap: 5 }}>
              <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#ef4444' }} />
              <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#f59e0b' }} />
              <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#10b981' }} />
            </div>
            <span style={{ fontSize: 10, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-muted)' }}>
              dependency-graph.live
            </span>
          </div>

          <svg viewBox="0 0 460 270" width="100%" style={{ display: 'block', borderRadius: 10, background: 'var(--bg-primary)', border: '1px solid var(--border)' }}>
            {/* Grid dots */}
            <defs>
              <pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse">
                <circle cx="10" cy="10" r="1" fill="rgba(148,163,184,0.22)" />
              </pattern>
            </defs>
            <rect width="460" height="270" fill="url(#dots)" />

            {/* Animated edges */}
            <path d="M126 62 C160 62, 150 58, 180 58" stroke="#60a5fa" strokeWidth="2" fill="none" strokeDasharray="6 6" className="hero-edge" />
            <path d="M126 62 C160 62, 150 138, 180 138" stroke="#a78bfa" strokeWidth="2" fill="none" strokeDasharray="6 6" className="hero-edge" />
            <path d="M126 196 C155 196, 155 138, 180 138" stroke="#60a5fa" strokeWidth="1.8" fill="none" strokeDasharray="6 6" className="hero-edge" />
            <path d="M294 58 C320 58, 315 100, 340 100" stroke="#c084fc" strokeWidth="2" fill="none" strokeDasharray="6 6" className="hero-edge" />
            <path d="M294 138 C320 138, 315 100, 340 100" stroke="#34d399" strokeWidth="2" fill="none" strokeDasharray="6 6" className="hero-edge" />
            <path d="M294 138 C320 138, 315 196, 340 196" stroke="#2dd4bf" strokeWidth="2" fill="none" strokeDasharray="6 6" className="hero-edge" />

            {/* Nodes */}
            <PreviewNode x={18} y={36} w={108} label="App.jsx" sub="Entry Point" color="#38bdf8" />
            <PreviewNode x={18} y={170} w={108} label="useCart.js" sub="Hook" color="#a78bfa" />
            <PreviewNode x={180} y={32} w={114} label="authRoutes.js" sub="API Route" color="#c084fc" />
            <PreviewNode x={180} y={112} w={114} label="orderService" sub="Service" color="#34d399" />
            <PreviewNode x={340} y={74} w={104} label="User.js" sub="Model" color="#2dd4bf" />
            <PreviewNode x={340} y={170} w={104} label="database.js" sub="SQLite DB" color="#2dd4bf" />

            <text x="230" y="250" textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="JetBrains Mono, monospace">
              Click any node in Workspace to trace full call chains
            </text>
          </svg>
        </div>
      </section>

      {/* Supported Formats */}
      <section style={{ textAlign: 'center' }}>
        <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', marginBottom: 14 }}>
          Supports Multiple Languages & Document Uploads
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
          {FORMATS.map(fmt => (
            <span key={fmt} style={{
              fontSize: 12, fontWeight: 600, padding: '6px 13px', borderRadius: 999,
              background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-secondary)',
            }}>
              {fmt}
            </span>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <h2 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
            Everything you need to explain code effortlessly
          </h2>
          <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 8 }}>
            Built for technical interviews, onboarding, documentation, and architecture reviews.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 14 }}>
          {FEATURES.map(f => {
            const Icon = f.Icon
            return (
              <div key={f.title} className="card card-hover" style={{ padding: 20 }}>
                <div style={{
                  width: 38, height: 38, borderRadius: 10, marginBottom: 14,
                  background: `${f.color}1c`, border: `1px solid ${f.color}38`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon size={18} style={{ color: f.color }} />
                </div>
                <h3 style={{ fontSize: 14.5, fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                  {f.title}
                </h3>
                <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: '8px 0 0', lineHeight: 1.55 }}>
                  {f.desc}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Built-in AI/ML Intelligence Showcase */}
      <section className="card" style={{
        padding: 26,
        background: 'linear-gradient(135deg, rgba(37,99,235,0.1), rgba(124,58,237,0.1))',
        border: '1px solid rgba(99,102,241,0.3)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <Brain size={18} style={{ color: '#a78bfa' }} />
          <span className="badge badge-purple">NEW · Built-In AI / ML Lab</span>
        </div>
        <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>
          Real Machine Learning & Graph Algorithms — Zero API Latency
        </h2>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '8px 0 18px', maxWidth: 680, lineHeight: 1.6 }}>
          Every uploaded or pasted codebase is automatically analyzed using classic NLP, clustering, and graph-theory ML models directly in your browser.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
          {[
            { t: 'TF-IDF + Cosine Similarity', d: 'Semantic natural-language file search & duplicate code heatmap.' },
            { t: 'K-Means Clustering', d: 'Automatically groups related modules into architectural communities.' },
            { t: 'PageRank Centrality', d: 'Mathematically ranks the most critical files in your graph.' },
            { t: 'Logistic Risk + Z-Score', d: 'Explainable AI risk score & statistical outlier anomaly detection.' },
          ].map(m => (
            <div key={m.t} style={{ padding: 13, borderRadius: 10, background: 'var(--bg-primary)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#c4b5fd', marginBottom: 4 }}>{m.t}</div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.45 }}>{m.d}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Instant Sample Launcher */}
      <section className="card" style={{ padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: 'var(--text-primary)' }}>
              Ready-to-demo sample projects
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>
              Launch any sample in one click — ideal for demonstrating live in an interview.
            </p>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          {SAMPLE_PROJECTS.map(s => (
            <button
              key={s.id}
              onClick={() => onLaunchDemo(s.id)}
              style={{
                padding: 15, borderRadius: 11, textAlign: 'left', cursor: 'pointer',
                background: 'var(--bg-primary)', border: '1px solid var(--border)',
                display: 'flex', flexDirection: 'column', gap: 6, transition: 'all 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.55)'; e.currentTarget.style.transform = 'translateY(-1px)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'none' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>{s.label}</span>
                <span className="badge badge-purple">{s.badge}</span>
              </div>
              <p style={{ fontSize: 11.5, color: 'var(--text-muted)', margin: 0, lineHeight: 1.45 }}>
                {s.desc}
              </p>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}

function PreviewNode({ x, y, w, label, sub, color }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height="52" rx="8" fill="#0f172a" stroke={color} strokeOpacity="0.65" strokeWidth="1.5" />
      <rect x={x} y={y} width="4" height="52" rx="2" fill={color} />
      <text x={x + 12} y={y + 23} fill="#f1f5f9" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">{label}</text>
      <text x={x + 12} y={y + 39} fill="#94a3b8" fontSize="9.5" fontFamily="Inter, sans-serif">{sub}</text>
    </g>
  )
}
