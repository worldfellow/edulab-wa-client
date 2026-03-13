import { useState } from 'react';
import toast from 'react-hot-toast';

const NODE_TYPES = [
  { type: 'welcome', icon: '👋', label: 'Welcome', color: 'var(--accent)', desc: 'Bot start hone par pehla message' },
  { type: 'text', icon: '💬', label: 'Send Text', color: 'var(--blue)', desc: 'Plain text message bhejo' },
  { type: 'template', icon: '📋', label: 'Template', color: 'var(--purple)', desc: 'Approved template bhejo' },
  { type: 'button', icon: '🔘', label: 'Buttons', color: 'var(--orange)', desc: 'Quick reply buttons dikhao' },
  { type: 'condition', icon: '🔀', label: 'Condition', color: 'var(--yellow)', desc: 'User ke reply se split karo' },
  { type: 'api', icon: '🔗', label: 'API Call', color: 'var(--red)', desc: 'Backend se data fetch karo' },
  { type: 'end', icon: '✅', label: 'End Flow', color: 'var(--muted)', desc: 'Conversation close karo' },
];

const FLOWS = [
  { id: 'f1', name: 'Lecture Reschedule Flow', nodes: 4, status: 'active' },
  { id: 'f2', name: 'Exam Form Reminder', nodes: 3, status: 'draft' },
  { id: 'f3', name: 'Assignment Submit Confirm', nodes: 5, status: 'active' },
];

export default function BotBuilder() {
  const [activeFlow, setActiveFlow] = useState(null);
  const [canvas, setCanvas] = useState([
    { id: 'n1', type: 'welcome', x: 80, y: 60, label: 'Start', config: { message: 'Namaste! Main aapki kaise help kar sakta hoon?' } },
    { id: 'n2', type: 'button', x: 80, y: 200, label: 'Main Menu', config: { body: 'Option chuniye:', buttons: ['Lecture Info', 'Assignment', 'Help'] } },
    { id: 'n3', type: 'condition', x: 80, y: 340, label: 'User Choice', config: {} },
    { id: 'n4', type: 'template', x: 80, y: 480, label: 'Send Template', config: { template: 'lecture_reschedule' } },
  ]);
  const [selectedNode, setSelectedNode] = useState(null);
  const [dragging, setDragging] = useState(null);

  const addNode = (nodeType) => {
    const newNode = {
      id: `n${Date.now()}`,
      type: nodeType.type,
      x: 80 + Math.random() * 200,
      y: 80 + canvas.length * 120,
      label: nodeType.label,
      config: {},
    };
    setCanvas(p => [...p, newNode]);
    toast.success(`${nodeType.label} node added!`);
  };

  const nodeColor = (type) => NODE_TYPES.find(n => n.type === type)?.color || 'var(--muted)';
  const nodeIcon = (type) => NODE_TYPES.find(n => n.type === type)?.icon || '⬜';

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }} className="fade-in">

      {/* Left: Flows list */}
      <div style={{ width: 220, borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: 'var(--surface)', flexShrink: 0 }}>
        <div style={{ padding: '16px 14px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14, color: 'var(--white)', marginBottom: 10 }}>Bot Flows</div>
          <button onClick={() => toast('New flow — naam dalo!')} style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px dashed var(--border)', background: 'transparent', color: 'var(--muted)', cursor: 'pointer', fontSize: 12 }}>+ New Flow</button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: 8 }}>
          {FLOWS.map(f => (
            <div key={f.id} onClick={() => setActiveFlow(f)} style={{
              padding: '10px 12px', borderRadius: 10, cursor: 'pointer', marginBottom: 4,
              background: activeFlow?.id === f.id ? 'var(--accent-glow)' : 'transparent',
              border: `1px solid ${activeFlow?.id === f.id ? 'var(--accent)' : 'var(--border)'}`,
            }}>
              <div style={{ fontWeight: 600, fontSize: 12, color: 'var(--white)', marginBottom: 4 }}>{f.name}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--muted)' }}>
                <span>{f.nodes} nodes</span>
                <span style={{ color: f.status === 'active' ? 'var(--accent)' : 'var(--yellow)' }}>● {f.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Center: Canvas */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', background: 'radial-gradient(circle at 50% 50%, var(--card) 0%, var(--bg) 100%)' }}>
        {/* Grid dots */}
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(var(--border) 1px, transparent 1px)', backgroundSize: '28px 28px', opacity: 0.5 }} />

        {/* Toolbar */}
        <div style={{ position: 'absolute', top: 14, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 8, zIndex: 10, background: 'var(--surface)', padding: '8px 14px', borderRadius: 12, border: '1px solid var(--border)' }}>
          {['▶ Run', '💾 Save', '🗑 Clear'].map((btn, i) => (
            <button key={i} onClick={() => toast(btn.split(' ')[1] + '!')} style={{ padding: '6px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', background: i === 0 ? 'var(--accent-glow)' : 'transparent', color: i === 0 ? 'var(--accent)' : 'var(--muted)', fontSize: 12, fontWeight: i === 0 ? 600 : 400 }}>{btn}</button>
          ))}
        </div>

        {/* Connection lines (visual) */}
        <svg style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          {canvas.slice(0, -1).map((node, i) => {
            const next = canvas[i + 1];
            return (
              <g key={node.id}>
                <line x1={node.x + 90} y1={node.y + 30} x2={next.x + 90} y2={next.y + 10} stroke="var(--border)" strokeWidth="1.5" strokeDasharray="4,4" />
                <circle cx={next.x + 90} cy={next.y + 10} r="3" fill="var(--accent)" />
              </g>
            );
          })}
        </svg>

        {/* Nodes */}
        {canvas.map(node => (
          <div key={node.id} onClick={() => setSelectedNode(node)} style={{
            position: 'absolute', left: node.x, top: node.y,
            width: 180, padding: '10px 14px', borderRadius: 12,
            background: 'var(--card)',
            border: `1.5px solid ${selectedNode?.id === node.id ? nodeColor(node.type) : 'var(--border)'}`,
            cursor: 'pointer', userSelect: 'none',
            boxShadow: selectedNode?.id === node.id ? `0 4px 20px ${nodeColor(node.type)}33` : 'none',
            transition: 'all 0.2s',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span style={{ fontSize: 16 }}>{nodeIcon(node.type)}</span>
              <span style={{ fontWeight: 600, fontSize: 12, color: nodeColor(node.type) }}>{node.label}</span>
            </div>
            {node.config?.message && <div style={{ fontSize: 11, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{node.config.message}</div>}
            {node.config?.buttons && <div style={{ fontSize: 11, color: 'var(--muted)' }}>{node.config.buttons.length} buttons</div>}
            {node.config?.template && <div style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'monospace' }}>{node.config.template}</div>}
            <div style={{ position: 'absolute', bottom: -6, left: '50%', transform: 'translateX(-50%)', width: 10, height: 10, borderRadius: '50%', background: nodeColor(node.type), border: '2px solid var(--bg)' }} />
          </div>
        ))}
      </div>

      {/* Right: Node palette + config */}
      <div style={{ width: 220, borderLeft: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
        <div style={{ padding: '16px 14px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 13, color: 'var(--white)', marginBottom: 10 }}>Node Types</div>
          {NODE_TYPES.map(n => (
            <div key={n.type} onClick={() => addNode(n)} style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px',
              borderRadius: 8, cursor: 'pointer', marginBottom: 4,
              border: '1px solid var(--border)',
              transition: 'all 0.15s',
            }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--card)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              <span style={{ fontSize: 14 }}>{n.icon}</span>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: n.color }}>{n.label}</div>
                <div style={{ fontSize: 10, color: 'var(--muted)' }}>{n.desc}</div>
              </div>
            </div>
          ))}
        </div>

        {selectedNode && (
          <div style={{ padding: 14, flex: 1, overflowY: 'auto' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 13, color: 'var(--white)', marginBottom: 10 }}>
              ⚙️ {selectedNode.label}
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.8 }}>
              {NODE_TYPES.find(n => n.type === selectedNode.type)?.desc}
            </div>
            <button onClick={() => { setCanvas(p => p.filter(n => n.id !== selectedNode.id)); setSelectedNode(null); }} style={{ marginTop: 14, width: '100%', padding: '8px', borderRadius: 8, border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.1)', color: 'var(--red)', cursor: 'pointer', fontSize: 12 }}>
              🗑 Delete Node
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
