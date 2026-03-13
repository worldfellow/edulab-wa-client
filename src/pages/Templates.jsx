import { useState, useEffect } from 'react';
import { createTemplate, deleteTemplate, fetchTemplates as getTemplates, syncTemplatesFromMeta, sendTemplateMessage } from '../services/whatsappApi';
import { useApp } from '../context/AppContext';
import toast from 'react-hot-toast';


const NewTemplateModal = ({ onClose, onRefresh, credentials }) => {
  const [form, setForm] = useState({
    name: '', category: 'UTILITY', language: 'en', body: '',
    headerType: 'NONE', // NONE, TEXT, MEDIA
    headerText: '',
    headerFormat: 'IMAGE', // IMAGE, VIDEO, DOCUMENT, LOCATION
    headerMediaUrl: '',
    footer: '', tenant: '',
    buttons: [],
    addSecurityRecommendation: false,
    addExpirationTime: false,
    expirationMinutes: 10
  });
  const [bodyVariables, setBodyVariables] = useState([]);
  const [bodyExamples, setBodyExamples] = useState({});
  const [saving, setSaving] = useState(false);
  const [cursorPos, setCursorPos] = useState(0);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const parseWhatsAppMarkdown = (text) => {
    if (!text) return '';
    let html = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br/>');

    // Bold: *text*
    html = html.replace(/\*(.*?)\*/g, '<b>$1</b>');
    // Italic: _text_
    html = html.replace(/_(.*?)_/g, '<i>$1</i>');
    // Strikethrough: ~text~
    html = html.replace(/~(.*?)~/g, '<strike>$1</strike>');
    // Monospace: ```text```
    html = html.replace(/```(.*?)```/g, '<code>$1</code>');

    return html;
  };

  const handleInsertEmoji = (emoji) => {
    const textarea = document.getElementById('template-body-textarea');
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = form.body;

    const newText = text.substring(0, start) + emoji + text.substring(end);
    setForm(p => ({ ...p, body: newText }));
    setShowEmojiPicker(false);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + emoji.length, start + emoji.length);
    }, 0);
  };

  const handleInsertVariable = () => {
    const textarea = document.getElementById('template-body-textarea');
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = form.body;

    // Find all existing variables like {{1}}, {{2}}
    const matches = text.match(/\{\{(\d+)\}\}/g) || [];
    const indices = matches.map(m => parseInt(m.replace(/\D/g, '')));
    const nextIndex = indices.length > 0 ? Math.max(...indices) + 1 : 1;

    const varText = `{{${nextIndex}}}`;
    const newText = text.substring(0, start) + varText + text.substring(end);

    setForm(p => ({ ...p, body: newText }));
    
    // Focus back and move cursor
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + varText.length, start + varText.length);
    }, 0);
  };

  const handleApplyFormat = (formatChar) => {
    const textarea = document.getElementById('template-body-textarea');
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = form.body;
    const selectedText = text.substring(start, end);
    
    let formattedText, newCursorPos;
    if (selectedText) {
      formattedText = `${formatChar}${selectedText}${formatChar}`;
      newCursorPos = start + formattedText.length;
    } else {
      // If no selection, insert characters and put cursor in middle
      formattedText = `${formatChar}${formatChar}`;
      newCursorPos = start + formatChar.length;
    }

    const newBody = text.substring(0, start) + formattedText + text.substring(end);
    setForm(p => ({ ...p, body: newBody }));
    
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  // Extract variables like {{1}} from body text
  useEffect(() => {
    const matches = form.body.match(/\{\{(\d+)\}\}/g) || [];
    const uniqueVars = [...new Set(matches.map(m => m.replace(/\D/g, '')))].sort((a, b) => a - b);
    setBodyVariables(uniqueVars);
  }, [form.body]);

  const handleSave = async () => {
    if (!form.name || (form.category !== 'AUTHENTICATION' && !form.body)) { toast.error('Name and body are required for this template type!'); return; }


    // Fetch Meta credentials from App Context
    const { token, businessId } = credentials;

    if (!businessId || !token) {
      toast.error('Please sync once or configure Business ID & Token to create templates directly in Meta!');
      return;
    }

    setSaving(true);

    const bodyComponent = { type: 'BODY', text: form.body };
    // Add examples if variables exist
    if (bodyVariables.length > 0) {
      const exampleValues = bodyVariables.map(v => bodyExamples[v] || `Val_${v}`);
      bodyComponent.example = { body_text: [exampleValues] }; // Meta expects array of arrays
    }

    let headerComponent = null;
    if (form.headerType === 'TEXT' && form.headerText) {
      headerComponent = { type: 'HEADER', format: 'TEXT', text: form.headerText };
    } else if (form.headerType === 'MEDIA') {
      headerComponent = {
        type: 'HEADER',
        format: form.headerFormat,
        example: { header_handle: [form.headerMediaUrl || 'https://www.example.com/media.jpg'] }
      };
    }

    let payloadComponents = [];
    
    if (form.category === 'AUTHENTICATION') {
      const authFooter = form.addExpirationTime 
        ? { type: 'FOOTER', code_expiration_minutes: form.expirationMinutes || 10 } 
        : { type: 'FOOTER', text: ' ' };

      payloadComponents = [
        { type: 'BODY', add_security_recommendation: form.addSecurityRecommendation },
        authFooter,
        { 
          type: 'BUTTONS', 
          buttons: [{ type: 'OTP', otp_type: 'COPY_CODE', text: 'Copy code' }] 
        }
      ];
    } else {
      payloadComponents = [
        ...(headerComponent ? [headerComponent] : []),
        bodyComponent,
        ...(form.footer ? [{ type: 'FOOTER', text: form.footer }] : []),
        ...(form.buttons.length > 0 ? [{ type: 'BUTTONS', buttons: form.buttons }] : []),
      ];
    }

    const payload = {
      name: form.name.toLowerCase().replace(/\s+/g, '_'),
      category: form.category,
      language: form.language,
      tenant: form.tenant || 'default',
      components: payloadComponents
    };
    try {
      await createTemplate(payload, businessId, token);
      toast.success('Template verified directly in Meta and saved in DB!');
      onRefresh();
      onClose();
    } catch (err) {
      toast.error('API Error saving template: ' + (err.response?.data?.error || err.message));
      setSaving(false);
    }
  };

  const fieldStyle = {
    width: '100%', padding: '10px 14px', borderRadius: 10,
    background: 'var(--bg)', border: '1px solid var(--border)',
    color: 'var(--text)', fontSize: 13, boxSizing: 'border-box',
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}
      onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        background: 'var(--surface)', borderRadius: 18, padding: 28,
        border: '1px solid var(--border)', width: 1000, maxWidth: '94vw',
        maxHeight: '90vh', overflowY: 'auto',
        animation: 'fadeIn 0.2s ease',
        display: 'grid', gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 1fr)', gap: 32,
      }}>
        {/* Left Form */}
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18, color: 'var(--white)', marginBottom: 6 }}>Create New Template</div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 22 }}>Submit a new message template via Meta WhatsApp Cloud API for approval</div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
          <div>
            <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Template Name *</label>
            <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="order_confirmed" style={fieldStyle} />
          </div>
          <div>
            <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Category *</label>
            <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} style={fieldStyle}>
              <option value="UTILITY">Utility</option>
              <option value="MARKETING">Marketing</option>
              <option value="AUTHENTICATION">Authentication</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Language</label>
            <select value={form.language} onChange={e => setForm(p => ({ ...p, language: e.target.value }))} style={fieldStyle}>
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="en_IN">English (India)</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Tenant *</label>
            <input value={form.tenant} onChange={e => setForm(p => ({ ...p, tenant: e.target.value }))} placeholder="e.g. default, school_abc" style={fieldStyle} />
          </div>
          {form.category !== 'AUTHENTICATION' && (
          <div style={{ gridColumn: '1 / -1', background: 'var(--bg)', padding: 14, borderRadius: 12, border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: form.headerType !== 'NONE' ? 12 : 0 }}>
              <label style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.5, flexShrink: 0 }}>Header Type</label>
              <select value={form.headerType} onChange={e => setForm(p => ({ ...p, headerType: e.target.value }))} style={{ ...fieldStyle, width: 140, padding: '6px 10px' }}>
                <option value="NONE">None</option>
                <option value="TEXT">Text</option>
                <option value="MEDIA">Media</option>
              </select>
            </div>

            {form.headerType === 'TEXT' && (
              <input value={form.headerText} onChange={e => setForm(p => ({ ...p, headerText: e.target.value }))} placeholder="Header text..." style={fieldStyle} />
            )}

            {form.headerType === 'MEDIA' && (
              <div>
                <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  {['IMAGE', 'VIDEO', 'DOCUMENT', 'LOCATION'].map(type => (
                    <button key={type} onClick={() => setForm(p => ({ ...p, headerFormat: type }))} style={{
                      flex: 1, padding: '10px', borderRadius: 8, border: `1px solid ${form.headerFormat === type ? 'var(--accent)' : 'var(--border)'}`,
                      background: form.headerFormat === type ? 'var(--accent-glow)' : 'var(--card)', color: form.headerFormat === type ? 'var(--accent)' : 'var(--muted)',
                      cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 12
                    }}>
                      {type === 'IMAGE' && '📷'}
                      {type === 'VIDEO' && '▶️'}
                      {type === 'DOCUMENT' && '📄'}
                      {type === 'LOCATION' && '📍'}
                      <span style={{ textTransform: 'capitalize' }}>{type.toLowerCase()}</span>
                    </button>
                  ))}
                </div>
                {form.headerFormat !== 'LOCATION' && (
                  <div>
                    <label style={{ fontSize: 10, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>Example Media URL (Required by Meta for approval)</label>
                    <input value={form.headerMediaUrl} onChange={e => setForm(p => ({ ...p, headerMediaUrl: e.target.value }))} placeholder={`https://example.com/sample.${form.headerFormat === 'VIDEO' ? 'mp4' : form.headerFormat === 'DOCUMENT' ? 'pdf' : 'jpg'}`} style={fieldStyle} />
                  </div>
                )}
              </div>
            )}
          </div>
          )}
        </div>

        {form.category === 'AUTHENTICATION' && (
          <div style={{ background: 'var(--card)', borderRadius: 12, border: '1px solid var(--border)', padding: 18, marginBottom: 20 }}>
             <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--white)', marginBottom: 4 }}>Code Delivery</div>
             <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 16 }}>Choose how customers send the code from WhatsApp to your app.</div>
             
             <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
               <input type="radio" checked readOnly style={{ accentColor: 'var(--accent)' }}/>
               <span style={{ fontSize: 13, color: 'var(--white)', fontWeight: 600 }}>Copy Code</span>
             </div>
             <div style={{ fontSize: 11, color: 'var(--muted)', paddingLeft: 22, marginBottom: 24 }}>Basic authentication with quick setup. Your customers copy and paste the code into your app.</div>

             <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--white)', marginBottom: 4 }}>Message Content</div>
             <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 16 }}>Content for authentication message template can't be edited.</div>
             
             <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
               <input type="checkbox" checked={form.addSecurityRecommendation} onChange={(e) => setForm(p => ({ ...p, addSecurityRecommendation: e.target.checked }))} style={{ accentColor: 'var(--accent)' }} />
               <span style={{ fontSize: 13, color: 'var(--white)' }}>Add security recommendation</span>
             </div>
             <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: form.addExpirationTime ? 12 : 24 }}>
               <input type="checkbox" checked={form.addExpirationTime} onChange={(e) => setForm(p => ({ ...p, addExpirationTime: e.target.checked }))} style={{ accentColor: 'var(--accent)' }} />
               <span style={{ fontSize: 13, color: 'var(--white)' }}>Add expiry time for the code</span>
             </div>

             {form.addExpirationTime && (
               <div style={{ marginBottom: 24, paddingLeft: 22 }}>
                  <label style={{ fontSize: 10, color: 'var(--muted)', display: 'block', marginBottom: 6 }}>Expiration Minutes (1-90)</label>
                  <input type="number" min="1" max="90" value={form.expirationMinutes} onChange={e => setForm(p => ({ ...p, expirationMinutes: parseInt(e.target.value) || 10 }))} style={{ ...fieldStyle, width: 80, padding: '4px 8px' }} />
               </div>
             )}

             <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: 14 }}>
               <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--white)', marginBottom: 10 }}>Copy Code</div>
               <label style={{ fontSize: 10, color: 'var(--muted)', display: 'block', marginBottom: 4, textTransform: 'uppercase' }}>Button Text</label>
               <input value="Copy code" readOnly style={{ ...fieldStyle, background: 'var(--surface)', color: 'var(--muted)' }} />
             </div>
          </div>
        )}

        {form.category !== 'AUTHENTICATION' && (
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Message Body * <span style={{ color: 'var(--accent)', fontWeight: 400 }}>— variables: {'{{1}}'}, {'{{2}}'}</span></label>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2, background: 'var(--card)', border: '1px solid var(--border)', borderBottom: 'none', borderRadius: '10px 10px 0 0', padding: '4px 10px', position: 'relative' }}>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <div style={{ position: 'relative' }}>
                  <button 
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    title="Emoji" 
                    style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 18, padding: '4px', borderRadius: '4px', display: 'flex' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--surface)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'none'}
                  >
                    😊
                  </button>
                  {showEmojiPicker && (
                    <div style={{ position: 'absolute', bottom: '100%', left: 0, marginBottom: 8, background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, boxShadow: '0 4px 20px rgba(0,0,0,0.4)', padding: 8, display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 4, zIndex: 10, width: 200, maxHeight: 200, overflowY: 'auto' }}>
                      {['😊', '😂', '🔥', '👍', '🙏', '💯', '🚀', '❤️', '✨', '🎉', '💡', '✅', '❌', '⚠️', '📍', '📞', '📅', '💬', '👋', '🔔', '📢', '🎁', '🛒', '📦'].map(e => (
                        <button key={e} onClick={() => handleInsertEmoji(e)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, padding: 4, borderRadius: 4 }} onMouseEnter={ev => ev.currentTarget.style.background = 'var(--surface)'} onMouseLeave={ev => ev.currentTarget.style.background = 'none'}>{e}</button>
                      ))}
                    </div>
                  )}
                </div>
                <button onClick={() => handleApplyFormat('*')} title="Bold" style={{ background: 'none', border: 'none', color: 'var(--text)', cursor: 'pointer', fontSize: 16, fontWeight: 800, padding: '2px 6px', borderRadius: '4px' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--surface)'} onMouseLeave={e => e.currentTarget.style.background = 'none'}>B</button>
                <button onClick={() => handleApplyFormat('_')} title="Italic" style={{ background: 'none', border: 'none', color: 'var(--text)', cursor: 'pointer', fontSize: 16, fontStyle: 'italic', padding: '2px 6px', borderRadius: '4px' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--surface)'} onMouseLeave={e => e.currentTarget.style.background = 'none'}>I</button>
                <button onClick={() => handleApplyFormat('~')} title="Strikethrough" style={{ background: 'none', border: 'none', color: 'var(--text)', cursor: 'pointer', fontSize: 16, textDecoration: 'line-through', padding: '2px 6px', borderRadius: '4px' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--surface)'} onMouseLeave={e => e.currentTarget.style.background = 'none'}>S</button>
                <button onClick={() => handleApplyFormat('```')} title="Monospace" style={{ background: 'none', border: 'none', color: 'var(--text)', cursor: 'pointer', fontSize: 16, fontFamily: 'monospace', padding: '2px 6px', borderRadius: '4px' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--surface)'} onMouseLeave={e => e.currentTarget.style.background = 'none'}>{'<>'}</button>
              </div>
              <button 
                onClick={handleInsertVariable}
                style={{ background: 'none', border: 'none', color: 'var(--blue)', fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: '4px 8px', borderRadius: '4px' }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(59,130,246,0.1)'}
                onMouseLeave={e => e.currentTarget.style.background = 'none'}
              >
                + Add Variable
              </button>
            </div>
            <textarea 
              id="template-body-textarea"
              value={form.body} 
              onChange={e => setForm(p => ({ ...p, body: e.target.value }))}
              placeholder="Hello {{1}}! Your order {{2}} has been confirmed. Delivery: {{3}}"
              rows={4} 
              style={{ ...fieldStyle, resize: 'vertical', borderRadius: '0 0 10px 10px' }} 
            />
            
            {bodyVariables.length > 0 && (
              <div style={{ marginTop: 16, padding: 14, background: 'rgba(56, 189, 248, 0.05)', borderRadius: 10, border: '1px solid rgba(56, 189, 248, 0.2)' }}>
                <div style={{ fontSize: 12, color: 'var(--accent)', marginBottom: 10, fontWeight: 600 }}>Please provide example values for variables (Required by Meta)</div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {bodyVariables.map(v => (
                    <div key={v} style={{ flex: '1 1 calc(50% - 10px)', minWidth: 150 }}>
                      <label style={{ fontSize: 10, color: 'var(--text)', display: 'block', marginBottom: 4 }}>Example for {'{{'}{v}{'}}'}</label>
                      <input
                        value={bodyExamples[v] || ''}
                        onChange={e => setBodyExamples(p => ({ ...p, [v]: e.target.value }))}
                        placeholder={`e.g. John, 10-Mar-2026`}
                        style={{ ...fieldStyle, padding: '6px 10px', fontSize: 12 }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {form.category !== 'AUTHENTICATION' && (
          <div style={{ marginBottom: 22 }}>
            <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Footer (Optional)</label>
            <input value={form.footer} onChange={e => setForm(p => ({ ...p, footer: e.target.value }))} placeholder="Reply STOP to unsubscribe" style={fieldStyle} />
          </div>
        )}

        {form.category !== 'AUTHENTICATION' && (
          <div style={{ marginBottom: 26, background: 'var(--bg)', padding: 14, paddingBottom: 6, borderRadius: 12, border: '1px solid var(--border)' }}>
            <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 }}>Action Buttons (Optional, max 3)</label>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
              {form.buttons.map((btn, idx) => (
                <div key={idx} style={{ display: 'flex', gap: 10, alignItems: 'center', background: 'var(--card)', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border)' }}>
                  <span style={{ fontSize: 16 }}>{btn.type === 'QUICK_REPLY' ? '↩️' : btn.type === 'URL' ? '🔗' : '📞'}</span>
                  <span style={{ fontSize: 11, color: 'var(--muted)', width: 60 }}>{btn.type.replace('_', ' ')}</span>
                  
                  <input value={btn.text} onChange={e => {
                    const newBtns = [...form.buttons]; newBtns[idx].text = e.target.value; setForm(p => ({ ...p, buttons: newBtns }));
                  }} placeholder="Button Text" style={{ ...fieldStyle, flex: 1, padding: '6px 10px' }} />

                  {btn.type === 'URL' && (
                    <input value={btn.url} onChange={e => {
                      const newBtns = [...form.buttons]; newBtns[idx].url = e.target.value; setForm(p => ({ ...p, buttons: newBtns }));
                    }} placeholder="https://..." style={{ ...fieldStyle, flex: 1.5, padding: '6px 10px' }} />
                  )}

                  {btn.type === 'PHONE_NUMBER' && (
                    <input value={btn.phone_number} onChange={e => {
                      const newBtns = [...form.buttons]; newBtns[idx].phone_number = e.target.value; setForm(p => ({ ...p, buttons: newBtns }));
                    }} placeholder="+123456789" style={{ ...fieldStyle, flex: 1, padding: '6px 10px' }} />
                  )}

                  <button onClick={() => setForm(p => ({ ...p, buttons: p.buttons.filter((_, i) => i !== idx) }))} style={{ border: 'none', background: 'transparent', color: 'var(--red)', cursor: 'pointer', padding: 4, display: 'flex' }}>✖</button>
                </div>
              ))}
            </div>

            {form.buttons.length < 3 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button disabled={form.buttons.filter(b => b.type === 'QUICK_REPLY').length >= 3} onClick={() => setForm(p => ({ ...p, buttons: [...p.buttons, { type: 'QUICK_REPLY', text: '' }] }))} style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--card)', color: 'var(--text)', fontSize: 11, cursor: 'pointer' }}>+ Quick Reply</button>
                <button disabled={form.buttons.filter(b => b.type === 'URL').length >= 2} onClick={() => setForm(p => ({ ...p, buttons: [...p.buttons, { type: 'URL', text: 'Visit Website', url: '' }] }))} style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--card)', color: 'var(--text)', fontSize: 11, cursor: 'pointer' }}>+ URL Button</button>
                <button disabled={form.buttons.filter(b => b.type === 'PHONE_NUMBER').length >= 1} onClick={() => setForm(p => ({ ...p, buttons: [...p.buttons, { type: 'PHONE_NUMBER', text: 'Call Us', phone_number: '' }] }))} style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--card)', color: 'var(--text)', fontSize: 11, cursor: 'pointer' }}>+ Phone Button</button>
              </div>
            )}
          </div>
        )}

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 20 }}>
            <button onClick={onClose} style={{ padding: '10px 20px', borderRadius: 10, border: '1px solid var(--border)', background: 'transparent', color: 'var(--muted)', cursor: 'pointer' }}>Cancel</button>
            <button onClick={handleSave} disabled={saving} style={{
              padding: '10px 22px', borderRadius: 10, border: 'none', cursor: 'pointer',
              background: 'linear-gradient(135deg, var(--accent), var(--accent-dim))',
              color: '#000', fontWeight: 700, opacity: saving ? 0.7 : 1,
            }}>{saving ? 'Submitting...' : '🚀 Submit for Approval'}</button>
          </div>
        </div>

        {/* Right Side: Live WhatsApp Preview */}
        <div style={{ background: 'var(--bg)', borderRadius: 20, padding: 24, border: '1px solid var(--border)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 16, textAlign: 'center', textTransform: 'uppercase', letterSpacing: 1 }}>Live Preview</div>

          <div style={{
            maxWidth: 280, margin: '0 auto', background: 'var(--surface)',
            borderRadius: '0 15px 15px 15px', padding: '12px', border: '1px solid var(--border)',
            position: 'relative', boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
          }}>
            {/* Header Media / Text */}
            {form.headerType === 'MEDIA' && form.headerFormat !== 'NONE' && (
              <div style={{ width: '100%', height: 120, background: 'var(--bg)', borderRadius: 8, marginBottom: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', border: '1px dashed var(--border)' }}>
                {form.headerMediaUrl && form.headerFormat === 'IMAGE' ? (
                  <img src={form.headerMediaUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="Header" />
                ) : (
                  <div style={{ fontSize: 11, color: 'var(--muted)', textAlign: 'center', padding: 10 }}>{form.headerFormat} Placeholder</div>
                )}
              </div>
            )}
            {form.headerType === 'TEXT' && form.headerText && (
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--white)', marginBottom: 6 }}>{form.headerText}</div>
            )}

            {/* Body Text */}
            <div 
              style={{ fontSize: 14, color: 'var(--white)', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}
              dangerouslySetInnerHTML={{ __html: form.category === 'AUTHENTICATION' ? parseWhatsAppMarkdown('123456 is your verification code.') : parseWhatsAppMarkdown(form.body || 'Message body template...') }}
            />

            {/* Footer Text */}
            {form.category === 'AUTHENTICATION' ? (
              form.addExpirationTime && <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 8 }}>This code expires in {form.expirationMinutes} minutes.</div>
            ) : form.footer && (
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 8 }}>{form.footer}</div>
            )}

            <div style={{ fontSize: 10, color: 'var(--muted)', textAlign: 'right', marginTop: 4 }}>
              {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
            
            {/* Buttons UI */}
            {form.category === 'AUTHENTICATION' ? (
              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ 
                  padding: '8px', textAlign: 'center', borderTop: '1px solid var(--border)', 
                  color: 'var(--accent)', fontSize: 13, fontWeight: 600, display: 'flex', justifyContent: 'center', gap: 6, alignItems: 'center'
                }}>
                  <span>📄</span>
                  <span>Copy code</span>
                </div>
              </div>
            ) : form.buttons.length > 0 && (
              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {form.buttons.map((btn, i) => (
                  <div key={i} style={{ 
                    padding: '8px', textAlign: 'center', borderTop: '1px solid var(--border)', 
                    color: 'var(--accent)', fontSize: 13, fontWeight: 600, display: 'flex', justifyContent: 'center', gap: 6, alignItems: 'center'
                  }}>
                    <span>{btn.type === 'QUICK_REPLY' ? '↩️' : btn.type === 'URL' ? '🔗' : '📞'}</span>
                    <span>{btn.text || <span style={{ opacity: 0.5 }}>Action</span>}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ position: 'absolute', bottom: 10, left: 0, right: 0, textAlign: 'center', fontSize: 10, color: 'rgba(255,255,255,0.2)' }}>
            This acts as an active preview. Devices may render differently.
          </div>
        </div>

      </div>
    </div >
  );
};

const TestTemplateModal = ({ template, onClose }) => {
  const [phone, setPhone] = useState('');
  const [vars, setVars] = useState({});
  const [headerVars, setHeaderVars] = useState({});
  const [buttonVars, setButtonVars] = useState({});
  const [mediaUrl, setMediaUrl] = useState('');
  const [sending, setSending] = useState(false);

  // Extract components
  const headerComp = template.components?.find(c => c.type === 'HEADER' || c.type === 'header');
  const bodyComp = template.components?.find(c => c.type === 'BODY' || c.type === 'body');
  const buttonsComp = template.components?.find(c => c.type === 'BUTTONS' || c.type === 'buttons');

  // Extract variables from body text
  const bodyText = bodyComp?.text || '';
  const bodyVariables = template.category === 'AUTHENTICATION' ? ['{{1}}'] : (bodyText.match(/\{\{(\d+)\}\}/g) || []);
  const uniqueBodyVars = [...new Set(bodyVariables.map(m => m.replace(/\D/g, '')))].sort((a, b) => a - b);

  // Extract variables from header text
  const headerText = headerComp?.format === 'TEXT' ? (headerComp.text || '') : '';
  const headerVariables = headerText.match(/\{\{(\d+)\}\}/g) || [];
  const uniqueHeaderVars = [...new Set(headerVariables.map(m => m.replace(/\D/g, '')))].sort((a, b) => a - b);

  const isMediaHeader = ['IMAGE', 'DOCUMENT', 'VIDEO', 'LOCATION'].includes(headerComp?.format);

  const handleSend = async () => {
    if (!phone) { toast.error('Mobile number required!'); return; }
    if (phone.length < 10) { toast.error('Please enter a valid 10-digit number!'); return; }
    if (isMediaHeader && !mediaUrl) { toast.error(`Please provide a ${headerComp.format} URL!`); return; }

    setSending(true);
    try {
      const components = [];

      // Add Header Component if needed
      if (headerComp) {
        if (isMediaHeader) {
          components.push({
            type: 'header',
            parameters: [{
              type: headerComp.format.toLowerCase(),
              [headerComp.format.toLowerCase()]: { link: mediaUrl }
            }]
          });
        } else if (uniqueHeaderVars.length > 0) {
          const headerParams = uniqueHeaderVars.map(v => ({
            type: 'text',
            text: headerVars[v] || `[Header Var ${v}]`
          }));
          components.push({ type: 'header', parameters: headerParams });
        }
      }

      // Add Body Component
      if (uniqueBodyVars.length > 0) {
        const bodyParams = uniqueBodyVars.map(v => ({
          type: 'text',
          text: vars[v] || `123456`
        }));
        components.push({ type: 'body', parameters: bodyParams });
      }

      // Add Button Component for OTP if Authentication
      if (template.category === 'AUTHENTICATION') {
        components.push({
          type: 'button',
          sub_type: 'url',
          index: 0,
          parameters: [{
            type: 'text',
            text: vars['1'] || '123456'
          }]
        });
      }

      // Prepend country code 91 if it's a 10 digit number
      const fullPhone = phone.length === 10 ? `91${phone}` : phone;

      await sendTemplateMessage(fullPhone, template.name, template.language || 'en', components);
      toast.success('Test message sent successfully!');
      onClose();
    } catch (err) {
      console.error('Send Error:', err.response?.data || err);
      toast.error('Send failed: ' + (err.response?.data?.error?.message || err.message));
    }
    setSending(false);
  };

  const fieldStyle = {
    width: '100%', padding: '10px 14px', borderRadius: 10,
    background: 'var(--bg)', border: '1px solid var(--border)',
    color: 'var(--text)', fontSize: 13, boxSizing: 'border-box',
  };

  // Generate Preview Text
  let previewBody = bodyText;
  if (template.category === 'AUTHENTICATION') {
    previewBody = '123456 is your verification code.';
  } else {
    uniqueBodyVars.forEach(v => {
      const val = vars[v] || `{{${v}}}`;
      previewBody = previewBody.replace(`{{${v}}}`, val);
    });
  }

  let previewHeader = headerComp?.format === 'TEXT' ? headerComp.text : '';
  if (headerComp?.format === 'TEXT') {
    uniqueHeaderVars.forEach(v => {
      const val = headerVars[v] || `{{${v}}}`;
      previewHeader = previewHeader.replace(`{{${v}}}`, val);
    });
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 300, backdropFilter: 'blur(4px)' }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        background: 'var(--card)', borderRadius: 24, padding: 32,
        border: '1px solid var(--border)', width: 850, maxWidth: '94vw',
        display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)', gap: 32,
        animation: 'scaleIn 0.3s ease-out',
      }}>
        {/* Left Side: Inputs */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 20, color: 'var(--white)' }}>Send Test Message</div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>Template: <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{template.name}</span></div>
            </div>
            <button onClick={onClose} style={{ background: 'var(--surface)', border: 'none', color: 'var(--muted)', width: 32, height: 32, borderRadius: '50%', cursor: 'pointer' }}>✕</button>
          </div>

          <div style={{ marginBottom: 24 }}>
            <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 }}>Mobile Number</label>
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ width: 80, padding: '10px', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--muted)', textAlign: 'center', fontSize: 13 }}>+91</div>
              <input
                autoFocus
                value={phone}
                onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 10-digit number"
                style={fieldStyle}
              />
            </div>
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 }}>Header Content</label>
            {isMediaHeader ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 600 }}>{headerComp.format} URL</div>
                <input
                  value={mediaUrl}
                  onChange={e => setMediaUrl(e.target.value)}
                  placeholder={`Paste ${headerComp.format.toLowerCase()} link here...`}
                  style={{ ...fieldStyle, padding: '8px 12px' }}
                />
              </div>
            ) : uniqueHeaderVars.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {uniqueHeaderVars.map(v => (
                  <div key={`hv-${v}`} style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: 12, alignItems: 'center' }}>
                    <div style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 600, background: 'var(--accent-glow)', padding: '4px 8px', borderRadius: 6, textAlign: 'center' }}>{`{{${v}}}`}</div>
                    <input
                      value={headerVars[v] || ''}
                      onChange={e => setHeaderVars(p => ({ ...p, [v]: e.target.value }))}
                      placeholder={`Header value ${v}...`}
                      style={{ ...fieldStyle, padding: '8px 12px' }}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: 13, color: 'var(--muted)', fontStyle: 'italic' }}>{headerComp ? (headerComp.format === 'TEXT' ? 'Fixed Header Text' : 'Media Header') : 'No Header'}</div>
            )}
          </div>

          <div style={{ marginBottom: 28 }}>
            <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 }}>Body Variables</label>
            {uniqueBodyVars.length === 0 ? (
              <div style={{ padding: '12px', background: 'var(--surface)', borderRadius: 10, fontSize: 13, color: 'var(--muted)', textAlign: 'center' }}>No variables in body</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {uniqueBodyVars.map(v => (
                  <div key={`bv-${v}`} style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: 12, alignItems: 'center' }}>
                    <div style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 600, background: 'var(--accent-glow)', padding: '4px 8px', borderRadius: 6, textAlign: 'center' }}>{`{{${v}}}`}</div>
                    <input
                      value={vars[v] || ''}
                      onChange={e => setVars(p => ({ ...p, [v]: e.target.value }))}
                      placeholder={`Value for ${v}...`}
                      style={{ ...fieldStyle, padding: '8px 12px' }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {buttonsComp && buttonsComp.buttons && buttonsComp.buttons.some(b => b.type === 'URL' && b.url && b.url.includes('{{1}}')) && (
            <div style={{ marginBottom: 28 }}>
              <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 }}>Button Variables</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {buttonsComp.buttons.map((btn, idx) => {
                  if (btn.type === 'URL' && btn.url && btn.url.includes('{{1}}')) {
                    return (
                      <div key={`btnv-${idx}`} style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 12, alignItems: 'center' }}>
                        <div style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{btn.text} URL</div>
                        <input
                          value={buttonVars[idx] || ''}
                          onChange={e => setButtonVars(p => ({ ...p, [idx]: e.target.value }))}
                          placeholder={`Value to append to URL...`}
                          style={{ ...fieldStyle, padding: '8px 12px' }}
                        />
                      </div>
                    );
                  }
                  return null;
                })}
              </div>
            </div>
          )}

          <button
            onClick={handleSend}
            disabled={sending || !phone}
            style={{
              width: '100%', padding: '14px', borderRadius: 12, border: 'none', cursor: 'pointer',
              background: 'linear-gradient(135deg, var(--accent), var(--accent-dim))',
              color: '#000', fontWeight: 800, fontSize: 14,
              boxShadow: '0 4px 12px rgba(37, 211, 102, 0.2)', transition: '0.2s',
              opacity: (sending || !phone) ? 0.6 : 1
            }}
          >
            {sending ? '⏳ Sending Message...' : '🚀 Send Test Message'}
          </button>
        </div>

        {/* Right Side: WhatsApp Preview */}
        <div style={{ background: 'var(--bg)', borderRadius: 20, padding: 24, border: '1px solid var(--border)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 16, textAlign: 'center', textTransform: 'uppercase', letterSpacing: 1 }}>WhatsApp Preview</div>

          <div style={{
            maxWidth: 280, margin: '0 auto', background: 'var(--surface)',
            borderRadius: '0 15px 15px 15px', padding: '12px', border: '1px solid var(--border)',
            position: 'relative', boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
          }}>
            {isMediaHeader && (
              <div style={{ width: '100%', height: 120, background: 'var(--bg)', borderRadius: 8, marginBottom: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', border: '1px dashed var(--border)' }}>
                {mediaUrl ? (
                  headerComp.format === 'IMAGE' ? <img src={mediaUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="Header" /> :
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>{headerComp.format} Link Active</div>
                ) : (
                  <div style={{ fontSize: 11, color: 'var(--muted)', textAlign: 'center', padding: 10 }}>{headerComp.format} Placeholder</div>
                )}
              </div>
            )}
            {previewHeader && <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--white)', marginBottom: 6 }}>{previewHeader}</div>}
            <div style={{ fontSize: 14, color: 'var(--white)', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{previewBody}</div>
            <div style={{ fontSize: 10, color: 'var(--muted)', textAlign: 'right', marginTop: 4 }}>
              {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>

            {/* Buttons Preview */}
            {(template.category === 'AUTHENTICATION' || (buttonsComp && buttonsComp.buttons)) && (
              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {template.category === 'AUTHENTICATION' ? (
                  <div style={{ 
                    padding: '8px', textAlign: 'center', borderTop: '1px solid var(--border)', 
                    color: 'var(--accent)', fontSize: 13, fontWeight: 600, display: 'flex', justifyContent: 'center', gap: 6, alignItems: 'center'
                  }}>
                    <span>📄</span>
                    <span>Copy code</span>
                  </div>
                ) : (
                  buttonsComp.buttons.map((btn, i) => (
                    <div key={i} style={{ 
                      padding: '8px', textAlign: 'center', borderTop: '1px solid var(--border)', 
                      color: 'var(--accent)', fontSize: 13, fontWeight: 600, display: 'flex', justifyContent: 'center', gap: 6, alignItems: 'center'
                    }}>
                      <span>{btn.type === 'QUICK_REPLY' ? '↩️' : btn.type === 'URL' ? '🔗' : '📞'}</span>
                      <span>{btn.text}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <div style={{ position: 'absolute', bottom: 10, left: 0, right: 0, textAlign: 'center', fontSize: 10, color: 'rgba(255,255,255,0.2)' }}>
            This is a simulation of the message appearance.
          </div>
        </div>
      </div>
    </div>
  );
};

export default function Templates() {
  const { credentials, templates: local, loading, getTemplates } = useApp();
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterCat, setFilterCat] = useState('ALL');
  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [showSyncDialog, setShowSyncDialog] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);
  const [syncCreds, setSyncCreds] = useState({
    businessId: credentials?.businessId || '',
    token: credentials?.token || ''
  });

  useEffect(() => {
    setSyncCreds({
      businessId: credentials?.businessId || '',
      token: credentials?.token || ''
    });
  }, [credentials]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Auto-fetch templates on mount or when account changes (via getTemplates reference change)
  useEffect(() => {
    getTemplates();
  }, [getTemplates]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, filterStatus, filterCat]);

  const handleSync = async () => {
    if (!syncCreds.businessId || !syncCreds.token) {
      toast.error('Business ID and Token are required!');
      return;
    }
    // Context sync happens when Settings are saved, directly use form ones for immediate request
    setSyncing(true);
    try {
      const result = await syncTemplatesFromMeta(syncCreds.businessId, syncCreds.token);
      toast.success(result.message || 'Sync completed!');
      await getTemplates();
    } catch (err) {
      toast.error('Sync failed: ' + (err.response?.data?.error || err.message));
    }
    setSyncing(false);
    setShowSyncDialog(false);
  };

  const displayed = local.filter(t => {
    const tName = t.templateName || t.name || '';
    const ms = tName.toLowerCase().includes(search.toLowerCase());
    const mStatus = filterStatus === 'ALL' || t.status === filterStatus;
    const mCat = filterCat === 'ALL' || t.category === filterCat;
    return ms && mStatus && mCat;
  });

  const totalPages = Math.ceil(displayed.length / itemsPerPage);
  const paginatedData = displayed.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const statusColor = { APPROVED: 'var(--accent)', PENDING: 'var(--yellow)', REJECTED: 'var(--red)' };
  const catColor = { UTILITY: 'var(--blue)', MARKETING: 'var(--orange)', AUTHENTICATION: 'var(--purple)' };

  const confirmDelete = async () => {
    if (!templateToDelete) return;

    const { token, businessId } = credentials;

    if (!businessId || !token) {
      toast.error('Please sync once or configure Business ID & Token to delete templates from Meta!');
      setTemplateToDelete(null);
      return;
    }

    setDeleting(true);
    try {
      await deleteTemplate(templateToDelete.name, businessId, token);
      await getTemplates(); // Re-fetch from context
      toast.success('Template deleted from Meta and DB!');
      if (selected && selected.name === templateToDelete.name) {
        setSelected(null);
      }
    } catch (err) {
      toast.error('Delete failed: ' + (err.response?.data?.error || err.message));
    }
    setDeleting(false);
    setTemplateToDelete(null);
  };

  return (
    <div style={{ padding: '16px 20px', overflowY: 'auto', height: '100%', display: 'flex', flexDirection: 'column', position: 'relative' }} className="fade-in">

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 18, flexWrap: 'wrap' }}>
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="🔍  Template search karo..."
          style={{ flex: 1, minWidth: 200, padding: '9px 14px', borderRadius: 10, background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--text)', fontSize: 13 }}
        />
        {['ALL', 'APPROVED', 'PENDING', 'REJECTED'].map(s => (
          <button key={s} onClick={() => setFilterStatus(s)} style={{
            padding: '8px 14px', borderRadius: 10, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600,
            background: filterStatus === s ? (s === 'APPROVED' ? 'var(--accent-glow)' : s === 'PENDING' ? 'rgba(234,179,8,0.15)' : s === 'REJECTED' ? 'rgba(239,68,68,0.15)' : 'var(--card)') : 'var(--card)',
            color: filterStatus === s ? (statusColor[s] || 'var(--text)') : 'var(--muted)',
            border: `1px solid ${filterStatus === s ? (statusColor[s] || 'var(--border)') : 'var(--border)'}`,
          }}>{s}</button>
        ))}
        <button onClick={() => getTemplates()} style={{ padding: '9px 14px', borderRadius: 10, border: '1px solid var(--border)', background: 'transparent', color: 'var(--muted)', cursor: 'pointer', fontSize: 13 }}>
          {loading ? '⏳' : '🔄'} Refresh
        </button>
        <button onClick={() => setShowModal(true)} style={{
          padding: '9px 18px', borderRadius: 10, border: 'none', cursor: 'pointer',
          background: 'linear-gradient(135deg, var(--accent), var(--accent-dim))',
          color: '#000', fontWeight: 700, fontSize: 13,
        }}>+ New Template</button>
        <button onClick={() => setShowSyncDialog(true)} style={{
          padding: '9px 18px', borderRadius: 10, border: 'none', cursor: 'pointer',
          background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
          color: '#fff', fontWeight: 700, fontSize: 13,
        }}>🔗 Sync with Meta</button>
      </div>

      {/* Table */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--card)', borderRadius: 16, border: '1px solid var(--border)', overflow: 'hidden' }}>
        <div style={{ flex: 1, overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 800 }}>
          <thead>
            <tr style={{ background: 'var(--surface)' }}>
              {['Template Name', 'Category', 'Quality', 'Language', 'Status', 'Body Preview', 'Actions'].map(h => (
                <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, borderBottom: '1px solid var(--border)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginatedData.map((t, i) => {
              const tName = t.templateName || t.name;
              return (
                <tr key={t._id || t.id || tName} style={{
                  borderBottom: i < paginatedData.length - 1 ? '1px solid var(--border)' : 'none',
                  background: selected?.name === tName ? 'var(--accent-glow)' : 'transparent',
                  cursor: 'pointer', transition: 'background 0.15s',
                }}
                  onMouseEnter={e => { if (selected?.name !== tName) e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}
                  onMouseLeave={e => { if (selected?.name !== tName) e.currentTarget.style.background = 'transparent'; }}
                  onClick={() => setSelected({ ...t, name: tName })}
                >
                  <td style={{ padding: '12px 16px', fontWeight: 500, fontSize: 13, color: 'var(--white)' }}>
                    <span style={{ fontFamily: 'monospace', fontSize: 12 }}>{tName}</span>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: `${catColor[t.category] || 'var(--blue)'}22`, color: catColor[t.category] || 'var(--blue)' }}>
                      {t.category}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--muted)' }}>
                    {t.quality_score?.score || 'N/A'}
                  </td>
                  <td style={{ padding: '12px 16px', fontSize: 13 }}>🌐 {t.language?.toUpperCase()}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{
                      padding: '3px 12px', borderRadius: 20, fontSize: 11, fontWeight: 700,
                      background: `${statusColor[t.status] || 'var(--muted)'}22`,
                      color: statusColor[t.status] || 'var(--muted)',
                    }}>● {t.status}</span>
                  </td>
                  <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--muted)', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {t.components?.find(c => c.type === 'BODY')?.text || '—'}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <button onClick={(e) => {
                      e.stopPropagation();
                      setTemplateToDelete(t);
                    }} style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.1)', color: 'var(--red)', cursor: 'pointer', fontSize: 11 }}>
                      🗑 Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>

        {displayed.length === 0 && (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--muted)' }}>
            <div style={{ fontSize: 32, marginBottom: 10 }}>📋</div>
            <div>Template not found</div>
          </div>
        )}
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, padding: '0 4px' }}>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>
            Showing <span style={{ color: 'var(--white)' }}>{(currentPage - 1) * itemsPerPage + 1}</span> to <span style={{ color: 'var(--white)' }}>{Math.min(currentPage * itemsPerPage, displayed.length)}</span> of <span style={{ color: 'var(--white)' }}>{displayed.length}</span> templates
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(p => p - 1)}
              style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--card)', color: currentPage === 1 ? 'var(--muted)' : 'var(--text)', cursor: currentPage === 1 ? 'default' : 'pointer', fontSize: 12 }}
            >
              Previous
            </button>
            {[...Array(totalPages)].map((_, i) => (
              <button
                key={i + 1}
                onClick={() => setCurrentPage(i + 1)}
                style={{
                  minWidth: 32, height: 32, borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600,
                  background: currentPage === i + 1 ? 'var(--accent)' : 'var(--card)',
                  color: currentPage === i + 1 ? '#000' : 'var(--text)',
                  border: currentPage === i + 1 ? 'none' : '1px solid var(--border)'
                }}
              >
                {i + 1}
              </button>
            ))}
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(p => p + 1)}
              style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--card)', color: currentPage === totalPages ? 'var(--muted)' : 'var(--text)', cursor: currentPage === totalPages ? 'default' : 'pointer', fontSize: 12 }}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Detail Panel */}
      {selected && (
        <div style={{ position: 'absolute', right: 16, top: 86, bottom: 16, width: 320, background: 'var(--card)', borderRadius: 16, border: '1px solid var(--accent)', padding: 20, animation: 'fadeIn 0.2s ease', overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, color: 'var(--white)' }}>
              📋 {selected.name}
            </div>
            <button onClick={() => setSelected(null)} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 16 }}>✕</button>
          </div>
          {selected.components?.map((c, i) => (
            <div key={i} style={{ marginBottom: 10, padding: 12, background: 'var(--bg)', borderRadius: 10, border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 10, color: 'var(--muted)', marginBottom: 6, textTransform: 'uppercase', fontWeight: 600 }}>{c.type}</div>
              <div style={{ fontSize: 13, lineHeight: 1.6 }}>{c.text}</div>
            </div>
          ))}
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>
            Variables <span style={{ color: 'var(--accent)' }}>{'{{1}}'}</span> ke andar values runtime pe inject hoti hain
          </div>
          <button
            onClick={() => setShowTestModal(true)}
            style={{
              width: '100%', marginTop: 20, padding: '12px', borderRadius: 10, border: 'none',
              background: 'linear-gradient(135deg, var(--accent), var(--accent-dim))',
              color: '#000', fontWeight: 700, cursor: 'pointer', fontSize: 13
            }}
          >
            🎯 Test Message
          </button>
        </div>
      )}

      {showModal && <NewTemplateModal onClose={() => setShowModal(false)} onRefresh={getTemplates} credentials={credentials} />}
      {showTestModal && <TestTemplateModal template={selected} onClose={() => setShowTestModal(false)} />}

      {/* Sync Confirmation Dialog */}
      {showSyncDialog && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}
          onClick={() => !syncing && setShowSyncDialog(false)}>
          <div onClick={e => e.stopPropagation()} style={{
            background: 'var(--surface)', borderRadius: 18, padding: 28,
            border: '1px solid var(--border)', width: 500, maxWidth: '94vw',
            animation: 'fadeIn 0.2s ease',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18, color: 'var(--white)' }}>Sync Templates</div>
              <button onClick={() => !syncing && setShowSyncDialog(false)} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 18 }}>✕</button>
            </div>
            <p style={{ fontSize: 14, color: 'var(--text)', lineHeight: 1.7, marginBottom: 18 }}>
              Sync WhatsApp templates from Meta Cloud API to your local database. Enter your Meta Business Account credentials below.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 22 }}>
              <div>
                <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Business Account ID *</label>
                <input value={syncCreds.businessId} onChange={e => setSyncCreds(p => ({ ...p, businessId: e.target.value }))}
                  placeholder="e.g. 123456789012345"
                  style={{ width: '100%', padding: '10px 14px', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)', fontSize: 13, boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Access Token *</label>
                <input value={syncCreds.token} onChange={e => setSyncCreds(p => ({ ...p, token: e.target.value }))}
                  type="password" placeholder="Meta API Access Token"
                  style={{ width: '100%', padding: '10px 14px', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)', fontSize: 13, boxSizing: 'border-box' }} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={() => setShowSyncDialog(false)} disabled={syncing} style={{
                padding: '10px 20px', borderRadius: 10, border: '1px solid var(--border)',
                background: 'transparent', color: 'var(--muted)', cursor: 'pointer', fontWeight: 600,
              }}>Cancel</button>
              <button onClick={handleSync} disabled={syncing || !syncCreds.businessId || !syncCreds.token} style={{
                padding: '10px 22px', borderRadius: 10, border: 'none', cursor: 'pointer',
                background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
                color: '#fff', fontWeight: 700, opacity: (syncing || !syncCreds.businessId || !syncCreds.token) ? 0.5 : 1,
              }}>{syncing ? '⏳ Syncing...' : '🔗 Sync Now'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {templateToDelete && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}
          onClick={() => !deleting && setTemplateToDelete(null)}>
          <div onClick={e => e.stopPropagation()} style={{
            background: 'var(--surface)', borderRadius: 18, padding: 28,
            border: '1px solid var(--border)', width: 440, maxWidth: '94vw',
            animation: 'fadeIn 0.2s ease', textAlign: 'center'
          }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
              <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(239, 68, 68, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--red)', fontSize: 24 }}>
                ⚠️
              </div>
            </div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 20, color: 'var(--white)', margin: '0 0 10px 0' }}>Delete Template?</h3>
            <p style={{ fontSize: 14, color: 'var(--muted)', lineHeight: 1.6, marginBottom: 24, margin: '0 0 24px 0' }}>
              Are you sure you want to permanently delete the template <strong style={{ color: 'var(--white)' }}>&quot;{templateToDelete.name}&quot;</strong>? This action will remove it from both your local database and Meta's servers. This action cannot be undone.
            </p>

            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              <button onClick={() => setTemplateToDelete(null)} disabled={deleting} style={{
                padding: '12px 24px', borderRadius: 10, border: '1px solid var(--border)',
                background: 'transparent', color: 'var(--white)', cursor: 'pointer', fontWeight: 600, flex: 1
              }}>Cancel</button>
              <button onClick={confirmDelete} disabled={deleting} style={{
                padding: '12px 24px', borderRadius: 10, border: 'none', cursor: 'pointer',
                background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                color: '#fff', fontWeight: 700, opacity: deleting ? 0.7 : 1, flex: 1
              }}>{deleting ? 'Deleting...' : 'Yes, Delete'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
