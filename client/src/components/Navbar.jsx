import React, { useState } from 'react';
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
    { to: '/sales', label: 'Sales' },
    { to: '/production', label: 'Production' },
    { to: '/purchase', label: 'Purchase' },
    { to: '/new-calculation', label: 'Calculate' },
    { to: '/history', label: 'History' },
    { to: '/quotation', label: 'Quotation' },
    { to: '/documents/ingest', label: 'AI Document Import' },
    { to: '/3d-models', label: '3D View' },
  ];

  return (
    <nav style={S.nav}>
      <div style={S.inner}>
        <Link to="/sales" style={S.logo}>
          <div style={S.logoIcon}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0a0e27" strokeWidth="2.5">
              <path d="M13 10V3L4 14h7v7l9-11h-7z"/>
            </svg>
          </div>
          <span style={S.logoText}>Advent Engineers</span>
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
              <Link to="/sales" style={{ ...S.link, textDecoration: 'none', display: 'flex', alignItems: 'center' }}>Sales</Link>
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
