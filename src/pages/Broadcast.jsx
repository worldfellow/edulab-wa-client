import { useState, useEffect, useRef } from 'react';
import * as XLSX from 'xlsx';
import { useApp } from '../context/AppContext';
import { fetchTemplates, sendBroadcast as apiSendBroadcast, fetchCampaigns } from '../services/whatsappApi';
import toast from 'react-hot-toast';

export default function Broadcast() {
  const { credentials } = useApp();
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [selectedContacts, setSelectedContacts] = useState([]);
  const [params, setParams] = useState({});
  const [sending, setSending] = useState(false);
  const [results, setResults] = useState([]);
  const [counts, setCounts] = useState({ success: 0, failed: 0 });
  const [history, setHistory] = useState([]);
  const [view, setView] = useState('history'); // 'history' or 'create'
  const [expandedCampaign, setExpandedCampaign] = useState(null);

  // Campaign Details
  const initialCampaignName = `Campaign-${new Date().toLocaleDateString('en-GB').replace(/\//g, '-')}-${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
  const [campaignName, setCampaignName] = useState(initialCampaignName);

  // Excel State
  const [excelData, setExcelData] = useState([]);
  const [headers, setHeaders] = useState([]);
  const [phoneColumn, setPhoneColumn] = useState('');
  const [variableMapping, setVariableMapping] = useState({}); // { 1: 'excel_col', 2: 'excel_col' }

  const loadHistory = async () => {
    if (!credentials?.businessId) return;
    try {
      const res = await fetchCampaigns(credentials.businessId);
      setHistory(res.data || []);
    } catch (err) {
      console.error('Failed to load campaign history:', err);
    }
  };

  const exportCampaignToExcel = (campaign) => {
    const wb = XLSX.utils.book_new();

    const sentAt = campaign.createdAt ? new Date(campaign.createdAt).toISOString() : '';
    // Sender = phone number from campaign or from localStorage settings
    const sender = campaign.senderPhone || localStorage.getItem('wa_phone_number') || '';

    const headers = [
      'Sender', 'Receiver', 'Campaign Name', 'Template',
      'Processed', 'Sent', 'Delivered', 'Read', 'Failed', 'Failed Reason'
    ];

    const rows = (campaign.details || []).map(d => {
      const isFailed = d.status === 'failed';
      const formatTime = (t) => t ? new Date(t).toLocaleString() : '';
      return [
        sender,                       // Sender
        d.phone || '',                // Receiver
        campaign.name || '',          // Campaign Name
        campaign.templateName || '',  // Template
        formatTime(campaign.createdAt), // Processed timestamp
        isFailed ? '' : formatTime(campaign.createdAt), // Sent timestamp
        formatTime(d.deliveredTime),   // Delivered
        formatTime(d.readTime),        // Read
        isFailed ? formatTime(campaign.updatedAt) : '', // Failed timestamp
        isFailed ? (d.error || 'Unknown error') : ''  // Failed Reason
      ];
    });

    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);

    // Column widths
    ws['!cols'] = [
      { wch: 18 }, // Sender
      { wch: 18 }, // Receiver
      { wch: 30 }, // Campaign Name
      { wch: 25 }, // Template
      { wch: 30 }, // Processed
      { wch: 30 }, // Sent
      { wch: 30 }, // Delivered
      { wch: 30 }, // Read
      { wch: 30 }, // Failed
      { wch: 60 }, // Failed Reason
    ];

    XLSX.utils.book_append_sheet(wb, ws, 'Campaign Report');
    XLSX.writeFile(wb, `${campaign.name}_report.xlsx`);
    toast.success('Excel report downloaded!');
  };

  useEffect(() => {
    if (view === 'history') loadHistory();
  }, [view, credentials?.businessId]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        // Removed the problematic re-import of fetchTemplates
        const res = await fetchTemplates(credentials?.businessId, credentials?.token);
        if (res && res.data) {
          const approved = res.data.filter(t => t.status === 'APPROVED');

          // Map to format that Broadcast UI expects
          const mapped = approved.map(t => {
            const bodyComp = t.components?.find(c => c.type === 'BODY' || c.type === 'body');
            const vars = [];
            if (bodyComp?.text) {
              const matches = bodyComp.text.match(/{{(\d+)}}/g);
              if (matches) {
                const maxVar = Math.max(...matches.map(m => parseInt(m.replace(/\D/g, ''))));
                for (let i = 1; i <= maxVar; i++) {
                  vars.push(`Variable ${i}`);
                }
              }
            }
            return {
              ...t,
              variables: vars,
              name: t.name || t.templateName
            };
          });
          setTemplates(mapped);
        }
      } catch (err) {
        toast.error('Failed to load templates');
      }
      setLoading(false);
    };
    if (credentials?.businessId) {
      loadData();
    }
  }, [credentials?.businessId]);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws);

      if (data.length > 0) {
        const cols = Object.keys(data[0]);
        setHeaders(cols);
        setExcelData(data);
        setPhoneColumn(cols[0] || '');
        toast.success(`Loaded ${data.length} contacts!`);
      }
    };
    reader.readAsBinaryString(file);
  };

  const executeBroadcast = async () => {
    if (!selectedTemplate || excelData.length === 0 || !phoneColumn) {
      return toast.error("Please select a template and upload contacts.");
    }

    const bId = credentials?.businessId || localStorage.getItem('wa_business_id');
    const pId = credentials?.phoneId || localStorage.getItem('wa_phone_id');
    const token = credentials?.token || localStorage.getItem('wa_token');

    if (!pId || !token) return toast.error("Meta API not configured. Check settings.");

    setSending(true);
    try {
      // Map contacts to Meta format
      const contacts = excelData.map(row => {
        const components = [];
        if (selectedTemplate.variables?.length > 0) {
          const bodyParams = selectedTemplate.variables.map((_, i) => {
            const mappedCol = variableMapping[i + 1];
            return {
              type: 'text',
              text: mappedCol ? String(row[mappedCol] || '') : (params[`var_${i}`] || '')
            };
          });
          components.push({
            type: 'body',
            parameters: bodyParams
          });
        }
        return {
          phone: String(row[phoneColumn]).replace(/\D/g, ''),
          components
        };
      });

      const res = await apiSendBroadcast({
        templateName: selectedTemplate.name,
        language: selectedTemplate.language || 'en',
        contacts,
        phoneNumberId: pId,
        businessId: bId,
        token,
        campaignName: campaignName,
        totalContacts: excelData.length,
        templateId: selectedTemplate.id,
        senderPhone: localStorage.getItem('wa_phone_number') || '', // Save sender phone
      });

      setResults(res.details || []);
      setCounts({ success: res.successCount || 0, failed: res.failedCount || 0 });
      setStep(4);
      toast.success(res.message);
      loadHistory(); // Refresh history
    } catch (err) {
      toast.error(err.response?.data?.error || "Broadcast failed");
    }
    setSending(false);
  };

  return (
    <div style={{ padding: 20, height: '100%', overflowY: 'auto' }} className="fade-in">
      {/* Header Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', marginBottom: 20 }}>
        <button
          onClick={() => setView('history')}
          style={{
            padding: '12px 24px', background: 'none', border: 'none',
            borderBottom: view === 'history' ? '2px solid var(--accent)' : '2px solid transparent',
            color: view === 'history' ? 'var(--accent)' : 'var(--muted)',
            cursor: 'pointer', fontWeight: 600, fontSize: 13
          }}>Campaigns</button>
        <button
          onClick={() => setView('create')}
          style={{
            padding: '12px 24px', background: 'none', border: 'none',
            borderBottom: view === 'create' ? '2px solid var(--accent)' : '2px solid transparent',
            color: view === 'create' ? 'var(--accent)' : 'var(--muted)',
            cursor: 'pointer', fontWeight: 600, fontSize: 13
          }}>+ Create Campaign</button>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>Live Feed</span>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)', animation: 'pulse 2s infinite' }}></div>
        </div>
      </div>

      {view === 'history' && (
        <div className="fade-in">
          <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <input placeholder="Search campaigns..." style={{ width: '100%', padding: '10px 16px 10px 40px', borderRadius: 10, background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--text)' }} />
              <span style={{ position: 'absolute', left: 14, top: 11, color: 'var(--muted)' }}>🔍</span>
            </div>
            <button style={{ padding: '0 16px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--card)', color: 'var(--text)', cursor: 'pointer' }}>📅 Filter</button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {history.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, background: 'var(--card)', borderRadius: 16, color: 'var(--muted)' }}>
                No campaigns found. Start by creating one!
              </div>
            ) : (
              history.map(campaign => (
                <div key={campaign.id} style={{ background: 'var(--card)', borderRadius: 16, border: '1px solid var(--border)', overflow: 'hidden' }}>
                  <div
                    onClick={() => setExpandedCampaign(expandedCampaign === campaign.id ? null : campaign.id)}
                    style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', cursor: 'pointer', gap: 20 }}>
                    <div style={{ fontSize: 16, transform: expandedCampaign === campaign.id ? 'rotate(180deg)' : 'none', transition: '0.2s' }}>▼</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, color: 'var(--white)' }}>{campaign.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>Template: {campaign.templateName}</div>
                    </div>
                    <div style={{ width: 140, textAlign: 'right' }}>
                      <div style={{ fontSize: 12, color: 'var(--text)' }}>Timing</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                        {campaign.createdAt ? new Date(campaign.createdAt).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: true
                        }) : 'Just Now'}
                      </div>
                    </div>
                    <div style={{ width: 100, textAlign: 'right' }}>
                      <div style={{ fontSize: 12, color: 'var(--text)' }}>Status</div>
                      <div style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end', color: 'var(--accent)' }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)' }}></span>
                        {campaign.status}
                      </div>
                    </div>
                    <div style={{ color: 'var(--muted)' }}>⋮</div>
                  </div>

                  {expandedCampaign === campaign.id && (
                    <div style={{ padding: '0 20px 20px', borderTop: '1px solid var(--border)', background: 'rgba(255,255,255,0.01)' }}>
                      <div style={{ fontSize: 11, color: 'var(--muted)', margin: '14px 0 10px' }}>Messages History</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 12 }}>
                        {[
                          { label: 'Total', count: campaign.totalContacts, icon: '💬', color: 'var(--blue)' },
                          { label: 'Processed', count: campaign.totalContacts, icon: '⏳', color: 'var(--orange)' },
                          { label: 'Sent', count: campaign.successCount, icon: '✈️', color: 'var(--accent)' },
                          { label: 'Delivered', count: campaign.deliveredCount || 0, icon: '📩', color: 'var(--blue)' },
                          { label: 'Read', count: campaign.readCount || 0, icon: '👁️', color: 'var(--orange)' },
                          { label: 'Failed', count: campaign.failedCount, icon: '❌', color: 'var(--red)' },
                        ].map((stat, idx) => (
                          <div key={idx} style={{ padding: '16px 12px', background: 'var(--surface)', borderRadius: 12, border: '1px solid var(--border)', textAlign: 'center' }}>
                            <div style={{ fontSize: 14, marginBottom: 4 }}>{stat.icon}</div>
                            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--white)' }}>{stat.count}</div>
                            <div style={{ fontSize: 11, color: 'var(--muted)' }}>{stat.label}</div>
                          </div>
                        ))}
                      </div>

                      {/* Export Button */}
                      <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
                        <button
                          onClick={(e) => { e.stopPropagation(); exportCampaignToExcel(campaign); }}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 8,
                            padding: '10px 20px', borderRadius: 10, border: '1px solid var(--accent)',
                            background: 'rgba(37,211,102,0.08)', color: 'var(--accent)',
                            cursor: 'pointer', fontWeight: 700, fontSize: 13,
                            transition: '0.2s',
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = 'rgba(37,211,102,0.18)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'rgba(37,211,102,0.08)'}
                        >
                          ⬇️ Download Excel Report
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {view === 'create' && (
        <div style={{ width: '100%' }}>

          {/* Steps indicator */}
          <div style={{ display: 'flex', gap: 0, marginBottom: 28, alignItems: 'center' }}>
            {['Details', 'Recipients', 'Variables', 'Send'].map((s, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '8px 0', flex: 1, cursor: (step > i + 1 || (i === 0)) ? 'pointer' : 'default',
                }} onClick={() => (step > i + 1 || (i === 0)) && setStep(i + 1)}>
                  <div style={{
                    width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 12, fontWeight: 700,
                    background: step > i + 1 ? 'var(--accent)' : step === i + 1 ? 'var(--accent-glow)' : 'var(--border)',
                    color: step > i + 1 ? '#000' : step === i + 1 ? 'var(--accent)' : 'var(--muted)',
                    border: step === i + 1 ? '2px solid var(--accent)' : '2px solid transparent',
                  }}>{step > i + 1 ? '✓' : i + 1}</div>
                  <span style={{ fontSize: 13, color: step === i + 1 ? 'var(--white)' : 'var(--muted)', fontWeight: step === i + 1 ? 600 : 400 }}>{s}</span>
                </div>
                {i < 3 && <div style={{ width: 30, height: 1, background: step > i + 1 ? 'var(--accent)' : 'var(--border)', flexShrink: 0 }} />}
              </div>
            ))}
          </div>

          {/* Step 1: Details */}
          {step === 1 && (
            <div style={{ background: 'var(--card)', borderRadius: 16, border: '1px solid var(--border)', padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
                <div style={{ flex: 1, marginRight: 15 }}>
                  <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 8, textTransform: 'uppercase' }}>Campaign Name</label>
                  <input
                    value={campaignName}
                    onChange={e => setCampaignName(e.target.value)}
                    style={{ width: '100%', padding: '12px', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--white)', boxSizing: 'border-box' }}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 8, textTransform: 'uppercase' }}>WhatsApp Number</label>
                  <div style={{ padding: '12px', borderRadius: 10, background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--accent)', fontWeight: 600 }}>
                    +{localStorage.getItem('wa_phone_number') || 'Not Set'}
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15, marginBottom: 24 }}>
                <div style={{ padding: 16, borderRadius: 12, background: 'var(--surface)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 4 }}>QUALITY RATING</div>
                  <div style={{ color: '#10b981', fontWeight: 700 }}>HIGH</div>
                </div>
                <div style={{ padding: 16, borderRadius: 12, background: 'var(--surface)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 4 }}>MESSAGE LIMIT</div>
                  <div style={{ color: 'var(--white)', fontWeight: 600 }}>100K Customers/24hr</div>
                </div>
              </div>

              <button onClick={() => setStep(2)} style={{
                width: '100%', padding: '12px', borderRadius: 10, border: 'none', cursor: 'pointer',
                background: 'linear-gradient(135deg, var(--accent), var(--accent-dim))',
                color: '#000', fontWeight: 700,
              }}>Next: Recipients & Upload →</button>
            </div>
          )}

          {/* Step 2: Recipients (Excel Upload) */}
          {step === 2 && (
            <div style={{ background: 'var(--card)', borderRadius: 16, border: '1px solid var(--border)', padding: 20 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, color: 'var(--white)', marginBottom: 4 }}>Target Contacts</div>
              <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 20 }}>Message send karne ke liye contacts import karein.</div>

              <div style={{
                display: 'flex', gap: 15, padding: 20, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--surface)',
                marginBottom: 20, cursor: 'pointer', position: 'relative'
              }}>
                <input type="file" accept=".xlsx, .xls, .csv" onChange={handleFileUpload} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }} />
                <div style={{ width: 48, height: 48, borderRadius: 10, background: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}>&#128196;</div>
                <div style={{ flex: 1 }}>
                  <div style={{ color: 'var(--accent)', fontWeight: 600 }}>{excelData.length > 0 ? 'File Synchronized' : 'Import Contacts'}</div>
                  <div style={{ color: 'var(--muted)', fontSize: 12 }}>{excelData.length > 0 ? `${excelData.length} records ready` : 'Drag & Drop Excel or Click to Browse'}</div>
                </div>
                <div style={{ color: 'var(--accent)', fontSize: 12, alignSelf: 'center' }}>+ Upload</div>
              </div>

              {excelData.length > 0 && (
                <div style={{ marginBottom: 20 }}>
                  <div style={{ display: 'flex', gap: 10, marginBottom: 15 }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 8 }}>PHONE NUMBER COLUMN</label>
                      <select
                        value={phoneColumn}
                        onChange={e => setPhoneColumn(e.target.value)}
                        style={{ width: '100%', padding: '10px', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--white)', fontSize: 13 }}
                      >
                        {headers.map(h => <option key={h} value={h}>{h}</option>)}
                      </select>
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 8 }}>SEND TO</label>
                      <div style={{ fontWeight: 700, color: 'var(--accent)', fontSize: 20 }}>{excelData.length} Users</div>
                    </div>
                  </div>

                  <div style={{ background: 'var(--bg)', borderRadius: 12, border: '1px solid var(--border)', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                      <thead>
                        <tr style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
                          {[...new Set([phoneColumn, ...headers.slice(0, 3)])].filter(Boolean).map(h => (
                            <th key={h} style={{ textAlign: 'left', padding: '10px', color: h === phoneColumn ? 'var(--accent)' : 'var(--muted)', fontWeight: 600 }}>
                              {h} {h === phoneColumn && '📱'}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {excelData.slice(0, 3).map((row, i) => (
                          <tr key={i} style={{ borderBottom: i < 2 ? '1px solid var(--border)' : 'none' }}>
                            {[...new Set([phoneColumn, ...headers.slice(0, 3)])].filter(Boolean).map(h => (
                              <td key={h} style={{ padding: '10px', color: h === phoneColumn ? 'var(--accent)' : 'var(--white)', fontWeight: h === phoneColumn ? 600 : 400 }}>{row[h]}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                <button onClick={() => setStep(1)} style={{ flex: 1, padding: '11px', borderRadius: 10, border: '1px solid var(--border)', background: 'transparent', color: 'var(--muted)', cursor: 'pointer' }}>← Back</button>
                <button disabled={excelData.length === 0} onClick={() => setStep(3)} style={{
                  flex: 2, padding: '11px', borderRadius: 10, border: 'none', cursor: excelData.length > 0 ? 'pointer' : 'not-allowed',
                  background: excelData.length > 0 ? 'linear-gradient(135deg, var(--accent), var(--accent-dim))' : 'var(--border)',
                  color: excelData.length > 0 ? '#000' : 'var(--muted)', fontWeight: 700,
                }}>Next: Configure Message →</button>
              </div>
            </div>
          )}

          {/* Step 3: Message Configuration */}
          {step === 3 && (
            <div style={{ background: 'var(--card)', borderRadius: 16, border: '1px solid var(--border)', padding: 20 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, color: 'var(--white)', marginBottom: 4 }}>Message Configuration</div>
              <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 20 }}>Template select karein aur variables map karein.</div>

              <div style={{ marginBottom: 20 }}>
                <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 8 }}>SELECT TEMPLATE</label>
                <select
                  value={selectedTemplate?.name || ''}
                  onChange={e => setSelectedTemplate(templates.find(t => t.name === e.target.value))}
                  style={{ width: '100%', padding: '12px', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--white)', fontSize: 14 }}
                >
                  <option value="">-- Choose Approved Template --</option>
                  {templates.map(t => <option key={t.name} value={t.name}>{t.name}</option>)}
                </select>
              </div>

              {selectedTemplate && (
                <div className="fade-in">
                  <div style={{ background: 'var(--bg)', padding: 16, borderRadius: 12, border: '1px solid var(--border)', marginBottom: 20 }}>
                    <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 8 }}>BODY TEXT PREVIEW</div>
                    <div style={{ fontSize: 13, color: 'var(--white)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                      {selectedTemplate.components?.find(c => c.type === 'BODY' || c.type === 'body')?.text || 'No body text found'}
                    </div>
                  </div>

                  {selectedTemplate.variables?.length > 0 && (
                    <div style={{ marginBottom: 20 }}>
                      <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 12, fontWeight: 600 }}>MAP VARIABLES</div>
                      {selectedTemplate.variables.map((v, i) => (
                        <div key={i} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 1fr', gap: 10, alignItems: 'center', marginBottom: 12 }}>
                          <div style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 600 }}>{`{{${i + 1}}}`}</div>
                          <select
                            value={variableMapping[i + 1] || ''}
                            onChange={e => setVariableMapping(p => ({ ...p, [i + 1]: e.target.value }))}
                            style={{ padding: '8px', borderRadius: 8, background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--white)', fontSize: 12 }}
                          >
                            <option value="">Column Se Uthao</option>
                            {headers.map(h => <option key={h} value={h}>{h}</option>)}
                          </select>
                          <input
                            disabled={variableMapping[i + 1]}
                            value={params[`var_${i}`] || ''}
                            onChange={e => setParams(p => ({ ...p, [`var_${i}`]: e.target.value }))}
                            placeholder="Or Static Text..."
                            style={{ padding: '8px', borderRadius: 8, background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--white)', fontSize: 12, boxSizing: 'border-box' }}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
                <button onClick={() => setStep(2)} style={{ flex: 1, padding: '11px', borderRadius: 10, border: '1px solid var(--border)', background: 'transparent', color: 'var(--muted)', cursor: 'pointer' }}>← Back</button>
                <button disabled={!selectedTemplate} onClick={() => setStep('confirm')} style={{
                  flex: 2, padding: '11px', borderRadius: 10, border: 'none', cursor: selectedTemplate ? 'pointer' : 'not-allowed',
                  background: selectedTemplate ? 'linear-gradient(135deg, var(--accent), var(--accent-dim))' : 'var(--border)',
                  color: selectedTemplate ? '#000' : 'var(--muted)', fontWeight: 700
                }}>Review Campaign →</button>
              </div>
            </div>
          )}

          {/* Step confirm */}
          {step === 'confirm' && (
            <div style={{ background: 'var(--card)', borderRadius: 16, border: '1px solid var(--border)', padding: 24 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 18, color: 'var(--white)', marginBottom: 20, textAlign: 'center' }}>
                &#128640; Ready to Broadcast?
              </div>
              <div style={{ background: 'var(--surface)', padding: 20, borderRadius: 16, border: '1px solid var(--border)', marginBottom: 24 }}>
                <div style={{ marginBottom: 15, borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>
                  <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 4 }}>CAMPAIGN NAME</div>
                  <div style={{ fontWeight: 600, color: 'var(--white)' }}>{campaignName}</div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 15 }}>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 4 }}>TEMPLATE</div>
                    <div style={{ fontWeight: 600, color: 'var(--white)', fontSize: 13 }}>{selectedTemplate?.name}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 4 }}>RECIPIENTS</div>
                    <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--accent)' }}>{excelData.length}</div>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => setStep(3)} style={{ flex: 1, padding: '12px', borderRadius: 10, border: '1px solid var(--border)', background: 'transparent', color: 'var(--muted)', cursor: 'pointer' }}>← Edit</button>
                <button onClick={executeBroadcast} disabled={sending} style={{ flex: 2, padding: '12px', borderRadius: 10, border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg, var(--accent), var(--accent-dim))', color: '#000', fontWeight: 700 }}>
                  {sending ? '⏳ Sending...' : 'Submit Broadcast'}
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Results */}
          {step === 4 && (
            <div style={{ background: 'var(--card)', borderRadius: 16, border: '1px solid var(--border)', padding: 24 }}>
              <div style={{ textAlign: 'center', marginBottom: 20 }}>
                <div style={{ fontSize: 48 }}>🎉</div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 20, color: 'var(--white)', marginTop: 8 }}>Broadcast Complete!</div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
                <div style={{ padding: 16, borderRadius: 12, background: 'var(--accent-glow)', border: '1px solid var(--accent)', textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--accent)' }}>{counts.success}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Sent Successfully</div>
                </div>
                <div style={{ padding: 16, borderRadius: 12, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--red)' }}>{counts.failed}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Failed</div>
                </div>
              </div>
              <button onClick={() => { setView('history'); setStep(1); setSelectedTemplate(null); setExcelData([]); setVariableMapping({}); setParams({}); setResults([]); }} style={{ width: '100%', padding: '12px', borderRadius: 10, border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg, var(--accent), var(--accent-dim))', color: '#000', fontWeight: 700 }}>
                Done & View Campaigns
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
