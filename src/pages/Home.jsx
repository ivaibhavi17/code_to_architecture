// src/pages/Home.jsx
// Editorial, human-crafted landing page using the Navy / Coral / Teal / Aqua / Mist palette.
import { ArrowRight, Github, FileUp, Share2 } from 'lucide-react'
import { SAMPLE_PROJECTS } from '../utils/sampleProjects'

const STEPS = [
  {
    num: '01',
    accent: '#EC6E3A',
    title: 'Drop in your code',
    body: 'Paste a snippet, drop a .zip, .pdf, .docx or local folder, or point directly to any public GitHub repository.',
  },
  {
    num: '02',
    accent: '#4BA3BA',
    title: 'Map every connection',
    body: 'Imports, routes, HTTP calls, and cycles turn into a clickable dependency graph — plus UML diagrams and ML risk scores.',
  },
  {
    num: '03',
    accent: '#0C2340',
    title: 'Explain or share it',
    body: 'Copy talking points, export PNG/SVG/Mermaid or a Markdown spec, or send a read-only link with zero source code exposed.',
  },
]

const CAPABILITIES = [
  {
    tag: 'Graph',
    color: '#4BA3BA',
    title: 'Cross-language dependency graph',
    desc: 'Strips comments before parsing JS/TS, React, Python, Java, Go, Rust, C/C++, PHP, and Ruby. Click any node to trace what imports it and what it calls.',
  },
  {
    tag: 'Files',
    color: '#EC6E3A',
    title: 'Works with docs, archives, and GitHub',
    desc: 'Real client-side extraction for PDF (pdf.js), Word (.docx), ZIP archives, full folders, and public GitHub URLs — no manual formatting needed.',
  },
  {
    tag: 'Rules',
    color: '#0C2340',
    title: 'Architecture fitness scorecard',
    desc: 'Flags circular dependencies, direct UI-to-database imports, god modules, oversized files, and exports a clean Markdown technical spec.',
  },
  {
    tag: 'ML Lab',
    color: '#2B7D94',
    title: 'Transparent NLP & graph algorithms',
    desc: 'TF-IDF semantic search, cosine similarity heatmap, K-Means module clustering, PageRank centrality, and logistic risk scoring with formulas shown.',
  },
]

const SAMPLE_COLORS = ['#EC6E3A', '#4BA3BA', '#0C2340', '#2B7D94']

export default function Home({ setActiveTab, onLaunchDemo }) {
  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 56 }}>
      {/* Editorial Split Hero with Stacked Browser Windows */}
      <section style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: 40,
        alignItems: 'center',
        paddingTop: 22,
      }}>
        <div>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: 18,
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--text-secondary)',
          }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#EC6E3A' }} />
            For code reviews, onboarding &amp; technical interviews
          </div>

          <h1 className="font-display" style={{
            fontSize: 'clamp(32px, 4.4vw, 50px)',
            fontWeight: 700,
            lineHeight: 1.07,
            letterSpacing: '-0.03em',
            margin: 0,
            color: 'var(--text-primary)',
          }}>
            See how every file connects before you explain a line of code.
          </h1>

          <p style={{
            fontSize: 15.5,
            color: 'var(--text-secondary)',
            lineHeight: 1.65,
            margin: '18px 0 26px',
            maxWidth: 500,
          }}>
            Upload a project folder, ZIP, PDF, DOCX, or paste a GitHub link. CodeGraph builds an interactive dependency map, checks architectural rules, and writes a clear walkthrough.
          </p>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <button onClick={() => setActiveTab('workspace')} className="btn-primary" style={{ padding: '12px 22px', fontSize: 13.5 }}>
              Open workspace <ArrowRight size={15} />
            </button>
            <button onClick={() => onLaunchDemo('ecommerce')} className="btn-navy" style={{ padding: '12px 20px', fontSize: 13.5 }}>
              Try live sample
            </button>
          </div>

          <div style={{ display: 'flex', gap: 16, marginTop: 22, flexWrap: 'wrap', fontSize: 12, color: 'var(--text-muted)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Github size={13} /> Public GitHub import</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><FileUp size={13} /> ZIP · PDF · DOCX · Folder</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Share2 size={13} /> Private share links</span>
          </div>
        </div>

        {/* Stacked Browser Window Preview (echoing the reference palette & style) */}
        <div style={{ position: 'relative', padding: '18px 10px 26px 22px' }}>
          {/* Back window 2 — soft aqua */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '78%',
            height: '82%',
            borderRadius: 10,
            background: '#8CE8F2',
            border: '1.5px solid #0C2340',
            overflow: 'hidden',
          }}>
            <div style={{ height: 22, background: '#0C2340', display: 'flex', alignItems: 'center', gap: 5, paddingLeft: 10 }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#EC6E3A' }} />
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#F0A854' }} />
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#4BA3BA' }} />
            </div>
          </div>

          {/* Back window 1 — coastal teal */}
          <div style={{
            position: 'absolute',
            top: 14,
            right: 22,
            width: '76%',
            height: '82%',
            borderRadius: 10,
            background: '#4BA3BA',
            border: '1.5px solid #0C2340',
            overflow: 'hidden',
          }}>
            <div style={{ height: 22, background: '#0C2340', display: 'flex', alignItems: 'center', gap: 5, paddingLeft: 10 }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#EC6E3A' }} />
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#F0A854' }} />
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#8CE8F2' }} />
            </div>
          </div>

          {/* Foreground main window */}
          <div style={{
            position: 'relative',
            marginTop: 22,
            borderRadius: 10,
            background: '#FFFFFF',
            border: '1.5px solid #0C2340',
            boxShadow: '6px 6px 0 #0C2340',
            overflow: 'hidden',
          }}>
            {/* Browser chrome */}
            <div style={{
              height: 30,
              background: '#0C2340',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 12px',
            }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#EC6E3A' }} />
                <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#F4B860' }} />
                <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#5FD1B8' }} />
              </div>
              <span style={{ fontSize: 10, fontFamily: 'JetBrains Mono, monospace', color: '#8CE8F2' }}>
                ecommerce-app / dependency-map
              </span>
            </div>

            {/* Clean graph canvas */}
            <svg viewBox="0 0 460 250" width="100%" style={{ display: 'block', background: '#EBF8FB' }}>
              <defs>
                <pattern id="cg-dots" width="18" height="18" patternUnits="userSpaceOnUse">
                  <circle cx="9" cy="9" r="1" fill="rgba(12,35,64,0.14)" />
                </pattern>
              </defs>
              <rect width="460" height="250" fill="url(#cg-dots)" />

              {/* Layered subtle horizon shapes inspired by the coastal reference */}
              <path d="M0 198 Q120 175 230 196 T460 182 L460 250 L0 250 Z" fill="#BFEBF2" />
              <path d="M0 218 Q150 202 290 220 T460 210 L460 250 L0 250 Z" fill="#4BA3BA" fillOpacity="0.4" />

              {/* Connectors */}
              <path d="M124 68 C156 68, 152 68, 180 68" stroke="#0C2340" strokeWidth="2" fill="none" strokeDasharray="5 5" className="hero-edge" />
              <path d="M124 68 C156 68, 152 146, 180 146" stroke="#EC6E3A" strokeWidth="2.2" fill="none" strokeDasharray="5 5" className="hero-edge" />
              <path d="M294 68 C320 68, 316 106, 342 106" stroke="#4BA3BA" strokeWidth="2" fill="none" />
              <path d="M294 146 C320 146, 316 106, 342 106" stroke="#EC6E3A" strokeWidth="2.2" fill="none" strokeDasharray="5 5" className="hero-edge" />
              <path d="M294 146 C320 146, 316 184, 342 184" stroke="#0C2340" strokeWidth="1.8" fill="none" />

              {/* Nodes */}
              <WindowNode x={18} y={44} w={106} title="App.jsx" role="Entry" fill="#FFFFFF" bar="#0C2340" />
              <WindowNode x={180} y={44} w={114} title="authRoutes.js" role="API Route" fill="#FFFFFF" bar="#4BA3BA" />
              <WindowNode x={180} y={122} w={114} title="orderService" role="Core Hub" fill="#FFF4EE" bar="#EC6E3A" highlight />
              <WindowNode x={342} y={82} w={102} title="Order.js" role="Model" fill="#FFFFFF" bar="#4BA3BA" />
              <WindowNode x={342} y={160} w={102} title="database.js" role="SQLite" fill="#FFFFFF" bar="#0C2340" />

              {/* Clean legend */}
              <rect x="18" y="206" width="218" height="26" rx="6" fill="#0C2340" />
              <circle cx="34" cy="219" r="4" fill="#EC6E3A" />
              <text x="44" y="222" fill="#FFFFFF" fontSize="9.5" fontFamily="Inter, sans-serif">Active trace</text>
              <circle cx="118" cy="219" r="4" fill="#8CE8F2" />
              <text x="128" y="222" fill="#FFFFFF" fontSize="9.5" fontFamily="Inter, sans-serif">19 files · 25 links</text>
            </svg>
          </div>
        </div>
      </section>

      {/* Clean 3-Step Workflow Strip */}
      <section style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: 16,
      }}>
        {STEPS.map(step => (
          <div key={step.num} className="card" style={{ padding: 20, borderTop: `4px solid ${step.accent}` }}>
            <div style={{
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 12,
              fontWeight: 700,
              color: step.accent,
              marginBottom: 6,
            }}>
              {step.num}
            </div>
            <h3 className="font-display" style={{ margin: 0, fontSize: 17, fontWeight: 700, color: 'var(--text-primary)' }}>
              {step.title}
            </h3>
            <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              {step.body}
            </p>
          </div>
        ))}
      </section>

      {/* Editorial Capability List (hairline rows — no generic icon-card grid) */}
      <section className="card" style={{ padding: '26px 28px' }}>
        <div style={{ marginBottom: 18 }}>
          <h2 className="font-display" style={{ margin: 0, fontSize: 22, fontWeight: 700, color: 'var(--text-primary)' }}>
            What’s under the hood
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
            Deterministic parsing and transparent scoring — no black-box guesswork required.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {CAPABILITIES.map((c, idx) => (
            <div
              key={c.title}
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(90px, 110px) minmax(200px, 1fr) minmax(220px, 1.4fr)',
                gap: 16,
                padding: '16px 0',
                borderTop: idx === 0 ? '1.5px solid var(--border)' : '1px solid var(--border)',
                alignItems: 'baseline',
              }}
              className="cap-row"
            >
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 11,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: c.color,
              }}>
                <span style={{ width: 7, height: 7, borderRadius: 2, background: c.color }} />
                {c.tag}
              </span>
              <h3 className="font-display" style={{ margin: 0, fontSize: 15.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                {c.title}
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                {c.desc}
              </p>
            </div>
          ))}
        </div>

        <style>{`
          @media (max-width: 720px) {
            .cap-row {
              grid-template-columns: 1fr !important;
              gap: 6px !important;
            }
          }
        `}</style>
      </section>

      {/* Sample Projects Shelf */}
      <section>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <div>
            <h2 className="font-display" style={{ margin: 0, fontSize: 21, fontWeight: 700, color: 'var(--text-primary)' }}>
              Start with a sample codebase
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
              Open any example in one click to walk through the graph live.
            </p>
          </div>
          <button onClick={() => setActiveTab('workspace')} className="btn-ghost">
            Or upload your own <ArrowRight size={13} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12 }}>
          {SAMPLE_PROJECTS.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => onLaunchDemo(s.id)}
              className="card card-hover"
              style={{
                padding: 16,
                textAlign: 'left',
                cursor: 'pointer',
                borderLeft: `4px solid ${SAMPLE_COLORS[idx % SAMPLE_COLORS.length]}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <span className="font-display" style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--text-primary)' }}>{s.label}</span>
                <span style={{ fontSize: 10, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-muted)', fontWeight: 600 }}>{s.badge}</span>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.45 }}>
                {s.desc}
              </p>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}

function WindowNode({ x, y, w, title, role, fill, bar, highlight }) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height="48"
        rx="7"
        fill={fill}
        stroke={highlight ? '#EC6E3A' : '#0C2340'}
        strokeWidth={highlight ? '2' : '1.4'}
      />
      <rect x={x} y={y} width="5" height="48" rx="2" fill={bar} />
      <text x={x + 13} y={y + 21} fill="#0C2340" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">{title}</text>
      <text x={x + 13} y={y + 37} fill="#4E6B84" fontSize="9" fontFamily="Inter, sans-serif">{role}</text>
    </g>
  )
}
