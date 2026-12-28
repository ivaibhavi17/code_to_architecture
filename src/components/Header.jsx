// src/components/Header.jsx
import { Sun, Moon, LogOut } from 'lucide-react'

const TABS = [
  { id: 'home',      label: 'Overview' },
  { id: 'workspace', label: 'Workspace' },
  { id: 'settings',  label: 'Settings' },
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
      padding: '10px 24px',
      borderBottom: '1.5px solid #0C2340',
      background: '#0C2340',
      color: '#FFFFFF',
      position: 'sticky',
      top: 0,
      zIndex: 50,
      gap: 12,
      flexWrap: 'wrap',
    }}>
      {/* Crisp Brand Mark */}
      <button
        onClick={() => setActiveTab('home')}
        style={{
          display: 'flex', alignItems: 'center', gap: 10,
          background: 'none', border: 'none', cursor: 'pointer', padding: 0,
        }}
      >
        <svg width="30" height="30" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <rect width="64" height="64" rx="14" fill="#13345B" stroke="#4BA3BA" strokeWidth="2" />
          <line x1="22" y1="22" x2="42" y2="22" stroke="#8CE8F2" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="22" y1="22" x2="32" y2="43" stroke="#4BA3BA" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="42" y1="22" x2="32" y2="43" stroke="#EC6E3A" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="22" cy="22" r="5.5" fill="#8CE8F2" />
          <circle cx="42" cy="22" r="5.5" fill="#4BA3BA" />
          <circle cx="32" cy="43" r="6.5" fill="#EC6E3A" />
        </svg>
        <div style={{ textAlign: 'left', lineHeight: 1.1 }}>
          <div className="font-display" style={{ fontSize: 15.5, fontWeight: 700, color: '#FFFFFF' }}>
            CodeGraph
          </div>
          <div style={{ fontSize: 10, color: '#8CE8F2', fontWeight: 500, letterSpacing: '0.02em' }}>
            architecture mapper
          </div>
        </div>
      </button>

      {/* Navigation Links */}
      <nav style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {TABS.map(tab => {
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '6px 13px',
                borderRadius: 7,
                cursor: 'pointer',
                fontSize: 12.5,
                fontWeight: active ? 700 : 500,
                background: active ? '#173B66' : 'transparent',
                color: active ? '#8CE8F2' : '#D2E7EE',
                border: active ? '1px solid rgba(140,232,242,0.35)' : '1px solid transparent',
                transition: 'all 0.12s ease',
              }}
            >
              {tab.label}
            </button>
          )
        })}
      </nav>

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          onClick={() => setThemeMode?.(themeMode === 'dark' ? 'light' : 'dark')}
          title={themeMode === 'dark' ? 'Switch to light coastal theme' : 'Switch to midnight navy theme'}
          aria-label="Toggle color theme"
          style={{
            background: '#13345B',
            border: '1px solid rgba(140,232,242,0.28)',
            color: '#8CE8F2',
            borderRadius: 7,
            padding: '6px 8px',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
          }}
        >
          {themeMode === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
        </button>

        {isLoggedIn ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{
              fontSize: 12, color: '#E4F4F8', fontWeight: 600,
              padding: '4px 10px', borderRadius: 6, background: '#13345B',
            }}>
              {username}
            </span>
            <button
              onClick={onLogout}
              style={{
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.24)',
                color: '#FFFFFF',
                borderRadius: 7,
                padding: '6px 11px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <LogOut size={13} /> Sign out
            </button>
          </div>
        ) : (
          <button
            onClick={onOpenLogin}
            style={{
              background: '#EC6E3A',
              border: '1px solid #FFAD87',
              color: '#FFFFFF',
              borderRadius: 7,
              padding: '6px 14px',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Sign in
          </button>
        )}
      </div>
    </header>
  )
}
