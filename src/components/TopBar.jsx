import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';

const NAV_TITLES = {
  dashboard: 'Dashboard', conversations: 'Conversations',
  templates: 'Templates', broadcast: 'Broadcast',
  bot: 'Bot Builder', contacts: 'Contacts',
  analytics: 'Analytics', settings: 'Settings',
};

export default function TopBar() {
  const { activeNav, credentials, isConfigured, accounts, activeAccountId, switchAccount, addNewAccount, deleteAccount } = useApp();
  const [time, setTime] = useState(new Date());
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div style={{
      height: 60, padding: '0 24px',
      background: 'var(--surface)',
      borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      flexShrink: 0,
    }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
        <h1 style={{
          fontFamily: 'var(--font-display)', fontWeight: 700,
          fontSize: 18, color: 'var(--white)', letterSpacing: '-0.3px',
        }}>{NAV_TITLES[activeNav]}</h1>
        <span style={{ fontSize: 12, color: 'var(--muted)' }}>
          {time.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
          {' · '}
          {time.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {/* Account Switcher / API Status */}
        <div style={{ position: 'relative' }}>
          <div 
            onClick={() => accounts?.length > 0 && setDropdownOpen(!dropdownOpen)}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '6px 14px', borderRadius: 20,
              background: isConfigured ? 'rgba(37,211,102,0.1)' : 'rgba(239,68,68,0.1)',
              border: `1px solid ${isConfigured ? 'rgba(37,211,102,0.3)' : 'rgba(239,68,68,0.3)'}`,
              cursor: accounts?.length > 0 ? 'pointer' : 'default',
              transition: 'all 0.2s',
            }}
          >
            <span style={{
              width: 6, height: 6, borderRadius: '50%',
              background: isConfigured ? 'var(--accent)' : 'var(--red)',
              animation: isConfigured ? 'pulse 2s infinite' : 'none',
            }} />
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: isConfigured ? 'var(--accent)' : 'var(--red)', lineHeight: 1.2 }}>
                {isConfigured ? 'API Connected' : 'API Not Configured'}
              </span>
              {isConfigured && (
                <span style={{ fontSize: 10, color: 'var(--text)', opacity: 0.8, lineHeight: 1.2 }}>
                  {accounts.find(a => a.id === activeAccountId)?.name || 'Default Account'} • {credentials.phoneId}
                </span>
              )}
            </div>
            {accounts?.length > 0 && (
              <span style={{ fontSize: 10, color: 'var(--muted)', marginLeft: 4 }}>▼</span>
            )}
          </div>

          {dropdownOpen && (
            <div style={{
              position: 'absolute', top: 'calc(100% + 8px)', right: 0,
              background: 'var(--card)', borderRadius: 12, border: '1px solid var(--border)',
              boxShadow: '0 10px 30px rgba(0,0,0,0.5)', width: 260, zIndex: 100,
              overflow: 'hidden', animation: 'scaleIn 0.2s ease-out'
            }}>
              <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)', fontSize: 11, color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Switch Account
              </div>
              <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                {accounts.map(acct => (
                  <div 
                    key={acct.id}
                    style={{
                      padding: '12px 14px', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      background: activeAccountId === acct.id ? 'var(--surface)' : 'transparent',
                      borderBottom: '1px solid var(--border)',
                      position: 'relative',
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.background = 'var(--surface)';
                      e.currentTarget.querySelector('.del-btn').style.opacity = '1';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.background = activeAccountId === acct.id ? 'var(--surface)' : 'transparent';
                      e.currentTarget.querySelector('.del-btn').style.opacity = '0';
                    }}
                    onClick={() => { switchAccount(acct.id); setDropdownOpen(false); }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--white)', marginBottom: 2 }}>{acct.name || 'Account'}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>Phone: {acct.phoneId || 'N/A'}</div>
                    </div>
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {activeAccountId === acct.id && <span style={{ color: 'var(--accent)', fontSize: 14 }}>✓</span>}
                      <button 
                        className="del-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (window.confirm(`Delete account "${acct.name}"?`)) {
                            deleteAccount(acct.id);
                          }
                        }}
                        style={{
                          background: 'rgba(239,68,68,0.1)', color: 'var(--red)',
                          border: 'none', borderRadius: 4, padding: '2px 6px',
                          fontSize: 10, cursor: 'pointer', opacity: 0,
                          transition: 'opacity 0.2s',
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div 
                onClick={() => {
                  setDropdownOpen(false);
                  const newName = prompt("Enter new account name:");
                  if (newName) addNewAccount({ name: newName, token: '', phoneId: '', businessId: '' });
                }}
                style={{ padding: '12px 14px', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: 'var(--blue)', textAlign: 'center', background: 'rgba(59,130,246,0.05)' }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(59,130,246,0.1)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(59,130,246,0.05)'}
              >
                + Add New Account
              </div>
            </div>
          )}
        </div>

        {/* Avatar */}
        <div style={{
          width: 34, height: 34, borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--accent), var(--blue))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'var(--font-display)', fontWeight: 800,
          color: 'var(--white)', fontSize: 14, cursor: 'pointer',
        }}>A</div>
      </div>
    </div>
  );
}
