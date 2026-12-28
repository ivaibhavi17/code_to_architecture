// src/pages/Login.jsx
// Crisp split-panel authentication screen matching the Navy / Coral / Teal / Aqua / Mist aesthetic.
import { useState } from 'react'
import { Eye, EyeOff, ArrowRight } from 'lucide-react'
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
  const strengthColors = ['#C8453B', '#EC6E3A', '#4BA3BA', '#1D8A70', '#0C2340']
  const strengthLabels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong']

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (mode === 'signup' && strength < 3) {
      setError('Use at least 8 characters with uppercase, a number, or a symbol.')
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
      maxWidth: 880,
      margin: '24px auto',
      borderRadius: 14,
      border: '1.5px solid #0C2340',
      boxShadow: '6px 6px 0 #0C2340',
      overflow: 'hidden',
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
      background: 'var(--bg-card)',
    }}>
      {/* Left Midnight Navy Editorial Panel */}
      <div style={{
        background: '#0C2340',
        color: '#E4F4F8',
        padding: '36px 32px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 28,
        position: 'relative',
      }}>
        <div>
          <div style={{ display: 'flex', gap: 6, marginBottom: 24 }}>
            <span style={{ width: 22, height: 6, borderRadius: 3, background: '#EC6E3A' }} />
            <span style={{ width: 14, height: 6, borderRadius: 3, background: '#4BA3BA' }} />
            <span style={{ width: 10, height: 6, borderRadius: 3, background: '#8CE8F2' }} />
          </div>
          <h1 className="font-display" style={{ margin: 0, fontSize: 28, fontWeight: 700, lineHeight: 1.15, color: '#FFFFFF' }}>
            Sign in to map your next codebase.
          </h1>
          <p style={{ margin: '12px 0 0', fontSize: 13.5, color: '#B4D6E1', lineHeight: 1.6 }}>
            Keep your recent graphs, export specs, and switch seamlessly between local backend auth or static browser sessions.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12.5, color: '#D2E7EE' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#EC6E3A', flexShrink: 0 }} />
            Salted hashing (bcrypt on server · PBKDF2-SHA256 static)
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#4BA3BA', flexShrink: 0 }} />
            Expiring signed session tokens &amp; rate-limited logins
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#8CE8F2', flexShrink: 0 }} />
            One-click demo access if you are reviewing the project
          </div>
        </div>
      </div>

      {/* Right Crisp White Form Panel */}
      <form onSubmit={handleSubmit} style={{
        padding: '34px 32px',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        background: 'var(--bg-card)',
      }}>
        <div>
          <h2 className="font-display" style={{ margin: 0, fontSize: 21, fontWeight: 700, color: 'var(--text-primary)' }}>
            {mode === 'login' ? 'Welcome back' : 'Create account'}
          </h2>
          {notice ? (
            <p style={{ margin: '6px 0 0', fontSize: 12, color: '#2B7D94', fontWeight: 500 }}>{notice}</p>
          ) : (
            <p style={{ margin: '5px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>
              {mode === 'login' ? 'Enter your username or email to continue.' : 'Set up your CodeGraph account in seconds.'}
            </p>
          )}
        </div>

        <div>
          <label style={labelStyle}>{mode === 'login' ? 'Username or email' : 'Username'}</label>
          <input
            className="input-field"
            type="text"
            value={username}
            onChange={e => setUsername(e.target.value)}
            placeholder={mode === 'login' ? 'vaibhavi or you@domain.com' : 'e.g. vaibhavi'}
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
              placeholder="At least 8 characters"
              style={{ paddingRight: 38 }}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(v => !v)}
              className="icon-btn"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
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
                    flex: 1,
                    borderRadius: 2,
                    background: strength >= level ? strengthColors[strength] : 'var(--border)',
                  }} />
                ))}
              </div>
              <span style={{ fontSize: 11, color: strengthColors[strength], fontWeight: 600 }}>
                {strengthLabels[strength]}
              </span>
            </div>
          )}
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-secondary)', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={remember}
            onChange={e => setRemember(e.target.checked)}
            style={{ accentColor: '#EC6E3A' }}
          />
          Keep me signed in for 7 days
        </label>

        {error && (
          <div style={{
            padding: '8px 10px',
            borderRadius: 7,
            background: 'rgba(200,69,59,0.1)',
            border: '1px solid rgba(200,69,59,0.35)',
            fontSize: 12,
            color: '#A93228',
            lineHeight: 1.4,
          }}>
            {error}
          </div>
        )}

        <button type="submit" disabled={submitting} className="btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 2 }}>
          {submitting ? 'Signing in…' : mode === 'login' ? 'Sign in' : 'Create account'}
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
          Continue with demo account
        </button>

        <p style={{ textAlign: 'center', fontSize: 12.5, color: 'var(--text-muted)', margin: '2px 0 0' }}>
          {mode === 'login' ? 'Need an account? ' : 'Already have an account? '}
          <button
            type="button"
            onClick={() => { setMode(m => m === 'login' ? 'signup' : 'login'); setError('') }}
            style={{ background: 'none', border: 'none', color: '#EC6E3A', cursor: 'pointer', padding: 0, fontSize: 12.5, fontWeight: 700 }}
          >
            {mode === 'login' ? 'Sign up' : 'Sign in'}
          </button>
        </p>
      </form>
    </div>
  )
}

const labelStyle = {
  display: 'block',
  fontSize: 11.5,
  fontWeight: 600,
  color: 'var(--text-secondary)',
  marginBottom: 5,
}
