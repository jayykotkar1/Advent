import React, { useState, useEffect } from 'react';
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
                const payload = res?.data?.data || res?.data || {};
                const transformers = Array.isArray(payload.transformers) ? payload.transformers : [];
                const pagination = payload.pagination || {};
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
                        <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#00d9ff', marginBottom: 8 }}> Transformer Engineering Platform</div>
                        <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', fontWeight: 900, margin: '0 0 0.5rem', background: 'linear-gradient(135deg, #e0e7ff, #a5b4fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                            Hey, {user?.name?.split(' ')[0]}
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
                            Quotation
                        </Link>
                    </div>
                </div>
            </div>

            {/* Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
                <StatCard icon="" value={stats.total} label="Total Calcs" color="#00d9ff" sub="All time" />
                <StatCard icon="" value={stats.ct} label="Current (CT)" color="#3b82f6" sub="Instrument" />
                <StatCard icon="" value={stats.pt} label="Potential (PT)" color="#10b981" sub="Instrument" />
                <StatCard icon="" value={stats.power} label="Power TX" color="#f59e0b" sub="Distribution" />
            </div>

            {/* Quick Actions */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
                {[
                    { to: '/new-calculation?type=CT', icon: '', title: 'Current Transformer', desc: 'Design & calculate CT specs with precision', color: '#3b82f6', grad: 'linear-gradient(135deg, #3b82f6, #1d4ed8)' },
                    { to: '/new-calculation?type=PT', icon: '', title: 'Potential Transformer', desc: 'Compute PT parameters and accuracy class', color: '#10b981', grad: 'linear-gradient(135deg, #10b981, #047857)' },
                    { to: '/new-calculation?type=POWER', icon: '', title: 'Power Transformer', desc: 'Full power transformer design calculations', color: '#f59e0b', grad: 'linear-gradient(135deg, #f59e0b, #b45309)' },
                    { to: '/3d-models', icon: '', title: '3D Visualization', desc: 'Interactive 3D transformer models', color: '#8e76ff', grad: 'linear-gradient(135deg, #8e76ff, #6d28d9)' },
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
                        <div style={{ fontSize: '4rem', marginBottom: '1rem' }}></div>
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