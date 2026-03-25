import React, { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';
import { toast } from 'react-toastify';
import Loading from '../components/Loading';

const AdminPanel = () => {
 const [activeTab, setActiveTab] = useState('overview');
 const [stats, setStats] = useState(null);
 const [users, setUsers] = useState([]);
 const [transformers, setTransformers] = useState([]);
 const [loading, setLoading] = useState(true);
 const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0 });

 useEffect(() => { fetchData(); }, [activeTab, pagination.page]);

 const fetchData = async () => {
 setLoading(true);
 try {
 if (activeTab === 'overview') {
 const r = await adminAPI.getStats();
 setStats(r.data.data);
 } else if (activeTab === 'users') {
 const r = await adminAPI.getUsers(pagination.page, pagination.limit);
 setUsers(r.data.data.users);
 setPagination(r.data.data.pagination);
 } else if (activeTab === 'transformers') {
 const r = await adminAPI.getAllTransformers(pagination.page, pagination.limit);
 setTransformers(r.data.data.transformers);
 setPagination(r.data.data.pagination);
 }
 } catch (e) { toast.error(e.response?.data?.message || 'Failed to fetch data'); }
 finally { setLoading(false); }
 };

 const handleRoleChange = async (userId, newRole) => {
 try { await adminAPI.updateUserRole(userId, newRole); toast.success('Role updated'); fetchData(); }
 catch (e) { toast.error(e.response?.data?.message || 'Failed to update role'); }
 };

 const handleDeleteUser = async (userId) => {
 if (!window.confirm('Delete this user?')) return;
 try { await adminAPI.deleteUser(userId); toast.success('User deleted'); fetchData(); }
 catch (e) { toast.error(e.response?.data?.message || 'Failed to delete user'); }
 };

 const tabs = [
 { id: 'overview', label: 'Overview', icon: '' },
 { id: 'users', label: 'Users', icon: '' },
 { id: 'transformers', label: 'Transformers', icon: '' },
 ];

 if (loading && !stats && activeTab === 'overview') return <Loading />;

 const typeColor = (t) => t === 'CT' ? '#3b82f6' : t === 'PT' ? '#10b981' : '#f59e0b';

 return (
 <div>
 {/* Header */}
 <div style={{ marginBottom: '2rem' }}>
 <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#ff006e', marginBottom: 8 }}>️ Administrator Access</div>
 <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.5rem)', fontWeight: 900, margin: '0 0 0.5rem', background: 'linear-gradient(135deg, #e0e7ff, #a5b4fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Admin Panel</h1>
 <p style={{ color: '#475569', margin: 0 }}>Manage users, transformers, and system settings</p>
 </div>

 {/* Tabs */}
 <div style={{ display: 'flex', gap: 8, marginBottom: '1.5rem', flexWrap: 'wrap' }}>
 {tabs.map(tab => (
 <button key={tab.id} onClick={() => { setActiveTab(tab.id); setPagination(p => ({ ...p, page: 1 })); }}
 style={{ padding: '9px 20px', borderRadius: 10, fontWeight: 800, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em', cursor: 'pointer', border: '1px solid transparent', transition: 'all 0.2s',
 ...(activeTab === tab.id
 ? { background: 'linear-gradient(135deg, #00d9ff, #8e76ff)', color: '#0a0e27', borderColor: 'transparent', boxShadow: '0 0 20px rgba(0,217,255,0.25)' }
 : { background: 'rgba(26,31,58,0.5)', color: '#64748b', borderColor: '#1a1f3a' }
 )
 }}>
 {tab.icon} {tab.label}
 </button>
 ))}
 </div>

 {/* Overview */}
 {activeTab === 'overview' && stats && (
 <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem' }}>
 {[
 { value: stats.users.total, label: 'Total Users', icon: '', color: '#00d9ff' },
 { value: stats.transformers.total, label: 'Total Calculations', icon: '', color: '#8e76ff' },
 { value: stats.transformers.ct_count, label: 'CT Calculations', icon: '', color: '#3b82f6' },
 { value: stats.transformers.pt_count, label: 'PT Calculations', icon: '', color: '#10b981' },
 ].map(s => (
 <div key={s.label} style={{ background: 'rgba(26,31,58,0.6)', backdropFilter: 'blur(12px)', border: `1px solid ${s.color}33`, borderRadius: 20, padding: '1.75rem', textAlign: 'center', transition: 'all 0.3s' }}
 onMouseEnter={e => { e.currentTarget.style.borderColor=s.color; e.currentTarget.style.transform='translateY(-4px)'; }}
 onMouseLeave={e => { e.currentTarget.style.borderColor=`${s.color}33`; e.currentTarget.style.transform='none'; }}>
 <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>{s.icon}</div>
 <div style={{ fontSize: '2.8rem', fontWeight: 900, background: `linear-gradient(135deg, ${s.color}, ${s.color}88)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{s.value}</div>
 <div style={{ color: '#64748b', fontSize: '0.82rem', marginTop: 6, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{s.label}</div>
 </div>
 ))}
 </div>
 )}

 {/* Users */}
 {activeTab === 'users' && (
 <div className="card">
 <div className="card-header">User Management</div>
 {loading ? <Loading /> : (
 <>
 <div className="table-container">
 <table className="table">
 <thead>
 <tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Actions</th></tr>
 </thead>
 <tbody>
 {users.map(user => (
 <tr key={user.id}>
 <td style={{ fontFamily: 'monospace', color: '#334155' }}>#{user.id}</td>
 <td style={{ fontWeight: 700, color: '#e0e7ff' }}>{user.name}</td>
 <td style={{ color: '#64748b' }}>{user.email}</td>
 <td>
 <select value={user.role} onChange={e => handleRoleChange(user.id, e.target.value)}
 style={{ padding: '5px 10px', background: 'rgba(10,14,39,0.8)', border: '1px solid #1a1f3a', borderRadius: 8, color: '#e0e7ff', fontSize: '0.8rem', cursor: 'pointer' }}>
 <option value="user">User</option>
 <option value="admin">Admin</option>
 </select>
 </td>
 <td style={{ color: '#475569' }}>{new Date(user.created_at).toLocaleDateString()}</td>
 <td>
 <button onClick={() => handleDeleteUser(user.id)}
 style={{ background: 'none', border: 'none', color: '#ff006e', fontWeight: 700, cursor: 'pointer', fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}
 onMouseEnter={e => e.target.style.textDecoration='underline'}
 onMouseLeave={e => e.target.style.textDecoration='none'}>
 Delete
 </button>
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 {pagination.pages > 1 && (
 <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: '1.5rem' }}>
 <button onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))} disabled={pagination.page === 1} className="pagination-btn">← Prev</button>
 <span style={{ color: '#475569', fontSize: '0.85rem', fontWeight: 600 }}>Page {pagination.page} of {pagination.pages}</span>
 <button onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))} disabled={pagination.page === pagination.pages} className="pagination-btn">Next →</button>
 </div>
 )}
 </>
 )}
 </div>
 )}

 {/* Transformers */}
 {activeTab === 'transformers' && (
 <div className="card">
 <div className="card-header">All Calculations</div>
 {loading ? <Loading /> : (
 <>
 <div className="table-container">
 <table className="table">
 <thead>
 <tr><th>ID</th><th>Type</th><th>Rating</th><th>User</th><th>Created</th></tr>
 </thead>
 <tbody>
 {transformers.map(t => (
 <tr key={t.id}>
 <td style={{ fontFamily: 'monospace', color: '#334155' }}>#{t.id}</td>
 <td>
 <span style={{ background: `${typeColor(t.type)}22`, color: typeColor(t.type), border: `1px solid ${typeColor(t.type)}55`, borderRadius: 50, padding: '3px 10px', fontSize: '0.7rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{t.type}</span>
 </td>
 <td style={{ fontFamily: 'monospace', color: '#a5b4fc' }}>
 {t.type === 'CT' ? `${t.input_parameters?.primary_current||'N/A'}A/${t.input_parameters?.secondary_current||'N/A'}A`
 : `${(t.input_parameters?.primary_voltage||0).toLocaleString()}V/${t.input_parameters?.secondary_voltage||'N/A'}V`}
 </td>
 <td style={{ color: '#64748b' }}>{t.created_by_name || 'Unknown'}</td>
 <td style={{ color: '#475569' }}>{new Date(t.created_at).toLocaleDateString()}</td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 {pagination.pages > 1 && (
 <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: '1.5rem' }}>
 <button onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))} disabled={pagination.page === 1} className="pagination-btn">← Prev</button>
 <span style={{ color: '#475569', fontSize: '0.85rem', fontWeight: 600 }}>Page {pagination.page} of {pagination.pages}</span>
 <button onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))} disabled={pagination.page === pagination.pages} className="pagination-btn">Next →</button>
 </div>
 )}
 </>
 )}
 </div>
 )}
 </div>
 );
};

export default AdminPanel;