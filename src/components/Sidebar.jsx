import { useState } from 'react';
import { useApp } from '../context/AppContext';

const NAV = [
  { icon: '▦', label: 'Dashboard', id: 'dashboard' },
  { icon: '💬', label: 'Conversations', id: 'conversations', badge: 6 },
  { icon: '📋', label: 'Templates', id: 'templates' },
  { icon: '📢', label: 'Broadcast', id: 'broadcast' },
  { icon: '🤖', label: 'Bot Builder', id: 'bot' },
  { icon: '👥', label: 'Contacts', id: 'contacts' },
  { icon: '📊', label: 'Analytics', id: 'analytics' },
  { icon: '⚙️', label: 'Settings', id: 'settings' },
];

export default function Sidebar() {
  const { activeNav, setActiveNav, theme, toggleTheme, logout } = useApp();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside style={{
      width: collapsed ? 64 : 230,
      background: 'var(--surface)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      transition: 'width 0.28s cubic-bezier(0.4,0,0.2,1)',
      overflow: 'hidden',
      flexShrink: 0,
      position: 'relative',
    }}>
      {/* Logo */}
      <div style={{
        padding: collapsed ? '18px 14px' : '18px 20px',
        borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', gap: 12,
        minHeight: 64,
      }}>
        <div style={{
          width: 36, height: 36, borderRadius: 10, flexShrink: 0,
          background: 'linear-gradient(135deg, var(--accent), var(--accent-dim))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 18, boxShadow: '0 4px 12px var(--accent-glow)',
        }}>💬</div>
        {!collapsed && (
          <div style={{ animation: 'fadeIn 0.2s ease' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 16, color: 'var(--white)', letterSpacing: '-0.3px' }}>WhatsDash</div>
            <div style={{ fontSize: 10, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', display: 'inline-block', animation: 'pulse 2s infinite' }} />
              Live
            </div>
          </div>
        )}
      </div>

      {/* Nav items */}
      <nav style={{ flex: 1, padding: '12px 8px', display: 'flex', flexDirection: 'column', gap: 2, overflowY: 'auto' }}>
        {NAV.map(item => {
          const active = activeNav === item.id;
          return (
            <button key={item.id} onClick={() => setActiveNav(item.id)} title={collapsed ? item.label : ''} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: collapsed ? '10px 14px' : '10px 14px',
              borderRadius: 10, border: 'none', cursor: 'pointer',
              background: active ? 'var(--accent-glow)' : 'transparent',
              borderLeft: active ? '2px solid var(--accent)' : '2px solid transparent',
              color: active ? 'var(--accent)' : 'var(--muted)',
              fontWeight: active ? 600 : 400,
              fontSize: 13, textAlign: 'left',
              whiteSpace: 'nowrap', overflow: 'hidden',
              transition: 'all 0.18s',
              position: 'relative',
            }}>
              <span style={{ fontSize: 15, flexShrink: 0, width: 20, textAlign: 'center' }}>{item.icon}</span>
              {!collapsed && <span style={{ flex: 1 }}>{item.label}</span>}
              {!collapsed && item.badge && (
                <span style={{
                  background: 'var(--accent)', color: '#000', borderRadius: 20,
                  fontSize: 10, fontWeight: 700, padding: '1px 7px', minWidth: 20, textAlign: 'center',
                }}>{item.badge}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Theme Toggle */}
      <div style={{ padding: '8px', borderTop: '1px solid var(--border)' }}>
        <button onClick={toggleTheme} style={{
          width: '100%', padding: '10px', borderRadius: 10, border: '1px solid var(--border)',
          background: 'var(--card)', color: 'var(--text)', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'flex-start',
          gap: 12, transition: 'all 0.2s', position: 'relative', overflow: 'hidden', marginBottom: 6
        }}>
          <span style={{ fontSize: 16 }}>{theme === 'dark' ? '☀️' : '🌙'}</span>
          {!collapsed && <span style={{ fontSize: 13, fontWeight: 500 }}>{theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}</span>}
        </button>
        
        <button onClick={logout} style={{
          width: '100%', padding: '10px', borderRadius: 10, border: 'none',
          background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'flex-start',
          gap: 12, transition: 'all 0.2s', position: 'relative', overflow: 'hidden'
        }}>
          <span style={{ fontSize: 16 }}>🚪</span>
          {!collapsed && <span style={{ fontSize: 13, fontWeight: 600 }}>Log Out</span>}
        </button>
      </div>

      {/* Collapse toggle */}
      <button onClick={() => setCollapsed(!collapsed)} style={{
        margin: '8px', padding: '10px', border: '1px solid var(--border)',
        borderRadius: 10, background: 'transparent', color: 'var(--muted)',
        cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center',
        justifyContent: 'center', gap: 6, whiteSpace: 'nowrap', overflow: 'hidden',
        transition: 'color 0.2s',
      }}>
        <span>{collapsed ? '▶' : '◀'}</span>
        {!collapsed && <span>Collapse</span>}
      </button>
    </aside>
  );
}
