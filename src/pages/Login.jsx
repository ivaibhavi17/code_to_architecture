// src/pages/Login.jsx
import { useState } from 'react'
import { Network, Eye, EyeOff, ArrowRight, ShieldCheck, Sparkles, Lock } from 'lucide-react'
import { signupAccount, loginAccount, loginDemoAccount } from '../utils/authService'

export default function Login({ onLoginSuccess, notice = '' }) {
  const [mode, setMode] = useState('login')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  function calculateStrength(p) {
    let score = 0
    if (p.length >= 8) score++
    if (/[A-Z]/.test(p)) score++
    if (/[0-9]/.test(p)) score++
    if (/[^A-Za-z0-9]/.test(p)) score++
    return score
  }

  const strength = calculateStrength(password)
  const strengthColors = ['#ef4444', '#f59e0b', '#f59e0b', '#10b981', '#10b981']
  const strengthLabels = ['Too Weak', 'Weak', 'Fair', 'Good', 'Strong']

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (mode === 'signup' && strength < 3) {
      setError('Use at least 8 characters with uppercase/number/special character for a strong password.')
      return
    }

    setSubmitting(true)
    try {
      const session = mode === 'signup'
        ? await signupAccount({ username, email, password, remember })
        : await loginAccount({ username, password, remember })
      onLoginSuccess(session)
    } catch (err) {
      setError(err.message || 'Authentication failed.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDemoLogin() {
    setSubmitting(true)
    setError('')
    try {
      const session = await loginDemoAccount()
      onLoginSuccess(session)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
      gap: 28,
      maxWidth: 860,
      margin: '20px auto',
      alignItems: 'center',
      padding: '8px 0',
    }}>
      {/* Left Security Overview Panel */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <span className="badge badge-green" style={{ alignSelf: 'flex-start' }}>
          <ShieldCheck size={12} /> Enterprise-Style Auth Security
        </span>
        <h1 style={{ margin: 0, fontSize: 30, fontWeight: 800, lineHeight: 1.15, color: 'var(--text-primary)' }}>
          Secure access to your architecture workspace
        </h1>
        <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          Create your own account or try the instant Reviewer Demo. Passwords are <strong>never stored in plain text</strong> — dual-mode authentication automatically uses your backend when online or Web Crypto when deployed statically.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
          {[
            { title: 'Salted Password Hashing', desc: 'bcrypt on Express backend · PBKDF2-SHA256 (100,000 rounds) on static deploy' },
            { title: 'Signed Expiring Tokens', desc: 'JWT (server) or HMAC-SHA256 signed session tokens with auto-expiration' },
            { title: 'Brute-Force Protection', desc: '5 failed attempts trigger automatic 60-second lockout' },
          ].map(item => (
            <div key={item.title} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <Lock size={14} style={{ color: '#60a5fa', marginTop: 3, flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)' }}>{item.title}</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{item.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Auth Form Card */}
      <form onSubmit={handleSubmit} className="card" style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ textAlign: 'center', marginBottom: 4 }}>
          <div style={{
            width: 44, height: 44, borderRadius: 13, margin: '0 auto 10px',
            background: 'linear-gradient(135deg, #2563eb, #7c3aed)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Network size={21} color="#fff" />
          </div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: 'var(--text-primary)' }}>
            {mode === 'login' ? 'Sign In to CodeGraph' : 'Create Your Account'}
          </h2>
          {notice && (
            <p style={{ margin: '6px 0 0', fontSize: 11.5, color: '#60a5fa' }}>{notice}</p>
          )}
        </div>

        <div>
          <label style={labelStyle}>{mode === 'login' ? 'Username or Email' : 'Username'}</label>
          <input
            className="input-field"
            type="text"
            value={username}
            onChange={e => setUsername(e.target.value)}
            placeholder={mode === 'login' ? 'vaibhavi or email@domain.com' : 'e.g. vaibhavi'}
            autoComplete="username"
            required
          />
        </div>

        {mode === 'signup' && (
          <div>
            <label style={labelStyle}>Email (optional)</label>
            <input
              className="input-field"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </div>
        )}

        <div>
          <label style={labelStyle}>Password</label>
          <div style={{ position: 'relative' }}>
            <input
              className="input-field"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Min 8 characters"
              style={{ paddingRight: 38 }}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(v => !v)}
              className="icon-btn"
              style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)' }}
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>

          {mode === 'signup' && password.length > 0 && (
            <div style={{ marginTop: 7 }}>
              <div style={{ display: 'flex', gap: 4, height: 4, marginBottom: 4 }}>
                {[1, 2, 3, 4].map(level => (
                  <div key={level} style={{
                    flex: 1, borderRadius: 2,
                    background: strength >= level ? strengthColors[strength] : 'var(--border)',
                  }} />
                ))}
              </div>
              <span style={{ fontSize: 11, color: strengthColors[strength], fontWeight: 600 }}>
                Strength: {strengthLabels[strength]}
              </span>
            </div>
          )}
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-secondary)', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={remember}
            onChange={e => setRemember(e.target.checked)}
            style={{ accentColor: '#3b82f6' }}
          />
          Keep me signed in for 7 days
        </label>

        {error && (
          <div style={{
            padding: '8px 10px', borderRadius: 8,
            background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)',
            fontSize: 12, color: '#fca5a5', lineHeight: 1.4,
          }}>
            {error}
          </div>
        )}

        <button type="submit" disabled={submitting} className="btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
          {submitting ? 'Authenticating…' : mode === 'login' ? 'Sign In Securely' : 'Create Secure Account'}
          <ArrowRight size={14} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-muted)', fontSize: 11 }}>
          <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          <span>or</span>
          <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
        </div>

        <button
          type="button"
          onClick={handleDemoLogin}
          disabled={submitting}
          className="btn-ghost"
          style={{ width: '100%', justifyContent: 'center' }}
        >
          <Sparkles size={14} style={{ color: '#a78bfa' }} /> Try Instant Reviewer Demo
        </button>

        <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
          {mode === 'login' ? "New here? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => { setMode(m => m === 'login' ? 'signup' : 'login'); setError('') }}
            style={{ background: 'none', border: 'none', color: 'var(--accent-blue)', cursor: 'pointer', padding: 0, fontSize: 12, fontWeight: 700 }}
          >
            {mode === 'login' ? 'Create Account' : 'Sign In'}
          </button>
        </p>
      </form>
    </div>
  )
}

const labelStyle = {
  display: 'block',
  fontSize: 11,
  fontWeight: 700,
  color: 'var(--text-muted)',
  marginBottom: 6,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
}
