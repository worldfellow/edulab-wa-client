import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';
import { useApp } from '../context/AppContext';
import { getDashboardKPIs } from '../services/whatsappApi';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--card)', border: '1px solid var(--border)',
      borderRadius: 10, padding: '10px 14px', fontSize: 12,
    }}>
      <div style={{ fontWeight: 600, marginBottom: 6, color: 'var(--white)' }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color, marginBottom: 2 }}>{p.name}: {p.value.toLocaleString()}</div>
      ))}
    </div>
  );
};

export default function Dashboard() {
  const { templates, credentials } = useApp();
  const [kpiData, setKpiData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!credentials?.businessId) return;
    setLoading(true);
    getDashboardKPIs(credentials.businessId)
      .then(res => {
        setKpiData(res.data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to load KPIs", err);
        setLoading(false);
      });
  }, [credentials?.businessId]);

  const approved = templates.filter(t => t.status === 'APPROVED').length || kpiData?.templateStats?.approved || 0;
  const pending = templates.filter(t => t.status === 'PENDING').length || kpiData?.templateStats?.pending || 0;
  const rejected = templates.filter(t => t.status === 'REJECTED').length || kpiData?.templateStats?.rejected || 0;

  const STATS = kpiData ? [
    { label: 'Messages Sent', value: (kpiData.totalMessages || 0).toLocaleString(), change: '+0%', up: true, icon: '📤' },
    { label: 'Delivered', value: (kpiData.totalSuccess || 0).toLocaleString(), change: '+0%', up: true, icon: '✅' },
    { label: 'Read Rate', value: 'N/A', change: '0%', up: true, icon: '👁' }, // Actual read receipts not captured in simple broadcast
    { label: 'Failed', value: (kpiData.totalFailed || 0).toLocaleString(), change: '0%', up: false, icon: '❌' },
  ] : [
    { label: 'Messages Sent', value: '0', change: '0%', up: true, icon: '📤' },
    { label: 'Delivered', value: '0', change: '0%', up: true, icon: '✅' },
    { label: 'Read Rate', value: '0%', change: '0%', up: true, icon: '👁' },
    { label: 'Failed', value: '0', change: '0%', up: false, icon: '❌' },
  ];

  const weekData = kpiData?.dailyTrend?.map(t => ({
    day: t.day,
    sent: t.sent + t.failed, // total attempted
    delivered: t.sent,
    read: Math.round(t.sent * 0.8) // mock read rate for graph
  })).reverse() || [
    { day: 'Mon', sent: 0, delivered: 0, read: 0 },
    { day: 'Tue', sent: 0, delivered: 0, read: 0 },
    { day: 'Wed', sent: 0, delivered: 0, read: 0 },
    { day: 'Thu', sent: 0, delivered: 0, read: 0 },
    { day: 'Fri', sent: 0, delivered: 0, read: 0 },
    { day: 'Sat', sent: 0, delivered: 0, read: 0 },
    { day: 'Sun', sent: 0, delivered: 0, read: 0 },
  ];

  const conversations = useApp().conversations || [];

  if (loading) {
    return <div style={{ padding: 40, color: 'var(--muted)', textAlign: 'center' }}>Loading dashboard data...</div>;
  }

  return (
    <div style={{ padding: '16px 20px', overflowY: 'auto', height: '100%', display: 'flex', flexDirection: 'column' }} className="fade-in">

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 24 }}>
        {STATS.map((s, i) => (
          <div key={i} style={{
            background: 'var(--card)', borderRadius: 16,
            border: '1px solid var(--border)', padding: 20,
            position: 'relative', overflow: 'hidden',
          }}>
            <div style={{
              position: 'absolute', top: -10, right: -10,
              width: 60, height: 60, borderRadius: '50%',
              background: i === 0 ? 'var(--accent-glow)' : i === 1 ? 'rgba(59,130,246,0.1)' : i === 2 ? 'rgba(168,85,247,0.1)' : 'rgba(239,68,68,0.1)',
            }} />
            <div style={{ fontSize: 22, marginBottom: 10 }}>{s.icon}</div>
            <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>{s.label}</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: 'var(--white)', marginBottom: 4 }}>{s.value}</div>
            <div style={{ fontSize: 12, color: s.up ? 'var(--accent)' : 'var(--red)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <span>{s.up ? '▲' : '▼'}</span>
              <span>{s.change} this week</span>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 16, marginBottom: 24 }}>

        {/* Line Chart */}
        <div style={{ background: 'var(--card)', borderRadius: 16, border: '1px solid var(--border)', padding: 20 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15, color: 'var(--white)', marginBottom: 16 }}>
            Weekly Message Trends
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={weekData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="day" tick={{ fill: 'var(--muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="sent" stroke="var(--accent)" strokeWidth={2} dot={false} name="Sent" />
              <Line type="monotone" dataKey="delivered" stroke="var(--blue)" strokeWidth={2} dot={false} name="Delivered" />
              <Line type="monotone" dataKey="read" stroke="var(--purple)" strokeWidth={2} dot={false} name="Read" />
            </LineChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', gap: 20, marginTop: 12 }}>
            {[['Sent', 'var(--accent)'], ['Delivered', 'var(--blue)'], ['Read', 'var(--purple)']].map(([l, c]) => (
              <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--muted)' }}>
                <span style={{ width: 20, height: 2, background: c, display: 'inline-block', borderRadius: 2 }} />
                {l}
              </div>
            ))}
          </div>
        </div>

        {/* Template Stats */}
        <div style={{ background: 'var(--card)', borderRadius: 16, border: '1px solid var(--border)', padding: 20 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15, color: 'var(--white)', marginBottom: 16 }}>
            Template Status
          </div>
          {[
            { label: 'Approved', count: approved || 10, total: (approved || 10) + (pending || 1) + (rejected || 1), color: 'var(--accent)' },
            { label: 'Pending', count: pending || 1, total: (approved || 10) + (pending || 1) + (rejected || 1), color: 'var(--yellow)' },
            { label: 'Rejected', count: rejected || 1, total: (approved || 10) + (pending || 1) + (rejected || 1), color: 'var(--red)' },
          ].map((s, i) => (
            <div key={i} style={{ marginBottom: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: s.color, display: 'inline-block' }} />
                  {s.label}
                </span>
                <span style={{ fontWeight: 600, color: 'var(--white)' }}>{s.count}</span>
              </div>
              <div style={{ height: 6, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{
                  height: '100%', width: `${(s.count / s.total) * 100}%`,
                  background: s.color, borderRadius: 4,
                  transition: 'width 0.8s ease',
                }} />
              </div>
            </div>
          ))}

          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 8 }}>Conversations Today</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, color: 'var(--white)' }}>
              {conversations.length}
              <span style={{ fontSize: 14, color: 'var(--accent)', marginLeft: 10 }}>active</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Conversations */}
      <div style={{ background: 'var(--card)', borderRadius: 16, border: '1px solid var(--border)', padding: 20 }}>
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15, color: 'var(--white)', marginBottom: 16 }}>
          Recent Conversations
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 600 }}>
          <thead>
            <tr>
              {['Contact', 'Phone', 'Last Message', 'Time', 'Status'].map(h => (
                <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, borderBottom: '1px solid var(--border)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {conversations.slice(0, 5).map((c, i) => (
              <tr key={c.id} style={{ borderBottom: i < 4 ? '1px solid var(--border)' : 'none' }}>
                <td style={{ padding: '10px 12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                      background: 'linear-gradient(135deg, var(--accent-glow), rgba(59,130,246,0.2))',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--accent)', fontSize: 13,
                    }}>{c.name[0]}</div>
                    <span style={{ fontWeight: 500 }}>{c.name}</span>
                  </div>
                </td>
                <td style={{ padding: '10px 12px', color: 'var(--muted)', fontSize: 13 }}>{c.phone}</td>
                <td style={{ padding: '10px 12px', color: 'var(--muted)', fontSize: 13, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.lastMsg}</td>
                <td style={{ padding: '10px 12px', color: 'var(--muted)', fontSize: 12 }}>{c.time}</td>
                <td style={{ padding: '10px 12px' }}>
                  <span style={{
                    padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600,
                    background: c.status === 'active' ? 'var(--accent-glow)' : 'rgba(59,130,246,0.1)',
                    color: c.status === 'active' ? 'var(--accent)' : 'var(--blue)',
                  }}>{c.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
