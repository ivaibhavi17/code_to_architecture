import React, { useState, useEffect } from 'react'
import './styles/theme.css'
import Header from './components/Header'
import Footer from './components/Footer'
import ErrorBoundary from './components/ErrorBoundary'
import Home from './pages/Home'
import Workspace from './pages/Workspace'
import Settings from './pages/Settings'
import Login from './pages/Login'
import { getActiveSession, logoutSession, deleteAccount } from './utils/authService'

export default function App() {
  const [activeTab, setActiveTab] = useState('home')
  const [pendingDemo, setPendingDemo] = useState(null)
  const [redirectAfterLogin, setRedirectAfterLogin] = useState('workspace')
  const [authNotice, setAuthNotice] = useState('')
  const [session, setSession] = useState(() => getActiveSession())
  const [hasVisitedWorkspace, setHasVisitedWorkspace] = useState(() => Boolean(getActiveSession()))

  const [themeMode, setThemeMode] = useState(
    () => localStorage.getItem('THEME_MODE') || 'dark'
  )

  useEffect(() => {
    if (themeMode === 'light') {
      document.body.classList.add('light-mode')
    } else {
      document.body.classList.remove('light-mode')
    }
    localStorage.setItem('THEME_MODE', themeMode)
  }, [themeMode])

  function navigateTo(tab) {
    setAuthNotice('')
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
          {activeTab === 'home' && (
            <Home
              setActiveTab={navigateTo}
              onLaunchDemo={handleLaunchDemo}
            />
          )}

          {/* Keep Workspace mounted once opened so switching to Home/Settings never wipes files or graphs! */}
          {session && hasVisitedWorkspace && (
            <div style={{ display: activeTab === 'workspace' ? 'block' : 'none' }}>
              <Workspace
                themeMode={themeMode}
                initialSampleId={pendingDemo}
                onSampleConsumed={() => setPendingDemo(null)}
              />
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
