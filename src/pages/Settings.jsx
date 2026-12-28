// src/pages/Settings.jsx
import { useState, useEffect } from 'react'
import { Server, Sparkles, User, LogIn, LogOut, Check, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react'
import { getLlmProvider, isAiEnrichEnabled, checkBackendHealth } from '../utils/llmApi'
import { getAuthSecuritySummary } from '../utils/authService'

export default function Settings({ session, isLoggedIn, onLogout, onDeleteAccount, onOpenLogin }) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [provider, setProvider] = useState('anthropic')
  const [aiEnabled, setAiEnabled] = useState(false)
  const [saved, setSaved] = useState(false)
  const [health, setHealth] = useState({ checking: true, online: false })

  const username = session?.username || localStorage.getItem('currentUser') || 'Guest'
  const security = getAuthSecuritySummary(session)

  useEffect(() => {
    setProvider(getLlmProvider())
    setAiEnabled(isAiEnrichEnabled())
    runHealthCheck()
  }, [])

  async function runHealthCheck() {
    setHealth({ checking: true, online: false })
    const res = await checkBackendHealth()
    setHealth({ checking: false, online: res.online, message: res.message })
  }

  function handleSave() {
    localStorage.setItem('LLM_PROVIDER', provider)
    localStorage.setItem('AI_ENRICH_ENABLED', aiEnabled ? 'true' : 'false')
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div style={{ maxWidth: 700, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
          Account, Security & Settings
        </h1>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
          Manage your authenticated session, AI/ML preferences, and optional backend LLM connection.
        </p>
      </div>

      {/* Account & Security Card */}
      <div className="card" style={{ padding: 20 }}>
        <div style={headerRow}>
          <User size={14} /> <span>Account & Session Security</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 14, flexWrap: 'wrap' }}>
          <div style={{
            width: 46, height: 46, borderRadius: '50%',
            background: '#0C2340',
            border: '2px solid #EC6E3A',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 800, fontSize: 18, color: '#FFFFFF', flexShrink: 0,
          }}>
            {username.slice(0, 1).toUpperCase()}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
              {username}
            </div>
            {session?.email && (
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{session.email}</div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                fontSize: 10.5, fontWeight: 700, padding: '2px 9px', borderRadius: 999,
                background: `${security.color}1e`, color: security.color, border: `1px solid ${security.color}44`,
              }}>
                <ShieldCheck size={11} /> {security.label}
              </span>
              {session?.expiresAt && (
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  Expires: {new Date(session.expiresAt).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
          {isLoggedIn ? (
            <button onClick={onLogout} className="btn-ghost"><LogOut size={13} /> Sign Out</button>
          ) : (
            <button onClick={onOpenLogin} className="btn-primary"><LogIn size={13} /> Sign In</button>
          )}
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '12px 0 0', lineHeight: 1.5 }}>
          {security.detail}
        </p>

        {isLoggedIn && session?.mode !== 'demo' && onDeleteAccount && (
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              {confirmDelete ? 'Delete this account and all saved session data?' : 'Danger Zone'}
            </span>
            {confirmDelete ? (
              <div style={{ display: 'flex', gap: 6 }}>
                <button onClick={() => setConfirmDelete(false)} className="btn-ghost" style={{ padding: '5px 10px' }}>Cancel</button>
                <button
                  onClick={onDeleteAccount}
                  style={{
                    padding: '5px 12px', borderRadius: 8, border: '1px solid rgba(239,68,68,0.5)',
                    background: 'rgba(239,68,68,0.18)', color: '#fca5a5', cursor: 'pointer', fontSize: 12, fontWeight: 700,
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                  }}
                >
                  <Trash2 size={12} /> Confirm Delete
                </button>
              </div>
            ) : (
              <button onClick={() => setConfirmDelete(true)} className="tool-chip" style={{ color: '#fca5a5', borderColor: 'rgba(239,68,68,0.35)' }}>
                <Trash2 size={11} /> Delete Account
              </button>
            )}
          </div>
        )}
      </div>

      {/* Backend Server Status */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={headerRow}>
            <Server size={14} /> <span>Backend API Status</span>
          </div>
          <button onClick={runHealthCheck} className="tool-chip">
            <RefreshCw size={11} /> Re-check
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12 }}>
          <span style={{
            width: 10, height: 10, borderRadius: '50%',
            background: health.checking ? '#fbbf24' : health.online ? '#10b981' : '#38bdf8',
          }} />
          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {health.checking
              ? 'Checking backend at /api/health…'
              : health.online
                ? 'Express backend online (bcrypt + JWT + LLM proxy active).'
                : 'Static deploy mode active — PBKDF2-SHA256 auth, Dependency Graph, and AI/ML Lab all work 100% client-side.'}
          </span>
        </div>
      </div>

      {/* Optional AI Enrichment */}
      <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={headerRow}>
          <Sparkles size={14} /> <span>Optional LLM Enrichment</span>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13, color: 'var(--text-primary)' }}>
          <input
            type="checkbox"
            checked={aiEnabled}
            onChange={e => setAiEnabled(e.target.checked)}
            style={{ width: 16, height: 16, accentColor: '#3b82f6' }}
          />
          <span>Enrich graph titles & insights with backend LLM when online</span>
        </label>

        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase' }}>
            Preferred AI Provider (configured via server/.env)
          </label>
          <select
            value={provider}
            onChange={e => setProvider(e.target.value)}
            className="input-field"
            style={{ maxWidth: 260 }}
          >
            <option value="anthropic">Anthropic Claude</option>
            <option value="openai">OpenAI GPT-4o</option>
            <option value="gemini">Google Gemini</option>
            <option value="groq">Groq Llama 3</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
          <button className="btn-primary" onClick={handleSave}>Save Preferences</button>
          {saved && (
            <span style={{ fontSize: 12.5, color: '#34d399', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Check size={14} /> Saved
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

const headerRow = {
  display: 'flex',
  alignItems: 'center',
  gap: 7,
  fontSize: 11,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.08em',
  color: 'var(--text-muted)',
}
