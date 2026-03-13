import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, CartesianGrid, Legend } from 'recharts';
import { fetchAnalytics } from '../services/whatsappApi';
import { useApp } from '../context/AppContext';

const COLORS = ['#25D366', '#ef4444', '#3b82f6', '#a855f7', '#f97316'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 14px', fontSize: 12 }}>
      <div style={{ fontWeight: 600, marginBottom: 6, color: 'var(--white)' }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color, marginBottom: 2 }}>{p.name}: {p.value?.toLocaleString()}</div>
      ))}
    </div>
  );
};

const KpiCard = ({ label, value, sub, color, icon }) => (
  <div style={{ background: 'var(--card)', borderRadius: 16, border: '1px solid var(--border)', padding: '18px 20px', borderTop: `3px solid ${color}`, display: 'flex', flexDirection: 'column', gap: 6 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</div>
      <span style={{ fontSize: 22 }}>{icon}</span>
    </div>
    <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 800, color: 'var(--white)' }}>{value}</div>
    <div style={{ fontSize: 11, color }}>{sub}</div>
  </div>
);

export default function Analytics() {
  const { credentials } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      if (!credentials?.businessId) return;
      setLoading(true);
      try {
        const res = await fetchAnalytics(credentials.businessId);
        setData(res.data);
      } catch (e) {
        setError('Failed to load analytics data');
        console.error(e);
      }
      setLoading(false);
    };
    load();
  }, [credentials?.businessId]);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', flexDirection: 'column', gap: 16, color: 'var(--muted)' }}>
      <div style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTop: '3px solid var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <div style={{ fontSize: 14 }}>Loading analytics...</div>
    </div>
  );

  if (error) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', flexDirection: 'column', gap: 12, color: 'var(--red)' }}>
      <div style={{ fontSize: 36 }}>⚠️</div>
      <div style={{ fontSize: 14 }}>{error}</div>
    </div>
  );

  const successRate = data.totalMessages > 0 ? Math.round((data.totalSuccess / data.totalMessages) * 100) : 0;
  const failedRate = data.totalMessages > 0 ? Math.round((data.totalFailed / data.totalMessages) * 100) : 0;

  const pieData = [
    { name: 'Sent Successfully', value: data.totalSuccess },
    { name: 'Failed', value: data.totalFailed },
  ];

  return (
    <div style={{ padding: '16px 20px', overflowY: 'auto', height: '100%', display: 'flex', flexDirection: 'column', gap: 16 }} className="fade-in">

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        <KpiCard label="Total Campaigns" value={data.totalCampaigns.toLocaleString()}
          sub="All time broadcasts" color="var(--accent)" icon="📣" />
        <KpiCard label="Total Messages" value={data.totalMessages.toLocaleString()}
          sub="Across all campaigns" color="var(--blue)" icon="💬" />
        <KpiCard label="Successfully Sent" value={data.totalSuccess.toLocaleString()}
          sub={`${successRate}% success rate`} color="var(--accent)" icon="✅" />
        <KpiCard label="Failed" value={data.totalFailed.toLocaleString()}
          sub={`${failedRate}% failure rate`} color="var(--red)" icon="❌" />
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        {/* Daily Trend */}
        <div style={{ background: 'var(--card)', borderRadius: 16, border: '1px solid var(--border)', padding: 20 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15, color: 'var(--white)', marginBottom: 16 }}>
            📈 Daily Message Trend (Last 7 Days)
          </div>
          {data.dailyTrend.every(d => d.sent === 0 && d.failed === 0) ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--muted)', fontSize: 13 }}>No data for the last 7 days</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={data.dailyTrend}>
                <defs>
                  <linearGradient id="sentGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#25D366" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#25D366" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="failedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="day" tick={{ fill: 'var(--muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ color: 'var(--muted)', fontSize: 12 }} />
                <Area type="monotone" dataKey="sent" name="Sent" stroke="#25D366" fill="url(#sentGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="failed" name="Failed" stroke="#ef4444" fill="url(#failedGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Pie Chart */}
        <div style={{ background: 'var(--card)', borderRadius: 16, border: '1px solid var(--border)', padding: 20 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15, color: 'var(--white)', marginBottom: 16 }}>
            🥧 Success vs Failed
          </div>
          {data.totalMessages === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--muted)', fontSize: 13 }}>No data yet</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" nameKey="name">
                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                {pieData.map((d, i) => (
                  <div key={d.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--muted)' }}>
                      <span style={{ width: 10, height: 10, borderRadius: '50%', background: COLORS[i], display: 'inline-block' }} />
                      {d.name}
                    </span>
                    <span style={{ color: 'var(--white)', fontWeight: 700 }}>{d.value.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Last 5 Campaigns Bar Chart */}
      {data.last5.length > 0 && (
        <div style={{ background: 'var(--card)', borderRadius: 16, border: '1px solid var(--border)', padding: 20 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15, color: 'var(--white)', marginBottom: 16 }}>
            📊 Last {data.last5.length} Campaigns – Message Breakdown
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.last5} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="name" tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={false} tickLine={false}
                tickFormatter={v => v.length > 16 ? v.slice(0, 15) + '…' : v} />
              <YAxis tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ color: 'var(--muted)', fontSize: 12 }} />
              <Bar dataKey="total" name="Total" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={22} />
              <Bar dataKey="sent" name="Sent" fill="#25D366" radius={[4, 4, 0, 0]} barSize={22} />
              <Bar dataKey="failed" name="Failed" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Template Performance Table */}
      {data.templatePerformance.length > 0 && (
        <div style={{ background: 'var(--card)', borderRadius: 16, border: '1px solid var(--border)', padding: 20 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15, color: 'var(--white)', marginBottom: 16 }}>
            📋 Template Performance
          </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 600 }}>
            <thead>
              <tr style={{ background: 'var(--surface)' }}>
                {['Template', 'Total Sent', 'Delivered', 'Failed', 'Success Rate'].map(h => (
                  <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', borderBottom: '1px solid var(--border)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.templatePerformance.map((t, i) => {
                const rate = t.sent > 0 ? Math.round((t.success / t.sent) * 100) : 0;
                return (
                  <tr key={t.name} style={{ borderBottom: i < data.templatePerformance.length - 1 ? '1px solid var(--border)' : 'none' }}>
                    <td style={{ padding: '11px 14px', fontFamily: 'monospace', fontSize: 12, color: 'var(--white)' }}>{t.name}</td>
                    <td style={{ padding: '11px 14px', fontSize: 13, color: 'var(--text)' }}>{t.sent.toLocaleString()}</td>
                    <td style={{ padding: '11px 14px', fontSize: 13, color: 'var(--accent)' }}>{t.success.toLocaleString()}</td>
                    <td style={{ padding: '11px 14px', fontSize: 13, color: t.failed > 0 ? 'var(--red)' : 'var(--muted)' }}>{t.failed.toLocaleString()}</td>
                    <td style={{ padding: '11px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ flex: 1, height: 6, borderRadius: 3, background: 'var(--border)', overflow: 'hidden', maxWidth: 80 }}>
                          <div style={{ height: '100%', width: `${rate}%`, background: rate > 80 ? 'var(--accent)' : rate > 50 ? 'var(--yellow)' : 'var(--red)', borderRadius: 3, transition: 'width 0.5s ease' }} />
                        </div>
                        <span style={{ fontSize: 12, color: rate > 80 ? 'var(--accent)' : rate > 50 ? 'var(--yellow)' : 'var(--red)', fontWeight: 700 }}>{rate}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </div>
      )}

      {/* Empty State */}
      {data.totalCampaigns === 0 && (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12, color: 'var(--muted)' }}>
          <div style={{ fontSize: 52 }}>📊</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--white)' }}>No Analytics Yet</div>
          <div style={{ fontSize: 13, textAlign: 'center' }}>Send your first broadcast campaign to see live analytics here.</div>
        </div>
      )}
    </div>
  );
}
