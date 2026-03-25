import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const Login = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(formData.email, formData.password);
      toast.success('Welcome back!');
      navigate(from, { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ width: '100%', maxWidth: 420 }}>
      {/* Glow orb */}
      <div style={{ position: 'absolute', width: 300, height: 300, background: 'radial-gradient(circle, rgba(0,217,255,0.15) 0%, transparent 70%)', borderRadius: '50%', filter: 'blur(40px)', pointerEvents: 'none', top: '30%', left: '50%', transform: 'translateX(-50%)' }} />

      <div style={{ background: 'rgba(26,31,58,0.6)', backdropFilter: 'blur(20px)', border: '1px solid rgba(0,217,255,0.2)', borderRadius: 24, padding: '2.5rem', boxShadow: '0 25px 50px rgba(0,0,0,0.5)', position: 'relative' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ width: 60, height: 60, background: 'linear-gradient(135deg, #00d9ff, #8e76ff)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', boxShadow: '0 0 30px rgba(0,217,255,0.5)' }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#0a0e27" strokeWidth="2.5">
              <path d="M13 10V3L4 14h7v7l9-11h-7z"/>
            </svg>
          </div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 900, margin: '0 0 0.5rem', background: 'linear-gradient(135deg, #00d9ff, #8e76ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Welcome Back</h1>
          <p style={{ color: '#64748b', margin: 0, fontSize: '0.95rem' }}>Sign in to your account</p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Email */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#a5b4fc', marginBottom: 6 }}>Email Address</label>
            <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="you@example.com" required
              style={{ width: '100%', padding: '12px 16px', background: 'rgba(10,14,39,0.8)', border: '1px solid rgba(0,217,255,0.2)', borderRadius: 12, color: '#e0e7ff', fontSize: '1rem', outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.2s' }}
              onFocus={e => e.target.style.borderColor='#00d9ff'}
              onBlur={e => e.target.style.borderColor='rgba(0,217,255,0.2)'}
            />
          </div>

          {/* Password */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#a5b4fc', marginBottom: 6 }}>Password</label>
            <input type="password" name="password" value={formData.password} onChange={handleChange} placeholder="••••••••" required minLength={6}
              style={{ width: '100%', padding: '12px 16px', background: 'rgba(10,14,39,0.8)', border: '1px solid rgba(0,217,255,0.2)', borderRadius: 12, color: '#e0e7ff', fontSize: '1rem', outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.2s' }}
              onFocus={e => e.target.style.borderColor='#00d9ff'}
              onBlur={e => e.target.style.borderColor='rgba(0,217,255,0.2)'}
            />
          </div>

          <button type="submit" disabled={loading} style={{ width: '100%', padding: '14px', background: loading ? 'rgba(0,217,255,0.3)' : 'linear-gradient(135deg, #00d9ff, #8e76ff)', color: '#0a0e27', fontWeight: 900, fontSize: '1rem', textTransform: 'uppercase', letterSpacing: '0.1em', border: 'none', borderRadius: 12, cursor: loading ? 'not-allowed' : 'pointer', boxShadow: '0 0 30px rgba(0,217,255,0.3)', transition: 'all 0.3s' }}>
            {loading ? 'Signing In...' : 'Sign In →'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
          <span style={{ color: '#475569', fontSize: '0.9rem' }}>No account? </span>
          <Link to="/register" style={{ color: '#00d9ff', fontWeight: 700, textDecoration: 'none', fontSize: '0.9rem' }}>Create one →</Link>
        </div>

        {/* Demo credentials */}
        <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(0,217,255,0.05)', border: '1px solid rgba(0,217,255,0.1)', borderRadius: 12 }}>
          <p style={{ color: '#475569', fontSize: '0.78rem', textAlign: 'center', margin: 0, lineHeight: 1.8 }}>
            <span style={{ color: '#00d9ff', fontWeight: 700 }}>Demo:</span> admin@example.com / password123
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
