// ══════════════════════════════════════════════════════
//  BROADCASTS PAGE
// ══════════════════════════════════════════════════════
import { useState } from 'react'
import { Button, Modal, Input, Select, Card, Badge, EmptyState } from '../components/UI'
import { formatDateTime, compactNumber } from '../utils/helpers'
import toast from 'react-hot-toast'

const MOCK_BROADCASTS = [
  { id: 'b1', name: 'March Exam Alert', template: 'exam_form_summary', contacts: 248, sent: 248, delivered: 241, read: 198, failed: 7, status: 'completed', scheduledAt: '2026-03-09T10:00:00Z' },
  { id: 'b2', name: 'Viva Schedule', template: 'viva_session_scheduled', contacts: 89, sent: 89, delivered: 86, read: 70, failed: 3, status: 'completed', scheduledAt: '2026-03-07T09:00:00Z' },
  { id: 'b3', name: 'Holiday Notice', template: 'notice_published_notification', contacts: 500, sent: 0, delivered: 0, read: 0, failed: 0, status: 'scheduled', scheduledAt: '2026-03-15T08:00:00Z' },
]

export function BroadcastsPage() {
  const [broadcasts, setBroadcasts] = useState(MOCK_BROADCASTS)
  const [showNew, setShowNew] = useState(false)
  const [form, setForm] = useState({ name: '', template: '', contacts: 'all', scheduledAt: '' })

  const handleCreate = () => {
    if (!form.name || !form.template) { toast.error('Naam aur template required hai'); return }
    const newB = {
      id: `b${Date.now()}`,
      name: form.name, template: form.template,
      contacts: 312, sent: 0, delivered: 0, read: 0, failed: 0,
      status: 'scheduled',
      scheduledAt: form.scheduledAt || new Date().toISOString(),
    }
    setBroadcasts(prev => [newB, ...prev])
    toast.success('Broadcast schedule ho gaya! 🚀')
    setShowNew(false)
  }

  return (
    <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, color: 'var(--white)' }}>Broadcasts</h1>
          <div style={{ fontSize: 12, color: 'var(--text2)' }}>Bulk messages bhejo approved templates se</div>
        </div>
        <Button onClick={() => setShowNew(true)}>📢 Naya Broadcast</Button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {broadcasts.map(b => (
          <Card key={b.id} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12, flexShrink: 0,
              background: b.status === 'completed' ? 'var(--accent-bg)' : 'var(--blue-bg)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
            }}>{b.status === 'completed' ? '✅' : '🕐'}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--white)', marginBottom: 2 }}>{b.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text2)' }}>Template: {b.template} • {formatDateTime(b.scheduledAt)}</div>
            </div>
            {b.status === 'completed' && (
              <div style={{ display: 'flex', gap: 20, fontSize: 12 }}>
                {[['📤','Sent',b.sent],['✅','Delivered',b.delivered],['👁','Read',b.read],['❌','Failed',b.failed]].map(([icon,label,val]) => (
                  <div key={label} style={{ textAlign: 'center' }}>
                    <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, color: 'var(--text)' }}>{val}</div>
                    <div style={{ color: 'var(--text2)' }}>{icon} {label}</div>
                  </div>
                ))}
              </div>
            )}
            <Badge label={b.status === 'completed' ? 'Approved' : 'Pending'} />
          </Card>
        ))}
      </div>

      <Modal open={showNew} onClose={() => setShowNew(false)} title="Naya Broadcast Banao">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Input label="Broadcast Name" placeholder="e.g. March Exam Alert" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
          <Input label="Template Name" placeholder="e.g. exam_form_summary" value={form.template} onChange={e => setForm(p => ({ ...p, template: e.target.value }))} />
          <Select label="Contacts" value={form.contacts} onChange={e => setForm(p => ({ ...p, contacts: e.target.value }))}
            options={[{ value: 'all', label: 'Sare contacts (312)' }, { value: 'students', label: 'Students (248)' }, { value: 'faculty', label: 'Faculty (64)' }]} />
          <Input label="Schedule Time (Optional)" type="datetime-local" value={form.scheduledAt} onChange={e => setForm(p => ({ ...p, scheduledAt: e.target.value }))} />
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowNew(false)}>Cancel</Button>
            <Button onClick={handleCreate}>🚀 Schedule Broadcast</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

// ══════════════════════════════════════════════════════
//  CONTACTS PAGE
// ══════════════════════════════════════════════════════
const MOCK_CONTACTS = [
  { id: 'c1', name: 'Rahul Sharma',  phone: '919876543210', email: 'rahul@example.com', tag: 'Student', addedAt: '2026-02-01T00:00:00Z' },
  { id: 'c2', name: 'Priya Mehta',   phone: '918765432109', email: 'priya@example.com', tag: 'Student', addedAt: '2026-02-05T00:00:00Z' },
  { id: 'c3', name: 'Amit Kumar',    phone: '917654321098', email: 'amit@example.com',  tag: 'Faculty', addedAt: '2026-01-15T00:00:00Z' },
  { id: 'c4', name: 'Sneha Patel',   phone: '916543210987', email: 'sneha@example.com', tag: 'Student', addedAt: '2026-02-10T00:00:00Z' },
  { id: 'c5', name: 'Vikram Singh',  phone: '915432109876', email: 'vikram@example.com', tag: 'Student', addedAt: '2026-02-12T00:00:00Z' },
]

export function ContactsPage() {
  const [contacts, setContacts] = useState(MOCK_CONTACTS)
  const [search, setSearch] = useState('')
  const [showNew, setShowNew] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', email: '', tag: 'Student' })

  const handleAdd = () => {
    if (!form.name || !form.phone) { toast.error('Naam aur phone required'); return }
    setContacts(prev => [{ id: `c${Date.now()}`, ...form, addedAt: new Date().toISOString() }, ...prev])
    toast.success('Contact add ho gaya!')
    setShowNew(false)
    setForm({ name: '', phone: '', email: '', tag: 'Student' })
  }

  const filtered = contacts.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search) ||
    c.email.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, color: 'var(--white)' }}>Contacts</h1>
          <div style={{ fontSize: 12, color: 'var(--text2)' }}>{contacts.length} contacts registered</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="ghost">📥 CSV Import</Button>
          <Button onClick={() => setShowNew(true)}>+ Add Contact</Button>
        </div>
      </div>

      <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍  Search naam, phone, email..."
        style={{ padding: '9px 14px', borderRadius: 'var(--radius)', background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--text)', fontSize: 13, width: 300 }} />

      <div style={{ background: 'var(--card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 600 }}>
          <thead>
            <tr style={{ background: 'var(--card2)' }}>
              {['Name', 'Phone', 'Email', 'Tag', 'Added On', ''].map(h => (
                <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, color: 'var(--text2)', fontWeight: 600, borderBottom: '1px solid var(--border)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((c, i) => (
              <tr key={c.id} style={{ borderBottom: i < filtered.length - 1 ? '1px solid var(--border)' : 'none' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--card2)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                <td style={{ padding: '12px 16px', fontWeight: 600, fontSize: 13 }}>{c.name}</td>
                <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text2)' }}>+{c.phone}</td>
                <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text2)' }}>{c.email}</td>
                <td style={{ padding: '12px 16px' }}><Badge label={c.tag === 'Student' ? 'Approved' : 'Pending'} /></td>
                <td style={{ padding: '12px 16px', fontSize: 11, color: 'var(--muted)' }}>{formatDateTime(c.addedAt)}</td>
                <td style={{ padding: '12px 16px' }}>
                  <button onClick={() => setContacts(prev => prev.filter(x => x.id !== c.id))}
                    style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid rgba(239,68,68,0.3)', background: 'transparent', color: 'var(--red)', cursor: 'pointer', fontSize: 11 }}>
                    🗑 Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      <Modal open={showNew} onClose={() => setShowNew(false)} title="Naya Contact Add Karo">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Input label="Full Name *" placeholder="Rahul Sharma" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
          <Input label="WhatsApp Number *" placeholder="919876543210 (country code ke saath)" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
          <Input label="Email" placeholder="rahul@example.com" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
          <Select label="Tag" value={form.tag} onChange={e => setForm(p => ({ ...p, tag: e.target.value }))}
            options={[{ value: 'Student', label: 'Student' }, { value: 'Faculty', label: 'Faculty' }, { value: 'Staff', label: 'Staff' }]} />
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowNew(false)}>Cancel</Button>
            <Button onClick={handleAdd}>+ Add Contact</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

// ══════════════════════════════════════════════════════
//  SETTINGS PAGE
// ══════════════════════════════════════════════════════
export function SettingsPage() {
  const [saved, setSaved] = useState(false)
  const [config, setConfig] = useState({
    phoneNumberId: import.meta.env.VITE_WHATSAPP_PHONE_NUMBER_ID || '',
    wabaId: import.meta.env.VITE_WHATSAPP_WABA_ID || '',
    webhookUrl: 'https://your-backend.com/webhook/whatsapp',
    verifyToken: 'your_verify_token_here',
    businessName: 'My Business',
    defaultLanguage: 'en',
  })

  const handleSave = () => {
    toast.success('Settings save ho gayi!')
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <div style={{ padding: 24, width: '100%', maxWidth: 1200 }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, color: 'var(--white)', marginBottom: 4 }}>Settings</h1>
      <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 24 }}>Meta WhatsApp Cloud API configuration</div>

      {/* Meta API Config */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--white)', marginBottom: 16, fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: 8 }}>
          🔑 Meta API Configuration
        </div>
        <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 'var(--radius)', padding: '10px 14px', marginBottom: 16, fontSize: 12, color: '#fca5a5' }}>
          ⚠️ Access Token kabhi bhi frontend mein mat rakho! Yeh sirf aapke Node.js backend mein <code>.env</code> file mein hona chahiye.
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Input label="Phone Number ID" placeholder="From Meta Developer Console"
            value={config.phoneNumberId} onChange={e => setConfig(p => ({ ...p, phoneNumberId: e.target.value }))} />
          <Input label="WhatsApp Business Account ID (WABA ID)" placeholder="From Meta Business Manager"
            value={config.wabaId} onChange={e => setConfig(p => ({ ...p, wabaId: e.target.value }))} />
          <Input label="Webhook URL (Aapka Backend)" placeholder="https://your-backend.com/webhook/whatsapp"
            value={config.webhookUrl} onChange={e => setConfig(p => ({ ...p, webhookUrl: e.target.value }))} />
          <Input label="Webhook Verify Token" placeholder="Meta console mein same token daalo"
            value={config.verifyToken} onChange={e => setConfig(p => ({ ...p, verifyToken: e.target.value }))} />
        </div>
      </Card>

      {/* Business Config */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--white)', marginBottom: 16, fontFamily: 'var(--font-display)' }}>
          🏢 Business Details
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Input label="Business Name" value={config.businessName} onChange={e => setConfig(p => ({ ...p, businessName: e.target.value }))} />
          <Select label="Default Language" value={config.defaultLanguage} onChange={e => setConfig(p => ({ ...p, defaultLanguage: e.target.value }))}
            options={[{ value: 'en', label: 'English' }, { value: 'hi', label: 'Hindi' }]} />
        </div>
      </Card>

      {/* Setup guide */}
      <Card style={{ marginBottom: 20 }}>
        <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--white)', marginBottom: 14, fontFamily: 'var(--font-display)' }}>
          📚 Setup Guide
        </div>
        {[
          ['1', 'Meta Developer Console pe jao', 'developers.facebook.com/apps'],
          ['2', 'Naya App create karo — Business type select karo'],
          ['3', 'WhatsApp product add karo'],
          ['4', 'Phone Number add karo aur verify karo'],
          ['5', 'Webhook configure karo — upar wala URL use karo'],
          ['6', 'Access Token generate karo aur backend .env mein daalo'],
        ].map(([num, text, sub]) => (
          <div key={num} style={{ display: 'flex', gap: 12, marginBottom: 10, alignItems: 'flex-start' }}>
            <div style={{
              width: 22, height: 22, borderRadius: '50%', background: 'var(--accent-bg)',
              color: 'var(--accent)', fontWeight: 700, fontSize: 11,
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>{num}</div>
            <div>
              <div style={{ fontSize: 13, color: 'var(--text)' }}>{text}</div>
              {sub && <div style={{ fontSize: 11, color: 'var(--accent)', marginTop: 2 }}>→ {sub}</div>}
            </div>
          </div>
        ))}
      </Card>

      <Button onClick={handleSave}>{saved ? '✓ Saved!' : '💾 Settings Save Karo'}</Button>
    </div>
  )
}

// ══════════════════════════════════════════════════════
//  BOT BUILDER PAGE (placeholder)
// ══════════════════════════════════════════════════════
export function BotBuilderPage() {
  const nodes = [
    { icon: '👋', title: 'Welcome Message', desc: 'Bot start hone par pehla message', color: '#25D366' },
    { icon: '🔀', title: 'Condition / Branch', desc: 'User reply ke hisaab se alag path', color: '#3b82f6' },
    { icon: '📋', title: 'Template Send', desc: 'Approved template bhejo', color: '#f97316' },
    { icon: '📝', title: 'Collect Input', desc: 'User se naam/phone/email lo', color: '#a855f7' },
    { icon: '🔗', title: 'API Webhook', desc: 'Aapke backend se data fetch karo', color: '#06b6d4' },
    { icon: '✅', title: 'End / Resolve', desc: 'Conversation close karo', color: '#f59e0b' },
  ]

  return (
    <div style={{ padding: 24 }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, color: 'var(--white)', marginBottom: 4 }}>Bot Builder</h1>
      <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 24 }}>Visual flow editor — drag & drop se bot banao</div>

      <div style={{
        background: 'var(--card)', borderRadius: 'var(--radius-xl)', border: '1px solid var(--border)',
        padding: 32, minHeight: 400, position: 'relative',
        backgroundImage: 'radial-gradient(circle, var(--border) 1px, transparent 1px)',
        backgroundSize: '28px 28px',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 16 }}>Available Nodes — Inhe canvas pe drag karo</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, maxWidth: 640, margin: '0 auto' }}>
            {nodes.map(n => (
              <div key={n.title} draggable style={{
                padding: '16px 14px', borderRadius: 'var(--radius)',
                border: `1px solid ${n.color}33`,
                background: `${n.color}0d`,
                cursor: 'grab', textAlign: 'left',
                transition: 'transform 0.15s, box-shadow 0.15s',
              }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = `0 8px 24px ${n.color}22` }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none' }}
              >
                <div style={{ fontSize: 24, marginBottom: 8 }}>{n.icon}</div>
                <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--white)', marginBottom: 4 }}>{n.title}</div>
                <div style={{ fontSize: 11, color: 'var(--text2)' }}>{n.desc}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--muted)', fontSize: 13, borderTop: '1px dashed var(--border)' }}>
          🚧 Full drag-and-drop canvas — React Flow library se integrate karein
        </div>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════
//  ANALYTICS PAGE
// ══════════════════════════════════════════════════════
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, BarChart, Bar } from 'recharts'

const MONTHLY = [
  { month: 'Oct', sent: 2100, read: 1820 }, { month: 'Nov', sent: 3200, read: 2800 },
  { month: 'Dec', sent: 2800, read: 2400 }, { month: 'Jan', sent: 4100, read: 3600 },
  { month: 'Feb', sent: 5200, read: 4500 }, { month: 'Mar', sent: 3800, read: 3300 },
]

export function AnalyticsPage() {
  return (
    <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, color: 'var(--white)' }}>Analytics</h1>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <Card>
          <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--white)', marginBottom: 16, fontFamily: 'var(--font-display)' }}>Monthly Trend</div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={MONTHLY}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis dataKey="month" tick={{ fill: 'var(--text2)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text2)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12 }} />
              <Line type="monotone" dataKey="sent" stroke="#3b82f6" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="read" stroke="#25D366" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--white)', marginBottom: 16, fontFamily: 'var(--font-display)' }}>Delivery Funnel</div>
          {[['Sent','12,847','100%','#3b82f6'],['Delivered','12,491','97.2%','#a855f7'],['Read','10,884','87.3%','#25D366'],['Replied','2,310','21.1%','#f97316']].map(([l,v,p,c]) => (
            <div key={l} style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 12 }}>
                <span style={{ color: 'var(--text2)' }}>{l}</span>
                <span style={{ fontWeight: 700, color: 'var(--text)' }}>{v} <span style={{ color: c, fontWeight: 400 }}>({p})</span></span>
              </div>
              <div style={{ height: 8, borderRadius: 99, background: 'var(--border)', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: p, background: c, borderRadius: 99 }} />
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  )
}
