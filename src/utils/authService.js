// src/utils/authService.js
// Dual-mode secure authentication service:
//  1) Backend mode: Express + SQLite + bcrypt + JWT (when /api is reachable)
//  2) Standalone Static Deploy mode (Vercel/Netlify/GH Pages):
//     Web Crypto API PBKDF2-SHA256 (100,000 iterations, unique random salt)
//     + HMAC-SHA256 signed session tokens with expiration
//     + client-side brute-force rate limiting / lockout.

const USERS_KEY = 'cg_auth_users_v1'
const SESSION_KEY = 'cg_auth_session_v1'
const ATTEMPTS_KEY = 'cg_auth_attempts_v1'
const MAX_ATTEMPTS = 5
const LOCKOUT_MS = 60 * 1000 // 1 min lockout after 5 failed tries
const PBKDF2_ITERATIONS = 100_000

const enc = new TextEncoder()

function toHex(buf) {
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')
}

function fromHex(hex) {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  }
  return bytes
}

function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

async function hashPassword(password, saltHex) {
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: fromHex(saltHex), iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    256
  )
  return toHex(bits)
}

function generateRandomHex(bytes = 16) {
  const arr = new Uint8Array(bytes)
  crypto.getRandomValues(arr)
  return toHex(arr)
}

function getLocalUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || '[]')
  } catch {
    return []
  }
}

function saveLocalUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

function checkRateLimit(username) {
  try {
    const map = JSON.parse(localStorage.getItem(ATTEMPTS_KEY) || '{}')
    const rec = map[username.toLowerCase()]
    if (!rec) return { blocked: false, remaining: MAX_ATTEMPTS }
    if (rec.lockedUntil && Date.now() < rec.lockedUntil) {
      const secs = Math.ceil((rec.lockedUntil - Date.now()) / 1000)
      return { blocked: true, secondsLeft: secs, remaining: 0 }
    }
    return { blocked: false, remaining: Math.max(0, MAX_ATTEMPTS - (rec.count || 0)) }
  } catch {
    return { blocked: false, remaining: MAX_ATTEMPTS }
  }
}

function recordFailedAttempt(username) {
  try {
    const key = username.toLowerCase()
    const map = JSON.parse(localStorage.getItem(ATTEMPTS_KEY) || '{}')
    const prev = map[key] || { count: 0 }
    const count = (prev.lockedUntil && Date.now() >= prev.lockedUntil) ? 1 : (prev.count || 0) + 1
    map[key] = count >= MAX_ATTEMPTS
      ? { count, lockedUntil: Date.now() + LOCKOUT_MS }
      : { count, lockedUntil: 0 }
    localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(map))
    return map[key]
  } catch {
    return { count: 0 }
  }
}

function clearAttempts(username) {
  try {
    const map = JSON.parse(localStorage.getItem(ATTEMPTS_KEY) || '{}')
    delete map[username.toLowerCase()]
    localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(map))
  } catch { /* ignore */ }
}

async function createLocalSignedToken(payload) {
  const secretKey = await getOrCreateSigningKey()
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'CG-LOCAL' })).replace(/=+$/, '')
  const body = btoa(JSON.stringify(payload)).replace(/=+$/, '')
  const sigBuf = await crypto.subtle.sign('HMAC', secretKey, enc.encode(`${header}.${body}`))
  return `${header}.${body}.${toHex(sigBuf)}`
}

async function getOrCreateSigningKey() {
  const kName = 'cg_local_hmac_jwk'
  let stored = sessionStorage.getItem(kName) || localStorage.getItem(kName)
  if (stored) {
    try {
      return await crypto.subtle.importKey('jwk', JSON.parse(stored), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
    } catch { /* regenerate */ }
  }
  const key = await crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, true, ['sign', 'verify'])
  const jwk = await crypto.subtle.exportKey('jwk', key)
  localStorage.setItem(kName, JSON.stringify(jwk))
  return key
}

let backendCache = { checkedAt: 0, online: false }

export async function isBackendAvailable(force = false) {
  if (!force && Date.now() - backendCache.checkedAt < 10_000) {
    return backendCache.online
  }
  try {
    const res = await fetch('/api/health', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(1800),
    })
    const ct = res.headers.get('content-type') || ''
    if (!res.ok || !ct.includes('application/json')) {
      backendCache = { checkedAt: Date.now(), online: false }
      return false
    }
    const data = await res.json()
    const ok = Boolean(data && data.status === 'ok')
    backendCache = { checkedAt: Date.now(), online: ok }
    return ok
  } catch {
    backendCache = { checkedAt: Date.now(), online: false }
    return false
  }
}

function persistSession({ username, email, role, token, mode, remember = true, expiresAt }) {
  const session = {
    username,
    email: email || '',
    role: role || 'Developer',
    token,
    mode, // 'backend-jwt' | 'local-pbkdf2' | 'demo'
    createdAt: Date.now(),
    expiresAt: expiresAt || Date.now() + (remember ? 7 : 1) * 24 * 60 * 60 * 1000,
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  // Backwards compatibility with existing hooks/components
  localStorage.setItem('token', token)
  localStorage.setItem('currentUser', username)
  localStorage.setItem('isLoggedIn', 'true')
  return session
}

export function getActiveSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const session = JSON.parse(raw)
    if (!session?.username || !session?.expiresAt || Date.now() > session.expiresAt) {
      logoutSession()
      return null
    }
    return session
  } catch {
    return null
  }
}

export function logoutSession() {
  localStorage.removeItem(SESSION_KEY)
  localStorage.removeItem('token')
  localStorage.removeItem('currentUser')
  localStorage.removeItem('isLoggedIn')
}

export async function signupAccount({ username, email, password, role = 'Developer', remember = true }) {
  const cleanUser = username.trim()
  const cleanEmail = (email || '').trim().toLowerCase()

  if (cleanUser.length < 3) throw new Error('Username must be at least 3 characters.')
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid email address.')
  }
  if (password.length < 8) throw new Error('Password must be at least 8 characters long.')

  // 1) Try secure Express backend (bcrypt + JWT) if available
  const backendUp = await isBackendAvailable()
  if (backendUp) {
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanUser, email: cleanEmail, password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not create account.')
      return persistSession({
        username: data.username,
        email: data.email || cleanEmail,
        role,
        token: data.token,
        mode: 'backend-jwt',
        remember,
      })
    } catch (err) {
      if (err.message && !err.message.toLowerCase().includes('fetch')) throw err
    }
  }

  // 2) Fallback: Web Crypto PBKDF2-SHA256 secure local auth (works on Vercel/Netlify!)
  const users = getLocalUsers()
  if (users.some(u => u.username.toLowerCase() === cleanUser.toLowerCase())) {
    throw new Error('Username already exists. Please sign in instead.')
  }
  if (cleanEmail && users.some(u => u.email && u.email === cleanEmail)) {
    throw new Error('An account with this email already exists.')
  }

  const salt = generateRandomHex(16)
  const passwordHash = await hashPassword(password, salt)
  const newUser = {
    id: generateRandomHex(8),
    username: cleanUser,
    email: cleanEmail,
    role,
    salt,
    passwordHash,
    algo: `PBKDF2-SHA256 (${PBKDF2_ITERATIONS} rounds)`,
    createdAt: Date.now(),
  }
  users.push(newUser)
  saveLocalUsers(users)

  const exp = Date.now() + (remember ? 7 : 1) * 24 * 60 * 60 * 1000
  const token = await createLocalSignedToken({ sub: newUser.id, username: cleanUser, exp })
  return persistSession({
    username: cleanUser,
    email: cleanEmail,
    role,
    token,
    mode: 'local-pbkdf2',
    remember,
    expiresAt: exp,
  })
}

export async function loginAccount({ username, password, remember = true }) {
  const cleanUser = username.trim()
  if (!cleanUser || !password) throw new Error('Username/email and password are required.')

  // Brute-force protection
  const rate = checkRateLimit(cleanUser)
  if (rate.blocked) {
    throw new Error(`Too many failed attempts. Try again in ${rate.secondsLeft}s.`)
  }

  // 1) Try secure Express backend first
  const backendUp = await isBackendAvailable()
  if (backendUp) {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanUser, password }),
      })
      const data = await res.json()
      if (!res.ok) {
        recordFailedAttempt(cleanUser)
        throw new Error(data.error || 'Invalid credentials.')
      }
      clearAttempts(cleanUser)
      return persistSession({
        username: data.username,
        email: data.email || '',
        role: 'Developer',
        token: data.token,
        mode: 'backend-jwt',
        remember,
      })
    } catch (err) {
      if (err.message && !err.message.toLowerCase().includes('fetch')) throw err
    }
  }

  // 2) Fallback: Web Crypto PBKDF2-SHA256 verification
  const users = getLocalUsers()
  const found = users.find(
    u => u.username.toLowerCase() === cleanUser.toLowerCase() || (u.email && u.email === cleanUser.toLowerCase())
  )
  if (!found) {
    recordFailedAttempt(cleanUser)
    throw new Error('Account not found. Create an account or use Try Demo.')
  }

  const candidateHash = await hashPassword(password, found.salt)
  if (!constantTimeEqual(candidateHash, found.passwordHash)) {
    const updated = recordFailedAttempt(cleanUser)
    const left = Math.max(0, MAX_ATTEMPTS - updated.count)
    throw new Error(left > 0
      ? `Invalid password. ${left} attempt${left === 1 ? '' : 's'} remaining before lockout.`
      : 'Account temporarily locked for 60 seconds due to failed attempts.')
  }

  clearAttempts(cleanUser)
  const exp = Date.now() + (remember ? 7 : 1) * 24 * 60 * 60 * 1000
  const token = await createLocalSignedToken({ sub: found.id, username: found.username, exp })
  return persistSession({
    username: found.username,
    email: found.email,
    role: found.role || 'Developer',
    token,
    mode: 'local-pbkdf2',
    remember,
    expiresAt: exp,
  })
}

export async function loginDemoAccount() {
  const exp = Date.now() + 24 * 60 * 60 * 1000
  const token = await createLocalSignedToken({ sub: 'demo-reviewer', username: 'Interviewer Demo', role: 'Reviewer', exp })
  return persistSession({
    username: 'Interviewer Demo',
    email: 'demo@codegraph.local',
    role: 'Reviewer',
    token,
    mode: 'demo',
    remember: false,
    expiresAt: exp,
  })
}

export async function deleteAccount(session) {
  if (!session) return
  if (session.mode === 'backend-jwt' && session.token) {
    try {
      await fetch('/api/auth/account', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.token}` },
      })
    } catch { /* fall through to clear local session */ }
  } else if (session.mode === 'local-pbkdf2') {
    const users = getLocalUsers().filter(
      u => u.username.toLowerCase() !== session.username.toLowerCase()
    )
    saveLocalUsers(users)
    clearAttempts(session.username)
  }
  logoutSession()
}

export function getAuthSecuritySummary(session) {
  if (!session) return { label: 'Signed Out', detail: 'Sign in to access saved workspaces & AI Lab', color: '#94a3b8' }
  if (session.mode === 'backend-jwt') {
    return {
      label: 'JWT + bcrypt (Server)',
      detail: 'Authenticated via Express backend with salted bcrypt hashes (12 rounds) and signed JWT.',
      color: '#10b981',
    }
  }
  if (session.mode === 'local-pbkdf2') {
    return {
      label: 'PBKDF2-SHA256 (Static Mode)',
      detail: 'Client-side salted Web Crypto hash (100k rounds) with expiring token for static hosting (no backend connected).',
      color: '#38bdf8',
    }
  }
  return {
    label: 'Demo Session (24h)',
    detail: 'Temporary signed reviewer session for quick walkthroughs.',
    color: '#a78bfa',
  }
}
