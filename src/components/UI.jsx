import { STATUS_COLORS, CATEGORY_COLORS, getInitials, getAvatarColor } from '../utils/helpers'

// ─── Badge ─────────────────────────────────────────────────────────────────
export function Badge({ label, type = 'status', style: extra = {} }) {
  const map = type === 'category' ? CATEGORY_COLORS : STATUS_COLORS
  const colors = map[label] || { color: '#94a3b8', bg: 'rgba(148,163,184,0.1)' }
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px', borderRadius: 99, fontSize: 12, fontWeight: 600,
      color: colors.color, background: colors.bg,
      ...extra,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: colors.color, flexShrink: 0 }} />
      {label}
    </span>
  )
}

// ─── Avatar ────────────────────────────────────────────────────────────────
export function Avatar({ name = '', size = 36, style: extra = {} }) {
  const color = getAvatarColor(name)
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      background: `${color}22`, border: `2px solid ${color}44`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'var(--font-display)', fontWeight: 700,
      color, fontSize: size * 0.38,
      ...extra,
    }}>
      {getInitials(name)}
    </div>
  )
}

// ─── Card ──────────────────────────────────────────────────────────────────
export function Card({ children, style: extra = {}, className = '' }) {
  return (
    <div className={className} style={{
      background: 'var(--card)', borderRadius: 'var(--radius-lg)',
      border: '1px solid var(--border)', padding: 20,
      ...extra,
    }}>
      {children}
    </div>
  )
}

// ─── Input ─────────────────────────────────────────────────────────────────
export function Input({ label, error, style: extra = {}, ...props }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {label && <label style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 500 }}>{label}</label>}
      <input
        style={{
          padding: '10px 14px', borderRadius: 'var(--radius)',
          background: 'var(--card2)', border: `1px solid ${error ? 'var(--red)' : 'var(--border)'}`,
          color: 'var(--text)', fontSize: 13,
          transition: 'border-color 0.2s',
          ...extra,
        }}
        onFocus={e => e.target.style.borderColor = 'var(--accent)'}
        onBlur={e => e.target.style.borderColor = error ? 'var(--red)' : 'var(--border)'}
        {...props}
      />
      {error && <span style={{ fontSize: 11, color: 'var(--red)' }}>{error}</span>}
    </div>
  )
}

// ─── Textarea ──────────────────────────────────────────────────────────────
export function Textarea({ label, error, style: extra = {}, ...props }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {label && <label style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 500 }}>{label}</label>}
      <textarea
        style={{
          padding: '10px 14px', borderRadius: 'var(--radius)',
          background: 'var(--card2)', border: `1px solid ${error ? 'var(--red)' : 'var(--border)'}`,
          color: 'var(--text)', fontSize: 13, resize: 'vertical', minHeight: 90,
          ...extra,
        }}
        onFocus={e => e.target.style.borderColor = 'var(--accent)'}
        onBlur={e => e.target.style.borderColor = error ? 'var(--red)' : 'var(--border)'}
        {...props}
      />
      {error && <span style={{ fontSize: 11, color: 'var(--red)' }}>{error}</span>}
    </div>
  )
}

// ─── Select ────────────────────────────────────────────────────────────────
export function Select({ label, options = [], style: extra = {}, ...props }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {label && <label style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 500 }}>{label}</label>}
      <select
        style={{
          padding: '10px 14px', borderRadius: 'var(--radius)',
          background: 'var(--card2)', border: '1px solid var(--border)',
          color: 'var(--text)', fontSize: 13, cursor: 'pointer',
          ...extra,
        }}
        {...props}
      >
        {options.map(o => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  )
}

// ─── Button ────────────────────────────────────────────────────────────────
export function Button({ children, variant = 'primary', loading = false, style: extra = {}, ...props }) {
  const variants = {
    primary:   { background: 'linear-gradient(135deg, var(--accent), var(--accent-dim))', color: '#fff', border: 'none' },
    secondary: { background: 'transparent', color: 'var(--text2)', border: '1px solid var(--border)' },
    danger:    { background: 'linear-gradient(135deg, #ef4444, #dc2626)', color: '#fff', border: 'none' },
    ghost:     { background: 'var(--card2)', color: 'var(--text)', border: '1px solid var(--border)' },
  }
  return (
    <button
      disabled={loading || props.disabled}
      style={{
        padding: '9px 18px', borderRadius: 'var(--radius)',
        fontWeight: 600, fontSize: 13, cursor: 'pointer',
        display: 'inline-flex', alignItems: 'center', gap: 6,
        opacity: (loading || props.disabled) ? 0.6 : 1,
        transition: 'opacity 0.2s, transform 0.1s',
        ...variants[variant],
        ...extra,
      }}
      onMouseDown={e => e.currentTarget.style.transform = 'scale(0.97)'}
      onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
      {...props}
    >
      {loading ? '⟳' : children}
    </button>
  )
}

// ─── Modal ─────────────────────────────────────────────────────────────────
export function Modal({ open, onClose, title, children, width = 480 }) {
  if (!open) return null
  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 1000, backdropFilter: 'blur(4px)',
      }}
      onClick={onClose}
    >
      <div
        className="fade-in"
        onClick={e => e.stopPropagation()}
        style={{
          background: 'var(--surface)', borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--border2)', padding: 28,
          width, maxWidth: '95vw', boxShadow: 'var(--shadow-lg)',
          maxHeight: '90vh', overflowY: 'auto',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, color: 'var(--white)' }}>{title}</h2>
          <button onClick={onClose} style={{
            background: 'var(--card2)', border: '1px solid var(--border)',
            color: 'var(--text2)', borderRadius: 8, padding: '4px 10px', fontSize: 16,
          }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}

// ─── Empty State ───────────────────────────────────────────────────────────
export function EmptyState({ icon = '📭', title, desc, action }) {
  return (
    <div style={{ textAlign: 'center', padding: 48, color: 'var(--text2)' }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>{icon}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, color: 'var(--text)', marginBottom: 8 }}>{title}</div>
      {desc && <div style={{ fontSize: 13, marginBottom: 20 }}>{desc}</div>}
      {action}
    </div>
  )
}

// ─── Spinner ───────────────────────────────────────────────────────────────
export function Spinner({ size = 20, color = 'var(--accent)' }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      border: `2px solid ${color}33`,
      borderTopColor: color,
      animation: 'spin 0.7s linear infinite',
    }} />
  )
}

// ─── Stat Card ─────────────────────────────────────────────────────────────
export function StatCard({ label, value, change, up, icon }) {
  return (
    <Card>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 500 }}>{label}</span>
        {icon && <span style={{ fontSize: 20 }}>{icon}</span>}
      </div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 800, color: 'var(--white)', marginBottom: 4 }}>{value}</div>
      {change !== undefined && (
        <div style={{ fontSize: 12, color: up ? 'var(--accent)' : 'var(--red)', display: 'flex', alignItems: 'center', gap: 4 }}>
          <span>{up ? '▲' : '▼'}</span>
          <span>{change} is hafte</span>
        </div>
      )}
    </Card>
  )
}
