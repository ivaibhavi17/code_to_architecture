import React, { useState, useEffect, lazy, Suspense } from 'react'
import './styles/theme.css'
import Header from './components/Header'
import Footer from './components/Footer'
import ErrorBoundary from './components/ErrorBoundary'
import Home from './pages/Home'
import Settings from './pages/Settings'
import Login from './pages/Login'
import { getActiveSession, logoutSession, deleteAccount } from './utils/authService'
import { readShareSnapshotFromHash } from './utils/shareSnapshot'

const Workspace = lazy(() => import('./pages/Workspace'))
const InteractiveGraph = lazy(() => import('./components/InteractiveGraph'))

export default function App() {
  const [activeTab, setActiveTab] = useState('home')
  const [pendingDemo, setPendingDemo] = useState(null)
  const [redirectAfterLogin, setRedirectAfterLogin] = useState('workspace')
  const [authNotice, setAuthNotice] = useState('')
  const [session, setSession] = useState(() => getActiveSession())
  const [hasVisitedWorkspace, setHasVisitedWorkspace] = useState(() => Boolean(getActiveSession()))
  const [sharedSnapshot, setSharedSnapshot] = useState(() => readShareSnapshotFromHash())

  useEffect(() => {
    const onHash = () => setSharedSnapshot(readShareSnapshotFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const [themeMode, setThemeMode] = useState(
    () => localStorage.getItem('THEME_MODE_V2') || 'light'
  )

  useEffect(() => {
    if (themeMode === 'dark') {
      document.body.classList.add('dark-mode')
    } else {
      document.body.classList.remove('dark-mode')
    }
    localStorage.setItem('THEME_MODE_V2', themeMode)
  }, [themeMode])

  function navigateTo(tab) {
    setAuthNotice('')
    if (sharedSnapshot) {
      window.location.hash = ''
      setSharedSnapshot(null)
    }
    if ((tab === 'workspace' || tab === 'settings') && !session) {
      setRedirectAfterLogin(tab)
      setAuthNotice('Sign in or click "Try Instant Reviewer Demo" to open your workspace.')
      setActiveTab('login')
      return
    }
    if (tab === 'workspace') setHasVisitedWorkspace(true)
    setActiveTab(tab)
  }

  function handleLogout() {
    logoutSession()
    setSession(null)
    setHasVisitedWorkspace(false)
    setPendingDemo(null)
    setActiveTab('home')
  }

  async function handleDeleteAccount() {
    await deleteAccount(session)
    setSession(null)
    setHasVisitedWorkspace(false)
    setPendingDemo(null)
    setActiveTab('home')
  }

  function handleLoginSuccess(newSession) {
    setSession(newSession)
    setAuthNotice('')
    const dest = redirectAfterLogin || 'workspace'
    if (dest === 'workspace') setHasVisitedWorkspace(true)
    setActiveTab(dest)
  }

  function handleLaunchDemo(sampleId = 'ecommerce') {
    setPendingDemo(sampleId)
    if (!session) {
      setRedirectAfterLogin('workspace')
      setAuthNotice('Sign in or click "Try Instant Reviewer Demo" to launch the demo graph.')
      setActiveTab('login')
      return
    }
    setHasVisitedWorkspace(true)
    setActiveTab('workspace')
  }

  return (
    <ErrorBoundary>
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', color: 'var(--text-primary)' }}>
        <Header
          activeTab={activeTab}
          setActiveTab={navigateTo}
          isLoggedIn={Boolean(session)}
          username={session?.username || 'Guest'}
          onLogout={handleLogout}
          onOpenLogin={() => navigateTo('login')}
          themeMode={themeMode}
          setThemeMode={setThemeMode}
        />

        <main style={{ flex: 1, padding: activeTab === 'workspace' ? '14px 18px 24px' : '24px 18px 48px' }}>
          {sharedSnapshot && (
            <div style={{ maxWidth: 1480, margin: '0 auto 20px' }}>
              <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <span className="badge badge-purple" style={{ marginBottom: 4 }}>Read-Only Shared Snapshot</span>
                    <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: 'var(--text-primary)' }}>{sharedSnapshot.title}</h2>
                    <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>{sharedSnapshot.description}</p>
                  </div>
                  <button
                    className="btn-ghost"
                    onClick={() => { window.location.hash = ''; setSharedSnapshot(null) }}
                  >
                    Close Snapshot
                  </button>
                </div>
                <div style={{ height: 560 }}>
                  <Suspense fallback={<div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading shared graph…</div>}>
                    <InteractiveGraph analysis={sharedSnapshot} themeMode={themeMode} />
                  </Suspense>
                </div>
              </div>
            </div>
          )}

          {!sharedSnapshot && activeTab === 'home' && (
            <Home
              setActiveTab={navigateTo}
              onLaunchDemo={handleLaunchDemo}
            />
          )}

          {/* Keep Workspace mounted once opened so switching to Home/Settings never wipes files or graphs! */}
          {!sharedSnapshot && session && hasVisitedWorkspace && (
            <div style={{ display: activeTab === 'workspace' ? 'block' : 'none' }}>
              <Suspense fallback={<div style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>Loading Workspace…</div>}>
                <Workspace
                  themeMode={themeMode}
                  initialSampleId={pendingDemo}
                  onSampleConsumed={() => setPendingDemo(null)}
                />
              </Suspense>
            </div>
          )}

          {activeTab === 'settings' && session && (
            <Settings
              session={session}
              isLoggedIn={Boolean(session)}
              onLogout={handleLogout}
              onDeleteAccount={handleDeleteAccount}
              onOpenLogin={() => navigateTo('login')}
            />
          )}

          {activeTab === 'login' && (
            <Login
              notice={authNotice}
              onLoginSuccess={handleLoginSuccess}
            />
          )}
        </main>

        {activeTab !== 'workspace' && <Footer setActiveTab={navigateTo} />}
      </div>
    </ErrorBoundary>
  )
}
