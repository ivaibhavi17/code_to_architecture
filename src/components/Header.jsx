// src/components/Header.jsx
import { Home, Network, Settings, Sun, Moon, LogIn, LogOut } from 'lucide-react'

const TABS = [
  { id: 'home',      label: 'Home',      Icon: Home },
  { id: 'workspace', label: 'Workspace', Icon: Network },
  { id: 'settings',  label: 'Settings',  Icon: Settings },
]

export default function Header({
  activeTab, setActiveTab, isLoggedIn, username,
  onLogout, onOpenLogin, themeMode, setThemeMode,
}) {
  return (
    <header style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '10px 22px',
      borderBottom: '1px solid var(--border)',
      background: 'var(--bg-card)',
      backdropFilter: 'blur(14px)',
      WebkitBackdropFilter: 'blur(14px)',
      position: 'sticky',
      top: 0,
      zIndex: 50,
      gap: 12,
      flexWrap: 'wrap',
    }}>
      {/* Brand */}
      <button
        onClick={() => setActiveTab('home')}
        style={{
          display: 'flex', alignItems: 'center', gap: 10,
          background: 'none', border: 'none', cursor: 'pointer', padding: 0,
        }}
      >
        <div style={{
          width: 34, height: 34, borderRadius: 10,
          background: 'linear-gradient(135deg, #2563eb, #7c3aed)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 4px 14px rgba(79,70,229,0.4)',
          flexShrink: 0,
        }}>
          <Network size={18} color="#fff" />
        </div>
        <div style={{ textAlign: 'left', lineHeight: 1.15 }}>
          <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            CodeGraph Studio
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 500 }}>
            Code → Architecture Visualizer
          </div>
        </div>
      </button>

      {/* Navigation */}
      <nav style={{ display: 'flex', gap: 4, background: 'var(--bg-primary)', padding: 4, borderRadius: 10, border: '1px solid var(--border)' }}>
        {TABS.map(tab => {
          const Icon = tab.Icon
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '6px 13px', borderRadius: 7, cursor: 'pointer',
                fontSize: 12, fontWeight: active ? 700 : 500,
                background: active ? 'rgba(59,130,246,0.16)' : 'transparent',
                color: active ? 'var(--accent-blue)' : 'var(--text-secondary)',
                border: 'none',
                transition: 'all 0.15s',
              }}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </nav>

      {/* Right actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          onClick={() => setThemeMode?.(themeMode === 'dark' ? 'light' : 'dark')}
          className="btn-ghost"
          style={{ padding: '6px 9px' }}
          title="Toggle light/dark theme"
        >
          {themeMode === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
        </button>

        {isLoggedIn ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 11.5, color: 'var(--text-secondary)', fontWeight: 600 }}>
              {username}
            </span>
            <button onClick={onLogout} className="btn-ghost" style={{ padding: '6px 11px' }}>
              <LogOut size={13} /> Logout
            </button>
          </div>
        ) : (
          <button onClick={onOpenLogin} className="btn-ghost" style={{ padding: '6px 12px' }}>
            <LogIn size={13} /> Sign In
          </button>
        )}
      </div>
    </header>
  )
}
