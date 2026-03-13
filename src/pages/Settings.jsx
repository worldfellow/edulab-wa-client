import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getPhoneNumbers } from '../services/whatsappApi';
import toast from 'react-hot-toast';

export default function Settings() {
  const { credentials, saveCredentials, isConfigured, activeAccountId, accounts } = useApp();
  const [form, setForm] = useState({ ...credentials });
  const [testing, setTesting] = useState(false);
  const [phoneNumbers, setPhoneNumbers] = useState([]);

  useEffect(() => {
    setForm({ ...credentials });
  }, [credentials]);

  const testConnection = async () => {
    setTesting(true);
    try {
      const data = await getPhoneNumbers();
      const nums = data.data || [];
      setPhoneNumbers(nums);
      if (nums.length > 0) {
        const firstNum = nums[0].display_phone_number.replace(/\D/g, '');
        const updated = { ...form, phoneNumber: firstNum };
        setForm(updated);
        saveCredentials(updated);
      }
      toast.success('Connection successful! 🎉');
    } catch (err) {
      toast.error('Connection failed: ' + (err.response?.data?.error?.message || err.message));
    }
    setTesting(false);
  };

  const fieldStyle = { width: '100%', padding: '11px 14px', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)', fontSize: 13, boxSizing: 'border-box', fontFamily: 'monospace' };

  return (
    <div style={{ padding: '16px 20px', overflowY: 'auto', height: '100%', display: 'flex', flexDirection: 'column' }} className="fade-in">
      <div style={{ width: '100%', maxWidth: 1200 }}>

        {/* API Config */}
        <div style={{ background: 'var(--card)', borderRadius: 16, border: '1px solid var(--border)', padding: 24, marginBottom: 20 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17, color: 'var(--white)', marginBottom: 4 }}>
            🔌 Meta WhatsApp Cloud API Configuration
          </div>
          <div style={{ fontSize: 13, color: 'var(--text)', marginBottom: 20, padding: '10px 14px', background: 'var(--surface)', borderRadius: 8, border: '1px solid var(--border)' }}>
            Managing credentials for: <strong style={{ color: 'var(--white)' }}>{accounts.find(a => a.id === activeAccountId)?.name || 'Default Account'}</strong>
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Account Name (For your reference)</label>
            <input value={form.name || ''} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              placeholder="e.g. EduLab Marketing" style={fieldStyle} />
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Permanent Access Token</label>
            <input value={form.token} onChange={e => setForm(p => ({ ...p, token: e.target.value }))}
              placeholder="EAABxxx..." type="password" style={fieldStyle} />
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 5 }}>System User → Generate Token → whatsapp_business_messaging permission required</div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
            <div>
              <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Phone Number ID</label>
              <input value={form.phoneId} onChange={e => setForm(p => ({ ...p, phoneId: e.target.value }))}
                placeholder="1234567890" style={fieldStyle} />
            </div>
            <div>
              <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Business Account ID</label>
              <input value={form.businessId} onChange={e => setForm(p => ({ ...p, businessId: e.target.value }))}
                placeholder="9876543210" style={fieldStyle} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={testConnection} disabled={!form.token || testing} style={{
              flex: 1, padding: '11px', borderRadius: 10, border: '1px solid var(--border)',
              background: 'transparent', color: testing ? 'var(--muted)' : 'var(--text)', cursor: 'pointer', fontWeight: 500,
            }}>{testing ? '⏳ Testing...' : '🔍 Test Connection'}</button>
            <button onClick={() => saveCredentials(form)} style={{
              flex: 2, padding: '11px', borderRadius: 10, border: 'none', cursor: 'pointer',
              background: 'linear-gradient(135deg, var(--accent), var(--accent-dim))',
              color: '#000', fontWeight: 700,
            }}>💾 Save Credentials</button>
          </div>

          {/* Phone numbers from API */}
          {phoneNumbers.length > 0 && (
            <div style={{ marginTop: 16, padding: 14, borderRadius: 10, background: 'var(--accent-glow)', border: '1px solid var(--accent)' }}>
              <div style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600, marginBottom: 8 }}>CONNECTED PHONE NUMBERS</div>
              {phoneNumbers.map((p, i) => (
                <div key={i} style={{ fontSize: 13, marginBottom: 4 }}>
                  📱 {p.display_phone_number} — {p.verified_name} — Quality: {p.quality_rating}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Webhook Info */}
        <div style={{ background: 'var(--card)', borderRadius: 16, border: '1px solid var(--border)', padding: 24, marginBottom: 20 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17, color: 'var(--white)', marginBottom: 16 }}>🌐 Webhook Setup</div>
          <div style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.8, marginBottom: 16 }}>
            Incoming messages receive karne ke liye apne Node.js backend ka URL register karo Meta mein:
          </div>
          {[
            { label: 'Webhook URL', value: `${(typeof import.meta !== 'undefined' ? import.meta.env.VITE_API_BASE_URL : undefined) || process.env.REACT_APP_API_BASE_URL || 'https://communication.edulab.in'}/api/v2/whatsapp/webhook` },
            { label: 'Verify Token', value: 'EdulabMedia@12345' },
            { label: 'Subscribe Fields', value: 'messages, message_deliveries, message_reads' },
          ].map((f, i) => (
            <div key={i} style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 5, textTransform: 'uppercase' }}>{f.label}</label>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '10px 14px', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)',
              }}>
                <span style={{ flex: 1, fontFamily: 'monospace', fontSize: 12, color: 'var(--text)' }}>{f.value}</span>
                <button onClick={() => { navigator.clipboard.writeText(f.value); toast.success('Copied!'); }} style={{ padding: '3px 10px', borderRadius: 6, border: '1px solid var(--border)', background: 'transparent', color: 'var(--muted)', cursor: 'pointer', fontSize: 11 }}>Copy</button>
              </div>
            </div>
          ))}
        </div>

        {/* .env template */}
        <div style={{ background: 'var(--card)', borderRadius: 16, border: '1px solid var(--border)', padding: 24 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17, color: 'var(--white)', marginBottom: 12 }}>📄 .env File Template</div>
          <pre style={{
            background: 'var(--bg)', borderRadius: 10, border: '1px solid var(--border)',
            padding: 16, fontSize: 12, fontFamily: 'monospace', color: 'var(--accent)', lineHeight: 1.8, overflowX: 'auto',
          }}>{`# React Frontend
REACT_APP_WA_TOKEN=your_permanent_access_token
REACT_APP_WA_PHONE_ID=your_phone_number_id
REACT_APP_WA_BUSINESS_ID=your_whatsapp_business_account_id

# Node.js Backend
WA_TOKEN=your_permanent_access_token
WA_PHONE_ID=your_phone_number_id
WA_BUSINESS_ID=your_whatsapp_business_account_id
WA_WEBHOOK_SECRET=your_webhook_verify_token
PORT=5000`}</pre>
          <button onClick={() => { toast.success('Copied to clipboard!'); }} style={{ marginTop: 12, padding: '8px 16px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--muted)', cursor: 'pointer', fontSize: 12 }}>
            📋 Copy .env Template
          </button>
        </div>
      </div>
    </div>
  );
}
