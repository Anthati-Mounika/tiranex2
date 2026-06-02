import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      if (mode === 'login') await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Something went wrong';
      setError(msg);
    } finally { setLoading(false); }
  };

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="auth-page">
      <div className="auth-art">
        <div className="auth-art-grid" />
        <div className="auth-art-content">
          <span className="auth-logo">TaskFlow</span>
          <p className="auth-tagline">Your tasks, organized the way you think.</p>
          <div className="auth-features">
            {['Real-time updates via WebSocket', 'Priority & status tracking', 'Search & filter tasks', 'Responsive — works on any device'].map(f => (
              <div className="auth-feature" key={f}>
                <div className="auth-feature-dot" />
                <span>{f}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="auth-form-section">
        <div className="auth-form-box">
          <h2>{mode === 'login' ? 'Welcome back' : 'Create account'}</h2>
          <p>{mode === 'login' ? 'Sign in to your workspace' : 'Start organizing your tasks'}</p>

          {error && <div className="auth-error">{error}</div>}

          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === 'register' && (
              <div className="field">
                <label>Name</label>
                <input className="input" type="text" placeholder="Your name" value={form.name} onChange={set('name')} required />
              </div>
            )}
            <div className="field">
              <label>Email</label>
              <input className="input" type="email" placeholder="you@example.com" value={form.email} onChange={set('email')} required />
            </div>
            <div className="field">
              <label>Password</label>
              <input className="input" type="password" placeholder="••••••••" value={form.password} onChange={set('password')} required minLength={6} />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading} style={{ marginTop: 8 }}>
              {loading ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          {mode === 'login' && (
            <div className="auth-demo">
              Demo: demo@taskflow.app / demo1234
            </div>
          )}

          <div className="auth-switch">
            {mode === 'login' ? (
              <span>Don't have an account? <button onClick={() => { setMode('register'); setError(''); }}>Sign up</button></span>
            ) : (
              <span>Already have an account? <button onClick={() => { setMode('login'); setError(''); }}>Sign in</button></span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
