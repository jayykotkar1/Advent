import React, { useState } from 'react';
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
 toast.success('Account created! Welcome aboard ');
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