// src/components/Footer.jsx
export default function Footer({ setActiveTab }) {
  return (
    <footer style={{
      background: '#0C2340',
      color: '#CBE4EC',
      borderTop: '3px solid #EC6E3A',
      padding: '32px 24px 24px',
      marginTop: 'auto',
    }}>
      <div style={{
        maxWidth: 1120,
        margin: '0 auto',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: 28,
        alignItems: 'start',
      }}>
        <div>
          <div className="font-display" style={{ fontSize: 16, fontWeight: 700, color: '#FFFFFF', marginBottom: 8 }}>
            CodeGraph
          </div>
          <p style={{ fontSize: 12.5, color: '#9FC5D4', lineHeight: 1.6, margin: 0, maxWidth: 280 }}>
            Upload a repo, paste code, or link GitHub to map how files depend on each other — ready for code reviews and technical interviews.
          </p>
        </div>

        <div>
          <div style={footHead}>Navigate</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <button onClick={() => setActiveTab('home')} style={footLink}>Overview</button>
            <button onClick={() => setActiveTab('workspace')} style={footLink}>Workspace</button>
            <button onClick={() => setActiveTab('settings')} style={footLink}>Account & Settings</button>
          </div>
        </div>

        <div>
          <div style={footHead}>Palette & Stack</div>
          <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
            {['#0C2340', '#EC6E3A', '#4BA3BA', '#8CE8F2', '#E4F4F8'].map(hex => (
              <span
                key={hex}
                title={hex}
                style={{ width: 20, height: 20, borderRadius: 4, background: hex, border: '1px solid rgba(255,255,255,0.28)' }}
              />
            ))}
          </div>
          <div style={{ fontSize: 11.5, color: '#9FC5D4' }}>
            React 18 · React Flow · Dagre · Express · SQLite
          </div>
        </div>
      </div>

      <div style={{
        maxWidth: 1120,
        margin: '24px auto 0',
        paddingTop: 14,
        borderTop: '1px solid rgba(140,232,242,0.18)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 8,
        fontSize: 11.5,
        color: '#8CB6C7',
      }}>
        <span>© {new Date().getFullYear()} CodeGraph Studio · Built by ivaibhavi17</span>
        <span>Analysis runs locally in your browser</span>
      </div>
    </footer>
  )
}

const footHead = {
  fontSize: 10.5,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.09em',
  color: '#8CE8F2',
  marginBottom: 9,
}

const footLink = {
  background: 'none',
  border: 'none',
  padding: 0,
  textAlign: 'left',
  fontSize: 12.5,
  color: '#D2E7EE',
  cursor: 'pointer',
}
