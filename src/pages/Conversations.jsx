import { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { sendTextMessage } from '../services/whatsappApi';
import toast from 'react-hot-toast';

export default function Conversations() {
  const { conversations, setConversations } = useApp();
  const [selected, setSelected] = useState(conversations[0] || null);
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [sending, setSending] = useState(false);
  const [filter, setFilter] = useState('all');
  const messagesEndRef = useRef(null);

  const filtered = conversations.filter(c => {
    const matchSearch = c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search);
    const matchFilter = filter === 'all' || c.status === filter;
    return matchSearch && matchFilter;
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selected?.messages]);

  const sendMsg = async () => {
    if (!input.trim() || !selected) return;
    setSending(true);
    const msg = {
      id: `m${Date.now()}`,
      from: 'bot',
      text: input.trim(),
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      type: 'text',
    };
    try {
      await sendTextMessage(selected.phone, input.trim());
      toast.success('Message sent!');
    } catch {
      toast.error('API Error — showing in demo mode');
    }
    setConversations(prev => prev.map(c =>
      c.id === selected.id
        ? { ...c, messages: [...(c.messages || []), msg], lastMsg: msg.text, time: msg.time }
        : c
    ));
    setSelected(prev => ({ ...prev, messages: [...(prev.messages || []), msg] }));
    setInput('');
    setSending(false);
  };

  return (
    <div style={{
      display: 'flex',
      height: '100%',
      width: '100%',      /* ← FIX 1: explicit width */
      overflow: 'hidden',
    }} className="fade-in">

      {/* ── LEFT: Conversation List ── */}
      <div style={{
        width: 280,
        flexShrink: 0,       /* ← never shrink */
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--surface)',
      }}>
        {/* Search + Filters */}
        <div style={{ padding: '14px 12px', borderBottom: '1px solid var(--border)' }}>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="🔍  Search..."
            style={{
              width: '100%', padding: '9px 12px', borderRadius: 10,
              background: 'var(--card)', border: '1px solid var(--border)',
              color: 'var(--text)', fontSize: 13,
            }}
          />
          <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
            {['all', 'active', 'resolved'].map(f => (
              <button key={f} onClick={() => setFilter(f)} style={{
                flex: 1, padding: '5px 0', borderRadius: 8, border: 'none', cursor: 'pointer',
                background: filter === f ? 'var(--accent-glow)' : 'var(--card)',
                color: filter === f ? 'var(--accent)' : 'var(--muted)',
                fontSize: 11, fontWeight: filter === f ? 600 : 400,
                textTransform: 'capitalize',
              }}>{f}</button>
            ))}
          </div>
        </div>

        {/* List */}
        <div style={{ overflowY: 'auto', flex: 1 }}>
          {filtered.map(c => (
            <div key={c.id} onClick={() => setSelected(c)} style={{
              padding: '12px 14px', cursor: 'pointer',
              background: selected?.id === c.id ? 'var(--accent-glow)' : 'transparent',
              borderLeft: `3px solid ${selected?.id === c.id ? 'var(--accent)' : 'transparent'}`,
              borderBottom: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', gap: 12,
              transition: 'background 0.15s',
            }}>
              <div style={{
                width: 42, height: 42, borderRadius: '50%', flexShrink: 0,
                background: 'linear-gradient(135deg, rgba(37,211,102,0.2), rgba(59,130,246,0.2))',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: 'var(--font-display)', fontWeight: 800, color: 'var(--accent)', fontSize: 16,
              }}>{c.name[0]}</div>
              <div style={{ flex: 1, minWidth: 0 }}>   {/* ← FIX 2: minWidth:0 for text truncation */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                  <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--white)' }}>{c.name}</span>
                  <span style={{ fontSize: 10, color: 'var(--muted)', flexShrink: 0 }}>{c.time}</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {c.lastMsg}
                </div>
              </div>
              {c.unread > 0 && (
                <div style={{
                  width: 20, height: 20, borderRadius: '50%', flexShrink: 0,
                  background: 'var(--accent)', color: '#000',
                  fontSize: 10, fontWeight: 700,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>{c.unread}</div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ── RIGHT: Chat Window ── */}
      {selected ? (
        <div style={{
          flex: 1,
          minWidth: 0,         /* ← FIX 3: THE KEY FIX — prevents flex overflow blank space */
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}>
          {/* Chat Header */}
          <div style={{
            padding: '12px 20px',
            borderBottom: '1px solid var(--border)',
            background: 'var(--surface)',
            display: 'flex', alignItems: 'center', gap: 14,
            flexShrink: 0,
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: '50%', flexShrink: 0,
              background: 'linear-gradient(135deg, rgba(37,211,102,0.2), rgba(59,130,246,0.2))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-display)', fontWeight: 800, color: 'var(--accent)', fontSize: 16,
            }}>{selected.name[0]}</div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, color: 'var(--white)', fontSize: 15 }}>{selected.name}</div>
              <div style={{ fontSize: 12, color: 'var(--accent)' }}>● {selected.phone}</div>
            </div>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, flexShrink: 0 }}>
              {[
                { label: '📋 Send Template', color: 'var(--muted)' },
                { label: '✅ Resolve', color: 'var(--accent)' },
                { label: '🔒 Block', color: 'var(--muted)' },
              ].map((btn, i) => (
                <button key={i} onClick={() => {
                  if (i === 0) toast('Template modal — connect to your approved templates!');
                  if (i === 1) {
                    setConversations(p => p.map(c => c.id === selected.id ? { ...c, status: 'resolved' } : c));
                    setSelected(s => ({ ...s, status: 'resolved' }));
                    toast.success('Resolved!');
                  }
                }} style={{
                  padding: '6px 14px', borderRadius: 8, cursor: 'pointer', fontSize: 12,
                  border: '1px solid var(--border)',
                  background: i === 1 ? 'var(--accent-glow)' : 'transparent',
                  color: btn.color,
                  whiteSpace: 'nowrap',
                }}>{btn.label}</button>
              ))}
            </div>
          </div>

          {/* Messages */}
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '20px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}>
            {(selected.messages || []).map(m => {
              // FIX 4: 'bot' = outgoing (sent by us) → RIGHT side
              //         others = incoming (from customer) → LEFT side
              const isOutgoing = m.from === 'bot';
              return (
                <div key={m.id} style={{
                  display: 'flex',
                  justifyContent: isOutgoing ? 'flex-end' : 'flex-start',
                }}>
                  <div style={{
                    maxWidth: '60%',
                    minWidth: 80,
                    padding: '10px 14px',
                    fontSize: 13,
                    lineHeight: 1.6,
                    borderRadius: isOutgoing ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
                    background: isOutgoing
                      ? 'linear-gradient(135deg, var(--blue), #6366f1)'
                      : m.type === 'template'
                        ? 'rgba(37,211,102,0.1)'
                        : 'var(--card)',
                    border: m.type === 'template'
                      ? '1px solid rgba(37,211,102,0.3)'
                      : '1px solid var(--border)',
                    wordBreak: 'break-word',
                  }}>
                    {m.type === 'template' && (
                      <div style={{
                        fontSize: 10, color: 'var(--accent)', fontWeight: 700,
                        marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5,
                      }}>📋 Template Message</div>
                    )}
                    <div style={{ color: 'var(--text)' }}>{m.text}</div>
                    <div style={{
                      fontSize: 10, color: 'var(--muted)',
                      marginTop: 5, textAlign: 'right',
                    }}>
                      {m.time} {isOutgoing ? '✓✓' : ''}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div style={{
            padding: '12px 16px',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            gap: 10,
            flexShrink: 0,
            background: 'var(--surface)',
          }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMsg()}
              placeholder="Message likhein... (Enter to send)"
              style={{
                flex: 1,
                minWidth: 0,       /* ← FIX 5: input bhi shrink ho sake */
                padding: '11px 16px',
                borderRadius: 12,
                background: 'var(--card)',
                border: '1px solid var(--border)',
                color: 'var(--text)',
                fontSize: 13,
              }}
            />
            <button
              onClick={sendMsg}
              disabled={sending || !input.trim()}
              style={{
                padding: '11px 22px', borderRadius: 12, border: 'none', cursor: 'pointer',
                flexShrink: 0,
                background: input.trim()
                  ? 'linear-gradient(135deg, var(--accent), var(--accent-dim))'
                  : 'var(--border)',
                color: input.trim() ? '#000' : 'var(--muted)',
                fontWeight: 700, fontSize: 13,
                transition: 'all 0.2s',
              }}
            >{sending ? '...' : 'Send ▶'}</button>
          </div>
        </div>
      ) : (
        <div style={{
          flex: 1,
          minWidth: 0,       /* ← FIX 6: empty state bhi fix */
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          gap: 12,
          color: 'var(--muted)',
        }}>
          <div style={{ fontSize: 48 }}>💬</div>
          <div>Ek conversation select karo</div>
        </div>
      )}
    </div>
  );
}