import os

BASE = '/Users/jayvedrajkotkar/Desktop/Advent/client/src'

# ─────────────────────────────────────────────
# NAVBAR
# ─────────────────────────────────────────────
navbar = r"""import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const S = {
  nav: {
    position: 'sticky', top: 0, zIndex: 50,
    background: 'rgba(5, 8, 17, 0.85)',
    backdropFilter: 'blur(20px)',
    borderBottom: '1px solid #1a1f3a',
    boxShadow: '0 4px 30px rgba(0,0,0,0.4)',
  },
  inner: { maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 },
  logo: { display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' },
  logoIcon: { width: 38, height: 38, background: 'linear-gradient(135deg, #00d9ff, #8e76ff)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 20px rgba(0,217,255,0.4)' },
  logoText: { fontSize: '1.2rem', fontWeight: 900, background: 'linear-gradient(135deg, #00d9ff, #8e76ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' },
  navLinks: { display: 'flex', alignItems: 'center', gap: 4 },
  link: { padding: '6px 14px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', textDecoration: 'none', color: '#a5b4fc', transition: 'all 0.2s' },
  linkActive: { color: '#00d9ff', background: 'rgba(0,217,255,0.12)', boxShadow: '0 0 12px rgba(0,217,255,0.2)' },
  avatar: { width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg, #00d9ff, #8e76ff)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, color: '#0a0e27', fontSize: '0.9rem', boxShadow: '0 0 14px rgba(0,217,255,0.4)' },
  logoutBtn: { padding: '6px 16px', borderRadius: 8, background: 'rgba(255,0,110,0.12)', color: '#ff006e', border: '1px solid rgba(255,0,110,0.4)', fontWeight: 700, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em', cursor: 'pointer', transition: 'all 0.2s' },
  mobileMenu: { borderTop: '1px solid #1a1f3a', padding: '0.75rem 1rem' },
  mobileLink: { display: 'block', padding: '10px 14px', borderRadius: 8, fontSize: '0.9rem', fontWeight: 600, textDecoration: 'none', color: '#a5b4fc', marginBottom: 4 },
  hamburger: { background: 'none', border: 'none', cursor: 'pointer', color: '#a5b4fc', padding: 4 },
};

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (path) => location.pathname === path;
  const linkStyle = (path) => ({ ...S.link, ...(isActive(path) ? S.linkActive : {}) });

  const handleLogout = () => { logout(); navigate('/login'); };

  const links = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/new-calculation', label: 'Calculate' },
    { to: '/history', label: 'History' },
    { to: '/quotation', label: 'Quotation' },
    { to: '/3d-models', label: '3D View' },
  ];

  return (
    <nav style={S.nav}>
      <div style={S.inner}>
        <Link to="/" style={S.logo}>
          <div style={S.logoIcon}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0a0e27" strokeWidth="2.5">
              <path d="M13 10V3L4 14h7v7l9-11h-7z"/>
            </svg>
          </div>
          <span style={S.logoText}>TransformerCalc</span>
        </Link>

        {isAuthenticated && (
          <div style={{...S.navLinks, display: 'flex'}} className="hidden-mobile">
            {links.map(l => <Link key={l.to} to={l.to} style={linkStyle(l.to)}>{l.label}</Link>)}
            {user?.role === 'admin' && <Link to="/admin" style={linkStyle('/admin')}>Admin</Link>}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {isAuthenticated ? (
            <>
              <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#e0e7ff' }}>{user?.name}</span>
                  <span style={{ fontSize: '0.65rem', color: '#8e76ff', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{user?.role}</span>
                </div>
                <div style={S.avatar}>{user?.name?.charAt(0).toUpperCase()}</div>
              </div>
              <button style={S.logoutBtn} onClick={handleLogout}
                onMouseEnter={e => { e.target.style.background='#ff006e'; e.target.style.color='white'; }}
                onMouseLeave={e => { e.target.style.background='rgba(255,0,110,0.12)'; e.target.style.color='#ff006e'; }}>
                Logout
              </button>
            </>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <Link to="/login" style={{ ...S.logoutBtn, textDecoration: 'none', padding: '6px 16px', display: 'flex', alignItems: 'center' }}>Login</Link>
              <Link to="/register" style={{ ...S.link, background: 'linear-gradient(135deg,#00d9ff,#8e76ff)', color: '#0a0e27', padding: '6px 16px', textDecoration: 'none', display: 'flex', alignItems: 'center' }}>Sign Up</Link>
            </div>
          )}
          {isAuthenticated && (
            <button style={S.hamburger} onClick={() => setMobileOpen(!mobileOpen)} className="show-mobile">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                {mobileOpen ? <path d="M18 6L6 18M6 6l12 12"/> : <path d="M3 12h18M3 6h18M3 18h18"/>}
              </svg>
            </button>
          )}
        </div>
      </div>

      {mobileOpen && isAuthenticated && (
        <div style={S.mobileMenu}>
          {links.map(l => (
            <Link key={l.to} to={l.to} style={{ ...S.mobileLink, ...(isActive(l.to) ? { color: '#00d9ff', background: 'rgba(0,217,255,0.1)' } : {}) }} onClick={() => setMobileOpen(false)}>
              {l.label}
            </Link>
          ))}
          {user?.role === 'admin' && <Link to="/admin" style={S.mobileLink} onClick={() => setMobileOpen(false)}>Admin</Link>}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
"""

# ─────────────────────────────────────────────
# APP.JSX
# ─────────────────────────────────────────────
app = r"""import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import TransformerForm from './pages/TransformerForm';
import ResultPage from './pages/ResultPage';
import History from './pages/History';
import AdminPanel from './pages/AdminPanel';
import Quotation from './pages/Quotation';
import QuotationDetails from './pages/QuotationDetails';
import ThreeDModels from './pages/3DTest';
import Navbar from './components/Navbar';
import PrivateRoute from './components/PrivateRoute';
import Loading from './components/Loading';

const BG = { minHeight: '100vh', background: 'linear-gradient(135deg, #0a0e27 0%, #050811 100%)' };

const Layout = ({ children }) => (
  <div style={BG}>
    <Navbar />
    <main style={{ maxWidth: 1280, margin: '0 auto', padding: '2rem 1.5rem' }}>
      {children}
    </main>
    <footer style={{ borderTop: '1px solid #1a1f3a', padding: '2rem', textAlign: 'center', color: '#334155', fontSize: '0.85rem', marginTop: '4rem' }}>
      <span style={{ background: 'linear-gradient(135deg, #00d9ff, #8e76ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontWeight: 700 }}>
        TransformerCalc
      </span>
      {' '}&copy; {new Date().getFullYear()} — Built for Precision Engineers
    </footer>
  </div>
);

const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <Loading />;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return children;
};

const AuthPage = ({ children }) => (
  <div style={{ ...BG, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
    {children}
  </div>
);

const AppRoutes = () => {
  const { loading } = useAuth();
  if (loading) return <Loading />;

  return (
    <Routes>
      <Route path="/login" element={<PublicRoute><AuthPage><Login /></AuthPage></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><AuthPage><Register /></AuthPage></PublicRoute>} />
      <Route path="/dashboard" element={<PrivateRoute><Layout><Dashboard /></Layout></PrivateRoute>} />
      <Route path="/new-calculation" element={<PrivateRoute><Layout><TransformerForm /></Layout></PrivateRoute>} />
      <Route path="/result/:id" element={<PrivateRoute><Layout><ResultPage /></Layout></PrivateRoute>} />
      <Route path="/history" element={<PrivateRoute><Layout><History /></Layout></PrivateRoute>} />
      <Route path="/admin" element={<PrivateRoute><Layout><AdminPanel /></Layout></PrivateRoute>} />
      <Route path="/quotation" element={<PrivateRoute><Layout><Quotation /></Layout></PrivateRoute>} />
      <Route path="/quotation/:id" element={<PrivateRoute><Layout><QuotationDetails /></Layout></PrivateRoute>} />
      <Route path="/3d-models" element={<PrivateRoute><Layout><ThreeDModels /></Layout></PrivateRoute>} />
      <Route path="/3d-test" element={<PrivateRoute><Layout><ThreeDModels /></Layout></PrivateRoute>} />
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={
        <div style={{ ...BG, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
          <div style={{ fontSize: '8rem', fontWeight: 900, background: 'linear-gradient(135deg,#00d9ff,#8e76ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', lineHeight: 1 }}>404</div>
          <p style={{ color: '#a5b4fc', fontSize: '1.2rem', margin: 0 }}>Page not found</p>
          <button onClick={() => window.location.href='/dashboard'} style={{ background: 'linear-gradient(135deg,#00d9ff,#8e76ff)', color: '#0a0e27', fontWeight: 900, padding: '12px 32px', borderRadius: 12, border: 'none', cursor: 'pointer', fontSize: '0.9rem', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            Go Home
          </button>
        </div>
      } />
    </Routes>
  );
};

function App() {
  return <AuthProvider><AppRoutes /></AuthProvider>;
}

export default App;
"""

# ─────────────────────────────────────────────
# LOGIN
# ─────────────────────────────────────────────
login = r"""import React, { useState } from 'react';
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
"""

# ─────────────────────────────────────────────
# REGISTER
# ─────────────────────────────────────────────
register = r"""import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const Register = () => {
  const [formData, setFormData] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) { toast.error('Passwords do not match'); return; }
    if (formData.password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setLoading(true);
    try {
      await register(formData.name, formData.email, formData.password);
      toast.success('Account created! Welcome aboard 🚀');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = { width: '100%', padding: '12px 16px', background: 'rgba(10,14,39,0.8)', border: '1px solid rgba(0,217,255,0.2)', borderRadius: 12, color: '#e0e7ff', fontSize: '1rem', outline: 'none', boxSizing: 'border-box' };
  const labelStyle = { display: 'block', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#a5b4fc', marginBottom: 6 };

  return (
    <div style={{ width: '100%', maxWidth: 440 }}>
      <div style={{ position: 'absolute', width: 400, height: 400, background: 'radial-gradient(circle, rgba(142,118,255,0.1) 0%, transparent 70%)', borderRadius: '50%', filter: 'blur(60px)', pointerEvents: 'none', top: '20%', left: '50%', transform: 'translateX(-50%)' }} />

      <div style={{ background: 'rgba(26,31,58,0.6)', backdropFilter: 'blur(20px)', border: '1px solid rgba(142,118,255,0.2)', borderRadius: 24, padding: '2.5rem', boxShadow: '0 25px 50px rgba(0,0,0,0.5)', position: 'relative' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ width: 60, height: 60, background: 'linear-gradient(135deg, #8e76ff, #ff006e)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', boxShadow: '0 0 30px rgba(142,118,255,0.5)' }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z"/>
            </svg>
          </div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 900, margin: '0 0 0.5rem', background: 'linear-gradient(135deg, #8e76ff, #ff006e)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Create Account</h1>
          <p style={{ color: '#64748b', margin: 0, fontSize: '0.95rem' }}>Join the platform today</p>
        </div>

        <form onSubmit={handleSubmit}>
          {[
            { name: 'name', label: 'Full Name', type: 'text', placeholder: 'John Doe' },
            { name: 'email', label: 'Email Address', type: 'email', placeholder: 'you@example.com' },
            { name: 'password', label: 'Password', type: 'password', placeholder: '••••••••', min: 6 },
            { name: 'confirmPassword', label: 'Confirm Password', type: 'password', placeholder: '••••••••' },
          ].map(field => (
            <div key={field.name} style={{ marginBottom: '1rem' }}>
              <label style={labelStyle}>{field.label}</label>
              <input type={field.type} name={field.name} value={formData[field.name]} onChange={handleChange} placeholder={field.placeholder} required minLength={field.min}
                style={inputStyle}
                onFocus={e => e.target.style.borderColor='#8e76ff'}
                onBlur={e => e.target.style.borderColor='rgba(0,217,255,0.2)'}
              />
            </div>
          ))}

          <div style={{ marginBottom: '1.5rem' }} />

          <button type="submit" disabled={loading} style={{ width: '100%', padding: '14px', background: loading ? 'rgba(142,118,255,0.3)' : 'linear-gradient(135deg, #8e76ff, #ff006e)', color: 'white', fontWeight: 900, fontSize: '1rem', textTransform: 'uppercase', letterSpacing: '0.1em', border: 'none', borderRadius: 12, cursor: loading ? 'not-allowed' : 'pointer', boxShadow: '0 0 30px rgba(142,118,255,0.3)', transition: 'all 0.3s' }}>
            {loading ? 'Creating Account...' : 'Create Account →'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
          <span style={{ color: '#475569', fontSize: '0.9rem' }}>Already have an account? </span>
          <Link to="/login" style={{ color: '#8e76ff', fontWeight: 700, textDecoration: 'none', fontSize: '0.9rem' }}>Sign in →</Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
"""

# ─────────────────────────────────────────────
# DASHBOARD
# ─────────────────────────────────────────────
dashboard = r"""import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { transformerAPI } from '../services/api';
import Loading from '../components/Loading';

const Card = ({ style, children, hover }) => {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={() => hover && setHovered(true)}
      onMouseLeave={() => hover && setHovered(false)}
      style={{
        background: 'rgba(26,31,58,0.6)', backdropFilter: 'blur(12px)',
        border: `1px solid ${hovered ? 'rgba(0,217,255,0.5)' : '#1a1f3a'}`,
        borderRadius: 20, padding: '1.5rem',
        boxShadow: hovered ? '0 8px 40px rgba(0,217,255,0.15)' : '0 4px 20px rgba(0,0,0,0.3)',
        transition: 'all 0.3s', ...style
      }}>
      {children}
    </div>
  );
};

const StatCard = ({ icon, value, label, color, sub }) => {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: 'rgba(26,31,58,0.6)', backdropFilter: 'blur(12px)',
        border: `1px solid ${hovered ? color : '#1a1f3a'}`,
        borderRadius: 20, padding: '1.5rem', textAlign: 'center',
        boxShadow: hovered ? `0 8px 40px ${color}33` : '0 4px 20px rgba(0,0,0,0.3)',
        transition: 'all 0.3s', transform: hovered ? 'translateY(-4px)' : 'none', cursor: 'default'
      }}>
      <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>{icon}</div>
      <div style={{ fontSize: '2.5rem', fontWeight: 900, background: `linear-gradient(135deg, ${color}, ${color}aa)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{value}</div>
      <div style={{ color: '#64748b', fontSize: '0.85rem', marginTop: 4, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
      {sub && <div style={{ color: color, fontSize: '0.75rem', marginTop: 6, fontWeight: 700 }}>{sub}</div>}
    </div>
  );
};

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ total: 0, ct: 0, pt: 0, power: 0 });
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await transformerAPI.getHistory(1, 6);
        const { transformers, pagination } = res.data.data;
        setRecent(transformers);
        setStats({
          total: pagination?.total || transformers.length,
          ct: transformers.filter(t => (t.type || t.transformer_type) === 'CT').length,
          pt: transformers.filter(t => (t.type || t.transformer_type) === 'PT').length,
          power: transformers.filter(t => (t.type || t.transformer_type) === 'POWER').length,
        });
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <Loading />;

  const typeColor = (t) => t === 'CT' ? '#3b82f6' : t === 'PT' ? '#10b981' : '#f59e0b';
  const typeBg = (t) => t === 'CT' ? 'rgba(59,130,246,0.15)' : t === 'PT' ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)';

  return (
    <div>
      {/* Hero */}
      <div style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#00d9ff', marginBottom: 8 }}>⚡ Transformer Engineering Platform</div>
            <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', fontWeight: 900, margin: '0 0 0.5rem', background: 'linear-gradient(135deg, #e0e7ff, #a5b4fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Hey, {user?.name?.split(' ')[0]} 👋
            </h1>
            <p style={{ color: '#475569', margin: 0, fontSize: '1.05rem' }}>Here's what's happening with your calculations today.</p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/new-calculation?type=CT" style={{ padding: '10px 20px', background: 'rgba(0,217,255,0.1)', border: '1px solid rgba(0,217,255,0.3)', borderRadius: 12, color: '#00d9ff', fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none', textTransform: 'uppercase', letterSpacing: '0.08em', transition: 'all 0.2s' }}>
              + New CT
            </Link>
            <Link to="/new-calculation?type=PT" style={{ padding: '10px 20px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 12, color: '#10b981', fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none', textTransform: 'uppercase', letterSpacing: '0.08em', transition: 'all 0.2s' }}>
              + New PT
            </Link>
            <Link to="/quotation" style={{ padding: '10px 20px', background: 'linear-gradient(135deg, #00d9ff, #8e76ff)', borderRadius: 12, color: '#0a0e27', fontWeight: 900, fontSize: '0.85rem', textDecoration: 'none', textTransform: 'uppercase', letterSpacing: '0.08em', boxShadow: '0 0 20px rgba(0,217,255,0.3)' }}>
              📄 Quotation
            </Link>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
        <StatCard icon="📊" value={stats.total} label="Total Calcs" color="#00d9ff" sub="All time" />
        <StatCard icon="⚡" value={stats.ct} label="Current (CT)" color="#3b82f6" sub="Instrument" />
        <StatCard icon="📡" value={stats.pt} label="Potential (PT)" color="#10b981" sub="Instrument" />
        <StatCard icon="🔋" value={stats.power} label="Power TX" color="#f59e0b" sub="Distribution" />
      </div>

      {/* Quick Actions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
        {[
          { to: '/new-calculation?type=CT', icon: '⚡', title: 'Current Transformer', desc: 'Design & calculate CT specs with precision', color: '#3b82f6', grad: 'linear-gradient(135deg, #3b82f6, #1d4ed8)' },
          { to: '/new-calculation?type=PT', icon: '📡', title: 'Potential Transformer', desc: 'Compute PT parameters and accuracy class', color: '#10b981', grad: 'linear-gradient(135deg, #10b981, #047857)' },
          { to: '/new-calculation?type=POWER', icon: '🔋', title: 'Power Transformer', desc: 'Full power transformer design calculations', color: '#f59e0b', grad: 'linear-gradient(135deg, #f59e0b, #b45309)' },
          { to: '/3d-models', icon: '🧊', title: '3D Visualization', desc: 'Interactive 3D transformer models', color: '#8e76ff', grad: 'linear-gradient(135deg, #8e76ff, #6d28d9)' },
        ].map(item => (
          <Link key={item.to} to={item.to} style={{ textDecoration: 'none' }}>
            <div style={{ background: 'rgba(26,31,58,0.6)', backdropFilter: 'blur(12px)', border: `1px solid ${item.color}33`, borderRadius: 20, padding: '1.5rem', transition: 'all 0.3s', cursor: 'pointer' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = item.color; e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = `0 12px 40px ${item.color}33`; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = `${item.color}33`; e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}>
              <div style={{ width: 48, height: 48, background: item.grad, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', marginBottom: '1rem', boxShadow: `0 0 20px ${item.color}44` }}>
                {item.icon}
              </div>
              <div style={{ fontSize: '1rem', fontWeight: 800, color: '#e0e7ff', marginBottom: 6 }}>{item.title}</div>
              <div style={{ fontSize: '0.85rem', color: '#475569', lineHeight: 1.5 }}>{item.desc}</div>
              <div style={{ marginTop: '1rem', color: item.color, fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Start →</div>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent Calculations */}
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#00d9ff', marginBottom: 4 }}>Recent Activity</div>
            <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: '#e0e7ff' }}>Latest Calculations</h2>
          </div>
          <Link to="/history" style={{ color: '#00d9ff', fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none', padding: '8px 16px', border: '1px solid rgba(0,217,255,0.3)', borderRadius: 10, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            View All →
          </Link>
        </div>

        {recent.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 0' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>⚡</div>
            <p style={{ color: '#475569', marginBottom: '1.5rem' }}>No calculations yet. Start your first one!</p>
            <Link to="/new-calculation" style={{ background: 'linear-gradient(135deg,#00d9ff,#8e76ff)', color: '#0a0e27', fontWeight: 900, padding: '12px 28px', borderRadius: 12, textDecoration: 'none', textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: '0.9rem' }}>
              New Calculation
            </Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem' }}>
            {recent.map(t => {
              const type = t.type || t.transformer_type || 'N/A';
              const color = typeColor(type);
              const bg = typeBg(type);
              const rating = type === 'CT'
                ? `${t.ct_ratios?.[0]?.primary_current || t.input_parameters?.primary_current || 'N/A'}A / ${t.ct_ratios?.[0]?.secondary_current || t.input_parameters?.secondary_current || 'N/A'}A`
                : type === 'POWER'
                ? `${t.transformer_rating || 'N/A'} kVA`
                : `${t.primary_voltage || t.input_parameters?.primary_voltage || 'N/A'}V / ${t.secondary_voltage || t.input_parameters?.secondary_voltage || 'N/A'}V`;
              return (
                <Link key={t.id} to={`/result/${t.id}`} style={{ textDecoration: 'none' }}>
                  <div style={{ background: bg, border: `1px solid ${color}33`, borderRadius: 16, padding: '1.25rem', transition: 'all 0.25s', cursor: 'pointer' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = color; e.currentTarget.style.transform = 'translateY(-3px)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = `${color}33`; e.currentTarget.style.transform = 'none'; }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                      <span style={{ background: `${color}22`, color, border: `1px solid ${color}55`, borderRadius: 50, padding: '4px 12px', fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{type}</span>
                      <span style={{ color: '#334155', fontSize: '0.75rem' }}>{new Date(t.created_at).toLocaleDateString()}</span>
                    </div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#e0e7ff', marginBottom: 4 }}>{type} Transformer</div>
                    <div style={{ fontSize: '0.85rem', color: '#64748b', fontFamily: 'monospace' }}>{rating}</div>
                    <div style={{ marginTop: '0.75rem', color, fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>View Details →</div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
};

export default Dashboard;
"""

files = {
    'components/Navbar.jsx': navbar,
    'App.jsx': app,
    'pages/Login.jsx': login,
    'pages/Register.jsx': register,
    'pages/Dashboard.jsx': dashboard,
}

for path, content in files.items():
    full = os.path.join(BASE, path)
    with open(full, 'w') as f:
        f.write(content)
    print(f'✅ Written: {path}')

print('\n🚀 All UI files written successfully!')
