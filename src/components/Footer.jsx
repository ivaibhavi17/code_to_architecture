// src/components/Footer.jsx
import { Network, ShieldCheck, Brain, FileUp } from 'lucide-react'

export default function Footer({ setActiveTab }) {
  return (
    <footer style={{
      borderTop: '1px solid var(--border)',
      background: 'var(--bg-secondary)',
      padding: '28px 22px 22px',
      marginTop: 'auto',
    }}>
      <div style={{
        maxWidth: 1120,
        margin: '0 auto',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
        gap: 24,
        alignItems: 'start',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <div style={{
              width: 28, height: 28, borderRadius: 8,
              background: 'linear-gradient(135deg, #2563eb, #7c3aed)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Network size={15} color="#fff" />
            </div>
            <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-primary)' }}>
              CodeGraph Studio
            </span>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.55, margin: 0 }}>
            Visual architecture mapping, document extraction, and real AI/ML code intelligence built for developers and technical interviews.
          </p>
        </div>

        <div>
          <div style={footHead}>Product</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <button onClick={() => setActiveTab('home')} style={footLink}>Overview</button>
            <button onClick={() => setActiveTab('workspace')} style={footLink}>Workspace & Graph</button>
            <button onClick={() => setActiveTab('settings')} style={footLink}>Security & Settings</button>
          </div>
        </div>

        <div>
          <div style={footHead}>Capabilities</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><FileUp size={12} style={{ color: '#34d399' }} /> ZIP, PDF, DOCX & Code Upload</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Brain size={12} style={{ color: '#a78bfa' }} /> TF-IDF, K-Means, PageRank & Risk ML</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><ShieldCheck size={12} style={{ color: '#38bdf8' }} /> PBKDF2-SHA256 / JWT + bcrypt Auth</span>
          </div>
        </div>
      </div>

      <div style={{
        maxWidth: 1120,
        margin: '20px auto 0',
        paddingTop: 14,
        borderTop: '1px solid var(--border)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 8,
        fontSize: 11,
        color: 'var(--text-muted)',
      }}>
        <span>© {new Date().getFullYear()} CodeGraph Studio · Ready for Vercel / Netlify / Docker</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10b981' }} />
          All core analysis runs client-side
        </span>
      </div>
    </footer>
  )
}

const footHead = {
  fontSize: 10.5,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.08em',
  color: 'var(--text-muted)',
  marginBottom: 8,
}

const footLink = {
  background: 'none',
  border: 'none',
  padding: 0,
  textAlign: 'left',
  fontSize: 12,
  color: 'var(--text-secondary)',
  cursor: 'pointer',
}
