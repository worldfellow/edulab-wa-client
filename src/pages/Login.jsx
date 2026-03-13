import { useState } from 'react';
import { useApp } from '../context/AppContext';

export default function Login() {
  const { login, register } = useApp();
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    let success = false;
    if (isRegister) {
      success = await register(form.name, form.email, form.password);
    } else {
      success = await login(form.email, form.password);
    }
    setLoading(false);
  };

  const fieldStyle = {
    width: '100%',
    padding: '12px 16px',
    borderRadius: '12px',
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    color: '#fff',
    fontSize: '14px',
    outline: 'none',
    transition: 'all 0.3s ease',
    marginBottom: '16px',
  };

  return (
    <div style={{
      height: '100vh',
      width: '100vw',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#09090b',
      backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.05) 1px, transparent 0)',
      backgroundSize: '40px 40px',
      color: '#fff',
      overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute',
        top: '20%',
        left: '30%',
        width: '300px',
        height: '300px',
        background: 'rgba(37, 211, 102, 0.15)',
        filter: 'blur(100px)',
        borderRadius: '50%',
        zIndex: 0,
      }}></div>
      <div style={{
        position: 'absolute',
        bottom: '20%',
        right: '30%',
        width: '300px',
        height: '300px',
        background: 'rgba(56, 189, 248, 0.15)',
        filter: 'blur(100px)',
        borderRadius: '50%',
        zIndex: 0,
      }}></div>

      <div style={{
        width: '100%',
        maxWidth: '420px',
        background: 'rgba(255, 255, 255, 0.02)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 255, 255, 0.05)',
        borderRadius: '24px',
        padding: '48px',
        zIndex: 1,
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>🟢</div>
          <h1 style={{ 
            fontSize: '32px', 
            fontWeight: 800, 
            background: 'linear-gradient(to right, #fff, #a1a1aa)', 
            WebkitBackgroundClip: 'text', 
            WebkitTextFillColor: 'transparent',
            letterSpacing: '-1px'
          }}>
            {isRegister ? 'Join WhatsDash' : 'Welcome Back'}
          </h1>
          <p style={{ color: '#a1a1aa', fontSize: '14px', marginTop: '8px' }}>
            {isRegister ? 'Create your professional dashboard' : 'Sign in to manage your WhatsApp Cloud API'}
          </p>
        </div>

        <form onSubmit={handleSubmit} autoComplete="off">
          {isRegister && (
            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#71717a', marginBottom: '6px', marginLeft: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Full Name</label>
              <input 
                type="text" 
                placeholder="John Doe" 
                autoComplete="off"
                style={fieldStyle}
                value={form.name}
                onChange={e => setForm({...form, name: e.target.value})}
                required
              />
            </div>
          )}
          
          <div>
            <label style={{ display: 'block', fontSize: '12px', color: '#71717a', marginBottom: '6px', marginLeft: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Email Address</label>
            <input 
              type="email" 
              placeholder="name@company.com" 
              autoComplete="off"
              style={fieldStyle}
              value={form.email}
              onChange={e => setForm({...form, email: e.target.value})}
              required
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', color: '#71717a', marginBottom: '6px', marginLeft: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Password</label>
            <input 
              type="password" 
              placeholder="••••••••" 
              autoComplete="new-password"
              style={fieldStyle}
              value={form.password}
              onChange={e => setForm({...form, password: e.target.value})}
              required
            />
          </div>

          <button 
            type="submit" 
            disabled={loading}
            style={{
              width: '100%',
              padding: '14px',
              borderRadius: '12px',
              border: 'none',
              background: '#25D366',
              color: '#000',
              fontWeight: 700,
              fontSize: '15px',
              cursor: 'pointer',
              marginTop: '12px',
              transition: 'all 0.2s ease',
              opacity: loading ? 0.7 : 1,
            }}
            onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}
          >
            {loading ? 'Processing...' : (isRegister ? 'Create Account' : 'Sign In')}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '32px' }}>
          <p style={{ color: '#71717a', fontSize: '14px' }}>
            {isRegister ? 'Already have an account?' : 'Don\'t have an account?'}
            <button 
              onClick={() => setIsRegister(!isRegister)}
              style={{
                background: 'none',
                border: 'none',
                color: '#25D366',
                fontWeight: 600,
                cursor: 'pointer',
                marginLeft: '8px',
                fontSize: '14px',
              }}
            >
              {isRegister ? 'Sign In' : 'Create One'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
